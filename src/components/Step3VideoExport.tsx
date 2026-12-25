import { useState, type RefObject } from 'react';
import {
  ArrowLeft,
  Download,
  FileJson,
  Loader2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  CAMERA_CATALOG,
  DIAGRAM_CATALOG,
  ENV_CATALOG,
  INTERACTION_CATALOG,
} from '../engine/catalog';
import { sanitizeCartoonSvg } from '../engine/illustrationRenderer';
import type { ReelProject, ReelScene, TimedSceneSpan } from '../types/reel';
import { QaPanel } from './QaPanel';
import { VideoStage } from './VideoStage';

interface Step3VideoExportProps {
  project: ReelProject;
  spans: TimedSceneSpan[];
  selectedIndex: number;
  currentTime: number;
  totalDuration: number;
  isPlaying: boolean;
  showSafeArea: boolean;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  backupNotice: string;
  hasUploadedAudio: boolean;
  regeneratingSceneIdx: number | null;
  sceneVisualError: string;
  onTogglePlay: () => void;
  onRestart: () => void;
  onPrevScene: () => void;
  onNextScene: () => void;
  onSeek: (time: number) => void;
  onSelectScene: (index: number, seekTime: number) => void;
  onToggleSafeArea: () => void;
  onToggleCaptions: () => void;
  onDownloadStill: () => void;
  onVolumeChange: (kind: 'voice' | 'music' | 'sfx', value: number) => void;
  onRegenerateVisual: (index: number, customSubject?: string) => void;
  onUpdateScene: (index: number, patch: Partial<ReelScene>) => void;
  onFixEmDashes: () => void;
  onOpenExport: () => void;
  onDownloadScriptJson: () => void;
  onBackToAudio: () => void;
}

export function Step3VideoExport({
  project,
  spans,
  selectedIndex,
  currentTime,
  totalDuration,
  isPlaying,
  showSafeArea,
  canvasRef,
  backupNotice,
  hasUploadedAudio,
  regeneratingSceneIdx,
  sceneVisualError,
  onTogglePlay,
  onRestart,
  onPrevScene,
  onNextScene,
  onSeek,
  onSelectScene,
  onToggleSafeArea,
  onToggleCaptions,
  onDownloadStill,
  onVolumeChange,
  onRegenerateVisual,
  onUpdateScene,
  onFixEmDashes,
  onOpenExport,
  onDownloadScriptJson,
  onBackToAudio,
}: Step3VideoExportProps) {
  const [rightTab, setRightTab] = useState<'scenes' | 'qa'>('scenes');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [customPrompts, setCustomPrompts] = useState<Record<number, string>>({});
  const activeSpan = spans[selectedIndex] ?? spans[0];

  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-5 px-5 py-6 lg:px-8">
      {/* Compact Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToAudio}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Audio</span>
            </button>
            <span className="text-slate-300">/</span>
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
              Langkah 3 dari 3
            </p>
          </div>
          <h1 className="mt-1 truncate font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {project.title}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {spans.length} adegan · {totalDuration.toFixed(1)} detik ·{' '}
            {hasUploadedAudio && project.uploadedAudioName
              ? `Audio selaras: ${project.uploadedAudioName}`
              : 'Mode demo galeri (pratinjau musik & efek)'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDownloadScriptJson}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <FileJson className="h-4 w-4" />
            <span className="hidden sm:inline">Naskah JSON</span>
          </button>
          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white shadow-xs hover:bg-sky-700 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Ekspor Video</span>
          </button>
        </div>
      </div>

      {backupNotice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          {backupNotice}
        </div>
      )}

      {sceneVisualError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
          {sceneVisualError}
        </div>
      )}

      {/* Focused 2-Column Stage + Compact Scene List */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(360px,440px)_1fr]">
        {/* Dominant 9:16 Stage */}
        <div className="lg:sticky lg:top-20">
          <VideoStage
            canvasRef={canvasRef}
            isPlaying={isPlaying}
            currentTime={currentTime}
            totalDuration={totalDuration}
            showSafeArea={showSafeArea}
            showCaptions={project.showCaptions}
            musicVolume={project.musicVolume}
            sfxVolume={project.sfxVolume}
            voiceVolume={project.voiceVolume}
            activeSceneTitle={activeSpan?.scene.title || ''}
            activeSceneIndex={selectedIndex}
            totalScenes={spans.length}
            hasVoiceForCurrent={hasUploadedAudio || Boolean(activeSpan?.scene.audioBase64)}
            onTogglePlay={onTogglePlay}
            onRestart={onRestart}
            onPrevScene={onPrevScene}
            onNextScene={onNextScene}
            onSeek={onSeek}
            onToggleSafeArea={onToggleSafeArea}
            onToggleCaptions={onToggleCaptions}
            onDownloadStill={onDownloadStill}
            onVolumeChange={onVolumeChange}
          />
        </div>

        {/* Right Side: Clean Scene List + Bespoke Illustration Controls & QA */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-5 text-sm font-medium">
              <button
                type="button"
                onClick={() => setRightTab('scenes')}
                className={`relative py-1 cursor-pointer transition-colors ${
                  rightTab === 'scenes'
                    ? 'font-semibold text-sky-700'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Adegan & Ilustrasi ({spans.length})
                {rightTab === 'scenes' && (
                  <span className="absolute inset-x-0 -bottom-[13px] h-[2px] rounded-full bg-sky-600" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setRightTab('qa')}
                className={`relative py-1 cursor-pointer transition-colors ${
                  rightTab === 'qa'
                    ? 'font-semibold text-sky-700'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Cek Kualitas
                {rightTab === 'qa' && (
                  <span className="absolute inset-x-0 -bottom-[13px] h-[2px] rounded-full bg-sky-600" />
                )}
              </button>
            </div>
            <span className="hidden text-xs text-slate-500 sm:inline">
              Tiap adegan digambar khusus sesuai topik
            </span>
          </div>

          {rightTab === 'qa' ? (
            <div className="p-5">
              <QaPanel
                project={project}
                onJumpToScene={(idx) => {
                  const target = spans[idx];
                  if (target) onSelectScene(idx, target.start);
                  setRightTab('scenes');
                }}
                onFixEmDashes={onFixEmDashes}
              />
            </div>
          ) : (
            <div className="studio-scroll flex max-h-[70vh] flex-col divide-y divide-slate-100 overflow-y-auto">
              {spans.map((span) => {
                const { scene, index, start, end } = span;
                const isSelected = index === selectedIndex;
                const isEditing = editingIndex === index;
                const isRegenerating = regeneratingSceneIdx === index;
                const envMeta = ENV_CATALOG.find((e) => e.id === scene.env);
                const diagramMeta = DIAGRAM_CATALOG.find((d) => d.id === (scene.diagram || 'none'));
                const safeSvg = sanitizeCartoonSvg(scene.illustrationSvg);
                const thumbDataUrl = safeSvg
                  ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(safeSvg)}`
                  : null;
                const draftPrompt =
                  customPrompts[index] ?? scene.illustrationSubject ?? '';

                return (
                  <div
                    key={scene.id}
                    className={`p-4 transition-colors sm:px-5 ${
                      isSelected ? 'bg-sky-50/60' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Bespoke SVG thumbnail preview on its environment sky swatch */}
                      <button
                        type="button"
                        onClick={() => onSelectScene(index, start)}
                        className="relative mt-0.5 flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 cursor-pointer"
                        style={{ background: envMeta?.preview || '#38BDF8' }}
                        title={`Lompat ke adegan ${index + 1}`}
                      >
                        {thumbDataUrl && (
                          <img
                            src={thumbDataUrl}
                            alt={scene.illustrationSubject || scene.title}
                            className="h-10 w-10 object-contain drop-shadow-xs"
                          />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onSelectScene(index, start)}
                          className="w-full text-left cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                            <span className="font-bold text-slate-900 tabular-nums">
                              {index + 1}. {start.toFixed(1)}–{end.toFixed(1)}s
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="font-semibold text-slate-800">{scene.title}</span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                            {scene.narration}
                          </p>
                          <p className="mt-1.5 text-[11px] text-slate-500">
                            {scene.illustrationSubject
                              ? `Gambar: ${scene.illustrationSubject}`
                              : envMeta?.label || scene.env}
                            {diagramMeta && diagramMeta.id !== 'none'
                              ? ` · Diagram: ${diagramMeta.label}`
                              : ''}
                          </p>
                        </button>

                        {/* Compact Inline Edit Drawer with Custom Subject Input */}
                        {isEditing && (
                          <div className="mt-3 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3">
                            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end">
                              <label className="flex flex-1 flex-col gap-1 text-[11px] font-medium text-slate-600">
                                <span>Objek visual yang wajib digambar (mis. macan, uang, pohon, burung)</span>
                                <input
                                  type="text"
                                  value={draftPrompt}
                                  onChange={(e) =>
                                    setCustomPrompts((prev) => ({
                                      ...prev,
                                      [index]: e.target.value,
                                    }))
                                  }
                                  placeholder="Contoh: macan oranye loreng hitam mengaum ceria"
                                  className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
                                />
                              </label>
                              <button
                                type="button"
                                disabled={isRegenerating}
                                onClick={() => onRegenerateVisual(index, draftPrompt)}
                                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3.5 text-xs font-semibold text-white hover:bg-sky-700 disabled:bg-slate-300 cursor-pointer"
                              >
                                {isRegenerating ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Sparkles className="h-3.5 w-3.5" />
                                )}
                                <span>Gambar</span>
                              </button>
                            </div>

                            <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
                              <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-600">
                                <span>Latar dunia</span>
                                <select
                                  value={scene.env}
                                  onChange={(e) =>
                                    onUpdateScene(index, { env: e.target.value as ReelScene['env'] })
                                  }
                                  className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
                                >
                                  {ENV_CATALOG.map((env) => (
                                    <option key={env.id} value={env.id}>
                                      {env.label}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-600">
                                <span>Diagram sains (opsional)</span>
                                <select
                                  value={scene.diagram || 'none'}
                                  onChange={(e) =>
                                    onUpdateScene(index, {
                                      diagram: e.target.value as ReelScene['diagram'],
                                    })
                                  }
                                  className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
                                >
                                  {DIAGRAM_CATALOG.map((diag) => (
                                    <option key={diag.id} value={diag.id}>
                                      {diag.label}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-600">
                                <span>Gerak kamera</span>
                                <select
                                  value={scene.cameraMove}
                                  onChange={(e) =>
                                    onUpdateScene(index, {
                                      cameraMove: e.target.value as ReelScene['cameraMove'],
                                    })
                                  }
                                  className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
                                >
                                  {CAMERA_CATALOG.map((cam) => (
                                    <option key={cam.id} value={cam.id}>
                                      {cam.label}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-600">
                                <span>Interaksi 2 karakter</span>
                                <select
                                  value={scene.interaction || 'none'}
                                  onChange={(e) =>
                                    onUpdateScene(index, {
                                      interaction: e.target.value as ReelScene['interaction'],
                                    })
                                  }
                                  className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
                                >
                                  {INTERACTION_CATALOG.map((it) => (
                                    <option key={it.id} value={it.id}>
                                      {it.label}
                                    </option>
                                  ))}
                                </select>
                              </label>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Per-scene quick actions */}
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isRegenerating}
                          onClick={() => onRegenerateVisual(index, draftPrompt || undefined)}
                          title="Buat ulang ilustrasi kartun unik khusus untuk adegan ini"
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
                        >
                          {isRegenerating ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-600" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                          )}
                          <span className="hidden sm:inline">
                            {isRegenerating ? 'Menggambar...' : 'Gambar Ulang'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingIndex(isEditing ? null : index)}
                          title="Tulis objek khusus atau ubah latar adegan"
                          className={`inline-flex h-8 items-center justify-center rounded-lg border px-2 text-[11px] font-semibold transition-colors cursor-pointer ${
                            isEditing
                              ? 'border-sky-600 bg-sky-600 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
