import {
  ArrowRight,
  Fingerprint,
  Scale,
  SearchCode,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HERO_VISUAL_URL, MONTHLY_VOLUME_SERIES } from '../../data/demoData';
import { DisputeCase, NavSection } from '../../types/trastora';
import { formatCurrency, formatShortDate } from '../../utils/fairness';
import { CaseStatusText } from '../StatusText';

interface DashboardViewProps {
  cases: DisputeCase[];
  onNavigate: (section: NavSection) => void;
  onInspectCase: (caseId: string) => void;
}

export function DashboardView({ cases, onNavigate, onInspectCase }: DashboardViewProps) {
  const activeInvestigations = cases.filter(
    (c) => c.status === 'In Investigation' || c.status === 'Evidence Pending'
  ).length;
  const pendingHumanReview = cases.filter((c) => c.status === 'Needs Human Review').length;
  const totalEvidence = cases.reduce((sum, c) => sum + c.evidence.length, 0);
  const resolvedCases = cases.filter((c) => c.status.startsWith('Resolved'));
  const totalDisputedActive = cases
    .filter((c) => !c.status.startsWith('Resolved'))
    .reduce((sum, c) => sum + c.disputedAmount, 0);

  const refundCount = cases.filter((c) => c.status === 'Resolved — Refund Approved').length;
  const creditCount = cases.filter((c) => c.status === 'Resolved — Partial Credit').length;
  const upheldCount = cases.filter((c) => c.status === 'Resolved — Merchant Upheld').length;
  const totalForBars = Math.max(1, cases.length);

  const priorityCases = [...cases]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 6);

  return (
    <div className="space-y-6 animate-view-in">
      {/* Editorial Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-2xl overflow-hidden bg-gradient-to-br from-[#0D3B3E] via-[#10494D] to-[#262356] shadow-[0_14px_34px_rgba(13,59,62,0.14)]">
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="text-xs font-medium text-[#7FE8DC] tracking-wide">
              Peshawar, Pakistan · Dispute Desk (Fictional Demo Data)
            </div>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold text-[#FBF7F0] tracking-tight leading-[1.12] max-w-xl"
              style={{ textWrap: 'balance' }}
            >
              Trust deserves proof.
            </h2>
            <p className="text-[15px] text-[#D7E8E8] leading-relaxed max-w-xl">
              Compare local restaurant bills, Easypaisa and JazzCash payments, and offer terms
              across University Road, Saddar, Hayatabad, and Board Bazaar. All records shown are
              fictional PKR demonstration cases.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('investigation')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#20C9B8] hover:bg-[#19B2A2] text-[#082629] text-sm font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF7F0]"
            >
              <SearchCode className="w-4 h-4" />
              <span>Open Investigation Centre</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/18 text-[#FBF7F0] text-sm font-medium transition-all duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#20C9B8]"
            >
              <span>Simulate Policy</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-full bg-[#F3ECE0]">
          <img
            src={HERO_VISUAL_URL}
            alt="Translucent glass planes balancing cream receipts and geometric teal, turquoise, purple, and coral blocks"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div
            className="hidden lg:block absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-[#1A354E]/35 to-transparent pointer-events-none"
            aria-hidden="true"
          />
        </div>
      </section>

      {/* 4 Colourful Statistic Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('investigation')}
          className="text-left p-5 rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#EDF7F6] border border-[#D4E7E6] hover:border-[#14B8A6] transition-all duration-150 cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-[#36595C]">Open Investigations</span>
            <span className="w-9 h-9 rounded-xl bg-[#0D3B3E] text-[#20C9B8] flex items-center justify-center group-hover:scale-105 transition-transform">
              <SearchCode className="w-[18px] h-[18px]" />
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-[#0D3B3E] tabular-nums leading-none">
            {activeInvestigations}
          </div>
          <div className="mt-2.5 text-xs text-[#4F6D70] tabular-nums">
            {formatCurrency(totalDisputedActive)} under review · Demo PKR figures
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('ledger')}
          className="text-left p-5 rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#E6FAF7] border border-[#C9EAE5] hover:border-[#14B8A6] transition-all duration-150 cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-[#2A5E5A]">Verified Evidence</span>
            <span className="w-9 h-9 rounded-xl bg-[#14B8A6] text-white flex items-center justify-center group-hover:scale-105 transition-transform">
              <Fingerprint className="w-[18px] h-[18px]" />
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-[#0B5B56] tabular-nums leading-none">
            {totalEvidence}
          </div>
          <div className="mt-2.5 text-xs text-[#3C6E6A]">
            Sealed bills, bank feeds, and offer terms
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="text-left p-5 rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#F3F0FF] border border-[#DFD7FE] hover:border-[#6D4AFF] transition-all duration-150 cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-[#4A3B86]">Cases Resolved</span>
            <span className="w-9 h-9 rounded-xl bg-[#6D4AFF] text-white flex items-center justify-center group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-[18px] h-[18px]" />
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-[#3E279F] tabular-nums leading-none">
            {resolvedCases.length}
          </div>
          <div className="mt-2.5 text-xs text-[#5A4C94] tabular-nums">
            14.2 hr median time from filing to decision
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('review')}
          className="text-left p-5 rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#FFF2EF] border border-[#F6D3CB] hover:border-[#F0654E] transition-all duration-150 cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-[#843B2E]">Human Review Queue</span>
            <span className="w-9 h-9 rounded-xl bg-[#F0654E] text-white flex items-center justify-center group-hover:scale-105 transition-transform">
              <Scale className="w-[18px] h-[18px]" />
            </span>
          </div>
          <div className="font-display text-3xl font-bold text-[#B33925] tabular-nums leading-none">
            {pendingHumanReview}
          </div>
          <div className="mt-2.5 text-xs text-[#8D4F44]">
            Awaiting analyst sign-off on nuanced terms
          </div>
        </button>
      </section>

      {/* Analytics Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 p-6 rounded-2xl bg-white border border-[#E5DAC7] flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#0D3B3E]">
                Monthly dispute flow
              </h3>
              <p className="text-xs text-[#5C7375] mt-0.5">
                July to December 2026 · Opened complaints vs resolved outcomes
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#445C5E]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#6D4AFF]" aria-hidden="true" />
                Opened
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#14B8A6]" aria-hidden="true" />
                Resolved
              </span>
            </div>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_VOLUME_SERIES} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="trastoraOpened" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6D4AFF" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#6D4AFF" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="trastoraResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#14B8A6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE6D8" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#5C7375', fontSize: 12 }}
                  axisLine={{ stroke: '#E5DAC7' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#5C7375', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FBF7F0',
                    borderColor: '#E5DAC7',
                    borderRadius: '12px',
                    color: '#0D3B3E',
                    fontSize: '12px',
                    boxShadow: '0 8px 24px rgba(13,59,62,0.1)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="opened"
                  name="Opened Cases"
                  stroke="#6D4AFF"
                  strokeWidth={2.5}
                  fill="url(#trastoraOpened)"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved Cases"
                  stroke="#14B8A6"
                  strokeWidth={2.5}
                  fill="url(#trastoraResolved)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-2xl bg-white border border-[#E5DAC7] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-display text-lg font-semibold text-[#0D3B3E]">
                Case distribution
              </h3>
              <TrendingUp className="w-4 h-4 text-[#14B8A6]" />
            </div>
            <p className="text-xs text-[#5C7375] mb-6">
              Live breakdown across {cases.length} tracked records
            </p>

            <div className="space-y-4">
              {[
                {
                  label: 'Active investigation',
                  count: activeInvestigations,
                  bar: 'bg-[#6D4AFF]',
                  track: 'bg-[#F1EDFF]',
                },
                {
                  label: 'Pending human review',
                  count: pendingHumanReview,
                  bar: 'bg-[#F0654E]',
                  track: 'bg-[#FFF0ED]',
                },
                {
                  label: 'Refund approved',
                  count: refundCount,
                  bar: 'bg-[#14B8A6]',
                  track: 'bg-[#E3F9F6]',
                },
                {
                  label: 'Partial credit',
                  count: creditCount,
                  bar: 'bg-[#8062FF]',
                  track: 'bg-[#F1EDFF]',
                },
                {
                  label: 'Merchant upheld',
                  count: upheldCount,
                  bar: 'bg-[#0D3B3E]',
                  track: 'bg-[#E8F0F0]',
                },
              ].map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#2A494B]">{row.label}</span>
                    <span className="font-mono tabular-nums text-[#5C7375]">
                      {row.count} · {Math.round((row.count / totalForBars) * 100)}%
                    </span>
                  </div>
                  <div className={`h-2 rounded-full ${row.track} overflow-hidden`}>
                    <div
                      className={`h-full rounded-full ${row.bar} transition-all duration-300`}
                      style={{ width: `${Math.max(row.count > 0 ? 6 : 0, (row.count / totalForBars) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#EFE6D8] flex items-center justify-between">
            <span className="text-xs text-[#5C7375]">Need to test a rule change?</span>
            <button
              type="button"
              onClick={() => onNavigate('simulator')}
              className="text-xs font-semibold text-[#6D4AFF] hover:text-[#5535D9] inline-flex items-center gap-1 cursor-pointer"
            >
              Fairness Lab
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Active Cases Preview Table */}
      <section className="rounded-2xl bg-white border border-[#E5DAC7] overflow-hidden">
        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6D8]">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#0D3B3E]">
              Recent dispute activity
            </h3>
            <p className="text-xs text-[#5C7375] mt-0.5">
              Peshawar fictional demo records · Select any case to inspect bills, payments, and AI
              findings
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-semibold text-[#0D3B3E] hover:text-[#14B8A6] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            View full archive
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F9F4EC] text-[12px] font-medium text-[#5C7375]">
                <th className="py-3 px-6 whitespace-nowrap">Case</th>
                <th className="py-3 px-4 whitespace-nowrap">Parties</th>
                <th className="py-3 px-4 whitespace-nowrap">Category</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 whitespace-nowrap">Updated</th>
                <th className="py-3 px-6 text-right whitespace-nowrap">Disputed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0E8DA] text-sm">
              {priorityCases.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => onInspectCase(c.id)}
                  className="hover:bg-[#FBF7F0] transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-6">
                    <div className="font-mono text-xs text-[#6D4AFF] font-medium">{c.id}</div>
                    <div className="font-medium text-[#112A2C] line-clamp-1 max-w-[280px]">
                      {c.title}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="text-[#112A2C] font-medium">{c.customer.name}</div>
                    <div className="text-xs text-[#5C7375]">{c.merchant.name}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#445C5E] whitespace-nowrap">
                    {c.category}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <CaseStatusText status={c.status} />
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#5C7375] whitespace-nowrap tabular-nums">
                    {formatShortDate(c.updatedAt)}
                  </td>
                  <td className="py-3.5 px-6 text-right font-mono text-sm font-medium text-[#0D3B3E] tabular-nums whitespace-nowrap">
                    {formatCurrency(c.disputedAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
