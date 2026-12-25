import { useState } from 'react';
import { ArrowRight, Check, Copy, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { TOPIC_SUGGESTIONS_EN, TOPIC_SUGGESTIONS_ID } from '../engine/catalog';

interface Step1NarrativeProps {
  title: string;
  hookQuestion: string;
  hookOptions: string[];
  fullNarration: string;
  followCta: string;
  scienceFactSummary: string;
  language: 'id' | 'en';
  targetDuration: number;
  isGenerating: boolean;
  errorMessage: string;
  configuredKeyCount: number;
  backupNotice: string;
  onChangeTitle: (value: string) => void;
  onChangeHook: (value: string) => void;
  onChangeNarration: (value: string) => void;
  onChangeLanguage: (lang: 'id' | 'en') => void;
  onChangeDuration: (sec: number) => void;
  onGenerate: (topicOverride?: string) => void;
  onNextStep: () => void;
}

export function Step1Narrative({
  title,
  hookQuestion,
  hookOptions,
  fullNarration,
  followCta,
  scienceFactSummary,
  language,
  targetDuration,
  isGenerating,
  errorMessage,
  configuredKeyCount,
  backupNotice,
  onChangeTitle,
  onChangeHook,
  onChangeNarration,
  onChangeLanguage,
  onChangeDuration,
  onGenerate,
  onNextStep,
}: Step1NarrativeProps) {
  const [copied, setCopied] = useState(false);
  const suggestions = language === 'en' ? TOPIC_SUGGESTIONS_EN : TOPIC_SUGGESTIONS_ID;
  const wordCount = fullNarration.trim() ? fullNarration.trim().split(/\s+/).length : 0;
  const estimatedWords = Math.round(targetDuration * (language === 'en' ? 2.45 : 2.15));
  const hasNarration = fullNarration.trim().length > 20;

  async function handleCopy() {
    if (!fullNarration.trim()) return;
    try {
      await navigator.clipboard.writeText(fullNarration.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = fullNarration.trim();
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-5 py-8 lg:px-8">
      {/* Compact Step Header */}
      <div className="flex flex-col gap-1.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
          Langkah 1 dari 3
        </p>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Tulis Judul, Siapkan Narasi
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Masukkan topik sains ramah anak dan pilih durasi 30 sampai 90 detik. Naskah dibuat siap dibacakan di ElevenLabs lengkap dengan hook pembuka dan ajakan follow di akhir.
        </p>
      </div>

      {/* Main Input Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-5">
          <label className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-slate-900">
              Judul atau pertanyaan sains
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => onChangeTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && title.trim() && !isGenerating) {
                  onGenerate();
                }
              }}
              placeholder={
                language === 'en'
                  ? 'Example: Why does ice float on water?'
                  : 'Contoh: Kenapa es batu mengapung di air?'
              }
              className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50/60 px-4 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </label>

          {/* Lightweight suggestion links */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
            <span className="font-medium text-slate-500">Ide cepat:</span>
            {suggestions.slice(0, 5).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onChangeTitle(item)}
                className="text-sky-700 underline-offset-2 hover:underline cursor-pointer"
              >
                {item}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2">
            {/* Target duration slider */}
            <label className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-900">Target durasi video</span>
                <span className="font-semibold text-sky-700 tabular-nums">
                  {targetDuration} detik (~{estimatedWords} kata)
                </span>
              </div>
              <input
                type="range"
                min={30}
                max={90}
                step={5}
                value={targetDuration}
                onChange={(e) => onChangeDuration(Number(e.target.value))}
                className="studio-slider mt-1 w-full"
              />
              <div className="flex justify-between text-[11px] text-slate-500 tabular-nums">
                <span>30 dtk</span>
                <span>60 dtk</span>
                <span>90 dtk</span>
              </div>
            </label>

            {/* Language toggle */}
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-slate-900">Bahasa narasi</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeLanguage('id')}
                  className={`h-10 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    language === 'id'
                      ? 'border-sky-600 bg-sky-50 text-sky-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Bahasa Indonesia
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLanguage('en')}
                  className={`h-10 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    language === 'en'
                      ? 'border-sky-600 bg-sky-50 text-sky-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  English
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-slate-500 tabular-nums">
              {configuredKeyCount > 1
                ? `Kunci API Secrets aktif: 1 utama + ${configuredKeyCount - 1} cadangan otomatis.`
                : configuredKeyCount === 1
                  ? 'Kunci API utama aktif di Secrets. Tambahkan GEMINI_API_KEY_2 s/d _4 untuk cadangan.'
                  : 'Atur GEMINI_API_KEY di Settings > Secrets untuk mengaktifkan pembuatan narasi.'}
            </p>
            <button
              type="button"
              disabled={!title.trim() || isGenerating}
              onClick={() => onGenerate()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menulis narasi...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>{hasNarration ? 'Buat Ulang Narasi' : 'Buat Narasi'}</span>
                </>
              )}
            </button>
          </div>
        </div>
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

      {/* Output Card — Editable Script ready for ElevenLabs */}
      {hasNarration && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Naskah Siap ElevenLabs
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {wordCount} kata · perkiraan baca {Math.round(wordCount / (language === 'en' ? 2.45 : 2.15))} detik · bisa langsung disunting sebelum disalin
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onGenerate()}
                disabled={isGenerating}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                <span>Variasi lain</span>
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Tersalin!' : 'Salin Narasi'}</span>
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-slate-700">
                  Hook pembuka (otomatis dibuat & dipasang di awal narasi)
                </span>
                <input
                  type="text"
                  value={hookQuestion}
                  onChange={(e) => onChangeHook(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </label>

              {hookOptions.length > 1 && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500">
                    Pilihan hook otomatis (klik untuk ganti kalimat pembuka):
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {hookOptions.map((opt) => {
                      const active = opt.trim().toLowerCase() === hookQuestion.trim().toLowerCase();
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => onChangeHook(opt)}
                          className={`rounded-lg border px-3 py-2 text-left text-xs leading-snug transition-colors cursor-pointer ${
                            active
                              ? 'border-sky-500 bg-sky-50 font-semibold text-sky-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50/40'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Narasi lengkap (termasuk ajakan follow di akhir)
              </span>
              <textarea
                rows={8}
                value={fullNarration}
                onChange={(e) => onChangeNarration(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-sm leading-relaxed text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </label>

            {(scienceFactSummary || followCta) && (
              <div className="grid grid-cols-1 gap-3 text-xs text-slate-600 sm:grid-cols-2">
                {scienceFactSummary && (
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="font-semibold text-slate-800">Inti fakta sains</p>
                    <p className="mt-1 leading-relaxed">{scienceFactSummary}</p>
                  </div>
                )}
                {followCta && (
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="font-semibold text-slate-800">Ajakan follow penutup</p>
                    <p className="mt-1 leading-relaxed">{followCta}</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col items-stretch justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
              <p className="text-xs text-slate-500">
                Buat suara dari naskah ini di ElevenLabs, lalu unggah file audionya di langkah berikutnya.
              </p>
              <button
                type="button"
                onClick={onNextStep}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-600 px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-sky-700 cursor-pointer"
              >
                <span>Lanjut ke Unggah Audio</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
