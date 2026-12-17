(() => {
  const JUKEBOX_ENABLED = false; // Keep the player available for a future re-enable.
  if (!JUKEBOX_ENABLED) return;
  const link = document.createElement('a');
  link.className = 'walkman';
  const id = '6V0LX0hP1S0qH513CChAKt';
  link.href = 'https://open.spotify.com/track/' + id;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.innerHTML = `<svg viewBox="0 0 106 76" aria-hidden="true">
    <path fill="#293734" d="M17 12V4h15v8m5 0V5h13v7m5 0V4h12v8m9 0V6h16v8"/>
    <path fill="#192e31" d="M3 12L96 9l6 5 1 54-6 6-91-1-4-5z"/>
    <path fill="#edb453" d="M4 12l89-1 3 54-91 3z"/>
    <path fill="#bf5b33" d="M5 56l91-2v12L5 68zM78 13h16l1 42H78z"/>
    <path fill="#ffe7a5" d="M4 12l90-1-14 3-72 2-1 42zM9 58l48-1-28 2z"/>
    <path fill="#283e40" d="M12 20l59-2 1 33-60 2z"/>
    <path fill="#74897a" d="M15 22l52-1 2 26-53 2z"/>
    <path fill="#243332" d="M18 29l47-2v16l-46 2z"/>
    <g fill="none" stroke="#f8eac3" stroke-width="4" stroke-dasharray="6 2.38">
      <circle cx="29" cy="36" r="8"/><circle cx="55" cy="35" r="8"/>
    </g>
    <path fill="#f9d58e" d="M81 19h10v4H81zm0 7h10v3H81zm0 6h10v3H81zm0 6h10v3H81z"/>
    <path fill="#263b3c" d="M78 57l7 3-7 4zm10 0h2v6h-2zm4 0h2v6h-2z"/>
    <path stroke="#ffefbd" stroke-width="2" d="M13 62l24-1m4 0h6"/>
  </svg><span>Two Weeks - FKA twigs ↗</span>`;

  // A modal makes links outside it inert. Move the same control with the sheet.
  const sheet = document.querySelector('.paper-sheet');
  const place = () => {
    const host = sheet?.open ? sheet.querySelector('header') : document.querySelector('main');
    host.append(link);
  };
  if (sheet) new MutationObserver(place).observe(sheet, {attributes:true, attributeFilter:['open']});
  place();

  const caption = link.querySelector('span');
  const player = document.createElement('div');
  player.className = 'spotify-player';
  player.append(document.createElement('div'));
  document.body.append(player);

  // Keep the iframe mounted when the cassette moves into the paper dialog.
  const key = 'two-weeks-playback';
  let paused = false, playing = false, position = 0;
  let ready = false, requested = false, failed = false, fallbackTimer;
  const mobile = matchMedia('(max-width:650px), (pointer:coarse)');
  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = '×';
  dismiss.setAttribute('aria-label', 'Close Spotify player');
  player.append(dismiss);
  function hidePlayer() {
    clearTimeout(fallbackTimer);
    player.classList.remove('open');
  }
  dismiss.onclick = () => { hidePlayer(); link.focus({preventScroll:true}); };
  function offerPlayer() {
    hidePlayer();
    fallbackTimer = setTimeout(() => {
      if (!playing && !sheet?.open && player.querySelector('iframe')) {
        player.classList.add('open');
      }
    }, 1200);
  }
  // A slow embed can miss the first tap. Keep the track link as a network fallback.
  link.addEventListener('click', event => {
    if (ready || failed || !mobile.matches || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    requested = true;
    paused = false;
    caption.textContent = 'Loading Two Weeks…';
    offerPlayer();
  });
  function unavailable() {
    if (ready) return;
    failed = true;
    hidePlayer();
    caption.textContent = 'Open Two Weeks on Spotify ↗';
  }
  setTimeout(unavailable, 12000);
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    paused = saved?.paused === true;
    position = saved?.position || 0;
  } catch {}
  function save() {
    try { sessionStorage.setItem(key, JSON.stringify({paused, position})); } catch {}
  }
  function display(active) {
    playing = active;
    link.classList.toggle('playing', active);
    caption.textContent = (active ? 'Pause' : 'Play') + ' Two Weeks - FKA twigs';
  }
  window.onSpotifyIframeApiReady = api => {
    api.createController(player.firstChild, {
      uri:'spotify:track:' + id, width:'100%', height:80
    }, controller => {
      function removeRetry() {
        document.removeEventListener('touchend', retry, true);
        document.removeEventListener('click', retry);
        document.removeEventListener('keydown', retry);
      }
      function retry(event) {
        if (!event.isTrusted || event.repeat || event.key === 'Tab') return;
        if (paused || playing || link.contains(event.target) || player.contains(event.target)) return;
        // Ignore the compatibility click immediately following a touch.
        if (event.timeStamp - lastAttempt < 400) return;
        lastAttempt = event.timeStamp;
        controller.play();
      }
      let lastAttempt = -Infinity;
      controller.addListener('playback_update', ({data}) => {
        if (data.isBuffering) return;
        if (!data.isPaused) {
          removeRetry();
          hidePlayer();
          paused = false;
        }
        if (data.position > 0) position = data.position;
        if (data.duration && data.position >= data.duration - 250 && data.isPaused) {
          paused = true;
          position = 0;
        }
        display(!data.isPaused);
        save();
      });
      controller.addListener('ready', () => {
        ready = true;
        display(false);
        link.setAttribute('role', 'button');
        link.addEventListener('keydown', event => {
          if (event.key === ' ') { event.preventDefault(); link.click(); }
        });
        link.addEventListener('click', event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          paused = playing;
          save();
          if (paused) {
            removeRetry();
            controller.pause();
          } else {
            controller.play();
            if (mobile.matches) offerPlayer();
          }
        });
        if (position) controller.seek(Math.floor(position / 1000));
        if (!paused) {
          document.addEventListener('touchend', retry, {capture:true, passive:true});
          document.addEventListener('click', retry);
          document.addEventListener('keydown', retry);
          controller.play();
          if (requested) offerPlayer();
        }
      });
    });
  };
  const script = document.createElement('script');
  script.src = 'https://open.spotify.com/embed/iframe-api/v1';
  script.async = true;
  script.onerror = unavailable;
  document.head.append(script);
})();
