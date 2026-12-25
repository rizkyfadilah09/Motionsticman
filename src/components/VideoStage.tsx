import type { RefObject } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Volume2,
} from 'lucide-react';
import { VIRTUAL_H, VIRTUAL_W } from '../engine/reelRenderer';

interface VideoStageProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  isPlaying: boolean;
  currentTime: number;
  totalDuration: number;
  showSafeArea: boolean;
  showCaptions: boolean;
  musicVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  activeSceneTitle: string;
  activeSceneIndex: number;
  totalScenes: number;
  hasVoiceForCurrent: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onPrevScene: () => void;
  onNextScene: () => void;
  onSeek: (time: number) => void;
  onToggleSafeArea: () => void;
  onToggleCaptions: () => void;
  onDownloadStill: () => void;
  onVolumeChange: (kind: 'voice' | 'music' | 'sfx', value: number) => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toFixed(1).padStart(4, '0')}`;
}

export function VideoStage({
  canvasRef,
  isPlaying,
  currentTime,
  totalDuration,
  showSafeArea,
  showCaptions,
  musicVolume,
  sfxVolume,
  voiceVolume,
  activeSceneTitle,
  activeSceneIndex,
  totalScenes,
  hasVoiceForCurrent,
  onTogglePlay,
  onRestart,
  onPrevScene,
  onNextScene,
  onSeek,
  onToggleSafeArea,
  onToggleCaptions,
  onDownloadStill,
  onVolumeChange,
}: VideoStageProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      {/* Top quiet info line */}
      <div className="flex w-full max-w-[420px] items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-semibold text-slate-900 tabular-nums shrink-0">
            Adegan {activeSceneIndex + 1}/{totalScenes}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{activeSceneTitle}</span>
        </div>
        <span className="shrink-0 tabular-nums text-slate-500">
          {hasVoiceForCurrent ? 'Audio selaras' : 'Pratinjau musik'}
        </span>
      </div>

      {/* Dominant 9:16 Stage Frame */}
      <div className="relative w-full max-w-[340px] sm:max-w-[360px] lg:max-w-[380px] aspect-[9/16] overflow-hidden rounded-2xl border border-slate-200 bg-sky-100 shadow-lg shadow-slate-900/10">
        <canvas
          ref={canvasRef}
          width={VIRTUAL_W}
          height={VIRTUAL_H}
          onClick={onTogglePlay}
          className="h-full w-full cursor-pointer object-contain"
          aria-label="Pratinjau video stickman 9:16"
        />

        {/* Quick corner utility bar on stage hover/idle */}
        <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSafeArea}
            title="Panduan Area Aman"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border text-xs transition-colors cursor-pointer ${
              showSafeArea
                ? 'border-amber-400 bg-amber-400 text-slate-950'
                : 'border-white/40 bg-slate-900/60 text-white hover:bg-slate-900/80'
            }`}
          >
            <Grid2x2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleCaptions}
            title="Aktifkan/Matikan Takarir"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border text-xs transition-colors cursor-pointer ${
              showCaptions
                ? 'border-sky-300 bg-sky-600/90 text-white'
                : 'border-white/40 bg-slate-900/60 text-white hover:bg-slate-900/80'
            }`}
          >
            <Subtitles className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onDownloadStill}
            title="Simpan Gambar Frame"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/40 bg-slate-900/60 text-white transition-colors hover:bg-slate-900/80 cursor-pointer"
          >
            <Camera className="h-4 w-4" />
          </button>
        </div>

        {/* Center subtle play prompt when paused */}
        {!isPlaying && (
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label="Putar pratinjau"
            className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-white bg-slate-900/65 text-white shadow-xl backdrop-blur-xs transition-transform hover:scale-105 cursor-pointer"
          >
            <Play className="ml-1 h-7 w-7 fill-current" />
          </button>
        )}
      </div>

      {/* Transport Controls & Scrubber */}
      <div className="w-full max-w-[420px] rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="mb-2.5 flex items-center gap-3">
          <span className="w-10 text-xs font-medium text-slate-600 tabular-nums">
            {formatClock(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(1, totalDuration)}
            step={0.05}
            value={Math.min(currentTime, totalDuration)}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="Posisi waktu video"
            className="studio-slider flex-1"
          />
          <span className="w-10 text-right text-xs font-medium text-slate-500 tabular-nums">
            {formatClock(totalDuration)}
          </span>
        </div>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={onRestart}
            title="Ulang dari awal"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onPrevScene}
            title="Adegan sebelumnya"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex h-10 min-w-[120px] items-center justify-center gap-2 rounded-lg bg-sky-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 cursor-pointer"
          >
            {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
            <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
          </button>
          <button
            type="button"
            onClick={onNextScene}
            title="Adegan berikutnya"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Compact Mixer Strip */}
        <div className="mt-3.5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-3">
          <label className="flex flex-col gap-1">
            <span className="flex items-center justify-between text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Volume2 className="h-3 w-3 text-sky-600" />
                Suara
              </span>
              <span className="tabular-nums">{Math.round(voiceVolume * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={voiceVolume}
              onChange={(e) => onVolumeChange('voice', Number(e.target.value))}
              className="studio-slider w-full"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="flex items-center justify-between text-[11px] font-medium text-slate-600">
              <span>Musik</span>
              <span className="tabular-nums">{Math.round(musicVolume * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={0.6}
              step={0.02}
              value={musicVolume}
              onChange={(e) => onVolumeChange('music', Number(e.target.value))}
              className="studio-slider w-full"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="flex items-center justify-between text-[11px] font-medium text-slate-600">
              <span>Efek</span>
              <span className="tabular-nums">{Math.round(sfxVolume * 100)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={sfxVolume}
              onChange={(e) => onVolumeChange('sfx', Number(e.target.value))}
              className="studio-slider w-full"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
