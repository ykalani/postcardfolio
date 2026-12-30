const shelf = document.querySelector('.books');
const viewer = document.querySelector('#paper-viewer');
const papers = [...document.querySelectorAll('.papers li')];
papers.sort((a, b) => b.querySelector('time').dateTime.localeCompare(a.querySelector('time').dateTime));
document.querySelector('.papers ul').append(...papers);
const [dismiss, back, forward] = viewer.querySelectorAll('button');
let paperIndex = 0;

function previewPaper(index) {
  paperIndex = (index + papers.length) % papers.length;
  const row = papers[paperIndex];
  const {cover, author, length, summary} = row.dataset;
  const link = row.querySelector('a');
  const article = link.hostname !== 'arxiv.org';
  const read = viewer.querySelector('.paper-read');
  read.href = article ? link.href : link.href.replace('/abs/', '/pdf/');
  read.textContent = article ? 'Read article ↗' : 'Read PDF ↗';
  viewer.querySelector('.paper-cover').href = read.href;
  viewer.querySelector('img').src = article ? 'assets/banff/painting-v7.webp' : 'assets/papers/' + cover + '.jpg';
  viewer.querySelector('small').textContent = [article ? row.dataset.source : 'arXiv', row.querySelector('time').textContent, length].filter(Boolean).join('  ·  ');
  viewer.querySelector('h2').textContent = link.textContent;
  viewer.querySelector('em').textContent = author;
  viewer.querySelector('p').textContent = summary;
  viewer.querySelector('.thoughts')?.remove();
  const thoughts = row.querySelector('.thoughts')?.cloneNode(true);
  if (thoughts) {
    thoughts.open = false;
    read.before(thoughts);
  }
  viewer.querySelector('footer span').textContent = (paperIndex + 1) + ' / ' + papers.length;
  viewer.scrollTop = 0;
}

papers.forEach((row, index) => {
  const link = row.querySelector('a');
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    previewPaper(index);
    viewer.showModal();
  });
});
dismiss.onclick = () => viewer.close();
back.onclick = () => previewPaper(paperIndex - 1);
forward.onclick = () => previewPaper(paperIndex + 1);
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') back.click();
  if (event.key === 'ArrowRight') forward.click();
});
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});

const books = [
  { title: 'Leonardo da Vinci', author: 'Walter Isaacson', status: 'Listening' },
  { title: 'Einstein: His Life and His Universe', author: 'Walter Isaacson', status: 'Finished' },
  { title: "Atomic Habits", author: "James Clear" },
  { title: "Flowers for Algernon", author: "Daniel Keyes" },
  { title: "How to Win Friends and Influence People", author: "Dale Carnegie" },
  { title: "King, Warrior, Magician, Lover", author: "Robert Moore & Douglas Gillette" },
  { title: "Several Short Sentences About Writing", author: "Verlyn Klinkenborg" },
  { title: "The 48 Laws of Power", author: "Robert Greene" },
  { title: "The Almanack of Naval Ravikant", author: "Eric Jorgenson" },
  { title: "The Compound Effect", author: "Darren Hardy" },
  { title: "The Essays of Warren Buffett", author: "Warren E. Buffett (edited by Lawrence A. Cunningham)" },
  { title: "The Lessons of History", author: "Will & Ariel Durant" },
  { title: "The Power of Now", author: "Eckhart Tolle" },
  { title: "The Start-Up of You", author: "Reid Hoffman & Ben Casnocha" },
  { title: "The War of Art", author: "Steven Pressfield" },
  { title: "The Winged Gospel", author: "Joseph J. Corn" },
  { title: "Think and Grow Rich", author: "Napoleon Hill" },
  { title: "Thinking as a Science", author: "Henry Hazlitt" },
  { title: "Thinking in Bets", author: "Annie Duke" },
  { title: "When We Cease to Understand the World", author: "Benjamin Labatut" }
];

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
for (const {title, author} of books) {
  const book = document.createElement('button');
  book.type = 'button';
  book.setAttribute('aria-controls', 'book-note');
  book.dataset.slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  book.setAttribute('aria-label', title + ' by ' + author);
  const spine = document.createElement('span');
  spine.className = 'spine';
  spine.textContent = title;
  const cover = document.createElement('span');
  cover.className = 'cover';
  cover.textContent = title;
  const byline = document.createElement('small');
  byline.textContent = author;
  cover.append(byline);
  book.append(spine, cover);
  shelf.append(book);
  book.addEventListener('click', () => {
    const close = book.getAttribute('aria-pressed') === 'true';
    history.pushState(null, '', location.pathname + location.search + (close ? '' : '#' + book.dataset.slug));
    selectBook();
  });
}

const bookButtons = Array.from(shelf.querySelectorAll('button'));
const bookend = document.createElement('span');
bookend.className = 'bookend';
const activeIndex = books.findLastIndex(book => ['Reading', 'Listening'].includes(book.status));
bookend.textContent = books.some(book => book.status === 'Reading') ? 'Currently reading' : 'Currently listening';
if (activeIndex >= 0) bookButtons[activeIndex].after(bookend);

const [previous, next] = document.querySelectorAll('.shelf-heading button');
function updateArrows() {
  previous.disabled = shelf.scrollLeft < 1;
  next.disabled = shelf.scrollLeft + shelf.clientWidth >= shelf.scrollWidth - 1;
}
function showNote(book) {
  const note = document.querySelector('#book-note');
  note.hidden = !book;
  if (!book) return;
  document.querySelector('#book-sample').hidden = !book.sample;
  document.querySelector('#book-title').textContent = book.title;
  document.querySelector('#book-author').textContent = 'By: ' + book.author;
  document.querySelector('#book-read').textContent = book.read ? ' - Read: ' + book.read : book.status ? ' - ' + book.status : '';
  document.querySelector('#book-rating').textContent = book.rating ? ' - Rating: ' + book.rating : '';
  document.querySelector('#book-notes').textContent = book.notes || '';
}

let arrowUsed = false;
function selectBook() {
  arrowUsed = false;
  let selected;
  for (const [index, book] of bookButtons.entries()) {
    const open = book.dataset.slug === location.hash.slice(1);
    book.setAttribute('aria-pressed', String(open));
    if (open) selected = books[index];
  }
  showNote(selected);
  centerSelection();
}
function centerSelection() {
  const selected = shelf.querySelector('[aria-pressed=true]');
  if (selected) {
    // Center using the final dimensions, even while the previous cover folds away.
    const index = bookButtons.indexOf(selected);
    const style = getComputedStyle(shelf);
    const gap = parseFloat(style.columnGap);
    const step = parseFloat(style.getPropertyValue('--spine')) + gap;
    const extra = selected.matches('.bookend ~ button') ? bookend.offsetWidth + gap : 0;
    const center = parseFloat(style.paddingLeft) + index * step + extra + parseFloat(style.getPropertyValue('--open')) / 2;
    shelf.scrollTo({left:center - shelf.clientWidth / 2, behavior:reduced.matches ? 'instant' : 'smooth'});
  }
  updateArrows();
}
addEventListener('popstate', selectBook);
shelf.addEventListener('scroll', updateArrows);
shelf.addEventListener('transitionend', event => {
  if (event.propertyName !== 'width') return;
  // Opening a cover can extend the scroll range beyond the initial scroll limit.
  if (!arrowUsed && event.target.matches('[aria-pressed=true]')) centerSelection();
  else updateArrows();
});
new ResizeObserver(centerSelection).observe(shelf);
selectBook();
if (shelf.querySelector('[aria-pressed=true]')) shelf.closest('.bookshelf').scrollIntoView();

for (const button of [previous, next]) {
  const direction = button === next ? 1 : -1;
  let timer;
  function stop() {
    clearInterval(timer);
  }
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !reduced.matches) {
      timer = setInterval(() => shelf.scrollLeft += direction * 3, 20);
    }
  });
  button.addEventListener('pointerleave', stop);
  button.addEventListener('pointercancel', stop);
  window.addEventListener('blur', stop);
  button.addEventListener('click', () => {
    stop();
    arrowUsed = true;
    shelf.scrollBy({left:direction * shelf.clientWidth * .8, behavior:reduced.matches ? 'instant' : 'smooth'});
  });
}
