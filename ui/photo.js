(() => {
  const viewer = document.querySelector('#photo-viewer');
  const stamp = document.querySelector('.scene-photo-stamp');
  const sheet = document.querySelector('.paper-sheet');
  if (sheet) {
    // Only descendants of the open modal can receive clicks or keyboard focus.
    const scene = stamp.parentElement;
    const placeStamp = () => (sheet.open ? sheet : scene).append(stamp);
    new MutationObserver(placeStamp).observe(sheet, {attributes:true, attributeFilter:['open']});
    if (sheet.open) placeStamp();
  }
  const photo = stamp.querySelector('img').cloneNode();
  photo.loading = 'lazy';
  viewer.append(photo);
  for (const trigger of document.querySelectorAll('[aria-controls="photo-viewer"]')) {
    trigger.addEventListener('click', () => viewer.showModal());
  }
  viewer.addEventListener('click', event => {
    if (event.target !== photo) viewer.close();
  });
})();
