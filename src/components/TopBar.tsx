import { Menu, Plus } from 'lucide-react';
import { NavSection } from '../types/trastora';

interface TopBarProps {
  activeSection: NavSection;
  onOpenMobileMenu: () => void;
  onSubmitClick: () => void;
}

const SECTION_META: Record<NavSection, { title: string; parent: string }> = {
  dashboard: { parent: 'Workspace', title: 'Dashboard' },
  submit: { parent: 'Intake', title: 'Submit a Complaint' },
  investigation: { parent: 'Resolution', title: 'Investigation Centre' },
  ledger: { parent: 'Verification', title: 'Evidence Ledger' },
  simulator: { parent: 'Policy Lab', title: 'Fairness Simulator' },
  review: { parent: 'Oversight', title: 'Human Review Centre' },
  history: { parent: 'Records', title: 'Case History' },
};

export function TopBar({ activeSection, onOpenMobileMenu, onSubmitClick }: TopBarProps) {
  const meta = SECTION_META[activeSection];

  return (
    <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-[#FBF7F0]/90 backdrop-blur-md border-b border-[#E5DAC7]">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 rounded-lg text-[#0D3B3E] hover:bg-[#F3ECE0] transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-[#5C7375] whitespace-nowrap">{meta.parent}</span>
          <span className="hidden sm:inline text-[#B9AB95]" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-lg font-semibold text-[#0D3B3E] truncate whitespace-nowrap">
            {meta.title}
          </h1>
          <span className="hidden md:inline text-[#B9AB95] ml-1" aria-hidden="true">
            ·
          </span>
          <span className="hidden md:inline text-xs text-[#4F6D70] whitespace-nowrap">
            Peshawar, Pakistan · Fictional Demo Data
          </span>
        </div>
      </div>

      <div className="flex items-center shrink-0">
        {activeSection !== 'submit' && (
          <button
            type="button"
            onClick={onSubmitClick}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#F0654E] to-[#E2543E] hover:from-[#E55841] hover:to-[#CF4833] text-white text-sm font-medium shadow-[0_4px_12px_rgba(240,101,78,0.28)] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0654E]"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Submit Complaint</span>
          </button>
        )}
      </div>
    </header>
  );
}
