const header = document.querySelector('.top');
const menu = document.getElementById('menuButton');
const setMenu = (open) => {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
  document.body.style.overflow = open ? 'hidden' : '';
};
menu.addEventListener('click', () => setMenu(!header.classList.contains('open')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

const theme = document.getElementById('themeToggle');
const root = document.documentElement;
const label = () => { theme.textContent = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; };
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
  label();
});
label();

// Flow diagrams: tap a step, or play them in order
document.querySelectorAll('[data-flow]').forEach((flow) => {
  const steps = [...flow.querySelectorAll('.nodes button')];
  const text = flow.querySelector('.note');
  const play = flow.querySelector('.play');
  let timer = null;
  const show = (i) => {
    steps.forEach((s, j) => s.setAttribute('aria-pressed', String(i === j)));
    text.textContent = `Step ${i + 1} of ${steps.length}. ${steps[i].dataset.note}`;
  };
  const stop = () => { clearInterval(timer); timer = null; play.textContent = 'Play the flow'; };
  steps.forEach((s, i) => s.addEventListener('click', () => { stop(); show(i); }));
  play.addEventListener('click', () => {
    if (timer) { stop(); return; }
    let i = 0;
    show(0);
    play.textContent = 'Pause';
    timer = setInterval(() => { i += 1; if (i === steps.length) stop(); else show(i); }, 2400);
  });
});

const copy = document.getElementById('copyEmail');
copy?.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(copy.dataset.email); copy.textContent = 'Email address copied'; }
  catch (e) { copy.textContent = copy.dataset.email; }
  setTimeout(() => { copy.textContent = 'Copy email address'; }, 2500);
});
