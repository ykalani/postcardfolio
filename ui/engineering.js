(() => {
  const viewer = document.querySelector('#photo-viewer');
  const image = viewer.querySelector('img');
  for (const link of document.querySelectorAll('.capture a, #tower-map')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      viewer.setAttribute('aria-label', link.id === 'tower-map' ? 'Game day photo' : 'Enlarged screenshot');
      image.src = link.href;
      image.alt = link.querySelector('img').alt;
      image.classList.remove('full');
      viewer.showModal();
      viewer.scrollTo(0,0);
    });
  }
  viewer.querySelector('button').onclick = () => viewer.close();
  viewer.onclick = event => {
    if (event.target === viewer) viewer.close();
    if (event.target === image) image.classList.toggle('full');
  };
  window.addEventListener('hashchange', () => viewer.close());

  // One delayed callback after a gap of N seconds, starting from 25:00.
  const delay = document.querySelector('#delay');
  function updateTimer() {
    const gap = delay.valueAsNumber;
    const remaining = 1500 - gap;
    document.querySelector('#elapsed').textContent = gap + ' s';
    document.querySelector('#deadline').textContent =
      Math.floor(remaining/60) + ':' + String(remaining%60).padStart(2,'0');
  }
  delay.oninput = updateTimer;
  updateTimer();

  // Reproduce the CMake fixture decisions described in the article.
  const evidence = document.querySelector('#evidence');
  function classify() {
    const [marker, cache, disk] = [...evidence.querySelectorAll('input')].map(box=>box.checked);
    evidence.querySelector('output').textContent =
      !marker ? 'Skip · No parent project marker' :
      !cache ? 'Skip · No CMake cache inside build' :
      disk ? 'Withhold · Protected disk in subtree' :
      'Offer for review · Rebuildable CMake output';
  }
  evidence.onchange = classify;
  classify();

  const finder = document.querySelector('#finder-outcome');
  const scenarios = {
    search: '1 model request. Finder adds the result after the startup check.',
    short: '1 model request. The incomplete response stops before startup; the running version is unchanged.',
    repair: '2 model requests. The repaired frame replaces the current version, which is kept for Undo.',
    reject: '2 model requests. The second frame also fails startup, so Finder keeps the running version.',
    undo: '0 new model requests. Finder restores the previous frame and source from memory.'
  };
  finder.querySelector('select').addEventListener('change', event => {
    finder.querySelector('output').textContent = scenarios[event.target.value];
  });

  const overlap = document.querySelector('#cleanup-overlap');
  function countUniquePaths() {
    const checked = [...overlap.querySelectorAll('input:checked')].map(({dataset}) => dataset);
    const retained = checked.filter(entry =>
      !checked.some(parent => entry.path.startsWith(parent.path + '/')));
    const total = items => items.reduce((sum, entry) => sum + Number(entry.size), 0) + ' GB';
    overlap.querySelector('#raw-total').textContent = total(checked);
    overlap.querySelector('#dedup-total').textContent = total(retained);
    overlap.querySelector('#kept-paths').textContent =
      'Retained: ' + (retained.map(entry => entry.path.slice(1) + '/').join(', ') || 'none');
  }
  overlap.addEventListener('change', countUniquePaths);
  countUniquePaths();
})();
