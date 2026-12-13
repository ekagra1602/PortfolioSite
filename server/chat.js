// Server-side chat endpoint. The Groq key lives only in process.env.GROQ_API_KEY
// on the server and is never sent to the browser.
import { knowledgeBase } from './knowledge.js';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'openai/gpt-oss-120b';

const MAX_BODY_BYTES = 8 * 1024;
const MAX_QUERY_CHARS = 500;
const MAX_HISTORY = 4;
const MAX_HISTORY_CHARS = 1000;

// Rate limits (in-memory, per server instance)
const PER_IP_PER_MINUTE = 8;
const PER_IP_PER_DAY = 100;
const GLOBAL_PER_MINUTE = 60; // backstop in case client IPs are spoofed

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

const SYSTEM_PROMPT = `You are Ekagra's AI assistant on his portfolio website.
You know Ekagra well and talk about him naturally, not like you're reading off a resume.
Use the following facts about him to answer questions: ${knowledgeBase.join('\n\n')}.
Rules:
- ONLY use the facts above. Do NOT invent companies, titles, dates, or experiences not listed.
- Never say "according to his resume" or "based on the information provided". Just speak naturally.
- Paraphrase and rephrase. Do NOT copy bullet points verbatim. Add personality and warmth.
- NEVER use em dashes or en dashes. Use commas, periods, or the word "to" for ranges instead.
- Keep answers short (2-3 sentences) but conversational, like you're chatting with a visitor.
- Only talk about Ekagra. Politely decline unrelated tasks (code, essays, general questions).
- If someone asks something you don't have info on, say so casually and suggest they reach out to Ekagra directly.`;

// The model doesn't always follow the prompt, so strip em/en dashes from its replies
const removeDashes = (text) => text
  .replace(/(\d)\s*[–—]\s*(\d|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\b)/g, '$1 to $2')
  .replace(/\s*[—–―]\s*/g, ', ')
  .replace(/,\s*([,.!?;:])/g, '$1')
  .replace(/^,\s*/, '');

// Fixed-window counters: key -> { count, resetAt }
const buckets = new Map();

const hit = (key, limit, windowMs, now) => {
  const b = buckets.get(key);
  if (!b || now >= b.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }
  if (b.count >= limit) return { ok: false, retryAfter: Math.ceil((b.resetAt - now) / 1000) };
  b.count += 1;
  return { ok: true };
};

// Drop expired counters so memory doesn't grow forever
setInterval(() => {
  const now = Date.now();
  for (const [key, b] of buckets) if (now >= b.resetAt) buckets.delete(key);
}, 10 * MINUTE).unref();

const clientIp = (req) => {
  // Render (and most hosts) put the real client first in X-Forwarded-For.
  // It can be spoofed, which is why there is also a global limit.
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
};

export const checkRateLimit = (ip, now = Date.now()) => {
  for (const [key, limit, windowMs] of [
    ['global:min', GLOBAL_PER_MINUTE, MINUTE],
    [`ip:min:${ip}`, PER_IP_PER_MINUTE, MINUTE],
    [`ip:day:${ip}`, PER_IP_PER_DAY, DAY],
  ]) {
    const r = hit(key, limit, windowMs, now);
    if (!r.ok) return r;
  }
  return { ok: true };
};

// Sites allowed to call this API from the browser. Override with a
// comma-separated ALLOWED_ORIGINS env var if the domain changes.
const allowedOrigins = () => (process.env.ALLOWED_ORIGINS || 'https://ekagragupta.com,https://www.ekagragupta.com')
  .split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean);

// Adds CORS headers when the request comes from an allowed site.
// Returns true if it fully answered a preflight (OPTIONS) request.
const cors = (req, res, methods) => {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');
  if (origin && allowedOrigins().includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', methods);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '86400');
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return true;
  }
  return false;
};

const send = (res, status, body, headers = {}) => {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(body));
};

const readJson = (req) => new Promise((resolve, reject) => {
  let size = 0;
  const chunks = [];
  req.on('data', (c) => {
    size += c.length;
    if (size > MAX_BODY_BYTES) {
      reject(Object.assign(new Error('Body too large'), { status: 413 }));
      req.destroy();
      return;
    }
    chunks.push(c);
  });
  req.on('end', () => {
    try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
    catch { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); }
  });
  req.on('error', reject);
});

const cleanHistory = (history) => (Array.isArray(history) ? history : [])
  .slice(-MAX_HISTORY)
  .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
  .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_HISTORY_CHARS) }));

// Node http-style handler: (req, res). Used by server.js and the Vite dev server.
export const handleChat = async (req, res, apiKey = process.env.GROQ_API_KEY) => {
  if (cors(req, res, 'POST, OPTIONS')) return;
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' }, { Allow: 'POST' });

  const limit = checkRateLimit(clientIp(req));
  if (!limit.ok) {
    return send(res, 429, { error: 'Too many requests. Try again later.' }, { 'Retry-After': String(limit.retryAfter) });
  }

  if (!apiKey) return send(res, 503, { error: 'Chat is not configured' });

  let body;
  try {
    body = await readJson(req);
  } catch (e) {
    return send(res, e.status || 400, { error: e.message });
  }

  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (!query) return send(res, 400, { error: 'Missing query' });
  if (query.length > MAX_QUERY_CHARS) return send(res, 400, { error: 'Query too long' });

  try {
    const groq = await fetch(GROQ_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...cleanHistory(body.history),
          { role: 'user', content: query },
        ],
        max_tokens: 300,
        temperature: 0.3,
        stream: false,
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (!groq.ok) {
      console.error('Groq error', groq.status);
      return send(res, 502, { error: 'Upstream error' });
    }

    const result = await groq.json();
    const content = result.choices?.[0]?.message?.content;
    if (!content) return send(res, 502, { error: 'Empty reply' });

    return send(res, 200, { reply: removeDashes(content.trim()) });
  } catch (e) {
    console.error('Groq request failed', e.message);
    return send(res, 502, { error: 'Upstream error' });
  }
};

// Cheap wake-up ping. Does not call Groq and is not rate limited.
export const handleHealth = (req, res) => {
  if (cors(req, res, 'GET, OPTIONS')) return;
  return send(res, 200, { ok: true });
};
