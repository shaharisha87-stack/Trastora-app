import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Scale,
  SearchCheck,
  ShieldCheck,
} from 'lucide-react';
import { CaseStatus, EvidenceVerificationState } from '../types/trastora';

export function CaseStatusText({ status }: { status: CaseStatus }) {
  switch (status) {
    case 'Resolved — Refund Approved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B7A75] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Refund Approved</span>
        </span>
      );
    case 'Resolved — Partial Credit':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B3ED6] whitespace-nowrap">
          <Scale className="w-3.5 h-3.5 shrink-0" />
          <span>Partial Credit</span>
        </span>
      );
    case 'Resolved — Merchant Upheld':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D3B3E] whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Merchant Upheld</span>
        </span>
      );
    case 'Needs Human Review':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8432E] whitespace-nowrap">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Human Review</span>
        </span>
      );
    case 'Evidence Pending':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A5410] whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>Evidence Pending</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5535D9] whitespace-nowrap">
          <SearchCheck className="w-3.5 h-3.5 shrink-0" />
          <span>In Investigation</span>
        </span>
      );
  }
}

export function EvidenceStatusText({ state }: { state: EvidenceVerificationState }) {
  if (state === 'Verified') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B7A75] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>Verified</span>
      </span>
    );
  }
  if (state === 'Mismatch Flagged') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C8432E] whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>Mismatch Flagged</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A5410] whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>Pending Check</span>
    </span>
  );
}
