import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { runReelQa } from '../engine/qaChecker';
import type { ReelProject } from '../types/reel';

interface QaPanelProps {
  project: ReelProject;
  onJumpToScene: (sceneIndex: number) => void;
  onFixEmDashes: () => void;
}

export function QaPanel({ project, onJumpToScene, onFixEmDashes }: QaPanelProps) {
  const issues = runReelQa(project);
  const fails = issues.filter((i) => i.level === 'fail').length;
  const warns = issues.filter((i) => i.level === 'warn').length;
  const passes = issues.filter((i) => i.level === 'pass').length;
  const hasEmDash = issues.some((i) => i.id === 'em_dash' && i.level !== 'pass');

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-display text-lg font-bold text-slate-900">
          Pemeriksaan Kualitas Reel
        </h2>
        <p className="mt-1 text-xs text-slate-600 tabular-nums">
          {passes} lolos · {warns} catatan · {fails} perlu diperbaiki
        </p>
      </div>

      {hasEmDash && (
        <button
          type="button"
          onClick={onFixEmDashes}
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer text-left"
        >
          Rapikan semua tanda pisah panjang secara otomatis
        </button>
      )}

      <div className="flex flex-col gap-2">
        {issues.map((item) => {
          const Icon =
            item.level === 'pass'
              ? CheckCircle2
              : item.level === 'fail'
                ? XCircle
                : AlertTriangle;
          const colorCls =
            item.level === 'pass'
              ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
              : item.level === 'fail'
                ? 'border-rose-200 bg-rose-50/60 text-rose-900'
                : 'border-amber-200 bg-amber-50/60 text-amber-900';
          const iconCls =
            item.level === 'pass'
              ? 'text-emerald-600'
              : item.level === 'fail'
                ? 'text-rose-600'
                : 'text-amber-600';
          const labelText =
            item.level === 'pass' ? 'Lolos' : item.level === 'fail' ? 'Gagal' : 'Catatan';

          return (
            <div
              key={item.id}
              className={`flex items-start gap-2.5 rounded-xl border p-3 ${colorCls}`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconCls}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{item.rule}</span>
                  <span className="text-[11px] font-medium shrink-0">{labelText}</span>
                </div>
                <p className="mt-0.5 text-xs opacity-90">{item.detail}</p>
                {typeof item.sceneIndex === 'number' && (
                  <button
                    type="button"
                    onClick={() => onJumpToScene(item.sceneIndex!)}
                    className="mt-1.5 text-xs font-semibold underline underline-offset-2 cursor-pointer"
                  >
                    Buka Adegan {item.sceneIndex + 1}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
