// hours.js and this file load in the <head>, so today is already open when the page first shows.
const params = new URLSearchParams(globalThis.location?.search);
// ?now=2026-12-25T18:00-06:00 shows the site at another time, handy for demos.
const demo = new Date((params.get('now') || '').replace(' ', '+'));
const now = () => (isNaN(demo) ? new Date() : demo);
const NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// The lobo day runs until 1am, when the last kitchen closes: 12:30am Wednesday is still Tuesday night.
const loboDay = (date) => chicagoTime(new Date(date - 60 * 60_000)).day;
const money = (p) => (p.includes('¢') ? p : p.replace(/\d[\d.]*/g, '$$$&'));
// Cheapest thing in a section, for the "from" label. Extras like +1 don't count.
function cheapest(section, loc) {
  const cents = section.items.map(([, , price]) => priceAt(price, loc)).filter((p) => p !== null && !p.startsWith('+'))
    .map((p) => (p || section.note?.match(/^\$(\d+)/)?.[1] || '')).filter(Boolean).map((p) => parseFloat(p) * (p.includes('¢') ? 1 : 100));
  const min = Math.min(...cents);
  return min < 100 ? `${min}¢` : `$${min / 100}`;
}
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

let statusList; // one list of open and closed times that follows whichever day is open
let today;

function openDay(day) {
  for (const d of document.querySelectorAll('.day')) {
    const on = d === day;
    d.classList.toggle('open', on);
    const b = d.querySelector('button');
    b.setAttribute('aria-expanded', on);
    b.setAttribute('aria-disabled', on); // one day always stays open
    d.querySelector('.panel').inert = !on;
  }
  day.querySelector('.btn').after(statusList);
}

function updateWeek() {
  for (const li of statusList.children) li.lastChild.textContent = statusFor(LOCATIONS[li.dataset.id], now()).text;
  const n = loboDay(now());
  if (n === today) return;
  today = n;
  // Today first, then what's coming up.
  const week = document.querySelector('.week');
  const days = [...week.children].sort((a, b) => ((a.dataset.day - n + 7) % 7) - ((b.dataset.day - n + 7) % 7));
  week.append(...days);
  for (const d of days) d.querySelector('.when').textContent = +d.dataset.day === n ? `It’s ${NAMES[n]}.` : `${NAMES[d.dataset.day]}s.`;
  openDay(days[0]);
}

// Runs right after the week's HTML, before anything is drawn.
function startWeek() {
  statusList = el('ul', { className: 'now' }, ...Object.entries(LOCATIONS).map(([id, l]) => {
    const li = el('li', {}, el('a', { href: '#locations', textContent: l.name }), el('span'));
    li.dataset.id = id;
    return li;
  }));
  updateWeek();
  const week = document.querySelector('.week');
  week.addEventListener('click', (e) => {
    const day = e.target.closest('button')?.closest('.day');
    if (!day) return;
    week.classList.add('moved'); // animate clicks, not the first load
    openDay(day);
    // Stacked on a phone, the day above just closed, so bring the new one back into view.
    if (getComputedStyle(week).display !== 'flex') day.scrollIntoView();
  });
}

function updateLocations() {
  for (const row of document.querySelectorAll('[data-loc]')) {
    const s = statusFor(LOCATIONS[row.dataset.loc], now());
    const p = row.querySelector('[data-status]');
    p.hidden = false;
    p.textContent = s.text;
    p.dataset.state = s.state;
    row.querySelector('[data-order]').hidden = s.onlinePaused;
    if (s.onlinePaused) row.querySelector('[data-note]').textContent = 'Online ordering is off until we close. Call and we’ll take your pickup order.';
  }
}

function menuSection(s, loc, open) {
  const items = s.items.flatMap(([name, desc, price]) => {
    const p = priceAt(price, loc);
    if (p === null) return [];
    return el('li', {}, el('h4', { textContent: name }), el('span', { className: 'price', textContent: money(p) }), el('p', { textContent: desc }));
  });
  return el('details', { id: s.id, open },
    el('summary', {}, el('h3', { textContent: s.title }), el('span', { textContent: `from ${cheapest(s, loc)}` })),
    ...(s.note ? [el('p', { className: 'note', textContent: s.note })] : []), el('ul', {}, ...items));
}

function showMenu(id, group, loc) {
  const root = document.getElementById(id);
  const wasOpen = [...root.querySelectorAll('details[open]')].map((d) => d.id);
  root.replaceChildren(...MENU.filter((s) => s.group === group).map((s) => menuSection(s, loc, wasOpen.includes(s.id))));
}

// Links like #cans open that part of the menu, and #sat opens Saturday.
function openHash() {
  const t = document.getElementById(location.hash.slice(1));
  if (t?.tagName === 'DETAILS') t.open = true;
  else if (t?.classList.contains('day')) openDay(t);
  else return;
  t.scrollIntoView();
}

// Runs at the end of the page.
function startPage() {
  updateLocations();
  setInterval(() => { updateWeek(); updateLocations(); }, 60_000);

  showMenu('food', 'Food', 'ls');
  document.getElementById('slices').open = true;
  const picker = document.querySelector('.picker');
  const pour = () => showMenu('drinks', 'Drinks', picker.querySelector(':checked').value);
  picker.addEventListener('change', pour);
  pour();

  addEventListener('hashchange', openHash);
  // Clicking the same link twice does not change the hash.
  document.addEventListener('click', (e) => { if (e.target.closest('a[href^="#"]')?.hash === location.hash) openHash(); });
  openHash();
}

if (typeof module !== 'undefined') module.exports = { loboDay, money, cheapest };
else document.documentElement.classList.add('js');
