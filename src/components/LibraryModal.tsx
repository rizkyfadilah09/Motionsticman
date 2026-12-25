import { Copy, Trash2, X } from 'lucide-react';
import { computeTimelineSpans } from '../engine/captionEngine';
import { ENV_CATALOG } from '../engine/catalog';
import type { ReelProject } from '../types/reel';

interface LibraryModalProps {
  open: boolean;
  projects: ReelProject[];
  activeProjectId: string;
  onClose: () => void;
  onOpenProject: (project: ReelProject) => void;
  onDuplicateProject: (project: ReelProject) => void;
  onDeleteProject: (projectId: string) => void;
}

export function LibraryModal({
  open,
  projects,
  activeProjectId,
  onClose,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
}: LibraryModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Galeri proyek video"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">Galeri Video StickSains</h2>
            <p className="text-xs text-slate-500">Pilih proyek tersimpan atau templat cerita sains ramah anak.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="studio-scroll grid max-h-[65vh] grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {projects.map((proj) => {
            const { totalDuration } = computeTimelineSpans(proj.scenes);
            const isActive = proj.id === activeProjectId;
            const firstEnv = ENV_CATALOG.find((e) => e.id === proj.scenes[0]?.env);
            const isStarter = proj.id.startsWith('starter_');

            return (
              <div
                key={proj.id}
                className={`flex flex-col overflow-hidden rounded-xl border transition-all ${
                  isActive ? 'border-sky-600 ring-1 ring-sky-500/30' : 'border-slate-200'
                }`}
              >
                <div
                  className="h-14 w-full"
                  style={{ background: firstEnv?.preview || '#38BDF8' }}
                />
                <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                  <div>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {proj.scenes.length} adegan · {totalDuration.toFixed(0)} detik ·{' '}
                      {proj.language === 'en' ? 'EN' : 'ID'}
                    </p>
                    <h3 className="mt-1 font-display text-sm font-bold text-slate-900 line-clamp-2">
                      {proj.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                      {proj.scienceFactSummary}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenProject(proj);
                        onClose();
                      }}
                      className="flex-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
                    >
                      {isActive ? 'Sedang Dibuka' : 'Buka Proyek'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateProject(proj)}
                      title="Duplikasi"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    {!isStarter && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(proj.id)}
                        title="Hapus proyek"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
