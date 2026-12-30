const faves = document.querySelector('#faves');
const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
for (const button of document.querySelectorAll('[data-track-scroll]')) {
  button.addEventListener('click', () => {
    const direction = button.dataset.trackScroll;
    if (direction === 'start' || direction === 'end') {
      faves.scrollTo({top: direction === 'start' ? 0 : faves.scrollHeight, behavior});
    } else {
      faves.scrollBy({top: faves.clientHeight * .9 * Number(direction), behavior});
    }
  });
}

const covers = document.querySelector('.covers');
const podcast = document.querySelector('#podcast');
for (const arrow of document.querySelectorAll('[data-scroll]')) {
  arrow.addEventListener('click', () => {
    covers.scrollBy({left: covers.clientWidth * 0.75 * Number(arrow.dataset.scroll), behavior});
  });
}
for (const show of covers.querySelectorAll('button')) {
  show.addEventListener('click', () => {
    if (show.getAttribute('aria-pressed') === 'true') return;
    covers.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', 'false');
    show.setAttribute('aria-pressed', 'true');
    show.scrollIntoView({block:'nearest', inline:'center', behavior});
    podcast.title = show.textContent;
    podcast.src = 'https://open.spotify.com/embed/show/' + show.dataset.show + '?utm_source=generator';
    document.querySelector('#show-link').href = 'https://open.spotify.com/show/' + show.dataset.show;
  });
}
