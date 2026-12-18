(() => {
  const viewer = document.querySelector('#photo-viewer');
  const image = viewer.querySelector('img');
  for (const link of document.querySelectorAll('.capture a')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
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
})();
