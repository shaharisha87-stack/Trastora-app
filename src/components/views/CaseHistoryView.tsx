import { useMemo, useState } from 'react';
import { ArrowRight, Download, Search } from 'lucide-react';
import { DisputeCase } from '../../types/trastora';
import {
  downloadCsv,
  formatCurrency,
  formatDateTime,
  formatShortDate,
} from '../../utils/fairness';
import { CaseStatusText } from '../StatusText';

interface CaseHistoryViewProps {
  cases: DisputeCase[];
  onInspectCase: (caseId: string) => void;
}

export function CaseHistoryView({ cases, onInspectCase }: CaseHistoryViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'resolved' | 'open'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [expandedId, setExpandedId] = useState<string | null>(cases[0]?.id || null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = cases.filter((c) => {
      if (statusFilter === 'resolved' && !c.status.startsWith('Resolved')) return false;
      if (statusFilter === 'open' && c.status.startsWith('Resolved')) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.customer.name.toLowerCase().includes(q) ||
        c.merchant.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'amount') return b.disputedAmount - a.disputedAmount;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [cases, search, statusFilter, sortBy]);

  const handleExport = () => {
    downloadCsv(
      'trastora-peshawar-case-history.csv',
      ['Case ID', 'Title', 'Customer', 'Customer Phone', 'Merchant', 'Location', 'Category', 'Status', 'Disputed (PKR)', 'Updated'],
      filtered.map((c) => [
        c.id,
        c.title,
        c.customer.name,
        c.customer.phone,
        c.merchant.name,
        c.merchant.location,
        c.category,
        c.status,
        c.disputedAmount.toFixed(0),
        c.updatedAt,
      ])
    );
  };

  return (
    <div className="space-y-6 animate-view-in">
      {/* Toolbar */}
      <div className="p-4 rounded-2xl bg-white border border-[#E5DAC7] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#738A8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search archive…"
              aria-label="Search case history"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E5DAC7] text-sm focus:outline-none focus:border-[#0D3B3E]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F3ECE0] rounded-xl">
            {(
              [
                { id: 'all', label: 'All Cases' },
                { id: 'open', label: 'Open' },
                { id: 'resolved', label: 'Resolved' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStatusFilter(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  statusFilter === item.id
                    ? 'bg-white text-[#0D3B3E] shadow-sm'
                    : 'text-[#5C7375] hover:text-[#0D3B3E]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            aria-label="Sort cases"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'amount')}
            className="px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E5DAC7] text-xs font-medium text-[#0D3B3E]"
          >
            <option value="date">Sort by latest activity</option>
            <option value="amount">Sort by disputed amount</option>
          </select>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D3B3E] hover:bg-[#114D51] text-[#FBF7F0] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {/* Expandable Archive List */}
      <div className="rounded-2xl bg-white border border-[#E5DAC7] divide-y divide-[#EFE6D8] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-[#5C7375]">
            No cases match your current search.
          </div>
        ) : (
          filtered.map((c) => {
            const expanded = expandedId === c.id;
            return (
              <div key={c.id} className="transition-colors">
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : c.id)}
                  className={`w-full text-left px-6 py-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer transition-colors ${
                    expanded ? 'bg-[#FBF7F0]' : 'hover:bg-[#FDFBF7]'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C7375]">
                      <span className="font-mono font-semibold text-[#6D4AFF]">{c.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{c.customer.name} vs {c.merchant.name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatShortDate(c.updatedAt)}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#112A2C] truncate">{c.title}</div>
                  </div>

                  <div className="flex items-center gap-5 shrink-0">
                    <CaseStatusText status={c.status} />
                    <span className="font-mono text-sm font-semibold text-[#0D3B3E] tabular-nums w-24 text-right">
                      {formatCurrency(c.disputedAmount)}
                    </span>
                  </div>
                </button>

                {expanded && (
                  <div className="px-6 pb-6 pt-2 bg-[#FBF7F0] border-t border-[#EFE6D8] animate-card-in">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-8 space-y-3">
                        <div className="text-xs font-semibold text-[#0D3B3E]">Audit timeline</div>
                        <ol className="space-y-3">
                          {c.timeline.map((ev) => (
                            <li
                              key={ev.id}
                              className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 text-xs"
                            >
                              <span className="font-mono text-[#5C7375] tabular-nums shrink-0 w-36">
                                {formatDateTime(ev.timestamp)}
                              </span>
                              <div className="min-w-0">
                                <span className="font-semibold text-[#112A2C]">{ev.action}</span>
                                <span className="text-[#5C7375]"> · {ev.actor}</span>
                                <p className="text-[#445C5E] mt-0.5">{ev.detail}</p>
                              </div>
                            </li>
                          ))}
                        </ol>
                      </div>

                      <div className="lg:col-span-4 space-y-3 bg-white p-4 rounded-xl border border-[#E5DAC7]">
                        <div className="text-xs font-semibold text-[#0D3B3E]">
                          Summary (Demo Record)
                        </div>
                        <div className="space-y-1.5 text-xs">
                          <div className="flex justify-between gap-2">
                            <span className="text-[#5C7375]">Location</span>
                            <span className="text-right text-[#112A2C]">
                              {c.merchant.location}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-[#5C7375]">Customer Phone</span>
                            <span className="font-mono tabular-nums text-[#112A2C]">
                              {c.customer.phone}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C7375]">Billed</span>
                            <span className="font-mono tabular-nums">
                              {formatCurrency(c.bill.totalBilled)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C7375]">Charged</span>
                            <span className="font-mono tabular-nums">
                              {formatCurrency(c.transaction.amountCharged)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#5C7375]">Evidence items</span>
                            <span className="font-mono tabular-nums">{c.evidence.length}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onInspectCase(c.id)}
                          className="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#F1EDFF] hover:bg-[#E4DCFF] text-[#4C2EC4] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <span>Open in Investigation Centre</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
