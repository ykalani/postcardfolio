import {requestApp, readApp, preview, modelName} from './live.js';

const $ = selector => document.querySelector(selector);
const main = $('main'), input = $('textarea'), dialog = $('dialog');
const status = $('main output'), run = $('#run'), password = $('input');
let key = '', hosted = false, active, job, connecting;
const clock = () => {
  $('time').textContent = new Date().toLocaleString('en-US', {
    ...(innerWidth >= 600 && {weekday:'short',month:'short',day:'numeric'}),
    hour:'numeric',minute:'2-digit'
  });
};
clock();
setInterval(clock, 10000);

function connection() {
  $('#connection span').textContent = key ? 'Personal key' : hosted || 'Connect Gemini';
  $('#connection').classList.toggle('ready', Boolean(key || hosted));
  $('#disconnect').hidden = !key;
  $('#mode').textContent = key ? 'Using your personal key.' : hosted ?
    'This site provides ' + hosted + ' access. You can also use your own key.' :
    'This site has no shared key. Connect your own to generate apps.';
}
const ready = fetch('/api/forge', {cache:'no-store',signal:AbortSignal.timeout(6000)})
  .then(r => r.json()).then(data => { hosted = data.configured && data.provider; })
  .catch(() => {}).finally(connection);
function settings() {
  connection();
  $('#connect output').textContent = '';
  dialog.showModal();
  password.focus();
}
$('#connection').onclick = $('#settings').onclick = settings;
$('#cancel').onclick = () => dialog.close();
$('#disconnect').onclick = () => { key = ''; connection(); dialog.close(); };
dialog.onclose = () => { password.value = ''; connecting?.abort(); };
$('#connect').onsubmit = async e => {
  e.preventDefault();
  if (connecting) return;
  const value = password.value.trim();
  const message = $('#connect output');
  connecting = new AbortController();
  message.textContent = 'Checking access…';
  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + modelName, {
      headers:{'x-goog-api-key':value}, cache:'no-store',
      signal:AbortSignal.any([connecting.signal, AbortSignal.timeout(12000)])
    });
    if (!response.ok) throw Error();
    if (!dialog.open) return;
    key = value;
    connection();
    dialog.close();
    status.textContent = 'Connected to Gemini for this session.';
    input.focus();
  } catch {
    message.textContent = 'Could not verify access. Check your connection and Gemini key.';
  } finally { connecting = null; }
};

function center() { main.style.removeProperty('left'); main.style.removeProperty('top'); }
function show() {
  main.hidden = false;
  document.body.classList.remove('closed');
  (active?.frame || input).focus();
}
const apps = [];
const icons = [
  ['Calculator', /calcul|counter|math|budget|finance/i],
  ['Calendrier', /calendar|clock|timer|date|schedule/i],
  ['Apple_Music', /music|sound|audio|piano/i],
  ['Notes', /note|list|todo|task|text|write/i],
  ['Safari', /map|weather|travel|search/i],
  ['Launchpad', /game|play|puzzle/i],
  ['settings_1', /tool|convert|setting/i]
];
function addApp(title) {
  const available = icons.filter(([icon]) => !apps.some(app => app.icon === icon));
  const pool = available.length ? available : icons;
  const [icon] = pool.find(([,pattern]) => pattern.test(title)) || pool[apps.length % pool.length];
  const frame = document.createElement('iframe');
  frame.sandbox = 'allow-scripts';
  frame.referrerPolicy = 'no-referrer';
  $('#windows').append(frame);
  const app = {frame,icon};
  frame.onload = () => {
    if (app === active && !main.hidden && document.activeElement !== input) frame.focus();
  };
  apps.push(app);
  for (const [id,parent] of [['dock','footer'],['shortcut','#library']]) {
    const button = document.createElement('button');
    const image = new Image();
    image.src = 'assets/macOS/' + icon + '.png';
    image.alt = '';
    button.append(image);
    button.onclick = () => selectApp(app);
    $(parent).append(button);
    app[id] = button;
  }
  app.label = document.createElement('span');
  app.shortcut.append(app.label);
  return app;
}

window.addEventListener('message', event => {
  if (active && event.source === active.frame.contentWindow && event.data === 'forge-script-error' && !job) {
    status.textContent = 'This app hit a script error. Describe what failed to request a fix.';
  }
});

function selectApp(app) {
  job?.abort();
  active = app;
  for (const item of apps) {
    item.frame.hidden = item !== active;
    item.dock.classList.toggle('selected', item === active);
    item.shortcut.classList.toggle('selected', item === active);
  }
  $('#create').classList.toggle('selected', !active);
  $('#bar strong').textContent = app?.frame.title || 'App Forge';
  $('#back').hidden = $('#save').disabled = $('#export').disabled = !active;
  main.classList.toggle('preview', Boolean(active));
  input.value = status.textContent = '';
  input.placeholder = active ? 'Describe a change to this app...' : 'What would you like to build?';
  center();
  show();
  active?.dock.scrollIntoView({block:'nearest',inline:'nearest'});
}
function reset() { selectApp(null); }
function zoom() { show(); center(); main.classList.toggle('large'); }
$('#forge').onclick = () => main.hidden || !active ? show() : reset();
$('#preferences').onclick = settings;
$('#create').onclick = reset;
$('#show').onclick = $('#restore').onclick = show;
$('#new').onclick = $('#back').onclick = reset;
$('#min').onclick = $('[title="Minimize"]').onclick = () => { main.hidden = true; };
$('[title="Close"]').onclick = () => { reset(); main.hidden = true; document.body.classList.add('closed'); };
$('#zoom').onclick = $('[title="Zoom"]').onclick = zoom;
$('#bar').ondblclick = e => { if (!e.target.closest('button')) zoom(); };
$('#export').onclick = $('#save').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([preview(active.html)], {type:'text/html'}));
  link.download = 'app-forge.html';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
};
document.addEventListener('click', e => {
  document.querySelectorAll('details[open]').forEach(menu => {
    if (menu.querySelector('summary') !== e.target) menu.open = false;
  });
});
document.addEventListener('keydown', e => {
  if (dialog.open) return;
  if (e.key === 'Escape') document.querySelectorAll('details').forEach(menu => menu.open = false);
  if (!e.metaKey && !e.ctrlKey) return;
  if (e.key === 'Enter' && !main.hidden) { e.preventDefault(); $('#build').requestSubmit(); }
  if (e.key === 'n') { e.preventDefault(); reset(); }
});
window.addEventListener('resize', () => { center(); clock(); });
$('#bar').onpointerdown = e => {
  if (e.target.closest('button') || innerWidth < 600 || e.button !== 0) return;
  const bar = e.currentTarget, rect = main.getBoundingClientRect();
  bar.setPointerCapture(e.pointerId);
  bar.onpointermove = event => {
    const x = rect.left + event.clientX - e.clientX;
    const y = rect.top + event.clientY - e.clientY;
    main.style.left = Math.max(0,Math.min(innerWidth-rect.width,x)) + rect.width/2 + 'px';
    main.style.top = Math.max(34,Math.min(innerHeight-rect.height-90,y)) + rect.height/2 + 'px';
  };
  bar.onlostpointercapture = () => { bar.onpointermove = null; };
};

$('#build').onsubmit = async e => {
  e.preventDefault();
  if (job) { job.abort(); return; }
  const query = input.value.trim();
  if (!query) return;
  await ready;
  if (job || dialog.open) return;
  if (!key && !hosted) return settings();
  const html = active?.html || '';
  const controller = job = new AbortController();
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(115000)]);
  const label = run.innerHTML;
  input.readOnly = true;
  run.textContent = 'Stop';
  status.textContent = 'Waiting for ' + (key ? 'Gemini' : hosted) + '...';
  try {
    const response = await (key ? requestApp(key, query, html, signal) : fetch('/api/forge', {
      method:'POST',signal,headers:{'Content-Type':'application/json'},
      body:JSON.stringify({query, previous:html})
    }));
    const result = await readApp(response, size => {
      status.textContent = 'Generating · ' + size.toLocaleString() + ' characters received';
    });
    signal.throwIfAborted();
    const title = result.match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1].trim().slice(0,60) || active?.frame.title || 'App ' + (apps.length + 1);
    const app = active || addApp(title);
    app.html = result;
    app.frame.title = app.label.textContent = app.dock.title = app.shortcut.title = title;
    app.dock.setAttribute('aria-label', 'Open ' + title);
    app.frame.srcdoc = preview(result, true);
    job = null;
    selectApp(app);
  } catch (err) {
    if (!controller.signal.aborted) status.textContent = signal.aborted ? 'Generation timed out. Try a smaller app.' : err.message;
    else status.textContent = '';
  } finally {
    job = null;
    run.innerHTML = label;
    input.readOnly = false;
  }
};
