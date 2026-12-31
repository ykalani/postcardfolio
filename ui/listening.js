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

const songPreview = document.querySelector('#song-preview');
const songPlayer = document.querySelector('#song-player');
faves.addEventListener('click', event => {
  const button = event.target.closest('[data-track]');
  if (!button) return;
  const player = document.createElement('iframe');
  player.title = 'Spotify preview: ' + button.querySelector('span').textContent;
  player.width = '100%';
  player.height = '152';
  player.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
  player.src = 'https://open.spotify.com/embed/track/' + button.dataset.track;
  songPlayer.replaceChildren(player);
  document.querySelector('#song-link').href = 'https://open.spotify.com/track/' + button.dataset.track;
  songPreview.showModal();
});
songPreview.querySelector('button').addEventListener('click', () => songPreview.close());
songPreview.addEventListener('close', () => songPlayer.replaceChildren());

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
    const episode = show.dataset.episode;
    const path = episode ? 'episode/' + episode : 'show/' + show.dataset.show;
    podcast.title = show.getAttribute('aria-label') || show.textContent.trim();
    podcast.height = episode ? '152' : '352';
    podcast.src = 'https://open.spotify.com/embed/' + path + '?utm_source=generator';
    const link = document.querySelector('#show-link');
    link.href = 'https://open.spotify.com/' + path;
    link.querySelector('span').textContent = episode ? 'Open episode on Spotify' : 'Open show on Spotify';
  });
}
