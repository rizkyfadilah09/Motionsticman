import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  FileAudio,
  Loader2,
  Sparkles,
  Upload,
} from 'lucide-react';

interface Step2AudioUploadProps {
  title: string;
  fullNarration: string;
  uploadedFileName: string;
  uploadedAudioUrl: string | null;
  uploadedDuration: number;
  isAligning: boolean;
  alignStage: string;
  errorMessage: string;
  backupNotice: string;
  onSelectFile: (file: File) => void;
  onAlignAndBuild: () => void;
  onBackStep: () => void;
}

const ACCEPTED_EXT = '.mp3,.wav,.m4a,.ogg,.webm,audio/*';

export function Step2AudioUpload({
  title,
  fullNarration,
  uploadedFileName,
  uploadedAudioUrl,
  uploadedDuration,
  isAligning,
  alignStage,
  errorMessage,
  backupNotice,
  onSelectFile,
  onAlignAndBuild,
  onBackStep,
}: Step2AudioUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showScript, setShowScript] = useState(false);

  const hasAudio = Boolean(uploadedAudioUrl && uploadedDuration > 0);

  function handleFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg|webm)$/i.test(file.name)) {
      return;
    }
    onSelectFile(file);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-8 lg:px-8">
      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onBackStep}
          className="mb-1 inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Narasi</span>
        </button>
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
          Langkah 2 dari 3 (Wajib)
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Unggah Audio ElevenLabs
        </h1>
        <p className="text-sm text-slate-600">
          Audio akan ditranskrip otomatis oleh AI agar setiap pergantian adegan, diagram sains, dan ekspresi stickman benar-benar selaras dengan kalimat yang diucapkan.
        </p>
      </div>

      {/* Main Upload Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors cursor-pointer ${
            isDragging
              ? 'border-sky-500 bg-sky-50'
              : hasAudio
                ? 'border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50/70'
                : 'border-slate-300 bg-slate-50/70 hover:border-sky-400 hover:bg-sky-50/40'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_EXT}
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <div
            className={`mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${
              hasAudio ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-100 text-sky-700'
            }`}
          >
            {hasAudio ? <FileAudio className="h-6 w-6" /> : <Upload className="h-6 w-6" />}
          </div>
          {hasAudio ? (
            <>
              <p className="text-sm font-semibold text-slate-900">{uploadedFileName}</p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                Durasi terbaca: {uploadedDuration.toFixed(1)} detik · Klik untuk ganti file audio
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-slate-900">
                Tarik & lepaskan file audio ke sini, atau klik untuk memilih
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Mendukung MP3, WAV, M4A, OGG, atau WebM (maksimal 20 MB)
              </p>
            </>
          )}
        </div>

        {/* Native Audio Preview */}
        {hasAudio && uploadedAudioUrl && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <audio controls src={uploadedAudioUrl} className="w-full" />
          </div>
        )}

        {/* Align Trigger */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Langkah 3 (Pratinjau & Ekspor Video) terbuka setelah audio ditranskrip dan diselaraskan.
          </p>
          <button
            type="button"
            disabled={!hasAudio || isAligning}
            onClick={onAlignAndBuild}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
          >
            {isAligning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menyelaraskan...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Selaraskan Audio & Rancang Visual</span>
              </>
            )}
          </button>
        </div>

        {isAligning && (
          <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-4">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-sky-900">
              <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
              <span>{alignStage || 'Mentranskrip audio dan merancang adegan stickman...'}</span>
            </div>
            <p className="mt-1.5 text-xs text-sky-800">
              Proses 2 tahap: AI mendengarkan transkrip verbatim terlebih dahulu, lalu menggambar ilustrasi kartun khusus sesuai objek yang benar-benar dibahas di tiap adegan beserta latar, pose, dan ekspresi stickman.
            </p>
          </div>
        )}
      </section>

      {backupNotice && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          {backupNotice}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {errorMessage}
        </div>
      )}

      {/* Collapsible script reminder */}
      {fullNarration.trim() && (
        <section className="rounded-2xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => setShowScript((prev) => !prev)}
            className="flex w-full items-center justify-between px-5 py-3.5 text-left text-sm font-semibold text-slate-800 cursor-pointer"
          >
            <span>Lihat ulang naskah "{title || 'Topik Sains'}"</span>
            {showScript ? (
              <ChevronUp className="h-4 w-4 text-slate-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-500" />
            )}
          </button>
          {showScript && (
            <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
              {fullNarration}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
