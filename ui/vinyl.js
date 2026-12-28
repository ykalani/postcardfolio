const deck = document.querySelector('#deck');
window.onSpotifyIframeApiReady = api => {
  api.createController(document.querySelector('#faves'), {
    uri: 'spotify:playlist:5PnsnV1pKqpReK9MFCIgLF', width: '100%', height: 352
  }, player => {
    player.addListener('ready', () => { deck.disabled = false; });
    deck.addEventListener('click', () => player.togglePlay());
    player.addListener('playback_update', ({data}) => {
      const playing = !data.isPaused && !data.isBuffering;
      deck.classList.toggle('playing', playing);
      deck.setAttribute('aria-label', playing ? 'Pause Faves' : 'Play Faves');
    });
  });
};
const spotify = document.createElement('script');
spotify.src = 'https://open.spotify.com/embed/iframe-api/v1';
document.head.append(spotify);

const shows = document.querySelector('#show');
const podcast = document.querySelector('#podcast');
for (const button of document.querySelectorAll('.tuner button')) {
  button.addEventListener('click', () => {
    shows.selectedIndex = (shows.selectedIndex + Number(button.dataset.step) + shows.length) % shows.length;
    shows.dispatchEvent(new Event('change'));
  });
}
shows.addEventListener('change', () => {
  document.querySelector('#station').textContent = 'PODCAST · 0' + (shows.selectedIndex + 1) + ' / 0' + shows.length;
  podcast.title = shows.selectedOptions[0].text;
  podcast.src = 'https://open.spotify.com/embed/show/' + shows.value + '?utm_source=generator';
  document.querySelector('#show-link').href = 'https://open.spotify.com/show/' + shows.value;
});
