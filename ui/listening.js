const deck = document.querySelector('#deck');
const menu = document.querySelector('#menu');
menu.addEventListener('click', () => {
  const expanded = document.querySelector('.ipod').classList.toggle('expanded');
  menu.setAttribute('aria-expanded', expanded);
  menu.setAttribute('aria-label', expanded ? 'Hide track list' : 'Show track list');
});
window.onSpotifyIframeApiReady = api => {
  api.createController(document.querySelector('#faves'), {
    uri: 'spotify:playlist:5PnsnV1pKqpReK9MFCIgLF', width: '100%', height: 352
  }, player => {
    player.addListener('ready', () => { deck.disabled = false; });
    deck.addEventListener('click', () => player.togglePlay());
    let position = 0, duration = 0;
    for (const button of document.querySelectorAll('[data-jump]')) {
      button.addEventListener('click', () => {
        player.seek(Math.max(0, Math.min(duration, position + Number(button.dataset.jump))));
      });
    }
    player.addListener('playback_update', ({data}) => {
      const playing = !data.isPaused && !data.isBuffering;
      position = data.position / 1000;
      duration = data.duration / 1000;
      document.querySelector('#transport path').setAttribute('d', playing ? 'M3 1v12l11-6z' : 'M3 1h4v12H3zM10 1h4v12h-4z');
      deck.setAttribute('aria-label', playing ? 'Pause Faves' : 'Play Faves');
    });
  });
};
const spotify = document.createElement('script');
spotify.src = 'https://open.spotify.com/embed/iframe-api/v1';
document.head.append(spotify);

const covers = document.querySelector('.covers');
const podcast = document.querySelector('#podcast');
const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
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
