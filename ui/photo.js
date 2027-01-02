(() => {
  const viewer = document.querySelector('#photo-viewer');
  const stamp = document.querySelector('.scene-photo-stamp');
  const home = document.querySelector('.home-stamp');
  const sheet = document.querySelector('.paper-sheet');
  if (sheet) {
    // Only descendants of the open modal can receive clicks or keyboard focus.
    const scene = stamp.parentElement;
    const placeStamp = () => (sheet.open ? sheet : scene).append(home, stamp);
    new MutationObserver(placeStamp).observe(sheet, {attributes:true, attributeFilter:['open']});
    if (sheet.open) placeStamp();
  }
  const scenePhoto = stamp.querySelector('img');
  const sceneTitle = viewer.getAttribute('aria-label');
  const photo = document.createElement('img');
  viewer.append(photo);
  for (const trigger of document.querySelectorAll('[aria-controls="photo-viewer"]')) {
    trigger.addEventListener('click', () => {
      const source = trigger.querySelector('img') || scenePhoto;
      photo.src = source.currentSrc || source.src;
      photo.alt = source.alt;
      viewer.setAttribute('aria-label', trigger.dataset.photoTitle || sceneTitle);
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => {
    if (event.target !== photo) viewer.close();
  });
})();
