import { buildGeneratedApp } from "./generator.js";

const instant = /^(?:a |open |make )?(calculator|calc|notes?|notepad|todo|tasks?|timer|pomodoro|dashboard|chat|browser|paint|snake|retro snake arcade|music|weather|producer.consumer)( app| game| player| simulator)?$/i;
const cache = new Map();

function escape(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function fromResponse(raw, local) {
  const result = JSON.parse(raw);
  if (typeof result.title !== "string" || !result.title.trim()) throw Error();
  const title = result.title.slice(0, 60);
  const base = {...local, kind:"custom", title, icon:"box", window:{width:600,height:520}};
  if (Array.isArray(result.items) && result.items.length) {
    const rows = result.items.slice(0, 12).map(({text, answer}) => answer
      ? '<details><summary>' + escape(text) + '</summary><p>' + escape(answer) + '</p></details>'
      : '<label><input type="checkbox"> ' + escape(text) + '</label>');
    return {...base, html:'<h2>' + escape(title) + '</h2>' + rows.join(""), js:"",
      css:"label,details{display:block;margin:10px;padding:14px;background:#314253;border-radius:12px}summary,label{cursor:pointer}label:has(:checked){text-decoration:line-through;opacity:.6}"};
  }
  if (!result.html || ![result.html,result.css,result.js].every(v => typeof v === "string")) throw Error();
  return {...base, html:result.html, css:result.css, js:result.js};
}

export async function generate(query, count, status) {
  const local = buildGeneratedApp(query, count);
  if (instant.test(query)) return local;
  if (cache.has(query)) return fromResponse(cache.get(query), local);
  const quotaKey = "forge-uses-" + new Date().toISOString().slice(0, 10);
  let uses = 0;
  try { uses = Number(localStorage.getItem(quotaKey)) || 0; } catch {}
  status("Connecting to Gemini…");
  try {
    if (uses >= 3) throw Error("429");
    const response = await fetch("/api/forge", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({query}), signal:AbortSignal.timeout(50000)
    });
    if (!response.ok) throw Error(String(response.status));
    let raw = "";
    for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
      raw += chunk;
      status("Building your app · " + raw.length.toLocaleString() + " characters received");
    }
    const result = fromResponse(raw, local);
    if (cache.size >= 20) cache.delete(cache.keys().next().value);
    cache.set(query, raw);
    try { localStorage.setItem(quotaKey, String(uses + 1)); } catch {}
    return result;
  } catch (error) {
    const reason = error.message === "429" ? "AI limit reached" : "AI unavailable";
    if (local.title === "Forge Console") {
      status(reason + ". Try Calculator, Notes, Paint or Snake.");
      return null;
    }
    local.title += " · " + reason + " · local template";
    return local;
  }
}

export function frameSource(def) {
  const css = def.css.replaceAll("{{ID}}", "preview");
  return `<!doctype html><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
    <style>html,body{height:100%;margin:0;color-scheme:dark;font:15px system-ui;color:#fff6de;background:#192635}*{box-sizing:border-box}button{cursor:pointer}${css}</style>
    <body data-window-id="preview">${def.html}<script>(()=>{const container=document.body;
    ${def.js}
    })()</script>`;
}
