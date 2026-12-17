(() => {
  const list = document.getElementById('articles');
  const articles = [...document.querySelectorAll('article.paper-entry')];
  const heading = document.getElementById('paper-title');
  const indexTitle = document.title;

  // Keep the list in sync with each article's heading and publication date.
  for (const article of articles) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#' + article.id;
    const meta = document.createElement('span');
    meta.textContent = article.querySelector('.entry-meta').textContent;
    const title = document.createElement('strong');
    title.textContent = article.querySelector('h3').textContent;
    link.append(meta, title);
    item.append(link);
    list.append(item);

    const back = document.createElement('a');
    back.href = '#paper-title';
    back.className = 'article-return';
    back.textContent = '\u2190 All articles';
    article.prepend(back);
    article.append(back.cloneNode(true));
  }

  function showPage(initial) {
    const target = document.getElementById(location.hash.slice(1));
    const active = target?.closest('article.paper-entry');
    list.hidden = Boolean(active);
    for (const article of articles) article.hidden = article !== active;
    document.title = active ? active.querySelector('h3').textContent + ' \u00b7 Yash Kalani' : indexTitle;
    if (initial && !active) return;
    const start = active ? target : heading;
    start.tabIndex = -1;
    start.focus({preventScroll:true});
    start.scrollIntoView();
  }
  window.addEventListener('hashchange', () => showPage(false));
  showPage(true);
})();
