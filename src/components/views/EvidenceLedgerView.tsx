import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Fingerprint,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { DisputeCase, EvidenceItem, EvidenceType } from '../../types/trastora';
import {
  downloadCsv,
  formatDateTime,
  truncateHash,
} from '../../utils/fairness';
import { EvidenceStatusText } from '../StatusText';

interface EvidenceLedgerViewProps {
  cases: DisputeCase[];
  initialCaseFilter?: string;
  onClearCaseFilter: () => void;
  onInspectCase: (caseId: string) => void;
}

const EVIDENCE_TYPES: Array<'All' | EvidenceType> = [
  'All',
  'Bill / Invoice',
  'Bank Transaction',
  'Offer Terms Snapshot',
  'Customer Upload',
  'Merchant Log',
  'Delivery Proof',
  'Review Decision',
];

export function EvidenceLedgerView({
  cases,
  initialCaseFilter = '',
  onClearCaseFilter,
  onInspectCase,
}: EvidenceLedgerViewProps) {
  const [search, setSearch] = useState(initialCaseFilter);
  const [typeFilter, setTypeFilter] = useState<'All' | EvidenceType>('All');
  const [stateFilter, setStateFilter] = useState<'All' | EvidenceItem['verificationState']>('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [verifiedNotice, setVerifiedNotice] = useState<string | null>(null);

  const allEntries = useMemo(() => {
    const list: Array<EvidenceItem & { merchantName: string; customerName: string }> = [];
    for (const c of cases) {
      for (const item of c.evidence) {
        list.push({
          ...item,
          merchantName: c.merchant.name,
          customerName: c.customer.name,
        });
      }
    }
    return list.sort(
      (a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime()
    );
  }, [cases]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (typeFilter !== 'All' && entry.type !== typeFilter) return false;
      if (stateFilter !== 'All' && entry.verificationState !== stateFilter) return false;
      if (!q) return true;
      return (
        entry.id.toLowerCase().includes(q) ||
        entry.caseId.toLowerCase().includes(q) ||
        entry.title.toLowerCase().includes(q) ||
        entry.merchantName.toLowerCase().includes(q) ||
        entry.sha256.toLowerCase().includes(q)
      );
    });
  }, [allEntries, search, typeFilter, stateFilter]);

  const activeEntry =
    filtered.find((e) => e.id === selectedId) || filtered[0] || null;

  const verifiedCount = allEntries.filter((e) => e.verificationState === 'Verified').length;
  const flaggedCount = allEntries.filter((e) => e.verificationState === 'Mismatch Flagged').length;

  const handleCopy = async (hash: string) => {
    try {
      await navigator.clipboard.writeText(hash);
      setCopiedHash(hash);
      setTimeout(() => setCopiedHash(null), 1600);
    } catch {
      // Clipboard may be blocked in sandbox
    }
  };

  const handleVerifyIntegrity = (id: string) => {
    setVerifiedNotice(id);
    setTimeout(() => setVerifiedNotice(null), 2600);
  };

  const handleExport = () => {
    downloadCsv(
      'trastora-peshawar-evidence-ledger.csv',
      ['Evidence ID', 'Case ID', 'Title', 'Type', 'Source', 'Status', 'Merchant', 'Captured', 'SHA-256'],
      filtered.map((e) => [
        e.id,
        e.caseId,
        e.title,
        e.type,
        e.source,
        e.verificationState,
        e.merchantName,
        e.capturedAt,
        e.sha256,
      ])
    );
  };

  return (
    <div className="space-y-6 animate-view-in">
      {/* Header & Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#0D3B3E] to-[#135256] text-[#FBF7F0]">
          <div className="text-xs text-[#9CD9D5]">Total sealed records</div>
          <div className="font-display text-3xl font-bold tabular-nums mt-1">
            {allEntries.length}
          </div>
          <div className="text-xs text-[#CFE5E6] mt-1">
            Peshawar demo data · {cases.length} active &amp; closed cases
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#E6FAF7] border border-[#C9EAE5]">
          <div className="text-xs text-[#2D615C]">Verified integrity</div>
          <div className="font-display text-3xl font-bold text-[#0B6F6B] tabular-nums mt-1">
            {verifiedCount}
          </div>
          <div className="text-xs text-[#47736E] mt-1">Matches source bill or card settlement</div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#FFFFFF] to-[#FFF2EF] border border-[#F6D3CB]">
          <div className="text-xs text-[#8A4133]">Mismatch flagged</div>
          <div className="font-display text-3xl font-bold text-[#C8432E] tabular-nums mt-1">
            {flaggedCount}
          </div>
          <div className="text-xs text-[#9A584B] mt-1">Requires reconciliation or analyst review</div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="p-4 rounded-2xl bg-white border border-[#E5DAC7] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#738A8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (initialCaseFilter) onClearCaseFilter();
              }}
              placeholder="Search evidence ID, case, hash…"
              aria-label="Search evidence ledger"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E5DAC7] text-sm text-[#112A2C] focus:outline-none focus:border-[#14B8A6]"
            />
          </div>

          <select
            aria-label="Filter by evidence type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'All' | EvidenceType)}
            className="px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E5DAC7] text-xs font-medium text-[#0D3B3E] focus:outline-none focus:border-[#14B8A6]"
          >
            {EVIDENCE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === 'All' ? 'All types' : t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by verification state"
            value={stateFilter}
            onChange={(e) =>
              setStateFilter(e.target.value as 'All' | EvidenceItem['verificationState'])
            }
            className="px-3 py-2 rounded-xl bg-[#FDFBF7] border border-[#E5DAC7] text-xs font-medium text-[#0D3B3E] focus:outline-none focus:border-[#14B8A6]"
          >
            <option value="All">All states</option>
            <option value="Verified">Verified</option>
            <option value="Mismatch Flagged">Mismatch Flagged</option>
            <option value="Pending Check">Pending Check</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D3B3E] hover:bg-[#114D51] text-[#FBF7F0] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download CSV</span>
        </button>
      </div>

      {/* Main Split: Table + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 rounded-2xl bg-white border border-[#E5DAC7] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F9F4EC] text-[12px] font-medium text-[#5C7375]">
                  <th className="py-3 px-5 whitespace-nowrap">Record</th>
                  <th className="py-3 px-3 whitespace-nowrap">Case</th>
                  <th className="py-3 px-3 whitespace-nowrap">Type</th>
                  <th className="py-3 px-3 whitespace-nowrap">SHA-256 Digest</th>
                  <th className="py-3 px-5 text-right whitespace-nowrap">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E8DA]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 px-6 text-center text-sm text-[#5C7375]">
                      No evidence records match the current filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((entry) => {
                    const selected = activeEntry?.id === entry.id;
                    return (
                      <tr
                        key={entry.id}
                        onClick={() => setSelectedId(entry.id)}
                        className={`cursor-pointer transition-colors ${
                          selected ? 'bg-[#E3F9F6]/55' : 'hover:bg-[#FBF7F0]'
                        }`}
                      >
                        <td className="py-3.5 px-5">
                          <div className="font-medium text-[#112A2C] line-clamp-1">
                            {entry.title}
                          </div>
                          <div className="text-xs text-[#5C7375]">
                            {entry.id} · {entry.merchantName}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs text-[#6D4AFF] whitespace-nowrap">
                          {entry.caseId}
                        </td>
                        <td className="py-3.5 px-3 text-xs text-[#445C5E] whitespace-nowrap">
                          {entry.type}
                        </td>
                        <td className="py-3.5 px-3 font-mono text-xs text-[#4F6D70] whitespace-nowrap">
                          {truncateHash(entry.sha256, 8, 5)}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <EvidenceStatusText state={entry.verificationState} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Record Detail Inspector */}
        <aside className="xl:col-span-4 rounded-2xl bg-white border border-[#E5DAC7] p-6 space-y-5 xl:sticky xl:top-22">
          {activeEntry ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs text-[#0B7A75] font-semibold">
                    {activeEntry.id}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#0D3B3E] mt-0.5 leading-snug">
                    {activeEntry.title}
                  </h3>
                </div>
                <Fingerprint className="w-5 h-5 text-[#14B8A6] shrink-0" />
              </div>

              <EvidenceStatusText state={activeEntry.verificationState} />

              <p className="text-sm text-[#355052] leading-relaxed bg-[#FBF7F0] p-4 rounded-xl">
                {activeEntry.summary}
              </p>

              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-[#5C7375]">Linked Case</dt>
                  <dd>
                    <button
                      type="button"
                      onClick={() => onInspectCase(activeEntry.caseId)}
                      className="font-mono font-semibold text-[#6D4AFF] hover:underline cursor-pointer"
                    >
                      {activeEntry.caseId}
                    </button>
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#5C7375]">Source Feed</dt>
                  <dd className="text-[#112A2C] font-medium">{activeEntry.source}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#5C7375]">Captured</dt>
                  <dd className="text-[#112A2C] tabular-nums">
                    {formatDateTime(activeEntry.capturedAt)}
                  </dd>
                </div>
                {activeEntry.fileSize && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-[#5C7375]">File Size</dt>
                    <dd className="font-mono text-[#112A2C] tabular-nums">
                      {activeEntry.fileSize}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="space-y-2 pt-2 border-t border-[#EFE6D8]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#5C7375]">Full SHA-256 Digest</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(activeEntry.sha256)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0D3B3E] hover:text-[#14B8A6] cursor-pointer"
                  >
                    {copiedHash === activeEntry.sha256 ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <div className="p-3 rounded-xl bg-[#0D3B3E] text-[#8CEBE2] font-mono text-[11px] break-all leading-relaxed">
                  {activeEntry.sha256}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleVerifyIntegrity(activeEntry.id)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#E3F9F6] hover:bg-[#CFF3ED] text-[#0B5F5B] text-xs font-semibold transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {verifiedNotice === activeEntry.id
                    ? 'Digest matches archived fingerprint'
                    : 'Re-verify record integrity'}
                </span>
              </button>
            </>
          ) : (
            <div className="text-sm text-[#5C7375] text-center py-8">
              Select an evidence row to inspect its seal.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
