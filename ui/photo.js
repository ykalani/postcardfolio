(() => {
  const viewer = document.querySelector('#photo-viewer');
  const photo = document.querySelector('.scene-photo-stamp img').cloneNode();
  photo.loading = 'lazy';
  viewer.append(photo);
  for (const trigger of document.querySelectorAll('[aria-controls="photo-viewer"]')) {
    trigger.addEventListener('click', () => viewer.showModal());
  }
  viewer.addEventListener('click', event => {
    if (event.target !== photo) viewer.close();
  });
})();
