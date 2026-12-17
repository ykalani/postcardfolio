(() => {
  const mobile = matchMedia('(max-width:650px)');
  const nav = document.querySelector('.scene-nav');
  const sheet = document.querySelector('.paper-sheet');
  const content = sheet?.querySelector('.paper-content');
  const card = document.querySelector('.postcard');
  const home = nav?.querySelector('[aria-current=page]')?.getAttribute('href') === './';
  const bar = document.createElement('header');
  bar.className = 'journal-bar';
  bar.innerHTML = '<a href="./">Yash Kalani</a><details><summary>Menu</summary></details>';
  const menu = bar.querySelector('details');
  const homeLink = nav?.querySelector('a[href="./"]');
  const barHome = bar.querySelector('a');
  barHome.addEventListener('click', event => {
    if (!homeLink || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    homeLink.click();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const menuWasOpen = menu.open;
    menu.open = false;
    if (menuWasOpen) menu.querySelector('summary').focus();
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });

  function layout() {
    menu.open = false;
    if (mobile.matches) {
      if (!home) {
        document.body.prepend(bar);
        menu.append(nav);
      }
      // Keep the same content and links when rotating between layouts.
      if (sheet) {
        sheet.close();
        document.querySelector('.content-slip').setAttribute('aria-expanded', 'false');
        sheet.before(content);
        content.removeAttribute('tabindex');
      }
      if (card) {
        card.getAnimations().forEach(animation => animation.cancel());
        card.hidden = false;
        document.querySelector('#show-postcard').hidden = true;
      }
    } else {
      if (bar.isConnected) {
        document.body.append(nav);
        bar.remove();
      }
      if (sheet) {
        sheet.append(content);
        content.tabIndex = 0;
      }
    }
  }
  mobile.addEventListener('change', () => {
    layout();
    if (sheet && !mobile.matches) document.querySelector('.content-slip').click();
  });
  addEventListener('pagehide', () => { menu.open = false; });
  addEventListener('pageshow', event => {
    if (event.persisted) menu.open = false;
  });
  layout();
})();
