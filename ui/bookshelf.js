const shelf = document.querySelector('.books');
const viewer = document.querySelector('#paper-viewer');
const papers = [...document.querySelectorAll('.papers li')];
papers.sort((a, b) => b.querySelector('time').dateTime.localeCompare(a.querySelector('time').dateTime));
document.querySelector('.papers ul').append(...papers);
const [dismiss, back, forward] = viewer.querySelectorAll('button');
let paperIndex = 0;

async function loadThoughts() {
  const response = await fetch('assets/papers/thoughts.json', {cache:'no-cache'});
  const notes = await response.json();
  for (const row of papers) {
    const id = row.dataset.cover;
    const note = row.querySelector('details p');
    note.textContent = notes[id] || '';
    if (!['localhost', '127.0.0.1'].includes(location.hostname)) continue;
    const form = document.createElement('form');
    form.innerHTML = '<textarea rows="4" aria-label="My thoughts"></textarea><button>Save locally</button> <output></output>';
    const input = form.querySelector('textarea');
    const status = form.querySelector('output');
    input.value = note.textContent;
    input.oninput = () => status.textContent = '';
    form.onsubmit = async event => {
      event.preventDefault();
      const text = input.value.trim();
      try {
        const result = await fetch('/api/paper-thoughts', {
          method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({id, text})
        });
        if (!result.ok) throw new Error();
        note.textContent = text;
        status.textContent = 'Saved locally';
      } catch {
        status.textContent = 'Save failed. Check the dev server.';
      }
    };
    note.after(form);
  }
  if (viewer.open) viewer.querySelector('details p').textContent = papers[paperIndex].querySelector('details p').textContent;
}
loadThoughts().catch(() => {
  for (const note of document.querySelectorAll('.papers details p, .paper-preview details p')) note.textContent = 'Could not load thoughts.';
});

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
  const thoughts = viewer.querySelector('details');
  thoughts.open = false;
  thoughts.querySelector('p').textContent = row.querySelector('details p').textContent;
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
  // Optional fields: read, rating and notes are display strings. Remove sample for your own review.
  {
    title: 'Exit, Voice, and Loyalty',
    author: 'Alberto Hirschman',
    sample: true,
    read: 'December 29, 2025',
    rating: '7/10',
    notes: 'Useful commentary on the effective mechanisms of repair for organizations. Exit is the primary instrument of change in free market competition, while voice is the tool of politics. Loyalty influences a group members pre-disposition to express dissatisfaction through exit or voice. Important ideas for institutional design, but would have been better off as a short essay.'
  },
  { title: 'Endurance', author: 'Alfred Lansing' },
  { title: 'Chip War', author: 'Chris Miller' },
  { title: 'A Thousand Brains', author: 'Jeff Hawkins' },
  { title: 'Antifragile', author: 'Nassim Nicholas Taleb' },
  { title: 'Flowers for Algernon', author: 'Daniel Keyes' },
  { title: 'Atomic Habits', author: 'James Clear' },
  { title: 'Childhood’s End', author: 'Arthur C. Clarke' },
  { title: 'A Brief History of Time', author: 'Stephen Hawking' },
  { title: 'Give and Take', author: 'Adam Grant' },
  { title: 'Ego Is the Enemy', author: 'Ryan Holiday' },
  { title: '7 Powers', author: 'Hamilton Helmer' },
  { title: 'Finite and Infinite Games', author: 'James P. Carse' },
  { title: 'High Output Management', author: 'Andrew Grove' },
  { title: 'Immune', author: 'Philipp Dettmer' },
  { title: 'Basic Economics', author: 'Thomas Sowell' },
  { title: 'Good to Great', author: 'Jim Collins' },
  { title: 'Getting Things Done', author: 'David Allen' },
  { title: 'Blitzscaling', author: 'Reid Hoffman & Chris Yeh' }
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
bookend.textContent = 'Currently reading';
bookButtons[2]?.after(bookend);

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
  document.querySelector('#book-read').textContent = book.read ? ' - Read: ' + book.read : '';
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
