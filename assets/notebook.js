'use strict';

const icons = {
  menu: 'M3 5h18M3 12h18M3 19h18',
  list: 'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  person: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4.5 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2Z',
  shape: 'M3 4h4v4H3zM16 2h4v4h-4zM17 15h4v4h-4zM5 17h4v4H5zM7 6l9-2m2 2 1 9m-2 2L9 19m-2-2L5 8',
  image: 'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 4 4 5-6 4 5M11 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z',
  layers: 'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  code: 'M7 6l-5 6 5 6m10-12 5 6-5 6M14 3l-4 18',
  brief: 'M4 6h16q2 0 2 2v11q0 2-2 2H4q-2 0-2-2V8q0-2 2-2ZM8 6V3h8v3M2 11q10 5 20 0M12 12v3',
  cap: 'M1 9l11-6 11 6-11 6ZM5 12v5q7 6 14 0v-5M22 10v7',
  mail: 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM2 6l10 8L22 6',
  pin: 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  tick: 'M4 12l5 5L20 6',
  home: 'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',
  chart: 'M3 3v18h18M8 16v-5m5 5V5m5 11V8',
  github: 'M9 22v-3q0-1.5 1-2c-5 0-8-2.5-8-7q0-2.5 2-4-.5-2 0-4 2 0 4 2 4-1 8 0 2-2 4-2 .5 2 0 4 2 1.5 2 4c0 4.5-3 7-8 7q1 .5 1 2v3M9 20q-4 1-5-2l-2-1',
  linkedin: 'M3 3h18v18H3zM7 10v7M7 7v.2M11 10v7m0-4q0-3 3-3t3 3v4',
};
document.querySelectorAll('[data-icon]').forEach(el => {
  el.insertAdjacentHTML('afterbegin', '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[el.dataset.icon] + '"/></svg>');
});

const menu = document.querySelector('.menu');
const nav = document.querySelector('nav');
const links = [...nav.querySelectorAll('a')];
const cells = links.map(a => document.querySelector(a.hash));
function setMenu(open) {
  menu.setAttribute('aria-expanded', open);
  nav.classList.toggle('visible', open);
}
menu.onclick = () => setMenu(!nav.classList.contains('visible'));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) setMenu(false);
  const link = e.target.closest('a[href^="#"]');
  if (link) document.querySelector(link.hash).closest('details').open = true;
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('visible')) {
    setMenu(false);
    menu.focus();
  }
});
function currentCell() {
  let index = cells.findLastIndex(cell => cell.getBoundingClientRect().top <= 135);
  if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) index = cells.length - 1;
  links.forEach((link, i) => {
    if (i === Math.max(0, index)) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', currentCell, {passive: true});
window.addEventListener('resize', currentCell);
currentCell();

function add(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

function loadProfile({experiences, education, contacts}) {
  const archive = document.querySelector('#archive');
  const filters = document.querySelector('.filters');
  const entries = experiences.cards.filter(card => card.title);
  function show(filter) {
    const selected = entries.filter(card => filter === 'card-all' || card.tags.split(' ').includes(filter));
    document.querySelector('#count').textContent = selected.length + ' of ' + entries.length + ' entries';
    archive.replaceChildren();
    for (const card of selected) {
      const row = add(archive, 'details', '');
      const summary = add(row, 'summary', '');
      add(summary, 'span', card.date);
      add(summary, 'strong', card.title);
      add(summary, 'span', card.subtitle);
      add(row, 'p', card.body);
      if (card.url) add(row, 'a', 'Visit ' + card.subtitle + ' ↗').href = card.url;
    }
  }
  for (const {tag, text} of experiences.tags) {
    const btn = add(filters, 'button', text);
    btn.onclick = () => {
      for (const other of filters.children) other.setAttribute('aria-pressed', other === btn);
      show(tag);
    };
  }
  filters.children[1].click();
  for (const {subject, degree, school, year} of education) {
    const row = add(document.querySelector('#degrees'), 'div', '');
    add(row, 'span', year);
    add(row, 'strong', subject);
    add(row, 'span', degree + ' · ' + school);
  }
  for (const {href, text} of contacts) {
    add(document.querySelector('#contacts'), 'a', text + ' ↗').href = href;
  }
}
fetch('assets/profile.json')
  .then(r => r.json())
  .then(loadProfile)
  .catch(() => {
    for (const id of ['count','degrees','contacts']) {
      document.getElementById(id).textContent = 'The profile did not load. Reload the page to try again.';
    }
  });

// Nested contour lines echo the maps in the project cells.
const contour = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
contour.setAttribute('viewBox', '0 0 420 300');
contour.setAttribute('aria-hidden', 'true');
for (let i = 0; i < 28; i++) {
  const line = document.createElementNS(contour.namespaceURI, 'path');
  const points = [];
  for (let a = 0; a < Math.PI * 2; a += .035) {
    const r = (65 + i * 7) * (1 + .12*Math.cos(3*a + i*.06) + .08*Math.sin(5*a + 1) + .04*Math.sin(8*a + i*.12));
    points.push([215 + r*1.19*Math.cos(a), 145 + r*.85*Math.sin(a)]);
  }
  line.setAttribute('d', 'M' + points.join('L') + 'Z');
  contour.append(line);
}
document.querySelector('.portrait').prepend(contour);
