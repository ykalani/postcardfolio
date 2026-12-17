const attempts = new Map();
let minute;
function reserve(ip) {
  const now = Math.floor(Date.now() / 60000);
  if (now !== minute) { attempts.clear(); minute = now; }
  const count = attempts.get(ip) || 0;
  if (count >= 6 || attempts.size >= 5000) return false;
  attempts.set(ip, count + 1);
  return true;
}

module.exports = async function forge(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const fail = status => res.writeHead(status).end();
  const groq = process.env.GROQ_API_KEY?.trim().replace(/(?:\\[nr])+$/, '').trim();
  const key = (process.env.GEMINI_API_KEY || process.env.app_forge || '').trim();
  if (req.method === 'GET') {
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({configured:Boolean(groq || key), provider:groq ? "GPT-OSS 120B" : key ? "Gemini" : null}));
  }
  if (req.method !== 'POST') return fail(405);
  if (!req.headers['content-type']?.startsWith('application/json') ||
      (req.headers.origin && !['http://' + req.headers.host, 'https://' + req.headers.host].includes(req.headers.origin))) return fail(403);
  if (!groq && !key) return fail(503);
  let body = req.body;
  try {
    if (body === undefined) {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 800000) return fail(413);
        chunks.push(chunk);
      }
      body = Buffer.concat(chunks).toString();
    }
    if (typeof body === 'string') body = JSON.parse(body);
  } catch { return fail(400); }
  const {query, previous = ''} = body || {};
  if (typeof query !== 'string' || !query.trim() || query.length > 4000 ||
      typeof previous !== 'string' || previous.length > 160000) return fail(400);
  if (!reserve(req.headers['x-vercel-forwarded-for'] || req.socket.remoteAddress)) return fail(429);

  const controller = new AbortController();
  res.once('close', () => controller.abort());
  try {
    const {requestApp, requestGroq} = await import('../yashOS/live.js');
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(110000)]);
    let response;
    if (groq) {
      try {
        response = await requestGroq(groq, query, previous, signal);
      } catch (error) {
        if (!key || signal.aborted) throw error;
      }
    }
    // Never mix two streams or retry a cancelled request.
    if (!response || (key && [401,403,413,429,500,502,503,504].includes(response.status))) {
      await response?.body?.cancel();
      response = await requestApp(key, query, previous, signal, process.env.GEMINI_MODEL);
    }
    if (!response.ok) {
      const {error} = await response.json().catch(() => ({}));
      const reason = error?.details?.find(d => d.reason)?.reason;
      console.error('Forge upstream', response.status,
        /^[A-Z_]+$/.test(reason) ? reason : 'NO_REASON');
      return fail([400,401,403,413,429].includes(response.status) ? response.status : 502);
    }
    res.setHeader('Content-Type','text/event-stream; charset=utf-8');
    for await (const chunk of response.body) res.write(chunk);
    res.end();
  } catch (error) {
    console.error('Forge runtime', error.name, error.code);
    if (res.headersSent) res.end();
    else if (!res.destroyed) fail(502);
  }
};
