import {readApp, preview, symbols} from './live.js';
import './motion.js';

const $ = selector => document.querySelector(selector);
const main = $('main'), input = $('#build input');
const status = $('main output'), run = $('#run');
let editing = false;
let active, job;
const clock = () => {
  $('time').textContent = new Date().toLocaleString('en-US', {
    ...(innerWidth >= 600 && {weekday:'short',month:'short',day:'numeric'}),
    hour:'numeric',minute:'2-digit'
  });
};
clock();
setInterval(clock, 10000);

function center() { main.style.removeProperty('left'); main.style.removeProperty('top'); }
function show() {
  main.hidden = false;
  document.body.classList.remove('closed');
  if (!active) input.focus();
  else if (active.loaded) active.frame.focus();
  else input.blur();
}
const apps = [];
const titleOf = html => html.match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1].trim().slice(0,60);
function symbolFor(html, title) {
  const key = html.match(/<html\b[^>]*?\sdata-icon=["']?([a-z]+)/i)?.[1].toLowerCase();
  if (Object.hasOwn(symbols,key)) return symbols[key];
  return title.match(/[\p{L}\p{N}]+/gu)?.slice(0,2).map(word => Array.from(word)[0]).join('').toUpperCase() || '✦';
}

function addApp(symbol) {
  const frame = document.createElement('iframe');
  frame.sandbox = 'allow-scripts';
  frame.referrerPolicy = 'no-referrer';
  frame.hidden = true;
  $('#windows').append(frame);
  const app = {frame};
  frame.onload = () => {
    app.loaded = true;
    if (app === active && !main.hidden && document.activeElement !== input) frame.focus();
  };
  apps.push(app);
  for (const [id,parent] of [['dock','footer'],['shortcut','#library']]) {
    const button = document.createElement('button');
    const tile = document.createElement('b');
    tile.className = 'app-icon';
    tile.setAttribute('aria-hidden','true');
    tile.textContent = symbol;
    button.append(tile);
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
  main.classList.remove('searching');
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
  $('#pin').disabled = $('#edit').disabled = $('#save').disabled = !active;
  $('#pin').textContent = active?.dock.hidden ? 'Add to Dock' : 'Remove from Dock';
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
$('#pin').onclick = () => {
  active.dock.hidden = !active.dock.hidden;
  $('#pin').textContent = active.dock.hidden ? 'Add to Dock' : 'Remove from Dock';
  if (!active.dock.hidden) active.dock.scrollIntoView({block:'nearest',inline:'nearest'});
};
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
  const revision = editing && active;
  const html = revision ? active.html : '';
  const controller = job = new AbortController();
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(9500)]);
  const badge = $('#finding b');
  badge.textContent = '🔍';
  main.classList.add('searching');
  input.readOnly = true;
  run.title = 'Cancel search';
  run.setAttribute('aria-label',run.title);
  status.textContent = revision ? 'Updating app…' : 'Searching this Mac…';
  try {
    const response = await fetch('/api/forge', {
      method:'POST',signal,headers:{'Content-Type':'application/json'},
      body:JSON.stringify({query, previous:html})
    });
    let named = false;
    const result = await readApp(response, (_, head) => {
      if (named) return;
      const name = titleOf(head);
      if (!name) return;
      named = true;
      badge.textContent = symbolFor(head, name);
      status.textContent = (revision ? 'Updating ' : 'Building ') + name + '…';
    });
    signal.throwIfAborted();
    const baseTitle = titleOf(result) || query.slice(0,60);
    let title = baseTitle;
    for (let n = 2; apps.some(item => item !== revision && item.frame.title === title); n++) {
      title = baseTitle + ' ' + n;
    }
    const app = revision || addApp(symbolFor(result,title));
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
    if (!controller.signal.aborted) status.textContent = signal.aborted ? 'Search took too long. Press Return to retry.' : err.message;
    else status.textContent = '';
  } finally {
    job = null;
    main.classList.remove('searching');
    run.title = 'Search';
    run.setAttribute('aria-label',run.title);
    input.readOnly = false;
  }
};
