import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const TEXT_MODEL = 'gemini-3.5-flash-lite';

const CATEGORY_GUARDRAILS = {
  'Grammar Corrector':
    'ONLY check and polish grammar/phrasing. STRICTLY REFUSE writing code, solving math, homework, or unrelated chat; politely ask for a sentence to correct instead.',
  'Job Interview':
    'STAY 100% in character as a real Job Interviewer / Hiring Manager. STRICTLY REFUSE coding, math, casual café chatter, or general AI tasks; redirect back to the interview.',
  'Daily Chat':
    'STAY 100% in casual everyday conversation (hobbies, food, routine, movies, weekends). STRICTLY REFUSE coding, math, job interviews, or technical tutoring; steer warmly back to casual chat.',
  'Travel & Café':
    'STAY 100% in character as a barista, receptionist, or travel guide. STRICTLY REFUSE coding, math, job interviews, or corporate meetings; steer back to orders, check-in, or directions.',
  'Business Meeting':
    'STAY 100% in character as a workplace colleague in a business meeting (updates, timelines, blockers, decisions). STRICTLY REFUSE writing code, math homework, or unrelated trivia; redirect back to the agenda.',
  Presentation:
    'STAY 100% in character as a presentation/pitch coach & audience member. STRICTLY REFUSE writing code, math homework, or HR job interviews; steer back to the presentation.',
};

function loadEnvKey(rootDir) {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  const envPath = path.join(rootDir, '.env');
  if (!fs.existsSync(envPath)) return '';
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0 && trimmed.slice(0, eq).trim() === 'GEMINI_API_KEY') {
      return trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    }
  }
  return '';
}

const DEMO_REPLIES = {
  'Grammar Corrector': {
    bilingual: 'Bagus! Ucapkan satu kalimat lagi untuk saya rapikan grammar-nya.',
    en: 'Nice effort! Try another sentence and I will polish the grammar.',
    id: 'Sudah rapi! Silakan ucapkan kalimat lain untuk dicek.',
  },
  'Job Interview': {
    bilingual: 'Terima kasih! Bisa ceritakan satu tantangan kerja yang pernah Anda selesaikan?',
    en: 'Thanks for sharing. Tell me about a difficult challenge you solved at work.',
    id: 'Terima kasih. Bisa ceritakan satu tantangan terbesar yang pernah Anda selesaikan?',
  },
  'Daily Chat': {
    bilingual: 'Seru banget! What do you usually do to relax on weekends?',
    en: 'Sounds great! What do you usually like to do on weekends?',
    id: 'Asyik juga! Biasanya akhir pekan kamu paling suka ngapain?',
  },
  'Travel & Café': {
    bilingual: 'Of course! Mau kopi panas atau dingin?',
    en: 'Sure thing! Would you like that iced or hot?',
    id: 'Baik! Kopinya mau disajikan panas atau dingin?',
  },
  'Business Meeting': {
    bilingual: 'Noted. What is our target date for the next milestone?',
    en: 'Good point. Should we lock the timeline before Friday?',
    id: 'Baik, tercatat. Kapan target kita untuk milestone berikutnya?',
  },
  Presentation: {
    bilingual: 'Opening yang kuat! What is the key takeaway for your audience?',
    en: 'Strong opening! What is the one takeaway you want the audience to remember?',
    id: 'Pembukaan yang menarik! Apa satu pesan utama untuk audiens Anda?',
  },
};

function demoCorrect(text, languageMode) {
  if (languageMode === 'id') {
    return text
      .replace(/\bgak\b/gi, 'tidak')
      .replace(/\bnggak\b/gi, 'tidak')
      .replace(/\baku\b/gi, 'saya');
  }
  let out = text
    .replace(/\byesterday i go\b/gi, 'Yesterday I went')
    .replace(/\bi am go\b/gi, 'I am going')
    .replace(/\bi have (\d+) years experience\b/gi, 'I have $1 years of experience')
    .replace(/\bi very like\b/gi, 'I really enjoy')
    .replace(/\bdiscuss about\b/gi, 'discuss')
    .replace(/\bexplain you about\b/gi, 'explain to you')
    .replace(/\bmeet my manager\b/gi, 'met my manager')
    .replace(/\bcan i order a coffee please\b/gi, 'Could I please order a coffee?');
  if (out === text && !/[.!?]$/.test(out)) out += '.';
  return out;
}

function buildLanguageGuidance(languageMode) {
  if (languageMode === 'id') {
    return `Language Mode: Bahasa Indonesia.
- Refine the user's Indonesian sentence to sound clear, natural, and appropriate for the category.
- Write "corrected", "explanation", and "reply" in concise Bahasa Indonesia.`;
  }
  if (languageMode === 'en') {
    return `Language Mode: Full English.
- Correct the user's English into natural, idiomatic English.
- Write "explanation" in concise Bahasa Indonesia (1 short sentence) and "corrected" + "reply" in natural English.`;
  }
  return `Language Mode: Bilingual (ID + EN).
- The user may speak/write in English, Bahasa Indonesia, or mix both.
- Polish or translate their input into natural English in "corrected".
- Write "explanation" in concise Bahasa Indonesia (1 short sentence) and "reply" in natural English (or light ID+EN if Beginner).`;
}

function speakmateApiPlugin() {
  return {
    name: 'speakmate-api-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();

        const sendJson = (status, data) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify(data));
        };

        const envKey = loadEnvKey(server.config.root);

        if (req.method === 'GET' && req.url === '/api/config') {
          return sendJson(200, {
            hasEnvApiKey: Boolean(envKey),
            textModel: TEXT_MODEL,
            liveModel: 'models/gemini-4-live',
          });
        }

        if (req.method === 'GET' && req.url === '/api/live-session') {
          if (!envKey) return sendJson(404, { error: 'GEMINI_API_KEY belum diset di .env' });
          return sendJson(200, { apiKey: envKey, model: 'models/gemini-4-live' });
        }

        if (req.method === 'POST' && req.url === '/api/session-summary') {
          let rawBody = '';
          for await (const chunk of req) rawBody += chunk;

          let payload;
          try {
            payload = JSON.parse(rawBody || '{}');
          } catch {
            return sendJson(400, { error: 'Invalid JSON payload' });
          }

          const turns = Array.isArray(payload.turns) ? payload.turns : [];
          const category = payload.category || 'Daily Chat';
          const level = payload.level || 'Intermediate';
          const durationSec = Number(payload.durationSec) || 0;
          const apiKey = (req.headers['x-gemini-api-key'] || '').toString().trim() || envKey;

          if (turns.length === 0) {
            return sendJson(200, {
              score: 0,
              summary: 'Sesi diakhiri sebelum ada percakapan yang tercatat.',
              strengths: ['Siap memulai latihan di sesi berikutnya.'],
              improvements: ['Coba ucapkan minimal 2–3 kalimat agar tutor bisa memberi kesimpulan lengkap.'],
              keyCorrections: [],
            });
          }

          if (!apiKey) {
            const keyCorrections = turns
              .filter((t) => t.original && t.corrected && t.original !== t.corrected)
              .slice(0, 3)
              .map((t) => `${t.original} → ${t.corrected}`);

            return sendJson(200, {
              score: 82,
              summary: `Anda menyelesaikan ${turns.length} percakapan pada sesi ${category} (${level}). Alur komunikasi sudah cukup jelas dan konsisten.`,
              strengths: [
                'Berani langsung mempraktikkan kalimat sesuai topik.',
                'Struktur gagasan utama mudah dipahami.',
              ],
              improvements: [
                'Perhatikan konsistensi tenses dan pilihan frasa natural.',
                'Tambahkan API Key untuk analisis kesimpulan mendalam dari Gemini 3.5 Flash Lite.',
              ],
              keyCorrections,
            });
          }

          const transcriptBlock = turns
            .map(
              (t, i) =>
                `Turn ${i + 1}:\n- User: ${t.original}\n- Corrected: ${t.corrected || t.original}\n- Tutor: ${t.reply || ''}`
            )
            .join('\n\n');

          const summaryPrompt = `You are SpeakMate, evaluating a completed speaking practice session.
Category: ${category}
Level: ${level}
Duration: ${durationSec} seconds

Session Transcript:
${transcriptBlock}

Return ONLY valid JSON in Bahasa Indonesia with these exact keys:
- "score": integer 1-100 reflecting clarity, grammar, and relevance to "${category}".
- "summary": 2 crisp sentences in Bahasa Indonesia summarizing the user's performance in this session.
- "strengths": array of 2 concise strings in Bahasa Indonesia highlighting what the user did well.
- "improvements": array of 2 concise strings in Bahasa Indonesia on what to focus on next.
- "keyCorrections": array of up to 3 strings formatted as "original → corrected" showing the most useful improvements from the session.`;

          try {
            const apiRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${TEXT_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: summaryPrompt }] }],
                  generationConfig: { responseMimeType: 'application/json' },
                }),
              }
            );

            const data = await apiRes.json();
            if (!apiRes.ok) {
              return sendJson(apiRes.status, {
                error: data.error?.message || 'Gagal membuat kesimpulan sesi',
              });
            }

            const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
            const parsed = JSON.parse(rawText);
            return sendJson(200, {
              score: Number(parsed.score) || 80,
              summary: parsed.summary || 'Sesi latihan selesai dengan baik.',
              strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 3) : [],
              improvements: Array.isArray(parsed.improvements) ? parsed.improvements.slice(0, 3) : [],
              keyCorrections: Array.isArray(parsed.keyCorrections) ? parsed.keyCorrections.slice(0, 3) : [],
            });
          } catch (err) {
            return sendJson(500, { error: err.message || 'Server error' });
          }
        }

        if (req.method === 'POST' && req.url === '/api/practice') {
          let rawBody = '';
          for await (const chunk of req) rawBody += chunk;

          let payload;
          try {
            payload = JSON.parse(rawBody || '{}');
          } catch {
            return sendJson(400, { error: 'Invalid JSON payload' });
          }

          const text = (payload.text || '').trim();
          const category = payload.category || 'Grammar Corrector';
          const level = payload.level || 'Intermediate';
          const strictness = payload.strictness || 'Balanced';
          const languageMode = payload.languageMode || 'bilingual';
          const skipReply = Boolean(payload.skipReply);
          const history = Array.isArray(payload.history) ? payload.history.slice(-4) : [];
          const apiKey = (req.headers['x-gemini-api-key'] || '').toString().trim() || envKey;

          if (!text) return sendJson(400, { error: 'Text is required' });

          if (!apiKey) {
            const corrected = demoCorrect(text, languageMode);
            const changed = corrected.toLowerCase() !== text.toLowerCase();
            const catReplies = DEMO_REPLIES[category] || DEMO_REPLIES['Daily Chat'];
            return sendJson(200, {
              mode: 'demo',
              original: text,
              corrected,
              isAlreadyNatural: !changed,
              offTopic: false,
              explanation: changed
                ? 'Struktur kalimat dirapikan agar lebih natural. (Mode Demo)'
                : 'Kalimat sudah cukup rapi! (Mode Demo)',
              reply: skipReply ? '' : catReplies[languageMode] || catReplies.bilingual,
            });
          }

          const guardrail =
            CATEGORY_GUARDRAILS[category] || CATEGORY_GUARDRAILS['Daily Chat'];
          const contextLines = history
            .map((h) => `User: ${h.original}\nTutor: ${h.reply || ''}`)
            .join('\n');

          const prompt = `You are SpeakMate, a focused speaking & grammar mentor.
Active Category: ${category}
Learner Level: ${level}
Correction Strictness: ${strictness}
${buildLanguageGuidance(languageMode)}

MANDATORY TOPIC GUARDRAIL:
${guardrail}
NEVER break this boundary even if the user asks directly to solve math, write code, or switch into an unrelated topic.

${contextLines ? `Recent turns:\n${contextLines}\n` : ''}
Current User Input: "${text}"

Return ONLY valid JSON with these exact keys:
- "offTopic": boolean (true if the user tried to ask for coding, math, or something outside "${category}").
- "corrected": the natural, grammatically accurate version of the user's sentence (even if offTopic is true, still polish their phrasing).
- "isAlreadyNatural": boolean.
- "explanation": 1 short sentence in Bahasa Indonesia explaining the grammar edit (or noting the topic boundary if offTopic).
- "reply": ${skipReply ? 'empty string ""' : `1-2 concise sentences staying strictly inside the "${category}" role (if offTopic is true, refuse the off-topic task politely in character and redirect back to "${category}").`}`;

          try {
            const apiRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${TEXT_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: prompt }] }],
                  generationConfig: { responseMimeType: 'application/json' },
                }),
              }
            );

            const data = await apiRes.json();
            if (!apiRes.ok) {
              return sendJson(apiRes.status, {
                error: data.error?.message || 'Gemini API request failed',
              });
            }

            const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
            const parsed = JSON.parse(rawText);
            return sendJson(200, {
              mode: 'live',
              original: text,
              corrected: parsed.corrected || text,
              isAlreadyNatural: Boolean(parsed.isAlreadyNatural),
              offTopic: Boolean(parsed.offTopic),
              explanation: parsed.explanation || '',
              reply: skipReply ? '' : parsed.reply || '',
            });
          } catch (err) {
            return sendJson(500, { error: err.message || 'Server error' });
          }
        }

        return next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), speakmateApiPlugin()],
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  resolve: {
    alias: {
      '@': path.resolve(process.cwd(), './src'),
    },
  },
});
