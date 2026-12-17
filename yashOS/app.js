import {requestApp, readApp, preview, modelName} from './live.js';

const $ = selector => document.querySelector(selector);
const main = $('main'), frame = $('iframe'), input = $('textarea'), dialog = $('dialog');
const status = $('main output'), run = $('#run'), password = $('input');
let key = '', hosted = false, html = '', job, connecting;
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
  input.focus();
}
function reset() {
  job?.abort();
  html = input.value = status.textContent = '';
  frame.removeAttribute('srcdoc');
  frame.hidden = $('#back').hidden = $('#save').disabled = true;
  main.classList.remove('preview','large');
  input.placeholder = 'What would you like to build?';
  center();
  show();
}
function zoom() { show(); center(); main.classList.toggle('large'); }
$('footer button').onclick = $('#show').onclick = $('#restore').onclick = show;
$('#new').onclick = $('#back').onclick = reset;
$('#min').onclick = $('[title="Minimize"]').onclick = () => { main.hidden = true; };
$('[title="Close"]').onclick = () => { reset(); main.hidden = true; document.body.classList.add('closed'); };
$('#zoom').onclick = $('[title="Zoom"]').onclick = zoom;
$('#bar').ondblclick = e => { if (!e.target.closest('button')) zoom(); };
$('#save').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([preview(html)], {type:'text/html'}));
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
    html = result;
    frame.srcdoc = preview(html);
    frame.hidden = $('#back').hidden = $('#save').disabled = false;
    main.classList.add('preview');
    center();
    input.value = status.textContent = '';
    input.placeholder = 'Describe a change to this app…';
  } catch (err) {
    if (!controller.signal.aborted) status.textContent = signal.aborted ? 'Generation timed out. Try a smaller app.' : err.message;
    else status.textContent = '';
  } finally {
    job = null;
    run.innerHTML = label;
    input.readOnly = false;
  }
};
