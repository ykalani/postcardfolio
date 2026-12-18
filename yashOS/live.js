export const symbols = {
  calculator:'🧮', money:'💰', clock:'⏱️', calendar:'📅', music:'🎵', drawing:'🎨',
  camera:'📷', game:'🎮', puzzle:'🧩', dice:'🎲', sports:'🏀', fitness:'🏋️',
  notes:'📝', tasks:'✅', books:'📚', code:'💻', chart:'📊', science:'🔬',
  space:'🪐', map:'🗺️', travel:'✈️', weather:'🌤️', plants:'🌱', animals:'🐾',
  food:'🍳', sound:'🎧', tools:'🛠️', search:'🔎', messages:'💬', design:'✏️'
};

const fruitSwipe = /fruit[\s-]*(?:ninja|slash|slice|slicing)|(?:slice|slash|cut|swipe|slicing).*fruit/i;

const flight = /\b(?:flappy(?:[ -]?bird)?|(?:tap|flap)[ -]to[ -]fly)\b/i;
const timer = /\b(?:pomodoro|focus[ -]timer|countdown[ -]timer)\b/i;

export function controlHint(query) {
  if (fruitSwipe.test(query)) return 'Drag across fruit to slice';
  if (flight.test(query)) return 'Tap or press Space to fly';
  return 'Application';
}

// Size the playfield before inline scripts measure a default 300 x 150 canvas.
export function fitPlayfield(html, query) {
  if (!(fruitSwipe.test(query) || flight.test(query)) || !/<canvas\b/i.test(html) || /<style data-playfield>/i.test(html)) return html;
  const css = '<style data-playfield>html,body{margin:0;height:100%;overflow:hidden}canvas:first-of-type{display:block;width:100vw;height:100vh;touch-action:none}</style>';
  const start = /<head\b[^>]*>/i.test(html) ? /<head\b[^>]*>/i : /<html\b[^>]*>/i;
  return html.replace(start, tag => tag + css);
}

function instruction(query, previous, viewport) {
  const space = viewport
    ? `The embedded viewport starts at ${viewport.width} × ${viewport.height} CSS pixels. Fit this space without browser chrome or a second app frame. Recompute layout when it resizes.`
    : 'Fit the embedded viewport and adapt to resizing.';
  const slicing = fruitSwipe.test(query);
  const canvas = flight.test(query) || slicing || /\b(?:canvas|arcade|game|snake|pong|drawing|paint|sketch)\b/i.test(query);
  const patterns = [space];
  if (timer.test(query)) patterns.push('Use an absolute deadline based on Date.now(). Every tick recompute remainingMs=max(0,deadline-Date.now()), show ceil(remainingMs/1000) as MM:SS. Never decrement once per callback. Use one scheduler, pause saves remaining time, resume rebuilds the deadline, reset stops and restores configured duration. Refresh on visibilitychange. For Pomodoro label Focus (25 min) or Break (5 min), show an accurate progress ring and session count, switch phases once at zero and allow editing both durations while stopped.');
  if (flight.test(query)) patterns.push('Original tap-to-fly canvas game. Paint a layered sky, distant ridges and a right-facing glider. Show the first obstacle and Tap or Space hint before play. Start on pointerdown or Space (preventDefault, ignore repeats); each input sets vy=-0.68*H. Use seconds dt=min(0.033,elapsedMs/1000), vy+=2.15*H*dt, y+=vy*dt. Player x=.22*W, first gate at .76*W; move gates left at .32*W per second, spacing .5*W, gap .36*H with center between .34*H and .66*H. Score once per gate. On collision freeze with score and restart hint. Next input resets and lifts. One loop across restarts.');
  if (canvas) patterns.push(`For canvas: fill the available area, zero body margins, no scrolling. Size the buffer from the canvas rect on resize. Use CSS pixel coordinates throughout, scale the context once per resize for devicePixelRatio. Use pointer events, touch-action:none, pointer capture and client coordinates minus the canvas rect. One requestAnimationFrame loop, capped delta time, bounded particles. Draw a useful first frame immediately.`);
  if (slicing) patterns.push(`Build an original fruit-slicing game with its own name and art. Use one canvas with CSS width:100vw;height:100vh. Read W=innerWidth,H=innerHeight on startup and resize. Each frame first fill the canvas with a teal-to-indigo sky gradient and curved hills. Until first input draw three sliceable fruit at mid-height with a Swipe to slice hint. Never show an empty opening screen. Draw colorful fruit with attached leaves and highlights, a short fading swipe trail and juice flecks on hit. Show score and Restart as compact HTML overlays.
Use this exact motion pattern to fit any canvas W by H: spawn a fruit on first press then every 500 ms. Position from age t=(performance.now()-birth)/2000, in [0,1]. Set y=H*(1.07-3.45*t*(1-t)), x=W*(start+drift*t), start random in [.2,.8], drift in [-.12,.12]. Radius clamp 24–46 CSS px. Cull ONLY when t>1 or sliced. No separate gravity or velocity. Draw a visible swipe hint before play.
For each pointermove while pressed, test the segment from the previous point A to current B against every fruit center C: D=B-A, u=clamp(dot(C-A,D)/(dot(D,D)||1),0,1), hit if distance(C,A+u*D)<=radius. Score once and remove the fruit. Then update A. Use touch-action:none and clear on release/cancel. No other modes.`);
  const goal = previous
    ? 'Revise the supplied app according to the last message. Preserve its working features, identity and layout unless the user requests changes.'
    : 'Turn a Finder search into an immediately useful interactive app. Infer a concrete activity even from one word. For example, "moon" could be a phase explorer with a date scrubber. Honor explicit details first.';
  return `${goal}
${patterns.join('\n')}
Choose one core activity and make it work end to end. Open directly into a usable state with relevant sample data or a playable scene. Make the primary action obvious and give immediate visible feedback. Implement every visible control. Handle empty input and allow reset where appropriate.
For games, use original art and names. Start play on user input, support touch and keyboard where applicable, and include restart. Pause when out of view.
Tailor the layout, typography, color and illustration to the subject. Give the actual workspace most of the screen. Avoid landing pages, generic dashboard cards, fake navigation and placeholder text. Use fluid sizing from 300px wide, readable contrast, labeled controls and touch and keyboard input.
Use plain inline CSS and JS, canvas or inline SVG. Put scripts at the end of body. Initialize state before calling any functions, use explicit DOM selectors and avoid global variable names. Guard canvas dimensions against zero and handle resizing. No network, external assets, imports, storage, navigation, eval, dialogs or privileged APIs. Keep state in memory. Label simulated data. For services or named products create an original working local prototype.
Return only one complete HTML document, without markdown. Start with <!doctype html><html data-icon="KEY"><head><title>Short name</title>. Choose KEY from ${Object.keys(symbols).join(', ')} or use initials if none fit. Aim for 1200–1800 tokens. Simplify secondary features to finish the script and close </html>.`;
}

export function requestGroq(key, query, previous, signal, viewport) {
  const messages = [{role:'system', content:instruction(query, previous, viewport)}];
  if (previous) messages.push(
    {role:'user', content:'Here is the previous app.'},
    {role:'assistant', content:previous}
  );
  messages.push({role:'user', content:query});
  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method:'POST', signal,
    headers:{Authorization:'Bearer ' + key, 'Content-Type':'application/json'},
    body:JSON.stringify({model:'openai/gpt-oss-120b', messages, stream:true,
      reasoning_effort:'low', include_reasoning:false, max_completion_tokens:3072})
  });
}

export async function readApp(response, progress) {
  if (!response.ok) {
    throw Error(({
      400:'Check your request and try again.',
      401:'Groq rejected the server key.',
      403:'Access denied. Check model permissions.',
      413:'This app is too large to revise. Try a smaller app.',
      429:'Generation limit reached. Try again later.',
      503:'App generation is unavailable.'
    })[response.status] || 'Generation failed. Please retry.');
  }
  let raw = '', pending = '';
  function consume(line) {
    if (!line.startsWith('data:')) return;
    const data = line.slice(5).trim();
    if (!data || data === '[DONE]') return;
    const event = JSON.parse(data);
    const choice = event.choices?.[0];
    if ((choice?.finish_reason && choice.finish_reason !== 'stop') || event.error) {
      throw Error('Generation stopped early. Try a simpler prompt.');
    }
    if (choice?.delta?.content) raw += choice.delta.content;
    if (raw.length > 160000) throw Error('App too large. Try a smaller request.');
    progress(raw.length, raw.slice(0,512));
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
function setupPreview(lineOffset) {
  // Report activity only. The parent never receives keystrokes or field values.
  function touched(event) {
    if (!event.isTrusted) return;
    parent.postMessage({type:'forge-interaction'}, '*');
    for (const type of inputs) removeEventListener(type, touched, true);
  }
  const inputs = ['pointerdown','keydown','input','wheel'];
  for (const type of inputs) addEventListener(type, touched, {capture:true, passive:true});
  let reported = false;
  function report(event) {
    if (reported) return;
    reported = true;
    const name = (event.error || event.reason)?.name || 'Error';
    const line = Math.max(0, (event.lineno || 0) - lineOffset);
    parent.postMessage({type:'forge-script-error', name, line}, '*');
  }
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
  const setup = setupPreview.toString();
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">` +
    (embedded ? '<script>(' + setup + ')(' + (setup.split('\n').length - 1) + ')</script>' : '') +
    html.replace(/^<!doctype html>/i,'');
}
