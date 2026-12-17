(() => {
  const link = document.createElement('a');
  link.className = 'walkman';
  link.href = 'https://open.spotify.com/user/wryc9ygbfzza83otspz3wrdd2';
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
  </svg><span>Yash on Spotify ↗</span>`;

  // A modal makes links outside it inert. Move the same control with the sheet.
  const sheet = document.querySelector('.paper-sheet');
  const place = () => {
    const host = sheet?.open ? sheet.querySelector('header') : document.querySelector('main');
    host.append(link);
  };
  if (sheet) new MutationObserver(place).observe(sheet, {attributes:true, attributeFilter:['open']});
  place();

  const profile = link.href;
  const caption = link.querySelector('span');
  const fallback = caption.textContent;
  async function refresh() {
    if (document.hidden) return;
    let track;
    try {
      const response = await fetch('/ui/now-playing');
      if (response.ok) track = await response.json();
    } catch { /* Keep the profile available offline. */ }
    link.classList.toggle('playing', Boolean(track?.id));
    link.href = track?.id ? 'https://open.spotify.com/track/' + track.id : profile;
    caption.textContent = track?.id ? track.title + ' — ' + track.artist : fallback;
    if (track?.configured === false) clearInterval(timer);
  }
  const timer = setInterval(refresh, 45000);
  document.addEventListener('visibilitychange', refresh);
  refresh();
})();
