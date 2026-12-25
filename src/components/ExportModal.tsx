import { Camera, Download, FileJson, Film, Loader2, X } from 'lucide-react';

interface ExportModalProps {
  open: boolean;
  isExporting: boolean;
  exportProgress: number; // 0..100
  exportStatus: string;
  exportError: string;
  exportedUrl: string | null;
  exportedExt: string;
  exportFormat: 'auto' | 'webm' | 'mp4';
  totalDuration: number;
  projectTitle: string;
  voicedCount: number;
  totalScenes: number;
  onChangeFormat: (fmt: 'auto' | 'webm' | 'mp4') => void;
  onClose: () => void;
  onStartExport: () => void;
  onDownloadStill: () => void;
  onDownloadScriptJson: () => void;
}

export function ExportModal({
  open,
  isExporting,
  exportProgress,
  exportStatus,
  exportError,
  exportedUrl,
  exportedExt,
  exportFormat,
  totalDuration,
  projectTitle,
  voicedCount,
  totalScenes,
  onChangeFormat,
  onClose,
  onStartExport,
  onDownloadStill,
  onDownloadScriptJson,
}: ExportModalProps) {
  if (!open) return null;

  const safeFile =
    projectTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'sticksains-video';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ekspor video"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
      onClick={() => !isExporting && onClose()}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Ekspor Video Stickman
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              Format 9:16 vertikal (720×1280) · 30 fps · {totalDuration.toFixed(1)} detik ·{' '}
              {voicedCount >= totalScenes && totalScenes > 0
                ? 'Audio narasi selaras'
                : 'Mode pratinjau musik & efek'}
            </p>
          </div>
          {!isExporting && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-3">
          {!isExporting && !exportedUrl && (
            <>
              <label className="flex flex-col gap-1 text-xs font-medium text-slate-700">
                <span>Format file video</span>
                <select
                  value={exportFormat}
                  onChange={(e) =>
                    onChangeFormat(e.target.value as 'auto' | 'webm' | 'mp4')
                  }
                  className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
                >
                  <option value="auto">Otomatis (Utamakan MP4 kompatibel HP)</option>
                  <option value="mp4">MP4 (H.264 + AAC untuk Galeri/WhatsApp/TikTok)</option>
                  <option value="webm">WebM (Paling stabil di Chrome & CapCut/VLC)</option>
                </select>
              </label>
              <button
                type="button"
                onClick={onStartExport}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 text-sm font-semibold text-white hover:bg-sky-700 cursor-pointer"
              >
                <Film className="h-4 w-4" />
                <span>Rekam & Buat File Video</span>
              </button>
            </>
          )}

          {isExporting && (
            <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-sky-900">
                <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
                <span>{exportStatus || 'Sedang merender video...'}</span>
              </div>
              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-sky-200">
                <div
                  className="h-full bg-sky-600 transition-all duration-150"
                  style={{ width: `${Math.min(100, Math.max(0, exportProgress))}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-sky-800 tabular-nums">
                {Math.round(exportProgress)}% selesai. Mohon jangan menutup tab ini selama proses perekaman.
              </p>
            </div>
          )}

          {exportedUrl && !isExporting && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-sm font-semibold text-emerald-900">
                Video selesai direkam! Coba putar di bawah sebelum mengunduh:
              </p>
              <div className="mt-3 flex justify-center">
                <video
                  controls
                  playsInline
                  src={exportedUrl}
                  className="max-h-60 rounded-lg border border-emerald-200 bg-slate-900"
                />
              </div>
              <a
                href={exportedUrl}
                download={`${safeFile}.${exportedExt}`}
                className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <Download className="h-4 w-4" />
                <span>Unduh Video (.{exportedExt})</span>
              </a>
              <p className="mt-2 text-[11px] leading-snug text-emerald-900/80">
                Tips: jika file .{exportedExt} gagal diputar di galeri bawaan HP, coba rekam ulang dengan pilihan format WebM atau putar memakai VLC / CapCut.
              </p>
              <button
                type="button"
                onClick={onStartExport}
                className="mt-2 w-full text-center text-xs font-semibold text-emerald-800 underline underline-offset-2 cursor-pointer"
              >
                Rekam ulang video
              </button>
            </div>
          )}

          {exportError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              {exportError}
            </div>
          )}

          <div className="mt-2 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onDownloadStill}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Simpan Frame PNG</span>
            </button>
            <button
              type="button"
              onClick={onDownloadScriptJson}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <FileJson className="h-3.5 w-3.5" />
              <span>Unduh Naskah JSON</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
