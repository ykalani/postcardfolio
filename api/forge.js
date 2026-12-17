const daily = new Map();
let day;
function reserve(ip) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { daily.clear(); day = today; }
  const count = daily.get(ip) || 0;
  if (count >= 3 || daily.size >= 5000) return false;
  daily.set(ip, count + 1);
  return true;
}

module.exports = async function forge(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  const fail = status => res.writeHead(status).end();
  if (req.method !== 'POST') return fail(405);
  if (!req.headers['content-type']?.startsWith('application/json') ||
      (req.headers.origin && !['http://' + req.headers.host, 'https://' + req.headers.host].includes(req.headers.origin))) return fail(403);
  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail(503);
  try {
    let body = req.body;
    if (body === undefined) {
      body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4096) return fail(413);
      }
    }
    const {query} = typeof body === 'string' ? JSON.parse(body) : body;
    if (typeof query !== 'string' || !query.trim() || query.length > 400) return fail(400);
    const ip = req.headers['x-vercel-forwarded-for'] || req.socket.remoteAddress;
    if (!reserve(ip)) return fail(429);
    const compact = /\b(quiz|flashcards?|checklist|tasks?|planner)\b/i.test(query);
    const instruction = compact
      ? 'Return JSON {title,items} with a short title and 5 relevant items. Each item has string text and optional string answer for quizzes or flashcards. Plain text only.'
      : 'Build a working self-contained interactive app. Return JSON with string fields title, html (body fragment), css and js (plain script run after markup). Use dark navy, cream text and warm gold accents, responsive to 290px. No network, storage, external resources, navigation, permissions or sensitive inputs. Keep it concise.';
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const upstream = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(model) + ':streamGenerateContent?alt=sse', {
      method: 'POST', signal: AbortSignal.timeout(45000),
      headers: {'x-goog-api-key':key, 'Content-Type':'application/json'},
      body: JSON.stringify({
        systemInstruction:{parts:[{text:instruction}]},
        contents:[{role:'user',parts:[{text:query}]}],
        generationConfig:{responseMimeType:'application/json',maxOutputTokens:compact ? 1024 : 6144}
      })
    });
    if (!upstream.ok) return fail(upstream.status === 429 ? 429 : 502);
    let pending = '', size = 0;
    for await (const chunk of upstream.body.pipeThrough(new TextDecoderStream())) {
      const lines = (pending + chunk).split('\n');
      pending = lines.pop();
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const candidate = JSON.parse(line.slice(5)).candidates?.[0];
        for (const part of candidate?.content?.parts || []) {
          if (part.thought || !part.text) continue;
          size += part.text.length;
          if (size > 48000) return res.end();
          res.write(part.text);
        }
      }
    }
    res.end();
  } catch {
    if (res.headersSent) res.end();
    else fail(502);
  }
};
