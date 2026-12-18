const ideas = [
  'Calculator', 'Calendar', 'Camera', 'Canvas drawing pad', 'Chess clock',
  'Countdown timer', 'Currency converter', 'Color picker', 'Counter',
  'Drawing app', 'Drum machine', 'Focus timer', 'Fruit slicing game',
  'Flashcards', 'Habit tracker', 'Journal', 'Loop station', 'Minesweeper',
  'Moon phase explorer', 'Music sequencer', 'Notes', 'Paint', 'Piano',
  'Pixel art editor', 'Pomodoro timer', 'Recipe book', 'Snake', 'Solitaire',
  'Space shooter', 'Stopwatch', 'Sudoku', 'To-do list', 'Typing test',
  'Unit converter', 'Weather simulator', 'World clock'
];

export function autocomplete(input, recentSearches) {
  const list = document.getElementById('suggestions');
  let selected = -1;

  function dismiss() {
    selected = -1;
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function suggest() {
    dismiss();
    const typed = input.value;
    const query = typed.trim().toLowerCase();
    const recent = recentSearches();
    if (!recent || !query) return;
    const matches = new Map();
    for (const text of [...recent.reverse(), ...ideas]) {
      const key = text.toLowerCase();
      if (key !== query && key.includes(query) && !matches.has(key)) matches.set(key, text);
    }
    const results = [...matches].sort(([a], [b]) => a.indexOf(query) - b.indexOf(query)).slice(0, 4);
    results.unshift([query, typed]);
    list.replaceChildren();
    for (const [key, text] of results) {
      const option = document.createElement('li');
      option.id = 'suggestion-' + list.childElementCount;
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', 'false');
      const start = key.indexOf(query);
      const match = document.createElement('strong');
      match.textContent = text.slice(start, start + query.length);
      option.append(text.slice(0, start), match, text.slice(start + query.length));
      option.onpointerdown = event => event.preventDefault();
      option.onclick = () => accept(option, true);
      list.append(option);
    }
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function accept(option, submit) {
    input.value = option.textContent;
    dismiss();
    if (submit) input.form.requestSubmit();
  }

  input.addEventListener('input', suggest);
  input.addEventListener('blur', dismiss);
  input.addEventListener('keydown', event => {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const {key} = event;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      if (list.hidden) suggest();
      if (list.hidden) return;
      event.preventDefault();
      const items = list.children;
      items[selected]?.setAttribute('aria-selected', 'false');
      selected = key === 'ArrowDown' ? (selected + 1) % items.length :
        (selected <= 0 ? items.length : selected) - 1;
      items[selected].setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', items[selected].id);
      items[selected].scrollIntoView({block:'nearest'});
    } else if (!list.hidden && key === 'Escape') {
      event.preventDefault();
      dismiss();
    } else if (!list.hidden && ((key === 'Tab' && !event.shiftKey && (selected >= 0 || list.children.length > 1)) || (key === 'Enter' && selected >= 0))) {
      event.preventDefault();
      accept(list.children[selected >= 0 ? selected : 1], key === 'Enter');
    }
  });
  return dismiss;
}
