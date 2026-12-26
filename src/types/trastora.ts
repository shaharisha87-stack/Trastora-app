export type NavSection =
  | 'dashboard'
  | 'submit'
  | 'investigation'
  | 'ledger'
  | 'simulator'
  | 'review'
  | 'history';

export type CaseStatus =
  | 'In Investigation'
  | 'Needs Human Review'
  | 'Evidence Pending'
  | 'Resolved — Refund Approved'
  | 'Resolved — Partial Credit'
  | 'Resolved — Merchant Upheld';

export type DisputeCategory =
  | 'Promo Offer Not Honored'
  | 'Double Charge'
  | 'Hidden Fee / Surcharge'
  | 'Refund Delay'
  | 'Price Mismatch'
  | 'Subscription Cancellation';

export type EvidenceType =
  | 'Bill / Invoice'
  | 'Bank Transaction'
  | 'Offer Terms Snapshot'
  | 'Customer Upload'
  | 'Merchant Log'
  | 'Delivery Proof'
  | 'Review Decision';

export type EvidenceVerificationState = 'Verified' | 'Mismatch Flagged' | 'Pending Check';

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  neighborhood: string;
  loyaltyTier: string;
  priorDisputes: number;
  memberSince: string;
}

export interface Merchant {
  id: string;
  name: string;
  category: string;
  location: string;
  phone: string;
  repeatViolationCount: number;
  avgResponseHours: number;
}

export interface BillLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface BillRecord {
  invoiceNumber: string;
  issuedAt: string;
  items: BillLineItem[];
  subtotal: number;
  tax: number;
  discountApplied: number;
  totalBilled: number;
}

export interface TransactionRecord {
  referenceId: string;
  authorizedAt: string;
  settledAt: string;
  processor: string;
  cardLastFour: string;
  amountCharged: number;
  currency: string;
  status: 'Settled' | 'Authorized' | 'Duplicate Posted' | 'Partial Refunded';
}

export interface OfferCondition {
  promoCode: string;
  headline: string;
  exactTerms: string;
  minimumSpend: number;
  eligibleCategory: string;
  discountPercent?: number;
  discountFlat?: number;
  validUntil: string;
  exclusions: string;
  ambiguityRating: 'Low' | 'Moderate' | 'High';
}

export interface EvidenceItem {
  id: string;
  caseId: string;
  title: string;
  type: EvidenceType;
  source: string;
  capturedAt: string;
  sha256: string;
  verificationState: EvidenceVerificationState;
  summary: string;
  fileSize?: string;
}

export interface ClauseCheck {
  clause: string;
  expected: string;
  observed: string;
  result: 'Match' | 'Mismatch' | 'Ambiguous';
}

export interface InvestigationAnalysis {
  summary: string;
  keyFindings: string[];
  recommendedOutcome: 'Full Refund' | 'Partial Credit' | 'Merchant Upheld' | 'Human Review';
  recommendedAmount: number;
  customerFairnessWeight: number;
  confidenceLabel: 'High' | 'Moderate' | 'Low';
  reasoningNote: string;
  analyzedAt: string;
  source: 'Baseline Engine' | 'Gemini AI';
  clauseChecks: ClauseCheck[];
}

export interface TimelineEvent {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
}

export interface ReviewDecision {
  reviewerId: string;
  reviewerName: string;
  decision: 'Full Refund' | 'Partial Credit' | 'Merchant Upheld';
  awardedAmount: number;
  rationale: string;
  decidedAt: string;
}

export interface DisputeCase {
  id: string;
  title: string;
  category: DisputeCategory;
  status: CaseStatus;
  priority: 'Standard' | 'Elevated' | 'Urgent';
  openedAt: string;
  updatedAt: string;
  customer: Customer;
  merchant: Merchant;
  bill: BillRecord;
  transaction: TransactionRecord;
  offer: OfferCondition;
  disputedAmount: number;
  narrative: string;
  evidence: EvidenceItem[];
  analysis: InvestigationAnalysis;
  timeline: TimelineEvent[];
  reviewDecision?: ReviewDecision;
  hoursPastExpiry?: number;
}

export interface ReviewerProfile {
  id: string;
  name: string;
  role: string;
  avatarUrl: string;
  specialty: string;
  casesReviewed: number;
}

export interface FairnessPolicy {
  ambiguityFavorsCustomer: number; // 0 to 100
  autoRefundThreshold: number; // PKR 1,000 to PKR 15,000
  repeatMerchantPenalty: number; // 1.0 to 2.5
  promoExpiryGraceHours: number; // 0 to 72
  humanReviewThreshold: number; // PKR 5,000 to PKR 40,000
}
