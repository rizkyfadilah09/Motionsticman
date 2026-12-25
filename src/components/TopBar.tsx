import { Download } from 'lucide-react';

export type NavTab = 'step1' | 'step2' | 'step3' | 'gallery';

interface TopBarProps {
  activeNav: NavTab;
  videoUnlocked: boolean;
  onSelectNav: (nav: NavTab) => void;
  onExportClick: () => void;
}

export function TopBar({ activeNav, videoUnlocked, onSelectNav, onExportClick }: TopBarProps) {
  const navItems: { id: NavTab; label: string; disabled?: boolean }[] = [
    { id: 'step1', label: '1. Narasi' },
    { id: 'step2', label: '2. Audio' },
    { id: 'step3', label: '3. Video', disabled: !videoUnlocked },
    { id: 'gallery', label: 'Galeri' },
  ];

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-slate-200 bg-white/95 px-5 py-3 backdrop-blur-sm lg:px-8">
      {/* Zone 1: Single-element brand wordmark */}
      <button
        type="button"
        onClick={() => onSelectNav('step1')}
        className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-md"
      >
        StickSains
      </button>

      {/* Zone 2: Clean single-line text navigation links */}
      <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Tahap pembuatan video">
        {navItems.map((item) => {
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              disabled={item.disabled}
              title={item.disabled ? 'Unggah & selaraskan audio di Langkah 2 terlebih dahulu' : undefined}
              onClick={() => onSelectNav(item.id)}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded ${
                item.disabled
                  ? 'text-slate-300 cursor-not-allowed'
                  : isActive
                    ? 'text-sky-700 font-semibold cursor-pointer'
                    : 'hover:text-slate-900 cursor-pointer'
              }`}
            >
              {item.label}
              {isActive && (
                <span className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-sky-600 rounded-full" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action button */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onExportClick}
          disabled={!videoUnlocked}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold shadow-xs transition-colors whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 ${
            videoUnlocked
              ? 'bg-sky-600 text-white hover:bg-sky-700 active:bg-sky-800 cursor-pointer'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>Ekspor Video</span>
        </button>
      </div>
    </header>
  );
}

