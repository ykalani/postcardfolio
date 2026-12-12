(() => {
  const mobile = matchMedia('(max-width:650px)');
  const nav = document.querySelector('.scene-nav');
  const toggle = document.querySelector('.painting-toggle');
  const sheet = document.querySelector('.paper-sheet');
  const content = sheet?.querySelector('.paper-content');
  const card = document.querySelector('.postcard');
  const home = !!document.querySelector('.mobile-intro');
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
  let savedScroll = 0;
  let inerted = [];

  function expand(open) {
    open = open && mobile.matches;
    if (open === document.body.classList.contains('viewing')) return;
    if (open) {
      savedScroll = window.scrollY;
      inerted = [...document.body.children]
        .filter(child => child !== document.querySelector('main') && !child.classList.contains('cloud-curtain'))
        .map(child => [child, child.inert]);
      inerted.forEach(([child]) => { child.inert = true; });
    } else {
      inerted.forEach(([child, wasInert]) => { child.inert = wasInert; });
      inerted = [];
    }
    document.body.classList.toggle('viewing', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close painting' : 'Expand painting');
    if (!open) window.scrollTo(0, savedScroll);
  }
  toggle.addEventListener('click', () => expand(!document.body.classList.contains('viewing')));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const menuWasOpen = menu.open;
    menu.open = false;
    if (document.body.classList.contains('viewing')) {
      expand(false);
      toggle.focus({ preventScroll: true });
    } else if (menuWasOpen) menu.querySelector('summary').focus();
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });

  function layout() {
    expand(false);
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
  mobile.addEventListener('change', layout);
  addEventListener('pagehide', () => { expand(false); menu.open = false; });
  addEventListener('pageshow', event => {
    if (event.persisted) { expand(false); menu.open = false; }
  });
  layout();
})();
