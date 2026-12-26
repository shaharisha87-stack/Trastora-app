import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { CaseHistoryView } from './components/views/CaseHistoryView';
import { DashboardView } from './components/views/DashboardView';
import { EvidenceLedgerView } from './components/views/EvidenceLedgerView';
import { FairnessSimulatorView } from './components/views/FairnessSimulatorView';
import { HumanReviewCentreView } from './components/views/HumanReviewCentreView';
import { InvestigationCentreView } from './components/views/InvestigationCentreView';
import { SubmitComplaintView } from './components/views/SubmitComplaintView';
import { INITIAL_CASES, REVIEWERS } from './data/demoData';
import {
  CaseStatus,
  DisputeCase,
  InvestigationAnalysis,
  NavSection,
  ReviewerProfile,
} from './types/trastora';
import { computeSha256, formatCurrency } from './utils/fairness';

const STORAGE_KEY = 'trastora_cases_pk_v2';

function loadInitialCases(): DisputeCase[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_CASES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as DisputeCase[];
    }
  } catch {
    // Ignore storage read errors and fall back to demo seed
  }
  return INITIAL_CASES;
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [cases, setCases] = useState<DisputeCase[]>(loadInitialCases);
  const [selectedCaseId, setSelectedCaseId] = useState<string>(() => loadInitialCases()[0]?.id || 'TR-2048');
  const [ledgerFilter, setLedgerFilter] = useState('');
  const [activeReviewer, setActiveReviewer] = useState<ReviewerProfile>(REVIEWERS[0]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
    } catch {
      // Ignore quota errors
    }
  }, [cases]);

  const investigationCount = cases.filter(
    (c) => c.status === 'In Investigation' || c.status === 'Evidence Pending'
  ).length;
  const reviewQueueCount = cases.filter((c) => c.status === 'Needs Human Review').length;
  const evidenceCount = cases.reduce((acc, c) => acc + c.evidence.length, 0);

  const navigateTo = (section: NavSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const inspectCase = (caseId: string) => {
    setSelectedCaseId(caseId);
    navigateTo('investigation');
  };

  const openLedgerForCase = (caseId: string) => {
    setLedgerFilter(caseId);
    navigateTo('ledger');
  };

  const handleCreateCase = (newCase: DisputeCase) => {
    setCases((prev) => [newCase, ...prev]);
    setSelectedCaseId(newCase.id);
  };

  const handleUpdateAnalysis = (caseId: string, analysis: InvestigationAnalysis) => {
    const now = new Date().toISOString();
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          analysis,
          updatedAt: now,
          status:
            c.status.startsWith('Resolved')
              ? c.status
              : analysis.recommendedOutcome === 'Human Review'
                ? 'Needs Human Review'
                : 'In Investigation',
          timeline: [
            ...c.timeline,
            {
              id: `tl-ai-${Date.now()}`,
              timestamp: now,
              actor: 'TRASTORA Gemini AI',
              action: `Investigation updated — ${analysis.recommendedOutcome}`,
              detail: `${analysis.summary} (${formatCurrency(analysis.recommendedAmount)} recommended)`,
            },
          ],
        };
      })
    );
  };

  const handleEscalateToReview = (caseId: string) => {
    const now = new Date().toISOString();
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              status: 'Needs Human Review',
              updatedAt: now,
              timeline: [
                ...c.timeline,
                {
                  id: `tl-esc-${Date.now()}`,
                  timestamp: now,
                  actor: activeReviewer.name,
                  action: 'Escalated to Human Review Centre',
                  detail: 'Queued for manual analyst evaluation of terms and proof.',
                },
              ],
            }
          : c
      )
    );
    navigateTo('review');
  };

  const handleSubmitDecision = async (
    caseId: string,
    decision: 'Full Refund' | 'Partial Credit' | 'Merchant Upheld',
    amount: number,
    rationale: string
  ) => {
    const now = new Date().toISOString();
    const digest = await computeSha256(`${caseId}:${decision}:${amount}:${activeReviewer.id}:${now}`);
    const newStatus: CaseStatus =
      decision === 'Full Refund'
        ? 'Resolved — Refund Approved'
        : decision === 'Partial Credit'
          ? 'Resolved — Partial Credit'
          : 'Resolved — Merchant Upheld';

    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          status: newStatus,
          updatedAt: now,
          reviewDecision: {
            reviewerId: activeReviewer.id,
            reviewerName: activeReviewer.name,
            decision,
            awardedAmount: amount,
            rationale,
            decidedAt: now,
          },
          evidence: [
            ...c.evidence,
            {
              id: `EV-${Math.floor(9200 + Math.random() * 790)}`,
              caseId: c.id,
              title: `Decision record — ${decision}`,
              type: 'Review Decision',
              source: activeReviewer.name,
              capturedAt: now,
              sha256: digest,
              verificationState: 'Verified',
              summary: `${decision} (${formatCurrency(amount)}). ${rationale}`,
              fileSize: '42 KB',
            },
          ],
          timeline: [
            ...c.timeline,
            {
              id: `tl-dec-${Date.now()}`,
              timestamp: now,
              actor: activeReviewer.name,
              action: `Case closed — ${decision}`,
              detail: `${formatCurrency(amount)} awarded. ${rationale}`,
            },
          ],
        };
      })
    );
  };

  const handleApproveQuickRefund = (caseId: string) => {
    const target = cases.find((c) => c.id === caseId);
    if (!target) return;
    void handleSubmitDecision(
      caseId,
      'Full Refund',
      target.disputedAmount,
      'Direct full refund approved from the Investigation Centre after verifying bill and transaction records.'
    );
  };

  return (
    <div className="min-h-screen bg-[#FBF7F0] text-[#112A2C] flex">
      <Sidebar
        activeSection={activeSection}
        onSelect={navigateTo}
        reviewQueueCount={reviewQueueCount}
        investigationCount={investigationCount}
        evidenceCount={evidenceCount}
        activeReviewer={activeReviewer}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-[264px]">
        <TopBar
          activeSection={activeSection}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onSubmitClick={() => navigateTo('submit')}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              cases={cases}
              onNavigate={navigateTo}
              onInspectCase={inspectCase}
            />
          )}

          {activeSection === 'submit' && (
            <SubmitComplaintView
              onCreateCase={handleCreateCase}
              onOpenInvestigation={inspectCase}
            />
          )}

          {activeSection === 'investigation' && (
            <InvestigationCentreView
              cases={cases}
              selectedCaseId={selectedCaseId}
              onSelectCase={setSelectedCaseId}
              onUpdateAnalysis={handleUpdateAnalysis}
              onEscalateToReview={handleEscalateToReview}
              onApproveQuickRefund={handleApproveQuickRefund}
              onOpenLedgerForCase={openLedgerForCase}
            />
          )}

          {activeSection === 'ledger' && (
            <EvidenceLedgerView
              cases={cases}
              initialCaseFilter={ledgerFilter}
              onClearCaseFilter={() => setLedgerFilter('')}
              onInspectCase={inspectCase}
            />
          )}

          {activeSection === 'simulator' && (
            <FairnessSimulatorView
              cases={cases}
              onInspectCase={inspectCase}
            />
          )}

          {activeSection === 'review' && (
            <HumanReviewCentreView
              cases={cases}
              reviewers={REVIEWERS}
              activeReviewer={activeReviewer}
              onChangeReviewer={setActiveReviewer}
              onSubmitDecision={handleSubmitDecision}
            />
          )}

          {activeSection === 'history' && (
            <CaseHistoryView
              cases={cases}
              onInspectCase={inspectCase}
            />
          )}
        </main>
      </div>
    </div>
  );
}
