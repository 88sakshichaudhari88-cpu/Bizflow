import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '64kb' }));

// Shared Gemini SDK client (server-side only)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface MessageGenerationRequest {
  goal?: string;
  businessName?: string;
  businessPhone?: string;
  upiId?: string;
  tone?: string;
  language?: string;
  customerName?: string;
  amount?: string;
}

const MESSAGES_SCHEMA = {
  type: 'object',
  properties: {
    messages: {
      type: 'array',
      description: 'Exactly 3 distinct, ready-to-send WhatsApp message options.',
      items: {
        type: 'object',
        properties: {
          title: {
            type: 'string',
            description: 'Short 2-4 word label describing the approach (e.g. Warm & Short, Festive Offer, Gentle Follow-Up).',
          },
          tone: {
            type: 'string',
            description: 'One-word tone descriptor (e.g. Friendly, Professional, Festive, Urgent).',
          },
          body: {
            type: 'string',
            description: 'Ready-to-send WhatsApp message formatted with natural line breaks, polite phrasing, and optional restrained emojis (max 2). Ready to paste with no bracketed placeholders if details are provided.',
          },
        },
        required: ['title', 'tone', 'body'],
      },
    },
  },
  required: ['messages'],
} as const;

app.post('/api/ai/messages', async (req: Request, res: Response) => {
  try {
    const payload = (req.body ?? {}) as MessageGenerationRequest;
    const goal = typeof payload.goal === 'string' ? payload.goal.trim() : '';

    if (!goal) {
      res.status(400).json({ error: 'Please describe the message or offer you want to write.' });
      return;
    }
    if (goal.length > 500) {
      res.status(400).json({ error: 'Please keep your goal under 500 characters.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured yet. Please check your API key in the Settings > Secrets panel.',
      });
      return;
    }

    const businessName =
      typeof payload.businessName === 'string' && payload.businessName.trim()
        ? payload.businessName.trim().slice(0, 80)
        : 'our business';
    const businessPhone =
      typeof payload.businessPhone === 'string' ? payload.businessPhone.replace(/\D/g, '').slice(-10) : '';
    const upiId =
      typeof payload.upiId === 'string' ? payload.upiId.trim().slice(0, 80) : '';
    const tone =
      typeof payload.tone === 'string' && payload.tone.trim()
        ? payload.tone.trim().slice(0, 40)
        : 'Warm & Polite';
    const language =
      typeof payload.language === 'string' && payload.language === 'hinglish'
        ? 'Hinglish (natural conversational Hindi written in English script, respectful "Aap" tone, mixed with common English words like offer, booking, payment)'
        : 'Clear, polite Indian English';
    const customerName =
      typeof payload.customerName === 'string' ? payload.customerName.trim().slice(0, 60) : '';
    const amount =
      typeof payload.amount === 'string' ? payload.amount.trim().slice(0, 20) : '';

    const contextLines = [
      `Business name: ${businessName}`,
      businessPhone ? `Business contact number: +91 ${businessPhone}` : '',
      upiId ? `UPI ID for payments: ${upiId}` : '',
      customerName ? `Target customer name: ${customerName}` : 'Target audience: General / regular customers (use a friendly greeting like "Hi" or "Hello" without awkward placeholder brackets like [Name] unless truly necessary)',
      amount ? `Amount reference: ₹${amount}` : '',
      `Preferred tone: ${tone}`,
      `Language style: ${language}`,
    ].filter(Boolean);

    const systemInstruction = `You are a practical WhatsApp copywriter for Indian local businesses (salons, clinics, studios, repair shops, tutors, and freelancers).
Write concise, genuine, ready-to-send WhatsApp messages that sound like a real business owner wrote them—never robotic, never spammy, never full of shouting CAPS.
Keep each message compact (2 to 5 short lines, under 85 words). Use *bold* sparingly for a key offer or amount if helpful in WhatsApp formatting. Include at most 1–2 tasteful emojis per message.
Return strictly 3 meaningfully different variations:
1. Concise & direct
2. Warm & personal
3. Clear call-to-action (or slightly more polished/formal)
Do not include the UPI ID unless the goal relates to payments, dues, invoices, deposits, or booking confirmation.`;

    const prompt = `Write 3 ready-to-send WhatsApp messages for this goal:\n"${goal}"\n\nBusiness context:\n${contextLines.join('\n')}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: MESSAGES_SCHEMA,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Received an empty response from Gemini. Please try again.' });
      return;
    }

    let parsed: { messages?: Array<{ title?: string; tone?: string; body?: string }> };
    try {
      parsed = JSON.parse(rawText);
    } catch {
      res.status(502).json({ error: 'Could not parse generated messages. Please try again.' });
      return;
    }

    const messages = Array.isArray(parsed.messages)
      ? parsed.messages
          .filter((m) => m && typeof m.body === 'string' && m.body.trim().length > 0)
          .slice(0, 3)
          .map((m, idx) => ({
            id: `msg-${Date.now()}-${idx}`,
            title: typeof m.title === 'string' && m.title.trim() ? m.title.trim() : `Option ${idx + 1}`,
            tone: typeof m.tone === 'string' && m.tone.trim() ? m.tone.trim() : tone,
            body: m.body!.trim(),
          }))
      : [];

    if (messages.length === 0) {
      res.status(502).json({ error: 'No messages were returned. Please refine your goal and retry.' });
      return;
    }

    res.json({ messages });
  } catch (err: unknown) {
    const errorObj = err as { status?: number; message?: string };
    const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
    const message = errorObj?.message || 'Failed to generate messages.';

    if (status === 403 || status === 400 && /api[_ ]?key/i.test(message)) {
      res.status(status).json({
        error: 'Invalid or unauthorized API key. Please check your Gemini API key in Settings > Secrets.',
      });
      return;
    }
    if (status === 429) {
      res.status(429).json({
        error: 'Rate limit reached. Please wait a moment and try again.',
      });
      return;
    }

    console.error('Error in /api/ai/messages:', message);
    res.status(500).json({ error: 'Unable to generate messages right now. Please try again shortly.' });
  }
});

// Simple health endpoint (not shown in UI)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BizFlow server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
