import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExportModal } from './components/ExportModal';
import { LibraryModal } from './components/LibraryModal';
import { Step1Narrative } from './components/Step1Narrative';
import { Step2AudioUpload } from './components/Step2AudioUpload';
import { Step3VideoExport } from './components/Step3VideoExport';
import { TopBar, type NavTab } from './components/TopBar';
import { StickAudioEngine } from './engine/audioEngine';
import { computeTimelineSpans, findActiveSpan } from './engine/captionEngine';
import { STARTER_PROJECTS } from './engine/catalog';
import { preloadSceneIllustrations, subscribeIllustrationReady } from './engine/illustrationRenderer';
import { renderReelFrame, VIRTUAL_H, VIRTUAL_W } from './engine/reelRenderer';
import type { ReelProject, ReelScene } from './types/reel';

const STORAGE_KEY = 'sticksains_projects_v2';
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

function createBlankProject(): ReelProject {
  return {
    id: `proj_${Date.now()}`,
    title: '',
    hookQuestion: '',
    fullNarration: '',
    followCta: '',
    scienceFactSummary: '',
    language: 'id',
    ageGroup: '8-10',
    targetDuration: 60,
    isAudioAligned: false,
    voice: 'Puck',
    musicVolume: 0.22,
    sfxVolume: 0.45,
    voiceVolume: 1.0,
    autoSfx: true,
    showCaptions: true,
    updatedAt: Date.now(),
    scenes: [],
  };
}

function loadSavedProjects(): ReelProject[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [...STARTER_PROJECTS];
    const parsed = JSON.parse(raw) as ReelProject[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [...STARTER_PROJECTS];
    const userOnly = parsed.filter((p) => !p.id.startsWith('starter_'));
    return [...userOnly, ...STARTER_PROJECTS];
  } catch {
    return [...STARTER_PROJECTS];
  }
}

function stripAudioForStorage(projects: ReelProject[]): ReelProject[] {
  return projects
    .filter((p) => !p.id.startsWith('starter_'))
    .map((p) => ({
      ...p,
      scenes: p.scenes.map((s) => {
        const { audioBase64: _b64, ...rest } = s;
        return rest;
      }),
    }));
}

async function fileToBase64(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + chunkSize)));
  }
  return btoa(binary);
}

export default function App() {
  const [projects, setProjects] = useState<ReelProject[]>(() => loadSavedProjects());
  const [project, setProject] = useState<ReelProject>(() => createBlankProject());
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showSafeArea, setShowSafeArea] = useState(false);

  // Modals
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  // Secrets config status (counts only, never key values)
  const [configuredKeyCount, setConfiguredKeyCount] = useState(0);
  const [backupNotice, setBackupNotice] = useState('');

  // Step 1 state
  const [isGeneratingNarrative, setIsGeneratingNarrative] = useState(false);
  const [step1Error, setStep1Error] = useState('');
  const [hookOptions, setHookOptions] = useState<string[]>([]);

  // Step 2 uploaded audio state (session memory)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedAudioUrl, setUploadedAudioUrl] = useState<string | null>(null);
  const [uploadedDuration, setUploadedDuration] = useState(0);
  const uploadedAudioBufferRef = useRef<AudioBuffer | null>(null);
  const [isAligning, setIsAligning] = useState(false);
  const [alignStage, setAlignStage] = useState('');
  const [step2Error, setStep2Error] = useState('');
  const [regeneratingSceneIdx, setRegeneratingSceneIdx] = useState<number | null>(null);
  const [sceneVisualError, setSceneVisualError] = useState('');

  // Export state
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStatus, setExportStatus] = useState('');
  const [exportError, setExportError] = useState('');
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);
  const [exportedExt, setExportedExt] = useState('mp4');
  const [exportFormat, setExportFormat] = useState<'auto' | 'webm' | 'mp4'>('auto');

  // Refs for smooth 60fps canvas animation + Web Audio engine
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<StickAudioEngine | null>(null);
  const playTimeRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);
  const firedSfxKeysRef = useRef<Set<string>>(new Set());
  const lastSceneIdxRef = useRef<number>(-1);
  const speechSmoothRef = useRef(0);
  const isPlayingRef = useRef(false);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new StickAudioEngine();
    }
    return audioRef.current;
  }, []);

  // Fetch configured Secrets key count on mount
  useEffect(() => {
    fetch('/api/config-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.configuredKeyCount === 'number') {
          setConfiguredKeyCount(data.configuredKeyCount);
        }
      })
      .catch(() => {});
  }, []);

  // Clean up object URLs & AudioContext on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      audioRef.current?.dispose();
    };
  }, []);

  // Persist user projects to localStorage whenever a project has scenes or narration
  useEffect(() => {
    const hasMeaningfulContent =
      Boolean(project.fullNarration?.trim()) || project.scenes.length > 0;
    if (!hasMeaningfulContent || project.id.startsWith('starter_')) return;

    setProjects((prev) => {
      const idx = prev.findIndex((p) => p.id === project.id);
      const next =
        idx >= 0
          ? prev.map((p, i) => (i === idx ? project : p))
          : [project, ...prev];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stripAudioForStorage(next)));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }, [project]);

  const { spans, totalDuration } = useMemo(
    () => computeTimelineSpans(project.scenes),
    [project.scenes]
  );

  // Unlock Step 3 when audio is aligned OR user is previewing a starter gallery project
  const isStarterDemo = project.id.startsWith('starter_');
  const videoUnlocked =
    (Boolean(project.isAudioAligned) && project.scenes.length > 0) ||
    (isStarterDemo && project.scenes.length > 0);
  const hasUploadedAudio = Boolean(uploadedAudioBufferRef.current && project.isAudioAligned);

  const stopPlayback = useCallback(() => {
    setIsPlaying(false);
    isPlayingRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    audioRef.current?.stopMusic();
    audioRef.current?.stopVoice();
  }, []);

  const drawFrameAt = useCallback(
    (time: number, speechLevel = 0) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderReelFrame(ctx, project, spans, time, {
        showSafeArea,
        speechLevel,
      });
    },
    [project, spans, showSafeArea]
  );

  // Re-render current paused frame whenever project/scene/safe-area changes on Step 3
  useEffect(() => {
    if (step === 3 && !isPlaying && spans.length > 0) {
      drawFrameAt(currentTime, 0);
    }
  }, [step, isPlaying, currentTime, spans, drawFrameAt]);

  // Also redraw immediately when any SVG illustration finishes lazy decoding
  useEffect(() => {
    return subscribeIllustrationReady(() => {
      if (step === 3 && !isPlayingRef.current && spans.length > 0) {
        drawFrameAt(playTimeRef.current, 0);
      }
    });
  }, [step, spans.length, drawFrameAt]);

  // Sync audio mixer volumes live
  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.setVolumes(
      project.voiceVolume,
      project.musicVolume,
      project.sfxVolume,
      isPlaying && hasUploadedAudio
    );
  }, [project.voiceVolume, project.musicVolume, project.sfxVolume, isPlaying, hasUploadedAudio]);

  const triggerContinuousVoiceFrom = useCallback(
    (time: number) => {
      const audio = ensureAudio();
      const buf = uploadedAudioBufferRef.current;
      if (buf && project.isAudioAligned) {
        audio.setVolumes(project.voiceVolume, project.musicVolume, project.sfxVolume, true);
        audio.playUploadedBuffer(buf, time);
      } else {
        audio.setVolumes(project.voiceVolume, project.musicVolume, project.sfxVolume, false);
      }
    },
    [ensureAudio, project.isAudioAligned, project.musicVolume, project.sfxVolume, project.voiceVolume]
  );

  const handleSfxAndCutEvents = useCallback(
    (prevTime: number, nextTime: number) => {
      const span = findActiveSpan(spans, nextTime);
      if (!span) return;
      const audio = ensureAudio();

      if (lastSceneIdxRef.current !== span.index) {
        const prevIdx = lastSceneIdxRef.current;
        lastSceneIdxRef.current = span.index;
        if (prevIdx >= 0 && project.autoSfx) {
          const prevSpan = spans[prevIdx];
          if (prevSpan && prevSpan.scene.transition === 'whip') {
            audio.playSfx('whoosh');
          }
        }
      }

      if (project.autoSfx) {
        const dur = Math.max(0.6, span.end - span.start);
        span.scene.sfx.forEach((cue) => {
          const cueTime = span.start + cue.offsetRatio * dur;
          const key = `${span.scene.id}_${cue.id}`;
          if (
            !firedSfxKeysRef.current.has(key) &&
            cueTime >= prevTime - 0.05 &&
            cueTime <= nextTime + 0.05
          ) {
            firedSfxKeysRef.current.add(key);
            audio.playSfx(cue.type);
          }
        });
      }
    },
    [ensureAudio, project.autoSfx, spans]
  );

  const runPlaybackLoop = useCallback(
    (now: number) => {
      if (!isPlayingRef.current) return;
      const dt = Math.min(0.1, Math.max(0, (now - lastTickRef.current) / 1000));
      lastTickRef.current = now;

      const prevTime = playTimeRef.current;
      const nextTime = prevTime + dt;

      if (nextTime >= totalDuration) {
        playTimeRef.current = totalDuration;
        setCurrentTime(totalDuration);
        drawFrameAt(totalDuration, 0);
        stopPlayback();
        return;
      }

      playTimeRef.current = nextTime;
      setCurrentTime(nextTime);

      const span = findActiveSpan(spans, nextTime);
      if (span && span.index !== selectedIndex) {
        setSelectedIndex(span.index);
      }

      handleSfxAndCutEvents(prevTime, nextTime);

      // Live RMS lip-sync from uploaded ElevenLabs audio (gentle animated fallback in gallery demo mode)
      const audio = ensureAudio();
      const liveLevel = uploadedAudioBufferRef.current
        ? audio.getSpeechLevel()
        : 0.18 + Math.abs(Math.sin(nextTime * 11)) * 0.25;
      speechSmoothRef.current = speechSmoothRef.current * 0.72 + liveLevel * 0.28;

      drawFrameAt(nextTime, speechSmoothRef.current);
      rafRef.current = requestAnimationFrame(runPlaybackLoop);
    },
    [drawFrameAt, ensureAudio, handleSfxAndCutEvents, selectedIndex, spans, stopPlayback, totalDuration]
  );

  const startPlayback = useCallback(() => {
    if (spans.length === 0) return;
    const audio = ensureAudio();
    audio.ensureContext();
    let startAt = playTimeRef.current;
    if (startAt >= totalDuration - 0.15) {
      startAt = 0;
      playTimeRef.current = 0;
      setCurrentTime(0);
    }
    firedSfxKeysRef.current.clear();
    const startSpan = findActiveSpan(spans, startAt);
    lastSceneIdxRef.current = startSpan ? startSpan.index : -1;
    setIsPlaying(true);
    isPlayingRef.current = true;
    audio.startMusic();
    triggerContinuousVoiceFrom(startAt);
    lastTickRef.current = performance.now();
    rafRef.current = requestAnimationFrame(runPlaybackLoop);
  }, [ensureAudio, runPlaybackLoop, spans, totalDuration, triggerContinuousVoiceFrom]);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) stopPlayback();
    else startPlayback();
  }, [isPlaying, startPlayback, stopPlayback]);

  const handleSeek = useCallback(
    (time: number) => {
      const clamped = Math.max(0, Math.min(totalDuration, time));
      playTimeRef.current = clamped;
      setCurrentTime(clamped);
      firedSfxKeysRef.current.clear();
      const span = findActiveSpan(spans, clamped);
      if (span) {
        setSelectedIndex(span.index);
        lastSceneIdxRef.current = span.index;
      }
      if (isPlaying) {
        triggerContinuousVoiceFrom(clamped);
      } else {
        drawFrameAt(clamped, 0);
      }
    },
    [drawFrameAt, isPlaying, spans, totalDuration, triggerContinuousVoiceFrom]
  );

  const handleSelectScene = useCallback(
    (index: number, seekTime: number) => {
      setSelectedIndex(index);
      handleSeek(seekTime);
    },
    [handleSeek]
  );

  const handleRestart = useCallback(() => {
    handleSeek(0);
    if (!isPlaying) {
      window.setTimeout(() => startPlayback(), 40);
    }
  }, [handleSeek, isPlaying, startPlayback]);

  const handlePrevScene = useCallback(() => {
    const prevIdx = Math.max(0, selectedIndex - 1);
    const target = spans[prevIdx];
    if (target) handleSelectScene(prevIdx, target.start);
  }, [handleSelectScene, selectedIndex, spans]);

  const handleNextScene = useCallback(() => {
    const nextIdx = Math.min(spans.length - 1, selectedIndex + 1);
    const target = spans[nextIdx];
    if (target) handleSelectScene(nextIdx, target.start);
  }, [handleSelectScene, selectedIndex, spans]);

  // Step 1: Generate ElevenLabs-ready narrative
  async function handleGenerateNarrative() {
    if (!project.title.trim()) return;
    setIsGeneratingNarrative(true);
    setStep1Error('');
    setBackupNotice('');
    try {
      const res = await fetch('/api/generate-narrative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: project.title.trim(),
          targetDuration: project.targetDuration || 60,
          language: project.language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal membuat narasi.');
      }
      if (data.usedBackup) {
        setBackupNotice(
          `Batas API utama tercapai. Sistem otomatis berpindah ke kunci cadangan (Slot #${data.keySlotUsed}).`
        );
      }
      const resolvedHook = data.hookQuestion || data.hook || '';
      const options = Array.isArray(data.hookOptions)
        ? data.hookOptions.filter((h: unknown) => typeof h === 'string' && h.trim())
        : resolvedHook
          ? [resolvedHook]
          : [];
      setHookOptions(options);
      setProject((prev) => ({
        ...prev,
        title: data.title || prev.title,
        hookQuestion: resolvedHook,
        fullNarration: data.fullNarration || '',
        followCta: data.followCta || '',
        scienceFactSummary: data.scienceFactSummary || '',
        isAudioAligned: false,
        updatedAt: Date.now(),
      }));
    } catch (err) {
      setStep1Error(err instanceof Error ? err.message : 'Gagal membuat narasi.');
    } finally {
      setIsGeneratingNarrative(false);
    }
  }

  function handleApplyHook(nextHook: string) {
    setProject((prev) => {
      const oldHook = (prev.hookQuestion || '').trim();
      const nar = (prev.fullNarration || '').trim();
      let updatedNar = nar;
      if (oldHook && nar.toLowerCase().startsWith(oldHook.toLowerCase())) {
        updatedNar = `${nextHook.trim()} ${nar.slice(oldHook.length).trim()}`.trim();
      } else if (nextHook.trim() && nar && !nar.toLowerCase().includes(nextHook.trim().toLowerCase())) {
        updatedNar = `${nextHook.trim()} ${nar}`.trim();
      }
      return {
        ...prev,
        hookQuestion: nextHook,
        fullNarration: updatedNar,
        isAudioAligned: false,
        updatedAt: Date.now(),
      };
    });
  }

  // Step 2: Handle uploaded ElevenLabs audio file
  async function handleSelectAudioFile(file: File) {
    setStep2Error('');
    if (file.size > MAX_UPLOAD_BYTES) {
      setStep2Error('Ukuran file audio melebihi batas 20 MB. Kompres atau gunakan MP3.');
      return;
    }
    try {
      stopPlayback();
      const audio = ensureAudio();
      const decoded = await audio.decodeAudioFile(file);
      if (uploadedAudioUrl) {
        URL.revokeObjectURL(uploadedAudioUrl);
      }
      const nextUrl = URL.createObjectURL(file);
      uploadedAudioBufferRef.current = decoded;
      setUploadedFile(file);
      setUploadedAudioUrl(nextUrl);
      setUploadedDuration(decoded.duration);
      setProject((prev) => ({
        ...prev,
        uploadedAudioName: file.name,
        uploadedAudioDuration: Number(decoded.duration.toFixed(2)),
        isAudioAligned: false,
        updatedAt: Date.now(),
      }));
    } catch {
      setStep2Error('File audio tidak dapat dibaca. Pastikan formatnya MP3, WAV, M4A, OGG, atau WebM.');
    }
  }

  // Step 2: Run 2-stage AI Transcription + Visual Scene Alignment
  async function handleAlignAndBuild() {
    if (!uploadedFile || !uploadedDuration) {
      setStep2Error('Unggah file audio dari ElevenLabs terlebih dahulu.');
      return;
    }
    setIsAligning(true);
    setStep2Error('');
    setBackupNotice('');
    setAlignStage('Mentranskrip audio otomatis & mencocokkan waktu tiap kalimat...');
    try {
      const audioBase64 = await fileToBase64(uploadedFile);
      const mimeType =
        uploadedFile.type ||
        (uploadedFile.name.toLowerCase().endsWith('.wav')
          ? 'audio/wav'
          : uploadedFile.name.toLowerCase().endsWith('.m4a')
            ? 'audio/mp4'
            : uploadedFile.name.toLowerCase().endsWith('.ogg')
              ? 'audio/ogg'
              : uploadedFile.name.toLowerCase().endsWith('.webm')
                ? 'audio/webm'
                : 'audio/mpeg');

      const timer = window.setTimeout(() => {
        setAlignStage('Menggambar ilustrasi kartun unik untuk setiap topik yang diucapkan...');
      }, 3200);

      const res = await fetch('/api/align-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType,
          duration: uploadedDuration,
          title: project.title,
          narration: project.fullNarration || '',
          language: project.language,
        }),
      });
      window.clearTimeout(timer);

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyelaraskan audio dan visual.');
      }

      if (data.usedBackup) {
        setBackupNotice(
          `Batas API utama tercapai. Sistem otomatis berpindah ke kunci cadangan (Slot #${data.keySlotUsed}).`
        );
      }

      const alignedScenes = Array.isArray(data.scenes) ? (data.scenes as ReelScene[]) : [];
      if (alignedScenes.length === 0) {
        throw new Error('AI belum menghasilkan adegan dari audio ini. Coba ulangi proses.');
      }

      await preloadSceneIllustrations(alignedScenes);

      setProject((prev) => ({
        ...prev,
        id: prev.id.startsWith('starter_') ? `proj_${Date.now()}` : prev.id,
        transcript: data.transcript || '',
        uploadedAudioName: uploadedFile.name,
        uploadedAudioDuration: Number(uploadedDuration.toFixed(2)),
        isAudioAligned: true,
        scenes: alignedScenes,
        updatedAt: Date.now(),
      }));

      setSelectedIndex(0);
      playTimeRef.current = 0;
      setCurrentTime(0);
      setStep(3);
    } catch (err) {
      setStep2Error(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menyelaraskan audio.'
      );
    } finally {
      setIsAligning(false);
      setAlignStage('');
    }
  }

  // Per-scene updates in Step 3
  function handleUpdateScene(index: number, patch: Partial<ReelScene>) {
    setProject((prev) => ({
      ...prev,
      updatedAt: Date.now(),
      scenes: prev.scenes.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
  }

  async function handleRegenerateSceneVisual(index: number, customSubject?: string) {
    const target = project.scenes[index];
    if (!target) return;
    setRegeneratingSceneIdx(index);
    setSceneVisualError('');
    try {
      const res = await fetch('/api/regenerate-scene-visual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          narration: target.narration,
          subject: (customSubject ?? target.illustrationSubject ?? '').trim(),
          title: project.title,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menggambar ulang adegan.');
      }
      if (data.usedBackup) {
        setBackupNotice(
          `Batas API utama tercapai. Sistem otomatis berpindah ke kunci cadangan (Slot #${data.keySlotUsed}).`
        );
      }

      const updatedScene: ReelScene = {
        ...target,
        illustrationSubject: data.illustrationSubject || customSubject || target.illustrationSubject,
        illustrationSvg: data.illustrationSvg || target.illustrationSvg,
        env: data.env || target.env,
        characters: target.characters.map((ch, cIdx) =>
          cIdx === 0
            ? {
                ...ch,
                expression: data.expression || ch.expression,
                pose: data.pose || ch.pose,
                bubble: data.bubble || ch.bubble,
              }
            : ch
        ),
      };

      await preloadSceneIllustrations([updatedScene]);

      setProject((prev) => ({
        ...prev,
        updatedAt: Date.now(),
        scenes: prev.scenes.map((s, i) => (i === index ? updatedScene : s)),
      }));

      const span = spans[index];
      if (span) {
        setSelectedIndex(index);
        handleSeek(span.start + 0.5);
      }
    } catch (err) {
      setSceneVisualError(err instanceof Error ? err.message : 'Gagal membuat gambar baru.');
    } finally {
      setRegeneratingSceneIdx(null);
    }
  }

  function handleFixEmDashes() {
    setProject((prev) => ({
      ...prev,
      updatedAt: Date.now(),
      scenes: prev.scenes.map((s) => ({
        ...s,
        title: s.title.replace(/[—–]/g, ', '),
        narration: s.narration.replace(/[—–]/g, ', '),
        kineticTag: s.kineticTag.replace(/[—–]/g, ' '),
      })),
    }));
  }

  // Volume change
  function handleVolumeChange(kind: 'voice' | 'music' | 'sfx', value: number) {
    setProject((prev) => ({
      ...prev,
      voiceVolume: kind === 'voice' ? value : prev.voiceVolume,
      musicVolume: kind === 'music' ? value : prev.musicVolume,
      sfxVolume: kind === 'sfx' ? value : prev.sfxVolume,
    }));
  }

  // PNG snapshot
  function handleDownloadStill() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawFrameAt(currentTime, 0);
    const link = document.createElement('a');
    link.download = `sticksains-scene-${selectedIndex + 1}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  // JSON script download
  function handleDownloadScriptJson() {
    const cleanProject = stripAudioForStorage([project])[0] ?? project;
    const blob = new Blob([JSON.stringify(cleanProject, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `sticksains-${(project.title || 'naskah').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    link.href = url;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Real synchronized MediaRecorder export (720x1280 30fps + continuous uploaded audio/music/SFX)
  async function handleStartExport() {
    if (spans.length === 0) return;
    stopPlayback();
    setExportError('');
    if (exportedUrl) {
      URL.revokeObjectURL(exportedUrl);
      setExportedUrl(null);
    }
    setIsExporting(true);
    setExportProgress(0);
    setExportStatus('Menyiapkan perekam video 9:16...');

    const audio = ensureAudio();
    try {
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = 720;
      exportCanvas.height = 1280;
      const ectx = exportCanvas.getContext('2d');
      if (!ectx) throw new Error('Canvas tidak tersedia di peramban ini.');

      const offscreen = document.createElement('canvas');
      offscreen.width = VIRTUAL_W;
      offscreen.height = VIRTUAL_H;
      const octx = offscreen.getContext('2d');
      if (!octx) throw new Error('Canvas offscreen tidak tersedia.');

      // Ensure fonts, custom illustrations, and Web Audio clock are fully ready BEFORE recording
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready.catch(() => {});
      }
      setExportStatus('Memuat ilustrasi kartun unik...');
      await preloadSceneIllustrations(project.scenes);
      await audio.resumeContext();
      audio.startExportKeepAlive();

      // Render frame 0 FIRST so captureStream starts with a valid keyframe (never blank!)
      renderReelFrame(octx, project, spans, 0, {
        showSafeArea: false,
        speechLevel: 0,
      });
      ectx.clearRect(0, 0, exportCanvas.width, exportCanvas.height);
      ectx.drawImage(offscreen, 0, 0, exportCanvas.width, exportCanvas.height);

      const videoStream = exportCanvas.captureStream(30);
      const audioStream = audio.getExportAudioStream();
      const combined = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...audioStream.getAudioTracks(),
      ]);

      // Use valid H.264 Level 3.1/4.0 profiles for 720x1280 (NOT Level 3.0 avc1.42E01E which breaks Android/Windows players!)
      const mp4Candidates = [
        { mime: 'video/mp4;codecs=avc1.4d002a,mp4a.40.2', ext: 'mp4' },
        { mime: 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', ext: 'mp4' },
        { mime: 'video/mp4', ext: 'mp4' },
      ];
      const webmCandidates = [
        { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
        { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
        { mime: 'video/webm', ext: 'webm' },
      ];
      const mimeCandidates =
        exportFormat === 'webm'
          ? [...webmCandidates, ...mp4Candidates]
          : exportFormat === 'mp4'
            ? [...mp4Candidates, ...webmCandidates]
            : [...mp4Candidates, ...webmCandidates];

      const isSupported = (m: string) =>
        typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m);

      const chosen =
        mimeCandidates.find((c) => isSupported(c.mime)) || {
          mime: '',
          ext: 'webm',
        };

      const recorderOptions: MediaRecorderOptions = {
        videoBitsPerSecond: 3_500_000,
        audioBitsPerSecond: 128_000,
      };
      if (chosen.mime) {
        recorderOptions.mimeType = chosen.mime;
      }

      const recorder = new MediaRecorder(combined, recorderOptions);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const stopped = new Promise<Blob>((resolve, reject) => {
        recorder.onerror = () => {
          reject(new Error('Perekam video mengalami gangguan di peramban ini.'));
        };
        recorder.onstop = () => {
          const rawMime = recorder.mimeType || chosen.mime || 'video/webm';
          const cleanMime = rawMime.split(';')[0].trim().toLowerCase() || 'video/webm';
          resolve(new Blob(chunks, { type: cleanMime }));
        };
      });

      firedSfxKeysRef.current.clear();
      lastSceneIdxRef.current = -1;

      // Start recorder without ultra-tiny fragmentation timeslices so players get a clean contiguous header
      recorder.start();
      await new Promise((r) => window.setTimeout(r, 90));
      audio.startMusic();
      triggerContinuousVoiceFrom(0);

      const startMs = performance.now();
      let prevT = 0;
      let smoothSpeech = 0;

      setExportStatus('Merekam animasi & audio selaras...');

      await new Promise<void>((resolve) => {
        const tick = () => {
          const t = (performance.now() - startMs) / 1000;
          if (t >= totalDuration) {
            // Draw final clean frame
            renderReelFrame(octx, project, spans, Math.max(0, totalDuration - 0.01), {
              showSafeArea: false,
              speechLevel: 0,
            });
            ectx.clearRect(0, 0, exportCanvas.width, exportCanvas.height);
            ectx.drawImage(offscreen, 0, 0, exportCanvas.width, exportCanvas.height);
            setExportProgress(100);
            resolve();
            return;
          }

          handleSfxAndCutEvents(prevT, t);
          prevT = t;

          const live = uploadedAudioBufferRef.current
            ? audio.getSpeechLevel()
            : 0.18 + Math.abs(Math.sin(t * 11)) * 0.25;
          smoothSpeech = smoothSpeech * 0.72 + live * 0.28;

          renderReelFrame(octx, project, spans, t, {
            showSafeArea: false,
            speechLevel: smoothSpeech,
          });
          ectx.clearRect(0, 0, exportCanvas.width, exportCanvas.height);
          ectx.drawImage(offscreen, 0, 0, exportCanvas.width, exportCanvas.height);

          setExportProgress((t / Math.max(0.1, totalDuration)) * 100);
          window.requestAnimationFrame(tick);
        };
        window.requestAnimationFrame(tick);
      });

      audio.stopMusic();
      audio.stopVoice();
      await new Promise((r) => window.setTimeout(r, 200));
      if (recorder.state === 'recording') {
        try {
          recorder.requestData();
        } catch {
          // ignore if unsupported
        }
        await new Promise((r) => window.setTimeout(r, 120));
        recorder.stop();
      }
      audio.stopExportKeepAlive();
      videoStream.getTracks().forEach((tr) => tr.stop());

      const blob = await stopped;
      if (blob.size < 2048) {
        throw new Error('File video hasil rekaman kosong. Pastikan tab tetap terbuka dan coba format WebM.');
      }

      const finalExt = blob.type.includes('mp4') ? 'mp4' : 'webm';
      const url = URL.createObjectURL(blob);
      setExportedExt(finalExt);
      setExportedUrl(url);
      setExportStatus('Selesai!');
    } catch (err) {
      audio.stopMusic();
      audio.stopVoice();
      audio.stopExportKeepAlive();
      setExportError(
        err instanceof Error ? err.message : 'Gagal merekam video di peramban ini.'
      );
    } finally {
      setIsExporting(false);
    }
  }

  // Library handlers
  function handleOpenProject(target: ReelProject) {
    stopPlayback();
    setBackupNotice('');
    setProject(target);
    preloadSceneIllustrations(target.scenes).catch(() => {});
    setSelectedIndex(0);
    playTimeRef.current = 0;
    setCurrentTime(0);

    // Clear in-memory audio buffer if switching to a different project
    if (uploadedAudioUrl) {
      URL.revokeObjectURL(uploadedAudioUrl);
      setUploadedAudioUrl(null);
    }
    uploadedAudioBufferRef.current = null;
    setUploadedFile(null);
    setUploadedDuration(0);

    if (target.id.startsWith('starter_') && target.scenes.length > 0) {
      setStep(3);
    } else if (target.fullNarration) {
      setStep(2);
    } else {
      setStep(1);
    }
  }

  function handleDuplicateProject(target: ReelProject) {
    const copy: ReelProject = {
      ...target,
      id: `proj_${Date.now()}`,
      title: `${target.title} (Salinan)`,
      updatedAt: Date.now(),
    };
    setProjects((prev) => [copy, ...prev]);
    handleOpenProject(copy);
  }

  function handleDeleteProject(projectId: string) {
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== projectId);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stripAudioForStorage(next)));
      } catch {
        // Ignore
      }
      return next;
    });
    if (project.id === projectId) {
      const blank = createBlankProject();
      setProject(blank);
      setStep(1);
    }
  }

  function handleSelectNav(nav: NavTab) {
    if (nav === 'gallery') {
      setLibraryOpen(true);
      return;
    }
    stopPlayback();
    if (nav === 'step1') setStep(1);
    else if (nav === 'step2') setStep(2);
    else if (nav === 'step3' && videoUnlocked) setStep(3);
  }

  const activeNav: NavTab = step === 1 ? 'step1' : step === 2 ? 'step2' : 'step3';

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F9FC] text-slate-900">
      <TopBar
        activeNav={activeNav}
        videoUnlocked={videoUnlocked}
        onSelectNav={handleSelectNav}
        onExportClick={() => videoUnlocked && setExportOpen(true)}
      />

      {/* Compact mobile step switcher */}
      <div className="flex items-center justify-around border-b border-slate-200 bg-white px-2 py-2 text-xs font-medium md:hidden">
        <button
          type="button"
          onClick={() => handleSelectNav('step1')}
          className={`px-3 py-1.5 rounded-lg ${step === 1 ? 'bg-sky-50 font-semibold text-sky-700' : 'text-slate-600'}`}
        >
          1. Narasi
        </button>
        <button
          type="button"
          onClick={() => handleSelectNav('step2')}
          className={`px-3 py-1.5 rounded-lg ${step === 2 ? 'bg-sky-50 font-semibold text-sky-700' : 'text-slate-600'}`}
        >
          2. Audio
        </button>
        <button
          type="button"
          disabled={!videoUnlocked}
          onClick={() => handleSelectNav('step3')}
          className={`px-3 py-1.5 rounded-lg ${
            !videoUnlocked
              ? 'text-slate-300'
              : step === 3
                ? 'bg-sky-50 font-semibold text-sky-700'
                : 'text-slate-600'
          }`}
        >
          3. Video
        </button>
        <button
          type="button"
          onClick={() => setLibraryOpen(true)}
          className="px-3 py-1.5 rounded-lg text-slate-600"
        >
          Galeri
        </button>
      </div>

      <main className="flex-1">
        {step === 1 && (
          <Step1Narrative
            title={project.title}
            hookQuestion={project.hookQuestion}
            hookOptions={hookOptions}
            fullNarration={project.fullNarration || ''}
            followCta={project.followCta || ''}
            scienceFactSummary={project.scienceFactSummary}
            language={project.language}
            targetDuration={project.targetDuration || 60}
            isGenerating={isGeneratingNarrative}
            errorMessage={step1Error}
            configuredKeyCount={configuredKeyCount}
            backupNotice={backupNotice}
            onChangeTitle={(v) => setProject((p) => ({ ...p, title: v }))}
            onChangeHook={handleApplyHook}
            onChangeNarration={(v) => setProject((p) => ({ ...p, fullNarration: v }))}
            onChangeLanguage={(lang) => setProject((p) => ({ ...p, language: lang }))}
            onChangeDuration={(sec) => setProject((p) => ({ ...p, targetDuration: sec }))}
            onGenerate={handleGenerateNarrative}
            onNextStep={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <Step2AudioUpload
            title={project.title}
            fullNarration={project.fullNarration || ''}
            uploadedFileName={uploadedFile?.name || project.uploadedAudioName || ''}
            uploadedAudioUrl={uploadedAudioUrl}
            uploadedDuration={uploadedDuration}
            isAligning={isAligning}
            alignStage={alignStage}
            errorMessage={step2Error}
            backupNotice={backupNotice}
            onSelectFile={handleSelectAudioFile}
            onAlignAndBuild={handleAlignAndBuild}
            onBackStep={() => setStep(1)}
          />
        )}

        {step === 3 && (
          <Step3VideoExport
            project={project}
            spans={spans}
            selectedIndex={selectedIndex}
            currentTime={currentTime}
            totalDuration={totalDuration}
            isPlaying={isPlaying}
            showSafeArea={showSafeArea}
            canvasRef={canvasRef}
            backupNotice={backupNotice}
            hasUploadedAudio={hasUploadedAudio}
            regeneratingSceneIdx={regeneratingSceneIdx}
            sceneVisualError={sceneVisualError}
            onTogglePlay={handleTogglePlay}
            onRestart={handleRestart}
            onPrevScene={handlePrevScene}
            onNextScene={handleNextScene}
            onSeek={handleSeek}
            onSelectScene={handleSelectScene}
            onToggleSafeArea={() => setShowSafeArea((v) => !v)}
            onToggleCaptions={() =>
              setProject((p) => ({ ...p, showCaptions: !p.showCaptions }))
            }
            onDownloadStill={handleDownloadStill}
            onVolumeChange={handleVolumeChange}
            onRegenerateVisual={handleRegenerateSceneVisual}
            onUpdateScene={handleUpdateScene}
            onFixEmDashes={handleFixEmDashes}
            onOpenExport={() => setExportOpen(true)}
            onDownloadScriptJson={handleDownloadScriptJson}
            onBackToAudio={() => {
              stopPlayback();
              setStep(2);
            }}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white px-5 py-4 text-center text-xs text-slate-500">
        © 2026 Rizky Fadilah. Hak cipta dilindungi.
      </footer>

      <LibraryModal
        open={libraryOpen}
        projects={projects}
        activeProjectId={project.id}
        onClose={() => setLibraryOpen(false)}
        onOpenProject={handleOpenProject}
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleDeleteProject}
      />

      <ExportModal
        open={exportOpen}
        isExporting={isExporting}
        exportProgress={exportProgress}
        exportStatus={exportStatus}
        exportError={exportError}
        exportedUrl={exportedUrl}
        exportedExt={exportedExt}
        exportFormat={exportFormat}
        totalDuration={totalDuration}
        projectTitle={project.title || 'sticksains-video'}
        voicedCount={hasUploadedAudio ? spans.length : 0}
        totalScenes={spans.length}
        onChangeFormat={setExportFormat}
        onClose={() => setExportOpen(false)}
        onStartExport={handleStartExport}
        onDownloadStill={handleDownloadStill}
        onDownloadScriptJson={handleDownloadScriptJson}
      />
    </div>
  );
}
