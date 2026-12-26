import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DEFAULT_FAIRNESS_POLICY } from '../../data/demoData';
import { DisputeCase, FairnessPolicy } from '../../types/trastora';
import { formatCurrency, simulatePolicyForCases } from '../../utils/fairness';

interface FairnessSimulatorViewProps {
  cases: DisputeCase[];
  onInspectCase: (caseId: string) => void;
}

export function FairnessSimulatorView({ cases, onInspectCase }: FairnessSimulatorViewProps) {
  const [policy, setPolicy] = useState<FairnessPolicy>({ ...DEFAULT_FAIRNESS_POLICY });
  const [critique, setCritique] = useState('');
  const [loadingCritique, setLoadingCritique] = useState(false);
  const [critiqueError, setCritiqueError] = useState('');

  const baseline = useMemo(
    () => simulatePolicyForCases(cases, DEFAULT_FAIRNESS_POLICY),
    [cases]
  );

  const simulated = useMemo(
    () => simulatePolicyForCases(cases, policy),
    [cases, policy]
  );

  const exposureDelta = Number((simulated.totalExposure - baseline.totalExposure).toFixed(2));
  const changedCount = simulated.results.filter(
    (r, idx) => baseline.results[idx] && baseline.results[idx].outcome !== r.outcome
  ).length;

  const chartData = [
    {
      outcome: 'Full Refund',
      Baseline: baseline.counts['Full Refund'],
      Simulated: simulated.counts['Full Refund'],
    },
    {
      outcome: 'Partial Credit',
      Baseline: baseline.counts['Partial Credit'],
      Simulated: simulated.counts['Partial Credit'],
    },
    {
      outcome: 'Human Review',
      Baseline: baseline.counts['Human Review'],
      Simulated: simulated.counts['Human Review'],
    },
    {
      outcome: 'Merchant Upheld',
      Baseline: baseline.counts['Merchant Upheld'],
      Simulated: simulated.counts['Merchant Upheld'],
    },
  ];

  const handleGetAiCritique = async () => {
    setLoadingCritique(true);
    setCritiqueError('');
    try {
      const response = await fetch('/api/simulate-policy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          policy,
          baselineCounts: baseline.counts,
          simulatedCounts: simulated.counts,
          baselineExposure: baseline.totalExposure,
          simulatedExposure: simulated.totalExposure,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setCritiqueError(data?.error || 'Could not generate policy critique.');
        return;
      }
      setCritique(data.critique);
    } catch {
      setCritiqueError('Network error reaching the TRASTORA policy advisor.');
    } finally {
      setLoadingCritique(false);
    }
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0D3B3E]">
            Test dispute rules before applying them
          </h2>
          <p className="text-sm text-[#5C7375] mt-1">
            Adjust PKR resolution thresholds and see how outcomes, refund exposure, and analyst
            workload shift across all {cases.length} fictional Peshawar demo cases.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setPolicy({ ...DEFAULT_FAIRNESS_POLICY });
            setCritique('');
            setCritiqueError('');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F3ECE0] hover:bg-[#E5DAC7] text-[#0D3B3E] text-xs font-semibold transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Defaults</span>
        </button>
      </div>

      {/* Controls + Chart Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white border border-[#E5DAC7] space-y-5">
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="s-ambig" className="font-semibold text-[#0D3B3E]">
                Ambiguous wording favors customer
              </label>
              <span className="font-mono font-semibold text-[#6D4AFF] tabular-nums">
                {policy.ambiguityFavorsCustomer}%
              </span>
            </div>
            <input
              id="s-ambig"
              type="range"
              min={0}
              max={100}
              value={policy.ambiguityFavorsCustomer}
              onChange={(e) =>
                setPolicy((p) => ({ ...p, ambiguityFavorsCustomer: Number(e.target.value) }))
              }
              className="w-full trastora-slider"
            />
            <p className="text-[11px] text-[#5C7375]">
              Higher weights credit customers when merchant promo exclusions are unclear.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="s-auto" className="font-semibold text-[#0D3B3E]">
                Auto-refund discrepancy limit
              </label>
              <span className="font-mono font-semibold text-[#14B8A6] tabular-nums">
                {formatCurrency(policy.autoRefundThreshold)}
              </span>
            </div>
            <input
              id="s-auto"
              type="range"
              min={1000}
              max={15000}
              step={500}
              value={policy.autoRefundThreshold}
              onChange={(e) =>
                setPolicy((p) => ({ ...p, autoRefundThreshold: Number(e.target.value) }))
              }
              className="w-full trastora-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="s-penalty" className="font-semibold text-[#0D3B3E]">
                Repeat-merchant violation multiplier
              </label>
              <span className="font-mono font-semibold text-[#F0654E] tabular-nums">
                {policy.repeatMerchantPenalty.toFixed(1)}x
              </span>
            </div>
            <input
              id="s-penalty"
              type="range"
              min={1}
              max={2.5}
              step={0.1}
              value={policy.repeatMerchantPenalty}
              onChange={(e) =>
                setPolicy((p) => ({ ...p, repeatMerchantPenalty: Number(e.target.value) }))
              }
              className="w-full trastora-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="s-grace" className="font-semibold text-[#0D3B3E]">
                Promo expiry grace window
              </label>
              <span className="font-mono font-semibold text-[#0D3B3E] tabular-nums">
                {policy.promoExpiryGraceHours} hrs
              </span>
            </div>
            <input
              id="s-grace"
              type="range"
              min={0}
              max={72}
              step={4}
              value={policy.promoExpiryGraceHours}
              onChange={(e) =>
                setPolicy((p) => ({ ...p, promoExpiryGraceHours: Number(e.target.value) }))
              }
              className="w-full trastora-slider"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <label htmlFor="s-review" className="font-semibold text-[#0D3B3E]">
                Mandatory human review gate
              </label>
              <span className="font-mono font-semibold text-[#0D3B3E] tabular-nums">
                {formatCurrency(policy.humanReviewThreshold)}
              </span>
            </div>
            <input
              id="s-review"
              type="range"
              min={5000}
              max={40000}
              step={1000}
              value={policy.humanReviewThreshold}
              onChange={(e) =>
                setPolicy((p) => ({ ...p, humanReviewThreshold: Number(e.target.value) }))
              }
              className="w-full trastora-slider"
            />
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Compact KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#F3F0FF] to-[#FFFFFF] border border-[#DDD5FA]">
              <div className="text-xs text-[#5A4C94]">Estimated payout</div>
              <div className="font-display text-2xl font-bold text-[#3E279F] tabular-nums mt-1">
                {formatCurrency(simulated.totalExposure)}
              </div>
              <div className="text-[11px] text-[#5C7375] tabular-nums mt-0.5">
                {exposureDelta === 0
                  ? 'No change vs baseline'
                  : `${exposureDelta > 0 ? '+' : ''}${formatCurrency(exposureDelta)} vs baseline`}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#E6FAF7] to-[#FFFFFF] border border-[#C9EAE5]">
              <div className="text-xs text-[#2D615C]">Cases shifted</div>
              <div className="font-display text-2xl font-bold text-[#0B6F6B] tabular-nums mt-1">
                {changedCount}
              </div>
              <div className="text-[11px] text-[#4B706C] mt-0.5">
                Out of {cases.length} total cases
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#FFF2EF] to-[#FFFFFF] border border-[#F6D3CB]">
              <div className="text-xs text-[#8A4133]">Review queue load</div>
              <div className="font-display text-2xl font-bold text-[#C8432E] tabular-nums mt-1">
                {simulated.counts['Human Review']}
              </div>
              <div className="text-[11px] text-[#9A584B] tabular-nums mt-0.5">
                Baseline: {baseline.counts['Human Review']} cases
              </div>
            </div>
          </div>

          <div className="flex-1 p-6 rounded-2xl bg-white border border-[#E5DAC7] flex flex-col">
            <h3 className="font-display text-base font-semibold text-[#0D3B3E] mb-4">
              Baseline vs simulated outcomes
            </h3>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE6D8" vertical={false} />
                  <XAxis
                    dataKey="outcome"
                    tick={{ fill: '#4B6668', fontSize: 12 }}
                    axisLine={{ stroke: '#E5DAC7' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#5C7375', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FBF7F0',
                      borderColor: '#E5DAC7',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Baseline" fill="#14B8A6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Simulated" fill="#6D4AFF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* AI Policy Advisor Strip */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#0D3B3E] via-[#124A4F] to-[#3B2A85] text-[#FBF7F0] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="text-xs font-medium text-[#7FE8DC]">AI Policy Balance Check</div>
          {critique ? (
            <p className="text-sm text-[#EDF5F5] leading-relaxed">{critique}</p>
          ) : (
            <p className="text-sm text-[#CDE0E1]">
              Ask TRASTORA to evaluate trade-offs between customer trust, merchant fairness, and
              human analyst load for your current slider settings.
            </p>
          )}
          {critiqueError && (
            <div className="flex items-center gap-2 text-xs text-[#FFB5A8] pt-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{critiqueError}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleGetAiCritique}
          disabled={loadingCritique}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#20C9B8] hover:bg-[#19B2A2] disabled:opacity-60 text-[#082629] text-sm font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          {loadingCritique ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          <span>{loadingCritique ? 'Evaluating…' : 'Critique Policy'}</span>
        </button>
      </div>

      {/* Case-by-case impact table */}
      <div className="rounded-2xl bg-white border border-[#E5DAC7] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFE6D8]">
          <h3 className="font-display text-base font-semibold text-[#0D3B3E]">
            Case-by-case impact
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F9F4EC] text-[12px] font-medium text-[#5C7375]">
                <th className="py-3 px-6 whitespace-nowrap">Case</th>
                <th className="py-3 px-4 whitespace-nowrap">Weight</th>
                <th className="py-3 px-4 whitespace-nowrap">Outcome Shift</th>
                <th className="py-3 px-4 whitespace-nowrap">Policy Reason</th>
                <th className="py-3 px-6 text-right whitespace-nowrap">Est. Payout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8DA] text-xs">
              {simulated.results.map((r, i) => {
                const baseOutcome = baseline.results[i]?.outcome;
                const changed = baseOutcome !== r.outcome;
                return (
                  <tr
                    key={r.caseId}
                    onClick={() => onInspectCase(r.caseId)}
                    className={`cursor-pointer transition-colors ${
                      changed ? 'bg-[#F3F0FF]/55 hover:bg-[#F3F0FF]' : 'hover:bg-[#FBF7F0]'
                    }`}
                  >
                    <td className="py-3 px-6">
                      <span className="font-mono text-[#6D4AFF] font-semibold">{r.caseId}</span>
                      <div className="text-[#112A2C] font-medium line-clamp-1 max-w-[240px]">
                        {r.title}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[#0D3B3E]">
                      {r.adjustedWeight}%
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {changed ? (
                        <span className="font-semibold text-[#5535D9]">
                          {baseOutcome} → {r.outcome}
                        </span>
                      ) : (
                        <span className="text-[#3A5A5C] font-medium">{r.outcome}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#5C7375] max-w-[280px]">{r.reason}</td>
                    <td className="py-3 px-6 text-right font-mono font-semibold text-[#0D3B3E] tabular-nums whitespace-nowrap">
                      {formatCurrency(r.estimatedPayout)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
