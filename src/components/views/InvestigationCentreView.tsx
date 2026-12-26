import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Fingerprint,
  HelpCircle,
  Loader2,
  ReceiptText,
  Scale,
  Search,
  Sparkles,
  Tag,
  CreditCard,
} from 'lucide-react';
import { DisputeCase, InvestigationAnalysis } from '../../types/trastora';
import { formatCurrency, formatDateTime, formatShortDate } from '../../utils/fairness';
import { CaseStatusText } from '../StatusText';

interface InvestigationCentreViewProps {
  cases: DisputeCase[];
  selectedCaseId: string;
  onSelectCase: (caseId: string) => void;
  onUpdateAnalysis: (caseId: string, analysis: InvestigationAnalysis) => void;
  onEscalateToReview: (caseId: string) => void;
  onApproveQuickRefund: (caseId: string) => void;
  onOpenLedgerForCase: (caseId: string) => void;
}

export function InvestigationCentreView({
  cases,
  selectedCaseId,
  onSelectCase,
  onUpdateAnalysis,
  onEscalateToReview,
  onApproveQuickRefund,
  onOpenLedgerForCase,
}: InvestigationCentreViewProps) {
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'open' | 'review'>('all');
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');

  const filtered = useMemo(() => {
    return cases.filter((c) => {
      if (filterMode === 'open' && c.status.startsWith('Resolved')) return false;
      if (filterMode === 'review' && c.status !== 'Needs Human Review') return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.customer.name.toLowerCase().includes(q) ||
        c.merchant.name.toLowerCase().includes(q)
      );
    });
  }, [cases, query, filterMode]);

  const activeCase =
    cases.find((c) => c.id === selectedCaseId) || filtered[0] || cases[0];

  const handleRunAiInvestigation = async () => {
    if (!activeCase) return;
    setLoadingAi(true);
    setAiError('');
    try {
      const response = await fetch('/api/investigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: activeCase.title,
          category: activeCase.category,
          disputedAmount: activeCase.disputedAmount,
          narrative: activeCase.narrative,
          customer: activeCase.customer,
          merchant: activeCase.merchant,
          bill: activeCase.bill,
          transaction: activeCase.transaction,
          offer: activeCase.offer,
          evidence: activeCase.evidence,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setAiError(data?.error || 'Could not run AI investigation right now.');
        return;
      }
      onUpdateAnalysis(activeCase.id, data as InvestigationAnalysis);
    } catch {
      setAiError('Network error reaching the TRASTORA investigation service.');
    } finally {
      setLoadingAi(false);
    }
  };

  if (!activeCase) {
    return (
      <div className="p-10 text-center bg-white rounded-2xl border border-[#E5DAC7]">
        <p className="text-sm text-[#5C7375]">No dispute cases available to investigate.</p>
      </div>
    );
  }

  const billTxnDiff = Number(
    (activeCase.transaction.amountCharged - activeCase.bill.totalBilled).toFixed(2)
  );
  const isResolved = activeCase.status.startsWith('Resolved');

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start animate-view-in">
      {/* Left Queue Panel */}
      <aside className="xl:col-span-4 rounded-2xl bg-white border border-[#E5DAC7] overflow-hidden xl:sticky xl:top-22">
        <div className="p-4 border-b border-[#EFE6D8] space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#738A8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search case, merchant, customer…"
              aria-label="Search dispute cases"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E5DAC7] text-sm text-[#112A2C] placeholder:text-[#8A9D9E] focus:outline-none focus:border-[#6D4AFF]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F3ECE0] rounded-xl">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'open', label: 'Open' },
                { id: 'review', label: 'Review' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  filterMode === tab.id
                    ? 'bg-white text-[#0D3B3E] shadow-sm'
                    : 'text-[#5C7375] hover:text-[#0D3B3E]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[580px] overflow-y-auto divide-y divide-[#F1E9DC]">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#5C7375]">
              No cases match your current search filter.
            </div>
          ) : (
            filtered.map((c) => {
              const selected = c.id === activeCase.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onSelectCase(c.id);
                    setAiError('');
                  }}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-gradient-to-r from-[#F1EDFF] to-[#F9F7FF]'
                      : 'hover:bg-[#FBF7F0]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-xs font-semibold text-[#6D4AFF]">{c.id}</span>
                    <span className="font-mono text-xs font-semibold text-[#0D3B3E] tabular-nums">
                      {formatCurrency(c.disputedAmount)}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-[#112A2C] line-clamp-1 mb-1">
                    {c.title}
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5C7375]">
                    <span className="truncate">{c.merchant.name}</span>
                    <CaseStatusText status={c.status} />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Investigation Dossier */}
      <section className="xl:col-span-8 space-y-5">
        {/* Case Header Card */}
        <div className="p-6 rounded-2xl bg-white border border-[#E5DAC7] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C7375]">
                <span className="font-mono font-semibold text-[#6D4AFF]">{activeCase.id}</span>
                <span aria-hidden="true">·</span>
                <span>{activeCase.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Opened {formatShortDate(activeCase.openedAt)}</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#0D3B3E] leading-snug">
                {activeCase.title}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
                <CaseStatusText status={activeCase.status} />
                <span className="text-xs text-[#5C7375]">
                  {activeCase.customer.name} ({activeCase.customer.phone} ·{' '}
                  {activeCase.customer.neighborhood}) vs {activeCase.merchant.name} (
                  {activeCase.merchant.location} · {activeCase.merchant.phone})
                </span>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-xs text-[#5C7375]">Disputed amount</div>
              <div className="font-display text-3xl font-bold text-[#0D3B3E] tabular-nums">
                {formatCurrency(activeCase.disputedAmount)}
              </div>
            </div>
          </div>

          <p className="text-sm text-[#355052] leading-relaxed bg-[#FBF7F0] p-4 rounded-xl">
            &ldquo;{activeCase.narrative}&rdquo;
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleRunAiInvestigation}
              disabled={loadingAi}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#6D4AFF] to-[#5535D9] hover:opacity-95 disabled:opacity-60 text-white text-sm font-semibold shadow-[0_6px_16px_rgba(109,74,255,0.25)] transition-all cursor-pointer whitespace-nowrap"
            >
              {loadingAi ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{loadingAi ? 'Investigating…' : 'Run AI Investigation'}</span>
            </button>

            {!isResolved && activeCase.status !== 'Needs Human Review' && (
              <button
                type="button"
                onClick={() => onEscalateToReview(activeCase.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFF0ED] hover:bg-[#FFE3DC] text-[#C8432E] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Scale className="w-4 h-4" />
                <span>Send to Human Review</span>
              </button>
            )}

            {!isResolved && (
              <button
                type="button"
                onClick={() => onApproveQuickRefund(activeCase.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E3F9F6] hover:bg-[#CEF3ED] text-[#0B6F6B] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve Refund</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenLedgerForCase(activeCase.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#0D3B3E] hover:bg-[#F3ECE0] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Fingerprint className="w-4 h-4" />
              <span>Evidence ({activeCase.evidence.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {aiError && (
            <div className="p-3.5 rounded-xl bg-[#FFF0ED] border border-[#F5C7BE] flex items-start gap-2.5 text-sm text-[#A5311E]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{aiError}</span>
            </div>
          )}
        </div>

        {/* AI Verdict & Fairness Weight */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-[#F7F4FF] via-[#FFFFFF] to-[#F0FAF9] border border-[#DDD5FA] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#0D3B3E]">
                Investigation verdict
              </h3>
              <p className="text-xs text-[#5A4C94] mt-0.5">
                {activeCase.analysis.source} · Confidence: {activeCase.analysis.confidenceLabel} ·{' '}
                {formatDateTime(activeCase.analysis.analyzedAt)}
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-[#5C7375]">Recommended</div>
              <div className="font-display text-base font-bold text-[#5535D9] tabular-nums">
                {activeCase.analysis.recommendedOutcome} ·{' '}
                {formatCurrency(activeCase.analysis.recommendedAmount)}
              </div>
            </div>
          </div>

          <p className="text-sm text-[#243D3F] leading-relaxed">{activeCase.analysis.summary}</p>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-[#0D3B3E]">Merchant strength</span>
              <span className="font-mono tabular-nums text-[#5535D9]">
                Proof leaning: {activeCase.analysis.customerFairnessWeight}% customer
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#E5DAC7] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#14B8A6] to-[#6D4AFF] transition-all duration-300"
                style={{ width: `${activeCase.analysis.customerFairnessWeight}%` }}
              />
            </div>
          </div>

          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
            {activeCase.analysis.keyFindings.map((finding, idx) => (
              <li
                key={idx}
                className="text-xs text-[#314C4E] bg-white/80 px-3.5 py-2.5 rounded-xl border border-[#EAE2D3] leading-relaxed"
              >
                {finding}
              </li>
            ))}
          </ul>
        </div>

        {/* 3-Way Proof Comparison: Bill, Transaction, Offer Conditions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          <div className="p-5 rounded-2xl bg-white border border-[#E5DAC7] flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0D3B3E] mb-3">
                <ReceiptText className="w-4 h-4 text-[#14B8A6]" />
                <span>Original Bill</span>
              </div>
              <div className="font-mono text-xs text-[#5C7375] mb-2">
                {activeCase.bill.invoiceNumber}
              </div>
              <ul className="space-y-1.5 text-xs text-[#314C4E]">
                {activeCase.bill.items.map((item, i) => (
                  <li key={i} className="flex justify-between gap-2">
                    <span className="truncate">
                      {item.quantity}x {item.description}
                    </span>
                    <span className="font-mono tabular-nums shrink-0">
                      {formatCurrency(item.quantity * item.unitPrice)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="pt-3 border-t border-[#EFE6D8] flex justify-between text-sm font-semibold text-[#0D3B3E]">
              <span>Billed Total</span>
              <span className="font-mono tabular-nums">
                {formatCurrency(activeCase.bill.totalBilled)}
              </span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E5DAC7] flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0D3B3E] mb-3">
                <CreditCard className="w-4 h-4 text-[#6D4AFF]" />
                <span>Payment Record</span>
              </div>
              <div className="font-mono text-xs text-[#5C7375] mb-2">
                {activeCase.transaction.referenceId}
              </div>
              <div className="space-y-1.5 text-xs text-[#314C4E]">
                <div className="flex justify-between">
                  <span className="text-[#5C7375]">Channel</span>
                  <span className="text-right">{activeCase.transaction.processor}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C7375]">Account / Card</span>
                  <span className="font-mono">•••• {activeCase.transaction.cardLastFour}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C7375]">Status</span>
                  <span className="font-medium">{activeCase.transaction.status}</span>
                </div>
              </div>
            </div>
            <div className="pt-3 border-t border-[#EFE6D8] flex justify-between text-sm font-semibold">
              <span className="text-[#0D3B3E]">Settled</span>
              <span
                className={`font-mono tabular-nums ${
                  billTxnDiff !== 0 ? 'text-[#C8432E]' : 'text-[#0B7A75]'
                }`}
              >
                {formatCurrency(activeCase.transaction.amountCharged)}
              </span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-[#E5DAC7] flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0D3B3E] mb-3">
                <Tag className="w-4 h-4 text-[#F0654E]" />
                <span>Offer Conditions</span>
              </div>
              <div className="font-mono text-xs text-[#6D4AFF] font-semibold mb-1.5">
                Code: {activeCase.offer.promoCode}
              </div>
              <p className="text-xs text-[#314C4E] leading-relaxed">
                {activeCase.offer.exactTerms}
              </p>
            </div>
            <div className="pt-3 border-t border-[#EFE6D8] flex justify-between text-xs text-[#5C7375]">
              <span>Ambiguity</span>
              <span
                className={`font-semibold ${
                  activeCase.offer.ambiguityRating === 'High'
                    ? 'text-[#C8432E]'
                    : activeCase.offer.ambiguityRating === 'Moderate'
                      ? 'text-[#7A5410]'
                      : 'text-[#0B7A75]'
                }`}
              >
                {activeCase.offer.ambiguityRating}
              </span>
            </div>
          </div>
        </div>

        {/* Clause Verification Matrix */}
        <div className="rounded-2xl bg-white border border-[#E5DAC7] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#EFE6D8]">
            <h3 className="font-display text-base font-semibold text-[#0D3B3E]">
              Clause verification matrix
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F9F4EC] text-[#5C7375]">
                  <th className="py-2.5 px-5 font-medium">Clause</th>
                  <th className="py-2.5 px-4 font-medium">Expected</th>
                  <th className="py-2.5 px-4 font-medium">Observed</th>
                  <th className="py-2.5 px-5 font-medium text-right">Finding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E8DA]">
                {activeCase.analysis.clauseChecks.map((check, i) => (
                  <tr key={i} className="hover:bg-[#FBF7F0]/70">
                    <td className="py-3 px-5 font-medium text-[#112A2C]">{check.clause}</td>
                    <td className="py-3 px-4 text-[#4B6668]">{check.expected}</td>
                    <td className="py-3 px-4 text-[#112A2C]">{check.observed}</td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      {check.result === 'Match' && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#0B7A75]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Match
                        </span>
                      )}
                      {check.result === 'Mismatch' && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#C8432E]">
                          <AlertCircle className="w-3.5 h-3.5" /> Mismatch
                        </span>
                      )}
                      {check.result === 'Ambiguous' && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#7A5410]">
                          <HelpCircle className="w-3.5 h-3.5" /> Ambiguous
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
