import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { DisputeCase, ReviewerProfile } from '../../types/trastora';
import { formatCurrency, formatDateTime } from '../../utils/fairness';
import { CaseStatusText } from '../StatusText';

interface HumanReviewCentreViewProps {
  cases: DisputeCase[];
  reviewers: ReviewerProfile[];
  activeReviewer: ReviewerProfile;
  onChangeReviewer: (reviewer: ReviewerProfile) => void;
  onSubmitDecision: (
    caseId: string,
    decision: 'Full Refund' | 'Partial Credit' | 'Merchant Upheld',
    amount: number,
    rationale: string
  ) => void;
}

export function HumanReviewCentreView({
  cases,
  reviewers,
  activeReviewer,
  onChangeReviewer,
  onSubmitDecision,
}: HumanReviewCentreViewProps) {
  const [tab, setTab] = useState<'queue' | 'completed'>('queue');
  const queueCases = cases.filter((c) => c.status === 'Needs Human Review');
  const completedCases = cases.filter((c) => Boolean(c.reviewDecision));

  const visibleList = tab === 'queue' ? queueCases : completedCases;
  const [selectedId, setSelectedId] = useState<string>(visibleList[0]?.id || '');
  const [awardAmount, setAwardAmount] = useState<string>('0');
  const [rationale, setRationale] = useState('');
  const [feedback, setFeedback] = useState('');

  const activeCase = visibleList.find((c) => c.id === selectedId) || visibleList[0] || null;

  useEffect(() => {
    if (activeCase) {
      setSelectedId(activeCase.id);
      setAwardAmount(activeCase.analysis.recommendedAmount.toFixed(2));
      setRationale(activeCase.reviewDecision?.rationale || '');
    }
  }, [activeCase?.id, tab]);

  const handleDecision = (decision: 'Full Refund' | 'Partial Credit' | 'Merchant Upheld') => {
    if (!activeCase) return;
    const numericAmount =
      decision === 'Merchant Upheld'
        ? 0
        : decision === 'Full Refund'
          ? activeCase.disputedAmount
          : Math.max(0, Math.min(activeCase.disputedAmount, Number.parseFloat(awardAmount) || 0));

    const finalNote =
      rationale.trim() ||
      (decision === 'Merchant Upheld'
        ? 'Verified offer disclosures and invoice accuracy favor upholding the merchant charge.'
        : decision === 'Full Refund'
          ? 'Approved full reimbursement following review of verified bill and offer records.'
          : 'Issued balanced partial credit accounting for shared responsibility.');

    onSubmitDecision(activeCase.id, decision, numericAmount, finalNote);
    setFeedback(`${activeCase.id} decided as ${decision} (${formatCurrency(numericAmount)}).`);
    setTimeout(() => setFeedback(''), 3500);
  };

  return (
    <div className="space-y-6 animate-view-in">
      {/* Reviewers Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-[#FFF5F2] via-[#FFFFFF] to-[#F3F0FF] border border-[#EED7D1]">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#0D3B3E]">
            Human judgement for nuanced proof
          </h2>
          <p className="text-xs text-[#5C7375] mt-0.5">
            Every decision updates the case archive and seals a Review Decision into the Evidence
            Ledger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {reviewers.map((rev) => {
            const active = rev.id === activeReviewer.id;
            return (
              <button
                key={rev.id}
                type="button"
                onClick={() => onChangeReviewer(rev)}
                className={`flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0D3B3E] border-[#0D3B3E] text-[#FBF7F0]'
                    : 'bg-white border-[#E5DAC7] text-[#112A2C] hover:border-[#0D3B3E]'
                }`}
              >
                <img
                  src={rev.avatarUrl}
                  alt={rev.name}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover object-top"
                />
                <span className="text-xs font-medium whitespace-nowrap">{rev.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-[#E3F9F6] border border-[#BBE7DF] text-sm font-medium text-[#0B5F5B] flex items-center gap-2 animate-card-in">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Segmented View Switch */}
      <div className="flex items-center gap-1 p-1 bg-[#F3ECE0] rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setTab('queue')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            tab === 'queue'
              ? 'bg-white text-[#C8432E] shadow-sm'
              : 'text-[#5C7375] hover:text-[#0D3B3E]'
          }`}
        >
          Awaiting Review ({queueCases.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('completed')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
            tab === 'completed'
              ? 'bg-white text-[#0D3B3E] shadow-sm'
              : 'text-[#5C7375] hover:text-[#0D3B3E]'
          }`}
        >
          Completed Decisions ({completedCases.length})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E5DAC7] divide-y divide-[#F0E8DA] overflow-hidden">
          {visibleList.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-[#14B8A6] mx-auto" />
              <div className="font-display text-base font-semibold text-[#0D3B3E]">
                Queue is clear
              </div>
              <p className="text-xs text-[#5C7375]">
                No escalated cases currently await manual review.
              </p>
            </div>
          ) : (
            visibleList.map((c) => {
              const selected = activeCase?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full text-left p-5 transition-colors cursor-pointer ${
                    selected ? 'bg-[#FFF5F2]' : 'hover:bg-[#FBF7F0]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-semibold text-[#C8432E]">{c.id}</span>
                    <span className="font-mono text-sm font-semibold text-[#0D3B3E] tabular-nums">
                      {formatCurrency(c.disputedAmount)}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-[#112A2C] mb-1.5">{c.title}</div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5C7375]">
                    <span>
                      {c.customer.name} · {c.merchant.name}
                    </span>
                    <CaseStatusText status={c.status} />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <section className="lg:col-span-7">
          {activeCase ? (
            <div className="p-6 sm:p-8 rounded-2xl bg-white border border-[#E5DAC7] space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EFE6D8]">
                <div>
                  <div className="font-mono text-xs font-semibold text-[#6D4AFF]">
                    {activeCase.id} · {activeCase.category}
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#0D3B3E] mt-1">
                    {activeCase.title}
                  </h3>
                  <div className="text-xs text-[#5C7375] mt-1">
                    {activeCase.merchant.location} · Offer {activeCase.offer.promoCode} · Ambiguity:{' '}
                    {activeCase.offer.ambiguityRating}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[#5C7375]">Disputed</div>
                  <div className="font-display text-3xl font-bold text-[#0D3B3E] tabular-nums">
                    {formatCurrency(activeCase.disputedAmount)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#FBF7F0] space-y-1.5">
                  <div className="font-semibold text-[#0D3B3E]">Offer wording in dispute</div>
                  <p className="text-[#445C5E] leading-relaxed">{activeCase.offer.exactTerms}</p>
                </div>
                <div className="p-4 rounded-xl bg-[#F3F0FF] space-y-1.5">
                  <div className="font-semibold text-[#3E279F]">
                    AI recommendation ({activeCase.analysis.customerFairnessWeight}% customer)
                  </div>
                  <p className="text-[#4B3B8B] leading-relaxed">
                    {activeCase.analysis.reasoningNote}
                  </p>
                </div>
              </div>

              {tab === 'queue' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                    <div>
                      <label
                        htmlFor="award-amt"
                        className="block text-xs font-semibold text-[#0D3B3E] mb-1.5"
                      >
                        Partial credit amount (PKR)
                      </label>
                      <input
                        id="award-amt"
                        type="number"
                        min="0"
                        max={activeCase.disputedAmount}
                        step="50"
                        value={awardAmount}
                        onChange={(e) => setAwardAmount(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] font-mono text-sm tabular-nums focus:outline-none focus:border-[#6D4AFF]"
                      />
                    </div>
                    <div className="sm:col-span-2 text-xs text-[#5C7375] pb-2">
                      Reviewer signing: <span className="font-semibold text-[#0D3B3E]">{activeReviewer.name}</span> · Max award{' '}
                      <span className="font-mono tabular-nums">
                        {formatCurrency(activeCase.disputedAmount)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="rationale"
                      className="block text-xs font-semibold text-[#0D3B3E] mb-1.5"
                    >
                      Written rationale (recorded in Evidence Ledger)
                    </label>
                    <textarea
                      id="rationale"
                      rows={3}
                      value={rationale}
                      onChange={(e) => setRationale(e.target.value)}
                      placeholder="Explain why the final outcome is fair based on invoice, transaction, and offer terms..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] text-sm focus:outline-none focus:border-[#6D4AFF]"
                    />
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleDecision('Full Refund')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#14B8A6] hover:bg-[#0FA494] text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve Full Refund</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDecision('Partial Credit')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6D4AFF] hover:bg-[#5B38EB] text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <Scale className="w-4 h-4" />
                      <span>Issue Partial Credit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDecision('Merchant Upheld')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D3B3E] hover:bg-[#135256] text-[#FBF7F0] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Uphold Merchant</span>
                    </button>
                  </div>
                </div>
              ) : (
                activeCase.reviewDecision && (
                  <div className="p-5 rounded-xl bg-[#E3F9F6]/65 border border-[#C3EAE3] space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#0B5F5B]">
                        Final Decision: {activeCase.reviewDecision.decision}
                      </span>
                      <span className="font-mono font-bold text-[#0D3B3E] tabular-nums">
                        {formatCurrency(activeCase.reviewDecision.awardedAmount)}
                      </span>
                    </div>
                    <p className="text-sm text-[#244E4B]">{activeCase.reviewDecision.rationale}</p>
                    <div className="text-xs text-[#3C6C68]">
                      Signed by {activeCase.reviewDecision.reviewerName} ·{' '}
                      {formatDateTime(activeCase.reviewDecision.decidedAt)}
                    </div>
                  </div>
                )
              )}
            </div>
          ) : (
            <div className="p-10 text-center bg-white rounded-2xl border border-[#E5DAC7] text-sm text-[#5C7375]">
              Select a case to review its evidence and issue a decision.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
