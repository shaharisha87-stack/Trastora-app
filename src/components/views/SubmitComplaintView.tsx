import React, { useState } from 'react';
import { CheckCircle2, FileText, Paperclip, Sparkles, Upload } from 'lucide-react';
import { QUICK_FILL_PRESETS } from '../../data/demoData';
import { DisputeCase, DisputeCategory, EvidenceItem } from '../../types/trastora';
import { computeSha256, formatCurrency } from '../../utils/fairness';

interface SubmitComplaintViewProps {
  onCreateCase: (newCase: DisputeCase) => void;
  onOpenInvestigation: (caseId: string) => void;
}

const CATEGORIES: DisputeCategory[] = [
  'Promo Offer Not Honored',
  'Double Charge',
  'Hidden Fee / Surcharge',
  'Refund Delay',
  'Price Mismatch',
  'Subscription Cancellation',
];

const PESHAWAR_AREAS = [
  'University Road, Peshawar',
  'Saddar, Peshawar',
  'Hayatabad, Peshawar',
  'Hayatabad Phase 3, Peshawar',
  'Board Bazaar, Peshawar',
  'University Town, Peshawar',
];

export function SubmitComplaintView({
  onCreateCase,
  onOpenInvestigation,
}: SubmitComplaintViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DisputeCategory>('Promo Offer Not Honored');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+92 300 ');
  const [customerNeighborhood, setCustomerNeighborhood] = useState(PESHAWAR_AREAS[0]);
  const [merchantName, setMerchantName] = useState('');
  const [merchantCategory, setMerchantCategory] = useState('Restaurant & Dining');
  const [merchantLocation, setMerchantLocation] = useState('University Road, Peshawar');
  const [merchantPhone, setMerchantPhone] = useState('+92 91 ');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [billTotal, setBillTotal] = useState('5400');
  const [amountCharged, setAmountCharged] = useState('7200');
  const [promoCode, setPromoCode] = useState('');
  const [offerTerms, setOfferTerms] = useState('');
  const [narrative, setNarrative] = useState('');
  const [attachedFile, setAttachedFile] = useState<{ name: string; size: string; hash: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdCase, setCreatedCase] = useState<DisputeCase | null>(null);

  const parsedBill = Math.max(0, Number.parseFloat(billTotal) || 0);
  const parsedCharged = Math.max(0, Number.parseFloat(amountCharged) || 0);
  const discrepancy = Number(Math.abs(parsedCharged - parsedBill).toFixed(0));
  const computedDisputed = discrepancy > 0 ? discrepancy : Number((parsedCharged * 0.2).toFixed(0));

  const applyPreset = (presetIndex: number) => {
    const preset = QUICK_FILL_PRESETS[presetIndex];
    setTitle(preset.title);
    setCategory(preset.category);
    setCustomerName(preset.customerName);
    setCustomerEmail(preset.customerEmail);
    setCustomerPhone(preset.customerPhone);
    setCustomerNeighborhood(preset.customerNeighborhood);
    setMerchantName(preset.merchantName);
    setMerchantCategory(preset.merchantCategory);
    setMerchantLocation(preset.merchantLocation);
    setMerchantPhone(preset.merchantPhone);
    setInvoiceNumber(preset.invoiceNumber);
    setBillTotal(String(preset.billTotal));
    setAmountCharged(String(preset.amountCharged));
    setPromoCode(preset.promoCode);
    setOfferTerms(preset.offerTerms);
    setNarrative(preset.narrative);
    setError('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const kb = Math.max(1, Math.round(file.size / 1024));
    const seed = `${file.name}:${file.size}:${file.lastModified}`;
    const hash = await computeSha256(seed);
    setAttachedFile({ name: file.name, size: `${kb} KB`, hash });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !customerName.trim() || !merchantName.trim() || !narrative.trim()) {
      setError('Please complete the dispute headline, customer name, merchant name, and summary.');
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      const caseNum = 2049 + Math.floor(Math.random() * 400);
      const caseId = `TR-${caseNum}`;
      const invId = invoiceNumber.trim() || `PFC-${Math.floor(10000 + Math.random() * 89999)}`;
      const txnRef = `TXN-${Math.floor(1000000 + Math.random() * 8999999)}`;

      const [billHash, txnHash, offerHash] = await Promise.all([
        computeSha256(`${caseId}:${invId}:${parsedBill}`),
        computeSha256(`${caseId}:${txnRef}:${parsedCharged}`),
        computeSha256(`${caseId}:${promoCode}:${offerTerms}`),
      ]);

      const evidence: EvidenceItem[] = [
        {
          id: `EV-${Math.floor(9100 + Math.random() * 890)}`,
          caseId,
          title: `Invoice ${invId}`,
          type: 'Bill / Invoice',
          source: 'Complaint Intake (Demo)',
          capturedAt: now,
          sha256: billHash,
          verificationState: 'Verified',
          summary: `Declared bill total ${formatCurrency(parsedBill)}.`,
          fileSize: '124 KB',
        },
        {
          id: `EV-${Math.floor(9100 + Math.random() * 890)}`,
          caseId,
          title: `Transaction ${txnRef}`,
          type: 'Bank Transaction',
          source: 'Customer Statement (Demo)',
          capturedAt: now,
          sha256: txnHash,
          verificationState: discrepancy > 0 ? 'Mismatch Flagged' : 'Pending Check',
          summary: `Charged ${formatCurrency(parsedCharged)} vs bill total ${formatCurrency(parsedBill)}.`,
          fileSize: '86 KB',
        },
        {
          id: `EV-${Math.floor(9100 + Math.random() * 890)}`,
          caseId,
          title: promoCode.trim() ? `Offer terms ${promoCode.toUpperCase()}` : 'Stated terms note',
          type: 'Offer Terms Snapshot',
          source: 'Complaint Intake (Demo)',
          capturedAt: now,
          sha256: offerHash,
          verificationState: 'Pending Check',
          summary: offerTerms.trim() || 'No promo terms attached; awaiting merchant record.',
          fileSize: '94 KB',
        },
      ];

      if (attachedFile) {
        evidence.push({
          id: `EV-${Math.floor(9100 + Math.random() * 890)}`,
          caseId,
          title: attachedFile.name,
          type: 'Customer Upload',
          source: 'Customer Portal',
          capturedAt: now,
          sha256: attachedFile.hash,
          verificationState: 'Verified',
          summary: `Customer uploaded supporting receipt or screenshot (${attachedFile.size}).`,
          fileSize: attachedFile.size,
        });
      }

      const newCase: DisputeCase = {
        id: caseId,
        title: title.trim(),
        category,
        status: 'In Investigation',
        priority: computedDisputed >= 10000 ? 'Elevated' : 'Standard',
        openedAt: now,
        updatedAt: now,
        customer: {
          id: `CUS-${Math.floor(200 + Math.random() * 799)}`,
          name: customerName.trim(),
          email:
            customerEmail.trim() ||
            `${customerName.trim().toLowerCase().replace(/\s+/g, '.')}@example.pk`,
          phone: customerPhone.trim() || '+92 300 5550100',
          neighborhood: customerNeighborhood,
          loyaltyTier: 'Standard',
          priorDisputes: 0,
          memberSince: 'Dec 2026',
        },
        merchant: {
          id: `MER-${Math.floor(300 + Math.random() * 699)}`,
          name: merchantName.trim(),
          category: merchantCategory,
          location: merchantLocation,
          phone: merchantPhone.trim() || '+92 91 5550100',
          repeatViolationCount: 0,
          avgResponseHours: 16,
        },
        bill: {
          invoiceNumber: invId,
          issuedAt: now,
          items: [{ description: title.trim(), quantity: 1, unitPrice: parsedBill }],
          subtotal: parsedBill,
          tax: 0,
          discountApplied: 0,
          totalBilled: parsedBill,
        },
        transaction: {
          referenceId: txnRef,
          authorizedAt: now,
          settledAt: now,
          processor: 'Easypaisa / Raast (Demo)',
          cardLastFour: String(Math.floor(1000 + Math.random() * 8999)),
          amountCharged: parsedCharged,
          currency: 'PKR',
          status: category === 'Double Charge' ? 'Duplicate Posted' : 'Settled',
        },
        offer: {
          promoCode: promoCode.trim().toUpperCase() || 'STANDARD',
          headline: promoCode.trim()
            ? `Promo ${promoCode.toUpperCase()} terms`
            : 'Standard purchase terms',
          exactTerms: offerTerms.trim() || 'Standard advertised pricing applies.',
          minimumSpend: 0,
          eligibleCategory: merchantCategory,
          validUntil: now,
          exclusions: 'Verify in Investigation Centre',
          ambiguityRating: offerTerms.trim() ? 'Moderate' : 'Low',
        },
        disputedAmount: computedDisputed,
        narrative: narrative.trim(),
        evidence,
        analysis: {
          summary: `New Peshawar demo dispute logged comparing ${formatCurrency(parsedBill)} billed against ${formatCurrency(parsedCharged)} charged. Run AI Investigation for a full clause-by-clause verdict.`,
          keyFindings: [
            `Declared discrepancy of ${formatCurrency(computedDisputed)}.`,
            `${evidence.length} evidence records hashed and saved to the Evidence Ledger.`,
          ],
          recommendedOutcome: computedDisputed >= 10000 ? 'Human Review' : 'Full Refund',
          recommendedAmount: computedDisputed,
          customerFairnessWeight: discrepancy > 0 ? 72 : 55,
          confidenceLabel: 'Low',
          reasoningNote:
            'Preliminary intake assessment — click Run AI Investigation for deeper analysis.',
          analyzedAt: now,
          source: 'Baseline Engine',
          clauseChecks: [
            {
              clause: 'Bill vs payment parity',
              expected: formatCurrency(parsedBill),
              observed: formatCurrency(parsedCharged),
              result: discrepancy > 0 ? 'Mismatch' : 'Match',
            },
          ],
        },
        timeline: [
          {
            id: `tl-${Date.now()}`,
            timestamp: now,
            actor: customerName.trim(),
            action: 'Complaint submitted',
            detail: `Created demo case ${caseId} (${merchantLocation}) with ${evidence.length} sealed evidence records.`,
          },
        ],
      };

      onCreateCase(newCase);
      setCreatedCase(newCase);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdCase) {
    return (
      <div className="max-w-2xl mx-auto py-8 animate-card-in">
        <div className="p-8 rounded-2xl bg-white border border-[#C9EAE5] text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#E3F9F6] text-[#0B7A75] flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <div className="font-mono text-xs text-[#6D4AFF] font-semibold">
              {createdCase.id} · Demo Record
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#0D3B3E]">
              Complaint filed &amp; evidence sealed
            </h2>
            <p className="text-sm text-[#4F6D70] max-w-md mx-auto">
              {createdCase.evidence.length} records were hashed with SHA-256 and recorded in your
              Evidence Ledger for {createdCase.merchant.name} ({createdCase.merchant.location}).
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 py-4 border-y border-[#EFE6D8] text-center">
            <div>
              <div className="text-xs text-[#5C7375]">Billed</div>
              <div className="font-mono text-sm font-semibold text-[#0D3B3E] tabular-nums mt-0.5">
                {formatCurrency(createdCase.bill.totalBilled)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#5C7375]">Charged</div>
              <div className="font-mono text-sm font-semibold text-[#0D3B3E] tabular-nums mt-0.5">
                {formatCurrency(createdCase.transaction.amountCharged)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#5C7375]">Disputed</div>
              <div className="font-mono text-sm font-semibold text-[#D94D38] tabular-nums mt-0.5">
                {formatCurrency(createdCase.disputedAmount)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenInvestigation(createdCase.id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6D4AFF] to-[#5535D9] text-white text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Investigate with AI</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCreatedCase(null);
                setTitle('');
                setCustomerName('');
                setCustomerEmail('');
                setCustomerPhone('+92 300 ');
                setMerchantName('');
                setMerchantPhone('+92 91 ');
                setInvoiceNumber('');
                setPromoCode('');
                setOfferTerms('');
                setNarrative('');
                setAttachedFile(null);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#F3ECE0] text-[#0D3B3E] text-sm font-medium hover:bg-[#E5DAC7] transition-colors cursor-pointer"
            >
              File another complaint
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-view-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0D3B3E]">
            Log a dispute in Peshawar (PKR Demo)
          </h2>
          <p className="text-sm text-[#5C7375] mt-1">
            Enter fictional bill, payment, and offer details. Each entry is hashed directly into
            the Evidence Ledger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#5C7375]">Quick fill demo:</span>
          {QUICK_FILL_PRESETS.map((preset, idx) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(idx)}
              className="px-3 py-1.5 rounded-lg bg-[#F1EDFF] hover:bg-[#E4DCFF] text-[#4C2EC4] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6 bg-white border border-[#E5DAC7] rounded-2xl p-6 sm:p-8">
          {error && (
            <div className="p-3.5 rounded-xl bg-[#FFF0ED] border border-[#F5C7BE] text-sm text-[#A5311E]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="case-title" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Complaint headline
              </label>
              <input
                id="case-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Weekend 25% family platter offer omitted on final bill"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] text-sm text-[#112A2C] placeholder:text-[#8E9B9B] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              />
            </div>

            <div>
              <label htmlFor="case-category" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Dispute category
              </label>
              <select
                id="case-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as DisputeCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] text-sm text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="invoice-no" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Invoice / bill reference
              </label>
              <input
                id="invoice-no"
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="PFC-88419"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] font-mono text-sm text-[#112A2C] placeholder:text-[#8E9B9B] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              />
            </div>
          </div>

          <div className="h-px bg-[#EFE6D8]" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cust-name" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Customer name
              </label>
              <input
                id="cust-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ayesha Khan"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] text-sm text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              />
            </div>

            <div>
              <label htmlFor="cust-phone" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Customer phone (+92)
              </label>
              <input
                id="cust-phone"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+92 300 5550142"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] font-mono text-sm text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              />
            </div>

            <div>
              <label htmlFor="cust-email" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Customer email
              </label>
              <input
                id="cust-email"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="ayesha.khan@example.pk"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] text-sm text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              />
            </div>

            <div>
              <label htmlFor="cust-area" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Customer neighbourhood
              </label>
              <select
                id="cust-area"
                value={customerNeighborhood}
                onChange={(e) => setCustomerNeighborhood(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] text-sm text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              >
                {PESHAWAR_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="h-px bg-[#EFE6D8]" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="merch-name" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Merchant name
              </label>
              <input
                id="merch-name"
                type="text"
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                placeholder="Peshawar Food Corner"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] text-sm text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              />
            </div>

            <div>
              <label htmlFor="merch-phone" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Merchant phone (+92)
              </label>
              <input
                id="merch-phone"
                type="tel"
                value={merchantPhone}
                onChange={(e) => setMerchantPhone(e.target.value)}
                placeholder="+92 91 5550218"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] font-mono text-sm text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              />
            </div>

            <div>
              <label htmlFor="merch-cat" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Merchant category
              </label>
              <input
                id="merch-cat"
                type="text"
                value={merchantCategory}
                onChange={(e) => setMerchantCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] text-sm text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              />
            </div>

            <div>
              <label htmlFor="merch-loc" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Merchant location
              </label>
              <select
                id="merch-loc"
                value={merchantLocation}
                onChange={(e) => setMerchantLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] text-sm text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              >
                {PESHAWAR_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="h-px bg-[#EFE6D8]" />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="bill-total" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Expected bill (PKR)
              </label>
              <input
                id="bill-total"
                type="number"
                step="1"
                min="0"
                value={billTotal}
                onChange={(e) => setBillTotal(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] font-mono text-sm tabular-nums text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              />
            </div>

            <div>
              <label htmlFor="txn-total" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Amount charged (PKR)
              </label>
              <input
                id="txn-total"
                type="number"
                step="1"
                min="0"
                value={amountCharged}
                onChange={(e) => setAmountCharged(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] font-mono text-sm tabular-nums text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              />
            </div>

            <div>
              <label htmlFor="promo-code" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
                Promo / offer code
              </label>
              <input
                id="promo-code"
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="FAMILY25"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] font-mono text-sm uppercase text-[#112A2C] placeholder:normal-case placeholder:text-[#8E9B9B] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="offer-terms" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
              Advertised offer conditions
            </label>
            <textarea
              id="offer-terms"
              rows={2}
              value={offerTerms}
              onChange={(e) => setOfferTerms(e.target.value)}
              placeholder="Paste the restaurant discount or shopping offer conditions in PKR..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] text-sm text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
            />
          </div>

          <div>
            <label htmlFor="narrative" className="block text-xs font-semibold text-[#0D3B3E] mb-1.5">
              What happened?
            </label>
            <textarea
              id="narrative"
              rows={3}
              value={narrative}
              onChange={(e) => setNarrative(e.target.value)}
              placeholder="Describe the discrepancy between the menu/store offer, final bill, and Easypaisa/JazzCash/card charge..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FDFBF7] border border-[#DCD0BC] text-sm text-[#112A2C] focus:outline-none focus:border-[#14B8A6] focus:ring-2 focus:ring-[#14B8A6]/20"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F3ECE0] hover:bg-[#E8DEC9] text-[#0D3B3E] text-xs font-medium cursor-pointer transition-colors">
              <Upload className="w-4 h-4" />
              <span>{attachedFile ? 'Replace receipt file' : 'Attach receipt or screenshot'}</span>
              <input type="file" onChange={handleFileChange} className="hidden" />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#F0654E] to-[#DF4D36] hover:opacity-95 disabled:opacity-60 text-white text-sm font-semibold shadow-[0_6px_16px_rgba(240,101,78,0.28)] transition-all cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>{submitting ? 'Sealing Evidence…' : 'Submit Complaint'}</span>
            </button>
          </div>
        </div>

        {/* Live Summary Rail */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-6 rounded-2xl bg-gradient-to-br from-[#0D3B3E] to-[#134E53] text-[#FBF7F0] space-y-4">
            <div className="text-xs font-medium text-[#7FE8DC]">
              Live discrepancy check · PKR Demo
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#CBE2E3]">Expected bill</span>
                <span className="font-mono tabular-nums">{formatCurrency(parsedBill)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#CBE2E3]">Amount charged</span>
                <span className="font-mono tabular-nums">{formatCurrency(parsedCharged)}</span>
              </div>
              <div className="h-px bg-white/15" />
              <div className="flex justify-between items-baseline">
                <span className="text-[#FBF7F0] font-medium">Estimated dispute</span>
                <span className="font-display text-2xl font-bold text-[#FF9B89] tabular-nums">
                  {formatCurrency(computedDisputed)}
                </span>
              </div>
            </div>
            <p className="text-xs text-[#B9D5D6] leading-relaxed">
              Demo entries stay in your browser and are hashed with SHA-256 digests ready for AI
              investigation.
            </p>
          </div>

          {attachedFile && (
            <div className="p-4 rounded-2xl bg-[#E3F9F6] border border-[#BBE7DF] flex items-start gap-3 animate-card-in">
              <Paperclip className="w-4 h-4 text-[#0B7A75] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#0B5B56] truncate">
                  {attachedFile.name}
                </div>
                <div className="text-[11px] text-[#2F6F6A] mt-0.5 tabular-nums">
                  {attachedFile.size} · SHA-256 sealed
                </div>
                <div className="font-mono text-[10px] text-[#356F6A] truncate mt-1">
                  {attachedFile.hash}
                </div>
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
