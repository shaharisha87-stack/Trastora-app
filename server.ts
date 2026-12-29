import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const parsedPort = Number.parseInt(process.env.PORT ?? '3000', 10);
const PORT = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3000;
const distPath = path.resolve(__dirname, 'dist');
const hasBuiltClient = fs.existsSync(path.join(distPath, 'index.html'));
const isProduction =
  process.env.NODE_ENV === 'production' ||
  (process.env.NODE_ENV !== 'development' && hasBuiltClient);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getErrorMessage(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Please check your Gemini API key in Settings > Secrets and try again.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please retry in a moment or check Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: `Unable to complete AI analysis right now: ${raw.slice(0, 180)}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/investigate', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets to run live AI investigations.',
      });
      return;
    }

    const body = req.body as {
      title?: string;
      category?: string;
      disputedAmount?: number;
      narrative?: string;
      customer?: { name?: string; loyaltyTier?: string; priorDisputes?: number };
      merchant?: { name?: string; category?: string; repeatViolationCount?: number };
      bill?: {
        invoiceNumber?: string;
        subtotal?: number;
        tax?: number;
        discountApplied?: number;
        totalBilled?: number;
        items?: Array<{ description: string; quantity: number; unitPrice: number }>;
      };
      transaction?: {
        referenceId?: string;
        amountCharged?: number;
        status?: string;
        authorizedAt?: string;
        settledAt?: string;
      };
      offer?: {
        promoCode?: string;
        headline?: string;
        exactTerms?: string;
        minimumSpend?: number;
        eligibleCategory?: string;
        exclusions?: string;
        validUntil?: string;
        ambiguityRating?: string;
      };
      evidence?: Array<{ title: string; type: string; verificationState: string; summary: string }>;
    };

    if (!body?.title || !body?.narrative || typeof body?.disputedAmount !== 'number') {
      res.status(400).json({ error: 'Missing required case fields for investigation.' });
      return;
    }

    const prompt = `Investigate this customer-merchant payment dispute in Peshawar, Pakistan objectively using the bill, bank/wallet transaction, promotional offer conditions, and evidence records provided. All amounts are in Pakistani Rupees (PKR).

Case Title: ${body.title}
Category: ${body.category ?? 'General Dispute'}
Disputed Amount: PKR ${body.disputedAmount.toFixed(0)}
Customer: ${body.customer?.name ?? 'Unknown'} (Tier: ${body.customer?.loyaltyTier ?? 'Standard'}, Prior disputes: ${body.customer?.priorDisputes ?? 0})
Merchant: ${body.merchant?.name ?? 'Unknown'} (Category: ${body.merchant?.category ?? 'Retail'}, Repeat violations: ${body.merchant?.repeatViolationCount ?? 0})

Customer Narrative:
${body.narrative}

Bill Record:
- Invoice: ${body.bill?.invoiceNumber ?? 'N/A'}
- Subtotal: PKR ${body.bill?.subtotal?.toFixed(0) ?? '0'}
- Tax: PKR ${body.bill?.tax?.toFixed(0) ?? '0'}
- Discount Applied: PKR ${body.bill?.discountApplied?.toFixed(0) ?? '0'}
- Total Billed: PKR ${body.bill?.totalBilled?.toFixed(0) ?? '0'}
- Line Items: ${(body.bill?.items ?? []).map((i) => `${i.quantity}x ${i.description} (PKR ${i.unitPrice.toFixed(0)})`).join('; ') || 'Not itemized'}

Payment Transaction:
- Reference: ${body.transaction?.referenceId ?? 'N/A'}
- Charged Amount: PKR ${body.transaction?.amountCharged?.toFixed(0) ?? '0'}
- Status: ${body.transaction?.status ?? 'Settled'}
- Authorized: ${body.transaction?.authorizedAt ?? 'N/A'}
- Settled: ${body.transaction?.settledAt ?? 'N/A'}

Offer Conditions:
- Promo Code: ${body.offer?.promoCode ?? 'None'}
- Headline: ${body.offer?.headline ?? 'None'}
- Exact Terms: ${body.offer?.exactTerms ?? 'None'}
- Minimum Spend: PKR ${body.offer?.minimumSpend?.toFixed(0) ?? '0'}
- Eligible Category: ${body.offer?.eligibleCategory ?? 'N/A'}
- Exclusions: ${body.offer?.exclusions ?? 'None stated'}
- Valid Until: ${body.offer?.validUntil ?? 'N/A'}
- Ambiguity Rating: ${body.offer?.ambiguityRating ?? 'Low'}

Evidence Records:
${(body.evidence ?? []).map((e) => `- [${e.verificationState}] ${e.type}: ${e.title} — ${e.summary}`).join('\n') || 'None attached'}

Provide a fair, balanced, plain-English investigation verdict grounded only in these facts. Be concise and specific, citing PKR amounts. Ensure recommendedAmount is between 0 and ${body.disputedAmount.toFixed(0)}.`;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are TRASTORA, an impartial dispute investigation analyst. Weigh proof from receipts, bank settlements, and promotional offer wording fairly for both customers and merchants. Never invent missing evidence.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: {
                type: 'string',
                description: '2 to 3 crisp sentences summarizing the factual finding.',
              },
              keyFindings: {
                type: 'array',
                items: { type: 'string' },
                description: '3 to 4 concise factual bullet findings referencing amounts or clauses.',
              },
              recommendedOutcome: {
                type: 'string',
                enum: ['Full Refund', 'Partial Credit', 'Merchant Upheld', 'Human Review'],
              },
              recommendedAmount: {
                type: 'number',
                description: 'PKR amount recommended to refund or credit the customer.',
              },
              customerFairnessWeight: {
                type: 'integer',
                description: '0 to 100 integer representing strength of proof favoring the customer.',
              },
              confidenceLabel: {
                type: 'string',
                enum: ['High', 'Moderate', 'Low'],
              },
              reasoningNote: {
                type: 'string',
                description: 'Short rationale explaining why this resolution balances fairness for both parties.',
              },
              clauseChecks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    clause: { type: 'string' },
                    expected: { type: 'string' },
                    observed: { type: 'string' },
                    result: { type: 'string', enum: ['Match', 'Mismatch', 'Ambiguous'] },
                  },
                  required: ['clause', 'expected', 'observed', 'result'],
                },
                description: '3 to 4 specific clause verification checks.',
              },
            },
            required: [
              'summary',
              'keyFindings',
              'recommendedOutcome',
              'recommendedAmount',
              'customerFairnessWeight',
              'confidenceLabel',
              'reasoningNote',
              'clauseChecks',
            ],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Received an empty response from the investigation model.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      const safeAmount = Math.max(0, Math.min(body.disputedAmount, Number(parsed.recommendedAmount || 0)));
      const safeWeight = Math.max(0, Math.min(100, Math.round(Number(parsed.customerFairnessWeight || 50))));

      res.json({
        ...parsed,
        recommendedAmount: Number(safeAmount.toFixed(2)),
        customerFairnessWeight: safeWeight,
        analyzedAt: new Date().toISOString(),
        source: 'Gemini AI',
      });
    } catch (error) {
      const info = getErrorMessage(error);
      res.status(info.status).json({ error: info.message });
    }
  });

  app.post('/api/simulate-policy', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets to generate AI policy critiques.',
      });
      return;
    }

    const body = req.body as {
      policy?: Record<string, number>;
      baselineCounts?: Record<string, number>;
      simulatedCounts?: Record<string, number>;
      baselineExposure?: number;
      simulatedExposure?: number;
    };

    if (!body?.policy || !body?.simulatedCounts) {
      res.status(400).json({ error: 'Missing simulation policy payload.' });
      return;
    }

    const prompt = `Review this dispute resolution policy simulation for a Pakistani marketplace operating in Peshawar (amounts in PKR) and provide a sharp, balanced critique (max 140 words) covering customer trust, merchant fairness, financial exposure, and operational review load.

Policy parameters:
- Ambiguous wording favors customer: ${body.policy.ambiguityFavorsCustomer}%
- Auto-refund discrepancy threshold: PKR ${body.policy.autoRefundThreshold}
- Repeat-merchant violation penalty multiplier: ${body.policy.repeatMerchantPenalty}x
- Promo expiry grace period: ${body.policy.promoExpiryGraceHours} hours
- Mandatory human review threshold: PKR ${body.policy.humanReviewThreshold}

Baseline outcomes: ${JSON.stringify(body.baselineCounts)} (PKR ${body.baselineExposure?.toFixed(0) ?? '0'} total payout)
Simulated outcomes: ${JSON.stringify(body.simulatedCounts)} (PKR ${body.simulatedExposure?.toFixed(0) ?? '0'} total payout)`;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are a dispute policy advisor for TRASTORA. Give clear, concise, practical guidance in plain prose with no markdown headings.',
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'Received an empty critique from Gemini.' });
        return;
      }

      res.json({ critique: text, generatedAt: new Date().toISOString() });
    } catch (error) {
      const info = getErrorMessage(error);
      res.status(info.status).json({ error: info.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (hasBuiltClient) {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    app.get('*', (_req: Request, res: Response) => {
      res
        .status(503)
        .send('Production build not found. Run "npm run build" before starting the server.');
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `TRASTORA server listening on http://0.0.0.0:${PORT} (mode: ${isProduction ? 'production' : 'development'})`
    );
  });

  server.on('error', (err) => {
    console.error('TRASTORA server failed to start:', err);
    process.exit(1);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down TRASTORA server...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start TRASTORA server:', err);
  process.exit(1);
});
