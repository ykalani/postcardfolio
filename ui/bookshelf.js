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
function reveal(book) {
  const delta = book.offsetLeft + book.offsetWidth / 2 - shelf.clientWidth / 2;
  shelf.scrollTo({left: delta, behavior: reduced.matches ? 'instant' : 'smooth'});
}

for (const [title, author] of books) {
  const book = document.createElement('button');
  book.type = 'button';
  book.setAttribute('aria-label', title + ' by ' + author);
  book.setAttribute('aria-pressed', String(!shelf.children.length));
  const name = document.createElement('span');
  name.textContent = title;
  const byline = document.createElement('small');
  byline.textContent = author;
  book.append(name, byline);
  shelf.append(book);
  book.addEventListener('click', () => {
    shelf.querySelector('[aria-pressed=true]').setAttribute('aria-pressed', 'false');
    book.setAttribute('aria-pressed', 'true');
    reveal(book);
  });
}

const [previous, next] = document.querySelectorAll('.shelf-heading button');
function updateArrows() {
  previous.disabled = shelf.scrollLeft < 1;
  next.disabled = shelf.scrollLeft + shelf.clientWidth >= shelf.scrollWidth - 1;
}
shelf.addEventListener('scroll', updateArrows);
new ResizeObserver(updateArrows).observe(shelf);
for (const button of [previous, next]) {
  button.addEventListener('click', () => shelf.scrollBy({
    left: (button === next ? 1 : -1) * shelf.clientWidth * .8,
    behavior: reduced.matches ? 'instant' : 'smooth'
  }));
}
