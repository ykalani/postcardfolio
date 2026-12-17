export const modelName = 'gemini-3.5-flash-lite';
const instruction = `You power a Finder where every search reveals a working app. Interpret even a single word, question or unusual idea as a request for an interactive browser app about that subject. For a named product, build an original local tool with the relevant functionality. Return an app even for vague queries. Output only one complete HTML document from <!doctype html> to </html>, without markdown. Give it a short title. Use inline CSS and plain JS, responsive from 300px, system fonts and accessible controls. Implement functional interactions and realistic initial state. Use canvas or inline SVG for graphics. Use a polished design appropriate to the request. No imports, network, external assets, navigation, storage, secrets or privileged APIs. Use in-memory data. Label simulated data clearly. If a server is required build a working local prototype.`;

export function requestApp(key, query, previous, signal, model = modelName) {
  const contents = [];
  if (previous) contents.push(
    {role:'user', parts:[{text:'Here is the previous app.'}]},
    {role:'model', parts:[{text:previous}]}
  );
  contents.push({role:'user', parts:[{text:query}]});
  return fetch('https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(model) + ':streamGenerateContent?alt=sse', {
    method:'POST', signal,
    headers:{'x-goog-api-key':key,'Content-Type':'application/json'},
    body:JSON.stringify({systemInstruction:{parts:[{text:instruction + ' Finish within 12000 tokens.'}]},contents,
      generationConfig:{maxOutputTokens:16384}})
  });
}

export function requestGroq(key, query, previous, signal) {
  const messages = [{role:'system', content:instruction + ' Keep the complete app under 3200 tokens.'}];
  if (previous) messages.push(
    {role:'user', content:'Here is the previous app.'},
    {role:'assistant', content:previous}
  );
  messages.push({role:'user', content:query});
  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method:'POST', signal,
    headers:{Authorization:'Bearer ' + key, 'Content-Type':'application/json'},
    body:JSON.stringify({model:'openai/gpt-oss-120b', messages, stream:true,
      reasoning_effort:'low', include_reasoning:false, max_completion_tokens:4096})
  });
}

export async function readApp(response, progress) {
  if (!response.ok) {
    throw Error(({
      400:'Check your request and try again.',
      401:'The provider rejected the API key. Check connection settings.',
      403:'Access denied. Check model permissions.',
      413:'This app is too large to revise. Try a smaller app.',
      429:'Generation limit reached. Try again later or use a personal key.',
      503:'Connect a provider to generate your app.'
    })[response.status] || 'Generation failed. Please retry.');
  }
  let raw = '', pending = '';
  function consume(line) {
    if (!line.startsWith('data:')) return;
    const data = line.slice(5).trim();
    if (!data || data === '[DONE]') return;
    const event = JSON.parse(data);
    const choice = event.choices?.[0];
    const candidate = event.candidates?.[0];
    if ((choice?.finish_reason && choice.finish_reason !== 'stop') || event.error || event.promptFeedback?.blockReason ||
        (candidate?.finishReason && candidate.finishReason !== 'STOP')) {
      throw Error('Generation stopped early. Try a simpler prompt.');
    }
    if (choice?.delta?.content) raw += choice.delta.content;
    for (const part of candidate?.content?.parts || []) {
      if (!part.thought && part.text) raw += part.text;
    }
    if (raw.length > 160000) throw Error('App too large. Try a smaller request.');
    progress(raw.length);
  }
  for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
    const lines = (pending + chunk).split('\n');
    pending = lines.pop();
    lines.forEach(consume);
  }
  consume(pending);
  const html = raw.trim().replace(/^```(?:html)?\s*/i,'').replace(/\s*```$/,'').trim();
  if (!/^(?:<!doctype html>\s*)?<html\b[\s\S]*<\/html>$/i.test(html)) {
    throw Error('Incomplete app received. Please retry.');
  }
  return html;
}

// Keep sandboxed apps that expect Web Storage working without granting origin access.
function setupPreview() {
  const report = () => parent.postMessage('forge-script-error', '*');
  addEventListener('error', report);
  addEventListener('unhandledrejection', report);
  for (const name of ['localStorage','sessionStorage']) {
    const entries = new Map();
    Object.defineProperty(window, name, {value:{
      get length() { return entries.size; },
      key: index => [...entries.keys()][index] ?? null,
      getItem: key => entries.get(String(key)) ?? null,
      setItem: (key,value) => entries.set(String(key),String(value)),
      removeItem: key => entries.delete(String(key)),
      clear: () => entries.clear()
    }});
  }
}

export function preview(html, embedded = false) {
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">` +
    (embedded ? '<script>(' + setupPreview.toString() + ')()</script>' : '') +
    html.replace(/^<!doctype html>/i,'');
}
