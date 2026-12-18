// One loop per visible Finder window. Each pass builds on the last validated
// document, even when the user is still working in an earlier version.
const goals = [
  'Fix an interaction edge case or missing behavior in the primary task. Check start, reset and empty states.',
  'Improve clarity, layout and feedback on narrow screens, especially the primary action and the result.',
  'Improve keyboard and touch behavior and make the app more useful for a repeat user. Avoid extra controls unless essential.'
];

export function refinePrompt(app) {
  return 'Improve this existing app in place. Preserve all working behavior, title, icon and visual identity. ' +
    goals[app.pass % goals.length] + ' Make one concrete improvement. Do not add version labels or changelogs. Original request: ' +
    app.query.slice(0, 3200);
}

export function createRefiner({build, render, swap, delay = 45000}) {
  let timer, running, current;
  function stop() {
    clearTimeout(timer);
    running?.abort();
    running = null;
    current = null;
  }
  function schedule(app, wait) {
    render(app, false);
    if (app.paused || app.unattended >= 3) return;
    timer = setTimeout(() => run(app), wait);
  }
  function start(app) {
    stop();
    if (!app) return;
    current = app;
    schedule(app, app.pass ? delay : 6000);
  }
  async function run(app) {
    const controller = running = new AbortController();
    render(app, true);
    let candidate;
    try {
      const source = app.pending || app;
      candidate = await build(refinePrompt(app), source.html, app.query, controller.signal);
      if (controller.signal.aborted) return;
      if (candidate.html === source.html) throw Error('No change');
      app.pass++;
      app.unattended++;
      app.pending?.frame.remove();
      app.pending = candidate;
      candidate = null;
      if (!app.touched) apply(app);
    } catch (error) {
      if (controller.signal.aborted) return;
      app.paused = true;
      app.error = error.message;
    } finally {
      candidate?.frame.remove();
      if (running === controller) {
        running = null;
        schedule(app, delay);
      }
    }
  }
  function apply(app) {
    if (!app.pending) return;
    app.undo?.frame.remove();
    app.undo = {html:app.html, frame:app.frame, version:app.version, touched:app.touched};
    swap(app, app.pending);
    app.pending = null;
  }
  function action(type) {
    const app = current;
    if (!app) return;
    stop();
    app.error = '';
    app.unattended = 0;
    if (type === 'apply') apply(app);
    if (type === 'undo' && app.undo) {
      app.pending?.frame.remove();
      app.pending = null;
      swap(app, app.undo);
      app.undo = null;
      app.paused = true;
    }
    if (type === 'pause') app.paused = true;
    if (type === 'resume') app.paused = false;
    current = app;
    schedule(app, type === 'resume' ? 0 : delay);
  }
  return {start, stop, action};
}
