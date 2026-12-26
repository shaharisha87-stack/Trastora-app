import {
  Archive,
  FilePlus2,
  Fingerprint,
  LayoutDashboard,
  Scale,
  SearchCode,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { NavSection, ReviewerProfile } from '../types/trastora';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  reviewQueueCount: number;
  investigationCount: number;
  evidenceCount: number;
  activeReviewer: ReviewerProfile;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'submit', label: 'Submit a Complaint', icon: FilePlus2 },
  { id: 'investigation', label: 'Investigation Centre', icon: SearchCode },
  { id: 'ledger', label: 'Evidence Ledger', icon: Fingerprint },
  { id: 'simulator', label: 'Fairness Simulator', icon: SlidersHorizontal },
  { id: 'review', label: 'Human Review Centre', icon: Scale },
  { id: 'history', label: 'Case History', icon: Archive },
];

export function TrastoraLogo() {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#20C9B8] via-[#14B8A6] to-[#6D4AFF] flex items-center justify-center shrink-0 shadow-[0_6px_16px_rgba(32,201,184,0.28)]">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-white"
        >
          <path
            d="M12 2.75L4.5 6.1V11.6C4.5 16.3 7.7 20.4 12 21.6C16.3 20.4 19.5 16.3 19.5 11.6V6.1L12 2.75Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M8.8 12.1L11.1 14.4L15.4 9.7"
            stroke="#FBF7F0"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="min-w-0">
        <div className="font-display text-lg font-bold tracking-tight text-[#FBF7F0] leading-none">
          TRASTORA
        </div>
        <div className="text-[11px] text-[#B7D7D8] mt-1 leading-none">
          Trust deserves proof.
        </div>
      </div>
    </div>
  );
}

export function Sidebar({
  activeSection,
  onSelect,
  reviewQueueCount,
  investigationCount,
  evidenceCount,
  activeReviewer,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const getCount = (id: NavSection): number | null => {
    if (id === 'investigation') return investigationCount;
    if (id === 'review') return reviewQueueCount;
    if (id === 'ledger') return evidenceCount;
    return null;
  };

  const handleNav = (id: NavSection) => {
    onSelect(id);
    onCloseMobile();
  };

  const content = (
    <aside className="flex flex-col h-full w-[264px] bg-gradient-to-b from-[#0D3B3E] via-[#0B3235] to-[#082629] text-[#FBF7F0] border-r border-[#1A5155]">
      <div className="flex items-center justify-between px-5 pt-6 pb-6">
        <TrastoraLogo />
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-[#CBE2E3] hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 pb-2">
        <div className="h-px bg-white/10" />
      </div>

      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          const count = getCount(item.id);

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`group w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#20C9B8] ${
                active
                  ? 'bg-gradient-to-r from-[#20C9B8]/22 to-[#6D4AFF]/18 text-[#FFFFFF]'
                  : 'text-[#C8DFE0] hover:bg-white/[0.07] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                    active ? 'text-[#20C9B8]' : 'text-[#89B3B6] group-hover:text-[#D9F0EE]'
                  }`}
                />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {count !== null && (
                <span
                  className={`text-xs font-mono tabular-nums shrink-0 ${
                    active
                      ? 'text-[#20C9B8] font-semibold'
                      : item.id === 'review' && count > 0
                        ? 'text-[#FF9B89]'
                        : 'text-[#8EB4B6]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 mt-auto">
        <div className="h-px bg-white/10 mb-4" />
        <button
          type="button"
          onClick={() => handleNav('review')}
          className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] transition-colors text-left cursor-pointer"
        >
          <img
            src={activeReviewer.avatarUrl}
            alt={activeReviewer.name}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover object-top shrink-0 border border-[#20C9B8]/40"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-[#FBF7F0] truncate">
              {activeReviewer.name}
            </div>
            <div className="text-[11px] text-[#9BC1C3] truncate">{activeReviewer.role}</div>
          </div>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block fixed inset-y-0 left-0 z-30 w-[264px]">{content}</div>
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Dismiss menu backdrop"
            className="fixed inset-0 bg-[#092A2D]/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full animate-panel-in">{content}</div>
        </div>
      )}
    </>
  );
}
