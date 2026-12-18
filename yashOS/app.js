import {readApp, preview, symbols, fitPlayfield, controlHint} from './live.js';
import './motion.js';
import {createRefiner} from './refine.js';
import {autocomplete} from './autocomplete.js';

const $ = selector => document.querySelector(selector);
const main = $('main'), input = $('#build input');
const status = $('main output'), run = $('#run');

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
  else active.frame.focus();
}
const apps = [];
const dismissSuggestions = autocomplete(input, () => active || job ? null : apps.map(app => app.query));
const titleOf = html => html.match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1].trim().slice(0,60);
function symbolFor(html, title) {
  const key = html.match(/<html\b[^>]*?\sdata-icon=["']?([a-z]+)/i)?.[1].toLowerCase();
  if (Object.hasOwn(symbols,key)) return symbols[key];
  return title.match(/[\p{L}\p{N}]+/gu)?.slice(0,2).map(word => Array.from(word)[0]).join('').toUpperCase() || '✦';
}

// Run the candidate in its final sandbox before replacing a working app.
async function checkStartup(html, signal) {
  const frame = document.createElement('iframe');
  frame.sandbox = 'allow-scripts';
  frame.referrerPolicy = 'no-referrer';
  frame.inert = true;
  $('#windows').append(frame);
  // Establish the viewport before the browser executes the first inline script.
  frame.getBoundingClientRect();
  let timer;
  try {
    await new Promise((resolve, reject) => {
      const stop = () => reject(signal.reason);
      signal.addEventListener('abort', stop, {once:true});
      frame.onload = () => {
        timer = setTimeout(() => {
          signal.removeEventListener('abort', stop);
          resolve();
        }, 180);
      };
      frame.srcdoc = preview(html, true);
    });
    return frame;
  } catch (err) {
    frame.remove();
    throw err;
  } finally {
    frame.onload = null;
    clearTimeout(timer);
  }
}

function addApp(symbol) {
  const app = {};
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

const faults = new WeakMap();
function showFault(app) {
  const issue = faults.get(app.frame);
  if (!issue) return;
  const repair = document.createElement('button');
  repair.id = 'repair';
  repair.textContent = 'Repair app';
  repair.onclick = () => {
    input.value = 'Fix the ' + issue + ' triggered while using this app. Preserve its features.';
    $('#build').requestSubmit();
  };
  status.replaceChildren(issue + ' in ' + app.frame.title + '.',repair);
}
window.addEventListener('message', event => {
  if (event.data?.type === 'forge-interaction' && active && event.source === active.frame.contentWindow) {
    active.touched = true;
    return;
  }
  if (event.data?.type !== 'forge-script-error') return;
  const frame = [...document.querySelectorAll('#windows iframe')].find(el => el.contentWindow === event.source);
  if (!frame || faults.has(frame)) return;
  // Only forward an allowlisted error class and line number, never runtime data.
  const {name,line} = event.data;
  const kind = ['ReferenceError','SyntaxError','TypeError','RangeError','IndexSizeError','SecurityError'].includes(name) ? name : 'Script error';
  faults.set(frame,kind + (Number.isInteger(line) && line > 0 && line < 160000 ? ' on line ' + line : ''));
  if (frame === active?.frame && !job) showFault(active);
});

async function generate(query, previous, signal, onProgress = () => {}) {
  const area = $('#windows');
  const viewport = {width:area.clientWidth, height:area.clientHeight};
  const response = await fetch('/api/forge', {
    method:'POST',signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({query, previous, viewport})
  });
  return readApp(response, onProgress);
}

const refinements = createRefiner({
  async build(prompt, source, subject, cancellation) {
    const signal = AbortSignal.any([cancellation, AbortSignal.timeout(12000)]);
    const html = fitPlayfield(await generate(prompt,source,signal),subject);
    signal.throwIfAborted();
    const frame = await checkStartup(html, signal);
    if (faults.has(frame)) {
      frame.remove();
      throw Error('Startup check failed');
    }
    return {html,frame};
  },
  swap(app, next) {
    const old = app.frame;
    old.inert = true;
    next.frame.title = old.title;
    app.frame = next.frame;
    app.html = next.html;
    app.version = next.version ?? app.pass + 1;
    app.touched = next.touched ?? false;
    app.frame.inert = false;
    if (document.activeElement !== input) app.frame.focus();
    status.textContent = '';
    showFault(app);
  },
  render(app, busy) {
    const paused = app.paused || app.unattended >= 3;
    const label = $('#refinement span');
    const state = busy ? 'Improving…' : app.pending ? 'Update ready' :
      app.error ? 'Update skipped' : paused ? 'Paused' : 'Auto-improve';
    label.textContent = 'v' + app.version + ' · ' + state;
    label.title = app.error || 'Uses Groq while open. Pauses after three unattended passes.';
    $('#apply').hidden = !app.pending;
    $('#undo').hidden = !app.undo;
    $('#toggle').textContent = paused ? 'Resume' : 'Pause';
    $('#toggle').dataset.action = paused ? 'resume' : 'pause';
  }
});

function syncRefinement() {
  refinements.start(!main.hidden && !document.hidden && !job ? active : null);
}
document.addEventListener('visibilitychange',syncRefinement);
new MutationObserver(syncRefinement).observe(main,{attributes:true,attributeFilter:['hidden']});
for (const id of ['apply','undo','toggle']) {
  $('#'+id).onclick = event => refinements.action(event.currentTarget.dataset.action || id);
}

function setFieldMode() {
  input.placeholder = active ? 'Describe a fix…' : 'Search';
  input.setAttribute('aria-label', active ? 'Describe a fix' : 'Search Finder');
  input.type = active ? 'text' : 'search';
  input.form.setAttribute('role',active ? 'form' : 'search');
  run.title = active ? 'Fix this app' : 'Search';
  run.setAttribute('aria-label', run.title);
}


function selectApp(app, folder = 'Applications', result = null) {
  job?.abort();
  dismissSuggestions();
  const host = app ? $('#bar') : $('#searchHome');
  if ($('#build').parentElement !== host) {
    if (app) host.append($('#build'));
    else $('#empty').after($('#build'));
  }
  main.classList.remove('searching');
  active = app;
  main.classList.toggle('preview', Boolean(active));
  setFieldMode();
  const recent = folder === 'Recents';
  const sorted = [...apps].sort((a,b) => recent ? b.opened - a.opened : a.frame.title.localeCompare(b.frame.title));
  for (const item of sorted) {
    item.frame.inert = item !== active;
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
  $('#info span').textContent = active ? controlHint(active.query) : count + (count === 1 ? ' item' : ' items');
  input.value = result?.query || '';
  status.textContent = '';
  if (active) showFault(active);
  syncRefinement();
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
  dismissSuggestions();
  input.select();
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
  if (!input.value && !job && !$('#back').disabled && !active) reset();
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

  if (e.key === 'Escape') job?.abort();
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
  dismissSuggestions();
  if (job) { job.abort(); return; }
  const query = input.value.trim();
  if (!query) return;
  refinements.stop();
  const revision = active;
  const html = revision ? active.html : '';
  const controller = job = new AbortController();
  // Leave time for a second server request if startup repair is needed.
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(22000)]);
  const badge = $('#finding b');
  badge.textContent = '🔍';
  main.classList.add('searching');
  input.readOnly = true;
  run.title = revision ? 'Cancel fix' : 'Cancel search';
  run.setAttribute('aria-label',run.title);
  status.textContent = 'Searching…';
  let named = false;
  function progress(_, head) {
    if (named) return;
    const name = titleOf(head);
    if (!name) return;
    named = true;
    badge.textContent = symbolFor(head, name);
  }
  try {
    const subject = revision ? revision.query : query;
    let result = fitPlayfield(await generate(query,html,signal,progress),subject);
    signal.throwIfAborted();
    let candidate = await checkStartup(result,signal);
    const issue = faults.get(candidate);
    if (issue) {
      candidate.remove();
      result = fitPlayfield(await generate('Fix the ' + issue + ' at startup. Preserve the requested app and its features. Check script syntax, initialization order, element selectors and dimensions.',result,signal),subject);
      signal.throwIfAborted();
      candidate = await checkStartup(result,signal);
      if (faults.has(candidate)) {
        candidate.remove();
        throw Error('The app still failed to start. Press Return to try again.');
      }
    }
    const baseTitle = titleOf(result) || query.slice(0,60);
    let title = baseTitle;
    for (let n = 2; apps.some(item => item !== revision && item.frame.title === title); n++) {
      title = baseTitle + ' ' + n;
    }
    const app = revision || addApp(symbolFor(result,title));
    app.pending?.frame.remove();
    app.undo?.frame.remove();
    app.undo = revision && {frame:app.frame, html:app.html, touched:app.touched, version:app.version};
    if (revision) app.frame.inert = true;
    Object.assign(app,{pending:null, touched:false, error:'', unattended:0,
      pass:revision ? app.pass + 1 : 0, version:revision ? app.pass + 1 : 1});
    app.frame = candidate;
    if (!revision) app.query = query;
    app.opened = Date.now();
    app.html = result;
    app.frame.title = app.label.textContent = app.dock.title = app.shortcut.title = title;
    app.dock.setAttribute('aria-label', 'Open ' + title);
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
    setFieldMode();
    syncRefinement();
    input.readOnly = false;
  }
};
