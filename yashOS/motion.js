const panel = document.querySelector('main');
const dock = document.querySelector('footer');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const resting = 'translate(-50%, -50%)';
let flight;

function stop() {
  flight?.cancel();
  flight = null;
  panel.classList.remove('departing');
}

function move(frames, duration, easing = 'cubic-bezier(.2,.78,.24,1)') {
  flight = panel.animate(frames, {duration,easing});
  flight.onfinish = event => {
    if (event.target === flight) stop();
  };
}

function fly(hiding) {
  if (hiding) panel.classList.add('departing');
  const target = (dock.querySelector('button.selected:not([hidden])') || dock.firstElementChild).getBoundingClientRect();
  const box = panel.getBoundingClientRect();
  if (!hiding) previous = box;
  const dx = target.x + target.width/2 - box.x - box.width/2;
  const dy = target.y + target.height/2 - box.y - box.height/2;
  const frames = [
    {transform:resting, opacity:1},
    {transform:resting + ' translate(' + dx*.54 + 'px,' + dy*.38 + 'px) scale(.46,.60)',opacity:.95},
    {transform:resting + ' translate(' + dx + 'px,' + dy + 'px) scale(.075)',opacity:0}
  ];
  if (hiding) move(frames, 295, 'cubic-bezier(.42,0,.58,1)');
  else move(frames.reverse(), 320);
}

// Measure before resizing, then animate only the transform so iframe contents
// can lay out once at the destination size.
let previous = panel.getBoundingClientRect();
function remember() {
  if (!flight && !panel.hidden) previous = panel.getBoundingClientRect();
}
window.addEventListener('resize', remember);
panel.querySelector('#bar').addEventListener('pointerdown', stop);
panel.querySelector('#bar').addEventListener('lostpointercapture', remember);
reduced.addEventListener('change', stop);

new MutationObserver(records => {
  const visibility = records.some(record => record.attributeName === 'hidden' &&
    (record.oldValue === null) === panel.hidden);
  if (reduced.matches) return remember();
  if (visibility) {
    stop();
    fly(panel.hidden);
    return;
  }
  if (panel.hidden) return;
  const resized = records.some(record => ['preview','large'].some(name =>
    (record.oldValue || '').split(' ').includes(name) !== panel.classList.contains(name)));
  if (!resized) return;
  stop();
  const box = panel.getBoundingClientRect();
  const dx = previous.x - box.x + (previous.width - box.width)/2;
  const dy = previous.y - box.y + (previous.height - box.height)/2;
  const from = resting + ' translate(' + dx + 'px,' + dy + 'px) scale(' +
    previous.width/box.width + ',' + previous.height/box.height + ')';
  previous = box;
  move([{transform:from},{transform:resting}], 270);
}).observe(panel,{attributes:true,attributeOldValue:true,attributeFilter:['hidden','class']});

if (!reduced.matches) move([{transform:resting + ' scale(.95)',opacity:0},{transform:resting,opacity:1}],260);
