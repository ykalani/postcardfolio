const shelf = document.querySelector('.books');
const books = [
  ['Endurance', 'Alfred Lansing'],
  ['Chip War', 'Chris Miller'],
  ['A Thousand Brains', 'Jeff Hawkins'],
  ['Antifragile', 'Nassim Nicholas Taleb'],
  ['Flowers for Algernon', 'Daniel Keyes'],
  ['Atomic Habits', 'James Clear'],
  ['Childhood’s End', 'Arthur C. Clarke'],
  ['A Brief History of Time', 'Stephen Hawking'],
  ['Give and Take', 'Adam Grant'],
  ['Ego Is the Enemy', 'Ryan Holiday'],
  ['7 Powers', 'Hamilton Helmer'],
  ['Finite and Infinite Games', 'James P. Carse'],
  ['High Output Management', 'Andrew Grove'],
  ['Immune', 'Philipp Dettmer'],
  ['Basic Economics', 'Thomas Sowell'],
  ['Good to Great', 'Jim Collins'],
  ['Getting Things Done', 'David Allen'],
  ['Blitzscaling', 'Reid Hoffman & Chris Yeh']
];

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
for (const [title, author] of books) {
  const book = document.createElement('button');
  book.type = 'button';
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

const [previous, next] = document.querySelectorAll('.shelf-heading button');
function updateArrows() {
  previous.disabled = shelf.scrollLeft < 1;
  next.disabled = shelf.scrollLeft + shelf.clientWidth >= shelf.scrollWidth - 1;
}
let arrowUsed = false;
function selectBook() {
  arrowUsed = false;
  for (const book of shelf.children) {
    const open = book.dataset.slug === location.hash.slice(1);
    book.setAttribute('aria-pressed', String(open));
  }
  centerSelection();
}
function centerSelection() {
  const selected = shelf.querySelector('[aria-pressed=true]');
  if (selected) {
    // Center using the final dimensions, even while the previous cover folds away.
    const index = Array.from(shelf.children).indexOf(selected);
    const style = getComputedStyle(shelf);
    const step = parseFloat(style.getPropertyValue('--spine')) + parseFloat(style.columnGap);
    const center = parseFloat(style.paddingLeft) + index * step + parseFloat(style.getPropertyValue('--open')) / 2;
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
