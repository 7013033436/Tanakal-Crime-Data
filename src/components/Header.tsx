import { Plus } from 'lucide-react';

export type ActiveDashboardView = 'register' | 'chargesheet';

interface HeaderProps {
  activeView: ActiveDashboardView;
  onNavigateRegister: () => void;
  onNavigateForm: () => void;
  onNavigateExports: () => void;
  onNavigateChargeSheet: () => void;
  onNewCaseClick: () => void;
}

const EMBLEM_SRC = '/src/assets/images/excise_station_emblem_1798697485113.jpg';

export function Header({
  activeView,
  onNavigateRegister,
  onNavigateForm,
  onNavigateExports,
  onNavigateChargeSheet,
  onNewCaseClick,
}: HeaderProps) {
  const linkClass = (isActive: boolean) =>
    `border-b py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      isActive
        ? 'text-[#F8F1DA] border-[#D4AF37]'
        : 'text-slate-200 border-transparent hover:text-[#F8F1DA] hover:border-[#D4AF37]'
    }`;

  return (
    <header className="no-print sticky top-0 z-30 bg-[#0B2545] text-white border-b-2 border-[#D4AF37]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Identity */}
        <button
          type="button"
          onClick={onNavigateRegister}
          className="flex items-center gap-3 text-left shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-sm cursor-pointer"
        >
          <div className="w-9 h-9 rounded-full overflow-hidden border border-[#D4AF37]/60 shrink-0 bg-[#0B2545] flex items-center justify-center">
            <img
              src={EMBLEM_SRC}
              alt="Andhra Pradesh Prohibition and Excise emblem"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
          <span
            className="font-semibold text-[16px] sm:text-[17px] tracking-wide text-white whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            AP Prohibition &amp; Excise
          </span>
        </button>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={onNavigateRegister}
            className={linkClass(activeView === 'register')}
          >
            Records Register
          </button>
          <button
            type="button"
            onClick={onNavigateExports}
            className={linkClass(false)}
          >
            Reports &amp; Export
          </button>
          <button
            type="button"
            onClick={onNavigateForm}
            className={linkClass(false)}
          >
            Case Entry Form
          </button>
          <button
            type="button"
            onClick={onNavigateChargeSheet}
            className={linkClass(activeView === 'chargesheet')}
          >
            Charge Sheet
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewCaseClick}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold bg-[#D4AF37] text-[#0B2545] rounded hover:bg-[#E2BF4E] active:bg-[#B8931F] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Add New Case</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile Switcher */}
      <div className="md:hidden border-t border-white/10 px-4 py-2 flex items-center gap-4 text-xs font-medium overflow-x-auto">
        <button
          type="button"
          onClick={onNavigateRegister}
          className={linkClass(activeView === 'register')}
        >
          Records Register
        </button>
        <button
          type="button"
          onClick={onNavigateForm}
          className={linkClass(false)}
        >
          Case Entry Form
        </button>
        <button
          type="button"
          onClick={onNavigateChargeSheet}
          className={linkClass(activeView === 'chargesheet')}
        >
          Charge Sheet
        </button>
      </div>
    </header>
  );
}
