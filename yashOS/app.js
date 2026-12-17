import {requestApp, readApp, preview, modelName} from './live.js';

const $ = selector => document.querySelector(selector);
const main = $('main'), input = $('#build input'), dialog = $('dialog');
const status = $('main output'), run = $('#run'), password = $('#connect input');
let editing = false;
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
  $('#connection').title = key ? 'Personal key' : hosted || 'Connect Gemini';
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
  if (!active) input.focus();
  else if (active.loaded) active.frame.focus();
  else input.blur();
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
  const [icon] = icons.find(([,pattern]) => pattern.test(title)) || pool[apps.length % pool.length];
  const frame = document.createElement('iframe');
  frame.sandbox = 'allow-scripts';
  frame.referrerPolicy = 'no-referrer';
  frame.hidden = true;
  $('#windows').append(frame);
  const app = {frame,icon};
  frame.onload = () => {
    app.loaded = true;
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
    status.textContent = 'This app hit a script error. Use File → Edit App to request a fix.';
  }
});

function selectApp(app, folder = 'Applications', result = null) {
  job?.abort();
  active = app;
  main.classList.toggle('preview', Boolean(active));
  editing = false;
  const recent = folder === 'Recents';
  const sorted = [...apps].sort((a,b) => recent ? b.opened - a.opened : a.frame.title.localeCompare(b.frame.title));
  for (const item of sorted) {
    item.frame.hidden = item !== active;
    item.dock.classList.toggle('selected', item === active);
    item.shortcut.hidden = Boolean(result && item !== result);
    $('#library').append(item.shortcut);
  }
  if (app) app.opened = Date.now();
  $('#create').classList.toggle('selected', !active && !recent && !result);
  $('#recent').classList.toggle('selected', recent);
  $('#bar strong').textContent = app?.frame.title || folder;
  $('#edit').disabled = $('#save').disabled = !active;
  $('#back').disabled = !active && !recent && !result;
  $('#view').hidden = Boolean(active);

  $('#empty').hidden = Boolean(apps.length || active);
  $('#library').hidden = !apps.length || Boolean(active);
  const count = result ? 1 : apps.length;
  $('#info span').textContent = active ? 'Application' : count + (count === 1 ? ' item' : ' items');
  input.value = result?.query || '';
  status.textContent = '';
  input.placeholder = 'Search';
  center();
  show();
  if (result) result.shortcut.focus();
  (active || result)?.dock.scrollIntoView({block:'nearest',inline:'nearest'});
}
function reset() { selectApp(null); }
$('#recent').onclick = () => selectApp(null,'Recents');
$('#edit').onclick = () => {
  editing = true;
  input.placeholder = 'Describe a change';
  input.value = '';
  input.focus();
};
$('#view').onclick = () => {
  const list = $('#library').classList.toggle('list');
  const button = $('#view');
  button.title = list ? 'Icon view' : 'List view';
  button.setAttribute('aria-label',button.title);
  button.querySelector('path').setAttribute('d',list ?
    'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' :
    'M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13');
};
input.oninput = () => {
  if (!input.value && !job && !editing && !$('#back').disabled && !active) reset();
};
function zoom() { show(); center(); main.classList.toggle('large'); }
$('#forge').onclick = $('#create').onclick = reset;
$('#show').onclick = $('#restore').onclick = show;
$('#new').onclick = $('#back').onclick = reset;
$('#min').onclick = $('[title="Minimize"]').onclick = () => { main.hidden = true; };
$('[title="Close"]').onclick = () => { reset(); main.hidden = true; document.body.classList.add('closed'); };
$('#zoom').onclick = $('[title="Zoom"]').onclick = zoom;
$('#bar').ondblclick = e => { if (!e.target.closest('button,input,form')) zoom(); };
$('#save').onclick = () => {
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
  if (e.key === 'Escape' && (job || editing)) { job?.abort(); editing = false; input.placeholder = 'Search'; }
  if (e.key === 'Escape') document.querySelectorAll('details').forEach(menu => menu.open = false);
  if (!e.metaKey && !e.ctrlKey) return;
  if (e.key === 'Enter' && !main.hidden) { e.preventDefault(); $('#build').requestSubmit(); }
  if (e.key === 'n' || e.key === 'f') { e.preventDefault(); reset(); }
});
window.addEventListener('resize', () => { center(); clock(); });
$('#bar').onpointerdown = e => {
  if (e.target.closest('button,input,form') || innerWidth < 600 || e.button !== 0) return;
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
  const revision = editing && active;
  const html = revision ? active.html : '';
  const controller = job = new AbortController();
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(115000)]);
  main.classList.add('searching');
  input.readOnly = true;
  run.title = 'Cancel search';
  run.setAttribute('aria-label',run.title);
  status.textContent = revision ? 'Updating app…' : 'Searching this Mac…';
  try {
    const response = await (key ? requestApp(key, query, html, signal) : fetch('/api/forge', {
      method:'POST',signal,headers:{'Content-Type':'application/json'},
      body:JSON.stringify({query, previous:html})
    }));
    const result = await readApp(response, () => {});
    signal.throwIfAborted();
    const baseTitle = result.match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1].trim().slice(0,60) || query.slice(0,60);
    let title = baseTitle;
    for (let n = 2; apps.some(item => item !== revision && item.frame.title === title); n++) {
      title = baseTitle + ' ' + n;
    }
    const app = revision || addApp(title);
    if (!revision) app.query = query;
    app.opened = Date.now();
    app.html = result;
    app.frame.title = app.label.textContent = app.dock.title = app.shortcut.title = title;
    app.dock.setAttribute('aria-label', 'Open ' + title);
    app.loaded = false;
    app.frame.srcdoc = preview(result, true);
    job = null;
    input.readOnly = false;
    if (revision) selectApp(app);
    else selectApp(null,'Search Results',app);
  } catch (err) {
    if (!controller.signal.aborted) status.textContent = signal.aborted ? 'Generation timed out. Try a smaller app.' : err.message;
    else status.textContent = '';
  } finally {
    job = null;
    main.classList.remove('searching');
    run.title = 'Search';
    run.setAttribute('aria-label',run.title);
    input.readOnly = false;
  }
};
