(() => {
  const slip = document.querySelector('.content-slip');
  const sheet = document.querySelector('.paper-sheet');
  const collapse = sheet.querySelector('.paper-collapse');
  let closing = false;

  function unfold(open) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    const rect = slip.getBoundingClientRect();
    const panel = sheet.getBoundingClientRect();
    const folded = {bottom: `${innerHeight - rect.bottom}px`, width: `${rect.width}px`, height: `${rect.height}px`};
    const expanded = {bottom: '0px', width: `${panel.width}px`, height: `${panel.height}px`};
    return sheet.animate(open ? [folded, expanded] : [expanded, folded], {
      duration: 500, easing: 'cubic-bezier(.22,.7,.25,1)'
    });
  }

  function openPaper() {
    if (sheet.open) return;
    sheet.showModal();
    slip.setAttribute('aria-expanded', 'true');
    if (!location.hash) unfold(true);
  }
  slip.addEventListener('click', openPaper);
  const root = document.documentElement;
  const arrival = new MutationObserver(showOnArrival);
  function showOnArrival() {
    if (root.classList.contains('cloud-arrival') || root.dataset.cloudPhase === 'revealing') return;
    arrival.disconnect();
    if (!matchMedia('(max-width:650px)').matches) openPaper();
  }
  arrival.observe(root, {attributes:true, attributeFilter:['class','data-cloud-phase']});
  showOnArrival();

  async function close() {
    if (closing) return;
    closing = true;
    sheet.getAnimations().forEach(animation => animation.finish());
    await unfold(false)?.finished;
    sheet.close();
    slip.setAttribute('aria-expanded', 'false');
    closing = false;
  }
  collapse.addEventListener('click', close);
  sheet.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
})();
