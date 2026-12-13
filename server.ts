import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

interface CoachMessage {
  role: 'user' | 'assistant';
  text: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const code = Number((err as { status?: number }).status);
    if (Number.isFinite(code) && code >= 400) return code;
  }
  return 500;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateCoachAdvice(
  ai: GoogleGenAI,
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>,
  systemInstruction: string,
): Promise<string> {
  const attempts: Array<{ model: string; delayMs: number }> = [
    { model: 'gemini-4-hydrogen', delayMs: 0 },
    { model: 'gemini-4-hydrogen', delayMs: 600 },
    { model: 'gemini-3.1-flash-lite', delayMs: 400 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents,
        config: {
          systemInstruction,
        },
      });
      return (
        response.text?.trim() ||
        'Let me know which subject, topic, or class you are studying and I will help break it down step by step.'
      );
    } catch (err) {
      lastError = err;
      const status = getErrorStatus(err);
      if (status !== 503 && status !== 429 && status !== 500) {
        throw err;
      }
    }
  }
  throw lastError;
}

app.post('/api/coach', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Check your Settings > Secrets panel.',
      });
      return;
    }

    const question =
      typeof req.body?.question === 'string' && req.body.question.trim()
        ? req.body.question.trim().slice(0, 2000)
        : 'Give me a concise, practical 3-step revision plan based on my study dashboard.';

    const classLevel =
      typeof req.body?.classLevel === 'string' && req.body.classLevel.trim()
        ? req.body.classLevel.trim().slice(0, 60)
        : 'Any class / auto-detect';

    const rawHistory: CoachMessage[] = Array.isArray(req.body?.history)
      ? req.body.history
          .filter(
            (m: unknown): m is CoachMessage =>
              typeof m === 'object' &&
              m !== null &&
              ((m as CoachMessage).role === 'user' ||
                (m as CoachMessage).role === 'assistant') &&
              typeof (m as CoachMessage).text === 'string' &&
              (m as CoachMessage).text.trim().length > 0,
          )
          .slice(-8)
      : [];

    const summary = req.body?.summary ?? {};

    const systemInstruction = [
      'You are StudySprint Coach, a knowledgeable, patient academic tutor and study planner for students of every class and grade (from primary school Class 1-5, middle school Class 6-8, high school Class 9-12, to college and competitive exams).',
      'You can answer ANY study-related question across ALL subjects: Mathematics, Science, Physics, Chemistry, Biology, Computer Science, History, Geography, Civics, Economics, English, Literature, Languages, study techniques, exam preparation, worked examples, practice quizzes, flashcards, and revision schedules.',
      `Current student class/level setting: ${classLevel}. Match explanation depth, examples, and vocabulary to this level (or to whatever specific class/grade the student mentions in their question).`,
      'Below is the student’s current study tracker summary. Use these metrics whenever they ask about their study plan, progress, goals, time allocation, or weakest subject. If they ask a pure subject or concept question (like solving a math problem, explaining a science topic, or quizzing them), answer the subject question thoroughly without forcing unrelated dashboard stats into the explanation.',
      `Student dashboard summary:\n${JSON.stringify(summary)}`,
      'Formatting rules: Write clear, well-structured plain text with numbered steps, concise paragraphs, or clean hyphen bullets. Avoid raw markdown symbols like ** or ###.',
      'If the student asks something completely unrelated to studying, academics, or learning, politely steer them back to study topics.',
    ].join('\n\n');

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> =
      rawHistory.map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.text.slice(0, 2000) }],
      }));

    contents.push({
      role: 'user',
      parts: [{ text: question }],
    });

    const advice = await generateCoachAdvice(ai, contents, systemInstruction);

    res.json({
      advice,
      sources: [],
    });
  } catch (err: unknown) {
    const status = getErrorStatus(err);

    if (status === 400 || status === 403) {
      res.status(status).json({
        error:
          'Gemini API key permission error. Please check your GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }
    if (status === 429) {
      res.status(429).json({
        error:
          'Gemini API rate limit reached. Please wait a moment and try again.',
      });
      return;
    }
    if (status === 503) {
      res.status(503).json({
        error:
          'The AI coach is experiencing high demand right now. Please try again in a few seconds.',
      });
      return;
    }

    console.error('Error in /api/coach:', err);
    res.status(500).json({
      error: 'Unable to generate study advice right now. Please try again shortly.',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`StudySprint server running on http://0.0.0.0:${port}`);
  });
}

startServer();
