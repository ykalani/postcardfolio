(() => {
  const root = document.documentElement;
  const card = document.querySelector('.postcard');
  const show = document.querySelector('#show-postcard');
  const putAway = document.querySelector('#put-away');
  function land() {
    if (matchMedia('(max-width:650px), (prefers-reduced-motion: reduce)').matches) return;
    card.getAnimations().forEach(animation => animation.cancel());
    card.animate([
      {transform: 'translate(-110vw,10vh) rotate(-8deg)'},
      {transform: 'translate(0,0) rotate(-2deg)'}
    ], {duration: 1700, easing: 'cubic-bezier(.22,.7,.25,1)', fill: 'both'});
  }
  const ready = () => {
    if (root.dataset.sceneReady !== 'true' || root.classList.contains('cloud-arrival') || root.dataset.cloudPhase === 'revealing') return;
    root.dataset.postcardReady = 'true';
    if (!card.hidden) land();
    observer.disconnect();
  };
  const observer = new MutationObserver(ready);
  observer.observe(root, {attributes: true, attributeFilter: ['data-scene-ready', 'data-cloud-phase', 'class']});
  ready();
  putAway.addEventListener('click', () => {
    card.hidden = true;
    show.hidden = false;
    show.focus({preventScroll: true});
  });
  show.addEventListener('click', () => {
    card.hidden = false;
    show.hidden = true;
    land();
    putAway.focus({preventScroll: true});
  });
})();
(() => {
  const flip = document.querySelector('#flip');
  if (!flip) return;
  const card = flip.closest('article');
  const profiles = document.querySelector('#profiles');
  function setSide(back) {
    profiles.hidden = !back;
    card.classList.toggle('postcard-about', back);
    flip.setAttribute('aria-expanded', String(back));
    flip.textContent = back ? '\u2190 Flip to front' : 'Flip to About \u2192';
  }
  setSide(new URLSearchParams(location.search).has('about'));
  flip.addEventListener('click', () => {
    if (card.classList.contains('turning')) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSide(profiles.hidden);
      return;
    }
    card.classList.add('turning');
    const back = profiles.hidden;
    const midpoint = setTimeout(() => setSide(back), 240);
    const turn = card.getAnimations().find(animation => animation.animationName === 'turn-card');
    const finish = () => {
      clearTimeout(midpoint);
      if (profiles.hidden === back) setSide(back);
      card.classList.remove('turning');
    };
    if (turn) turn.finished.then(finish, finish);
    else finish();
  });
})();
