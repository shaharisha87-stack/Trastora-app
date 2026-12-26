import { DisputeCase, FairnessPolicy } from '../types/trastora';

export function formatCurrency(amount: number, currency = 'PKR'): string {
  const formatted = new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${currency} ${formatted}`;
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function truncateHash(hash: string, front = 10, back = 6): string {
  if (hash.length <= front + back + 3) return hash;
  return `${hash.slice(0, front)}…${hash.slice(-back)}`;
}

export async function computeSha256(text: string): Promise<string> {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      const encoded = new TextEncoder().encode(text);
      const buffer = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(buffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below if SubtleCrypto is unavailable
  }
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const part = (hash >>> 0).toString(16).padStart(8, '0');
  return part.repeat(8);
}

export type SimulatedDecision = 'Full Refund' | 'Partial Credit' | 'Human Review' | 'Merchant Upheld';

export interface CaseSimulationResult {
  caseId: string;
  title: string;
  merchantName: string;
  disputedAmount: number;
  outcome: SimulatedDecision;
  estimatedPayout: number;
  adjustedWeight: number;
  reason: string;
}

export function simulatePolicyForCases(
  cases: DisputeCase[],
  policy: FairnessPolicy
): {
  results: CaseSimulationResult[];
  counts: Record<SimulatedDecision, number>;
  totalExposure: number;
} {
  const counts: Record<SimulatedDecision, number> = {
    'Full Refund': 0,
    'Partial Credit': 0,
    'Human Review': 0,
    'Merchant Upheld': 0,
  };
  let totalExposure = 0;

  const results: CaseSimulationResult[] = cases.map((c) => {
    let weight = c.analysis.customerFairnessWeight;

    // Ambiguity policy adjustment
    if (c.offer.ambiguityRating === 'High') {
      weight += (policy.ambiguityFavorsCustomer - 50) * 0.45;
    } else if (c.offer.ambiguityRating === 'Moderate') {
      weight += (policy.ambiguityFavorsCustomer - 50) * 0.25;
    }

    // Repeat merchant penalty factor
    if (c.merchant.repeatViolationCount >= 2) {
      weight += (policy.repeatMerchantPenalty - 1) * 14 * Math.min(3, c.merchant.repeatViolationCount - 1);
    }

    // Promo expiry grace period effect
    if (c.hoursPastExpiry && c.hoursPastExpiry > 0) {
      if (c.hoursPastExpiry <= policy.promoExpiryGraceHours) {
        weight += 18;
      } else {
        weight -= 10;
      }
    }

    const clamped = Math.max(0, Math.min(100, Math.round(weight)));

    let outcome: SimulatedDecision;
    let estimatedPayout = 0;
    let reason = '';

    if (c.disputedAmount >= policy.humanReviewThreshold && clamped >= 35 && clamped < 92) {
      outcome = 'Human Review';
      estimatedPayout = Number((c.disputedAmount * (clamped / 100)).toFixed(0));
      reason = `Amount (${formatCurrency(c.disputedAmount)}) meets ${formatCurrency(policy.humanReviewThreshold)} review gate.`;
    } else if (clamped >= 76) {
      outcome = 'Full Refund';
      estimatedPayout = c.disputedAmount;
      reason =
        c.disputedAmount <= policy.autoRefundThreshold
          ? `High proof weight (${clamped}) within ${formatCurrency(policy.autoRefundThreshold)} auto-refund limit.`
          : `Strong proof weight (${clamped}) favors full reimbursement.`;
    } else if (clamped >= 48) {
      if (c.disputedAmount <= policy.autoRefundThreshold && c.offer.ambiguityRating !== 'Low') {
        outcome = 'Partial Credit';
        estimatedPayout = Number((c.disputedAmount * 0.65).toFixed(0));
        reason = `Balanced ambiguity credit issued below ${formatCurrency(policy.autoRefundThreshold)} threshold.`;
      } else {
        outcome = 'Human Review';
        estimatedPayout = Number((c.disputedAmount * 0.5).toFixed(0));
        reason = `Moderate proof weight (${clamped}) routed for analyst judgement.`;
      }
    } else {
      outcome = 'Merchant Upheld';
      estimatedPayout = 0;
      reason = `Low customer proof weight (${clamped}) under current wording rules.`;
    }

    counts[outcome] += 1;
    totalExposure += estimatedPayout;

    return {
      caseId: c.id,
      title: c.title,
      merchantName: c.merchant.name,
      disputedAmount: c.disputedAmount,
      outcome,
      estimatedPayout: Number(estimatedPayout.toFixed(2)),
      adjustedWeight: clamped,
      reason,
    };
  });

  return {
    results,
    counts,
    totalExposure: Number(totalExposure.toFixed(2)),
  };
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
