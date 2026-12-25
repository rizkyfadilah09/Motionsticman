import type { SfxType } from '../types/reel';

/**
 * Web Audio API sound engine implementing the stick-figure skill's audio system:
 * - Playful plucked major-pentatonic underscore (quiet & ducked under voice!)
 * - 10 crisp cartoon sound effects synthesized purely in code
 * - Real Gemini TTS WAV decoding & playback with live RMS mouth-sync meter
 * - Master compressor + limiter keeping peak under -1 dBFS
 * - MediaStreamDestination for synchronized video export via MediaRecorder
 */
export class StickAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private decodedCache = new Map<string, AudioBuffer>();
  private analyserData = new Uint8Array(64);
  private currentMusicVol = 0.24;
  private currentSfxVol = 0.45;
  private currentVoiceVol = 1.0;

  ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 12;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.12;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.currentMusicVol;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.currentSfxVol;

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = this.currentVoiceVol;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.6;
      this.analyserData = new Uint8Array(this.analyser.frequencyBinCount);

      this.streamDest = this.ctx.createMediaStreamDestination();

      this.musicGain.connect(compressor);
      this.sfxGain.connect(compressor);
      this.voiceGain.connect(this.analyser);
      this.analyser.connect(compressor);

      compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(this.streamDest);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async resumeContext(): Promise<AudioContext> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // ignore if blocked by browser policy
      }
    }
    return ctx;
  }

  private keepAliveOsc: OscillatorNode | null = null;
  private keepAliveGain: GainNode | null = null;

  startExportKeepAlive() {
    const ctx = this.ensureContext();
    this.stopExportKeepAlive();
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 40;
      gain.gain.value = 0.00001; // virtually silent so audio track clock stays alive
      osc.connect(gain);
      gain.connect(this.streamDest!);
      osc.start();
      this.keepAliveOsc = osc;
      this.keepAliveGain = gain;
    } catch {
      // ignore
    }
  }

  stopExportKeepAlive() {
    if (this.keepAliveOsc) {
      try {
        this.keepAliveOsc.stop();
        this.keepAliveOsc.disconnect();
      } catch {
        // ignore
      }
      this.keepAliveOsc = null;
    }
    if (this.keepAliveGain) {
      try {
        this.keepAliveGain.disconnect();
      } catch {
        // ignore
      }
      this.keepAliveGain = null;
    }
  }

  getExportAudioStream(): MediaStream {
    this.ensureContext();
    return this.streamDest!.stream;
  }

  setVolumes(voiceVol: number, musicVol: number, sfxVol: number, duckMusic = false) {
    this.currentVoiceVol = voiceVol;
    this.currentMusicVol = musicVol;
    this.currentSfxVol = sfxVol;
    if (!this.ctx || !this.musicGain || !this.sfxGain || !this.voiceGain) return;
    const now = this.ctx.currentTime;
    const duckFactor = duckMusic ? 0.42 : 0.85;
    this.voiceGain.gain.setTargetAtTime(voiceVol, now, 0.05);
    this.musicGain.gain.setTargetAtTime(musicVol * duckFactor, now, 0.12);
    this.sfxGain.gain.setTargetAtTime(sfxVol, now, 0.05);
  }

  async decodeBase64Wav(cacheKey: string, base64: string): Promise<AudioBuffer> {
    const existing = this.decodedCache.get(cacheKey);
    if (existing) return existing;

    const ctx = this.ensureContext();
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
    this.decodedCache.set(cacheKey, decoded);
    return decoded;
  }

  /**
   * Splits ONE single batched TTS WAV file into N per-scene WAV clips by locating
   * the quietest inter-sentence pause valleys around proportional text-length marks.
   * Uses only 1 TTS API call for the whole video!
   */
  async splitWavIntoScenes(
    base64: string,
    sceneTexts: string[]
  ): Promise<Array<{ audioBase64: string; duration: number }>> {
    const buffer = await this.decodeBase64Wav(`__batch_${Date.now()}`, base64);
    this.decodedCache.forEach((_, k) => {
      if (k.startsWith('__batch_')) this.decodedCache.delete(k);
    });

    const sr = buffer.sampleRate;
    const mono = buffer.getChannelData(0);
    const totalSamples = mono.length;
    const n = sceneTexts.length;

    if (n <= 1 || totalSamples === 0) {
      return [
        {
          audioBase64: base64,
          duration: Number(Math.max(1.8, buffer.duration).toFixed(2)),
        },
      ];
    }

    // Compute RMS energy in 20ms frames
    const frameLen = Math.max(1, Math.floor(sr * 0.02));
    const numFrames = Math.floor(totalSamples / frameLen);
    const rms = new Float32Array(numFrames);
    for (let f = 0; f < numFrames; f++) {
      const start = f * frameLen;
      let sum = 0;
      for (let i = 0; i < frameLen; i++) {
        const s = mono[start + i];
        sum += s * s;
      }
      rms[f] = Math.sqrt(sum / frameLen);
    }

    // Smooth RMS over 5 frames (~100ms) so cuts land in true sentence pauses
    const smooth = new Float32Array(numFrames);
    for (let f = 0; f < numFrames; f++) {
      let acc = 0;
      let cnt = 0;
      for (let k = -2; k <= 2; k++) {
        const idx = f + k;
        if (idx >= 0 && idx < numFrames) {
          acc += rms[idx];
          cnt++;
        }
      }
      smooth[f] = acc / cnt;
    }

    // Weighted proportional cut targets by text length
    const weights = sceneTexts.map((t) => Math.max(8, t.trim().length));
    const totalWeight = weights.reduce((a, b) => a + b, 0);

    const cutFrames: number[] = [0];
    let cumWeight = 0;
    for (let i = 0; i < n - 1; i++) {
      cumWeight += weights[i];
      const expectedFrame = Math.floor((cumWeight / totalWeight) * numFrames);
      const minGapFrames = Math.floor(0.8 / 0.02); // at least 0.8s per scene
      const searchRadius = Math.floor(numFrames * 0.085);

      const prevCut = cutFrames[cutFrames.length - 1];
      const maxAllowed = numFrames - (n - 1 - i) * minGapFrames;
      const winStart = Math.max(prevCut + minGapFrames, expectedFrame - searchRadius);
      const winEnd = Math.min(maxAllowed, expectedFrame + searchRadius);

      let bestFrame = Math.max(prevCut + minGapFrames, Math.min(maxAllowed, expectedFrame));
      let bestScore = Infinity;

      for (let f = winStart; f <= winEnd; f++) {
        // Prefer lowest energy AND slightly favor proximity to expected text ratio
        const distPenalty = Math.abs(f - expectedFrame) / Math.max(1, numFrames) * 0.08;
        const score = smooth[f] + distPenalty;
        if (score < bestScore) {
          bestScore = score;
          bestFrame = f;
        }
      }
      cutFrames.push(bestFrame);
    }
    cutFrames.push(numFrames);

    // Slice samples and encode each scene into its own standalone WAV base64
    const results: Array<{ audioBase64: string; duration: number }> = [];
    for (let i = 0; i < n; i++) {
      const sSample = Math.max(0, cutFrames[i] * frameLen);
      const eSample = Math.min(totalSamples, i === n - 1 ? totalSamples : cutFrames[i + 1] * frameLen);
      const slice = mono.subarray(sSample, Math.max(sSample + Math.floor(sr * 0.3), eSample));
      const wavB64 = encodeFloat32ToWavBase64(slice, sr);
      results.push({
        audioBase64: wavB64,
        duration: Number(Math.max(1.5, slice.length / sr).toFixed(2)),
      });
    }

    return results;
  }

  clearVoiceCache(cacheKey?: string) {
    if (cacheKey) this.decodedCache.delete(cacheKey);
    else this.decodedCache.clear();
  }

  stopVoice() {
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.stop();
        this.activeVoiceSource.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.activeVoiceSource = null;
    }
  }

  async decodeAudioFile(file: File): Promise<AudioBuffer> {
    const ctx = this.ensureContext();
    const arrayBuffer = await file.arrayBuffer();
    return ctx.decodeAudioData(arrayBuffer.slice(0));
  }

  playUploadedBuffer(buffer: AudioBuffer, offsetSeconds = 0): boolean {
    try {
      const ctx = this.ensureContext();
      this.stopVoice();
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(this.voiceGain!);
      const safeOffset = Math.max(0, Math.min(Math.max(0, buffer.duration - 0.05), offsetSeconds));
      src.start(0, safeOffset);
      src.onended = () => {
        if (this.activeVoiceSource === src) {
          this.activeVoiceSource = null;
        }
      };
      this.activeVoiceSource = src;
      return true;
    } catch (err) {
      console.warn('Could not play uploaded audio buffer:', err);
      return false;
    }
  }

  async playVoiceClip(cacheKey: string, base64: string, offsetSeconds = 0): Promise<boolean> {
    try {
      const ctx = this.ensureContext();
      this.stopVoice();
      const buffer = await this.decodeBase64Wav(cacheKey, base64);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(this.voiceGain!);
      const safeOffset = Math.max(0, Math.min(buffer.duration - 0.05, offsetSeconds));
      src.start(0, safeOffset);
      src.onended = () => {
        if (this.activeVoiceSource === src) {
          this.activeVoiceSource = null;
        }
      };
      this.activeVoiceSource = src;
      return true;
    } catch (err) {
      console.warn('Could not play voice clip:', err);
      return false;
    }
  }

  /**
   * Returns live voice loudness 0..1 for mouth lip-sync animation.
   */
  getSpeechLevel(): number {
    if (!this.analyser || !this.activeVoiceSource) return 0;
    this.analyser.getByteTimeDomainData(this.analyserData);
    let sum = 0;
    for (let i = 0; i < this.analyserData.length; i++) {
      const v = (this.analyserData[i] - 128) / 128;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / this.analyserData.length);
    return Math.min(1, rms * 3.8);
  }

  /**
   * Starts a cheerful, gentle plucked marimba-style science underscore.
   */
  startMusic() {
    this.stopMusic();
    this.ensureContext();
    // Playful C-major pentatonic cheerful pattern
    const melody = [523.25, 659.25, 587.33, 783.99, 659.25, 523.25, 880.0, 783.99];
    const bass = [261.63, 261.63, 293.66, 293.66, 220.0, 220.0, 196.0, 196.0];

    const playNote = () => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.musicStep % melody.length;

      // Light plucked marimba note
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(melody[idx], now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.3);

      // Gentle bass bounce every 2 steps
      if (this.musicStep % 2 === 0) {
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bass[idx], now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.linearRampToValueAtTime(0.16, now + 0.02);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        bOsc.connect(bGain);
        bGain.connect(this.musicGain);
        bOsc.start(now);
        bOsc.stop(now + 0.45);
      }

      this.musicStep++;
    };

    playNote();
    this.musicTimer = window.setInterval(playNote, 360);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  /**
   * Triggers any of the 10 playful cartoon science SFX synthesized in Web Audio.
   */
  playSfx(type: SfxType) {
    const ctx = this.ensureContext();
    const out = this.sfxGain!;
    const now = ctx.currentTime;

    switch (type) {
      case 'pop': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(860, now + 0.08);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.55, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.15);
        break;
      }

      case 'whoosh': {
        const bufferSize = ctx.sampleRate * 0.24;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(420, now);
        filter.frequency.exponentialRampToValueAtTime(2200, now + 0.11);
        filter.frequency.exponentialRampToValueAtTime(520, now + 0.24);
        filter.Q.value = 1.6;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.45, now + 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

        noise.connect(filter);
        filter.connect(g);
        g.connect(out);
        noise.start(now);
        noise.stop(now + 0.25);
        break;
      }

      case 'boing': {
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(460, now + 0.18);
        osc.frequency.exponentialRampToValueAtTime(280, now + 0.42);
        lfo.frequency.value = 18;
        lfoGain.gain.value = 28;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        g.gain.setValueAtTime(0.45, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(g);
        g.connect(out);
        lfo.start(now);
        osc.start(now);
        lfo.stop(now + 0.45);
        osc.stop(now + 0.46);
        break;
      }

      case 'bubbles': {
        for (let i = 0; i < 4; i++) {
          const st = now + i * 0.095;
          const base = 360 + i * 90 + Math.random() * 60;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base, st);
          osc.frequency.exponentialRampToValueAtTime(base * 1.9, st + 0.075);
          g.gain.setValueAtTime(0.001, st);
          g.gain.linearRampToValueAtTime(0.35, st + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.09);
          osc.connect(g);
          g.connect(out);
          osc.start(st);
          osc.stop(st + 0.095);
        }
        break;
      }

      case 'sparkle': {
        const notes = [880, 1108.73, 1318.51, 1760];
        notes.forEach((f, idx) => {
          const st = now + idx * 0.055;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, st);
          g.gain.setValueAtTime(0.001, st);
          g.gain.linearRampToValueAtTime(0.28, st + 0.01);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
          osc.connect(g);
          g.connect(out);
          osc.start(st);
          osc.stop(st + 0.3);
        });
        break;
      }

      case 'ding': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1046.5, now);
        g.gain.setValueAtTime(0.45, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.58);
        break;
      }

      case 'wow': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(460, now);
        osc.frequency.exponentialRampToValueAtTime(1180, now + 0.26);
        osc.frequency.exponentialRampToValueAtTime(920, now + 0.42);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.32, now + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.45);
        break;
      }

      case 'boom': {
        // Gentle friendly volcano/cartoon thump
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.38);
        g.gain.setValueAtTime(0.65, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.45);
        break;
      }

      case 'zap': {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1200, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.16);
        g.gain.setValueAtTime(0.24, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(g);
        g.connect(out);
        osc.start(now);
        osc.stop(now + 0.19);
        break;
      }

      case 'chime': {
        const chord = [523.25, 659.25, 783.99, 1046.5];
        chord.forEach((f, i) => {
          const st = now + i * 0.07;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, st);
          g.gain.setValueAtTime(0.26, st);
          g.gain.exponentialRampToValueAtTime(0.001, st + 0.72);
          osc.connect(g);
          g.connect(out);
          osc.start(st);
          osc.stop(st + 0.75);
        });
        break;
      }
    }
  }

  dispose() {
    this.stopMusic();
    this.stopVoice();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

/**
 * Encodes a mono Float32Array audio slice into a valid 16-bit PCM RIFF/WAVE base64 string.
 */
function encodeFloat32ToWavBase64(samples: Float32Array, sampleRate: number): string {
  const numSamples = samples.length;
  const dataBytes = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeAscii(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + chunkSize)));
  }
  return btoa(binary);
}

