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
const label = () => { theme.textContent = root.dataset.theme === 'light' ? 'Dark mode' : 'Light mode'; };
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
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

// Read aloud: only starts when the visitor presses Listen
(() => {
  const btn = document.getElementById('listenButton');
  const bar = document.getElementById('voiceBar');
  if (!btn || !bar) return;
  if (!('speechSynthesis' in window)) { btn.remove(); bar.remove(); return; }
  const synth = window.speechSynthesis;
  const pause = document.getElementById('vPause');
  const rate = document.getElementById('vRate');
  let items = [], index = 0, token = 0, active = false, paused = false, voice = null;

  const pickVoice = () => {
    const all = synth.getVoices();
    voice = ['en-IN', 'en-GB', 'en-US', 'en'].map((l) => all.find((v) => v.lang.replace('_', '-').startsWith(l))).find(Boolean) || null;
  };
  pickVoice();
  synth.addEventListener?.('voiceschanged', pickVoice);

  const collect = () => {
    const out = [];
    document.querySelectorAll('main h1, main h2, main h3, main p, main li, main dd, main .tags, main .flow').forEach((el) => {
      if (el.closest('.pager, .nodes, .note, svg, [hidden]')) return;
      if (el.closest('.flow') && !el.matches('.flow')) return;
      if (el.matches('li') && el.closest('.tags')) return;
      let text;
      if (el.matches('.flow')) {
        const steps = [...el.querySelectorAll('.nodes button')];
        text = steps.map((s, i) => `Step ${i + 1}, ${s.textContent.trim()}. ${s.dataset.note || ''}`).join(' ');
      } else if (el.matches('.tags')) {
        text = [...el.querySelectorAll('li')].map((l) => l.textContent.trim()).join(', ');
      } else if (el.matches('dd')) {
        text = `${el.previousElementSibling?.textContent.trim() || ''}: ${el.textContent.trim()}`;
      } else {
        text = el.textContent.trim().replace(/\s+/g, ' ');
      }
      if (text) out.push({ el, text });
    });
    return out;
  };

  const mark = (el) => {
    document.querySelectorAll('.reading').forEach((e) => e.classList.remove('reading'));
    if (el) { el.classList.add('reading'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  };

  const speak = () => {
    if (!active || paused) return;
    if (index >= items.length) { stop(); return; }
    const mine = ++token;
    const { el, text } = items[index];
    mark(el.matches('.flow') ? el : el);
    const u = new SpeechSynthesisUtterance(text);
    if (voice) { u.voice = voice; u.lang = voice.lang; }
    u.rate = parseFloat(rate.value);
    u.onend = () => { if (mine === token) { index += 1; speak(); } };
    u.onerror = (e) => { if (mine === token && e.error !== 'canceled' && e.error !== 'interrupted') { index += 1; speak(); } };
    synth.speak(u);
  };

  const start = () => {
    synth.cancel();
    items = collect(); index = 0; active = true; paused = false;
    btn.setAttribute('aria-pressed', 'true'); btn.textContent = 'Stop';
    bar.hidden = false; pause.textContent = 'Pause';
    speak();
  };
  function stop() {
    active = false; paused = false; token += 1; synth.cancel(); mark(null);
    btn.setAttribute('aria-pressed', 'false'); btn.textContent = 'Listen'; bar.hidden = true;
  }
  btn.addEventListener('click', () => (active ? stop() : start()));
  document.getElementById('vStop').addEventListener('click', stop);
  pause.addEventListener('click', () => {
    if (!active) return;
    if (paused) { paused = false; pause.textContent = 'Pause'; speak(); }
    else { paused = true; token += 1; synth.cancel(); pause.textContent = 'Resume'; }
  });
  rate.addEventListener('change', () => { if (active && !paused) { token += 1; synth.cancel(); speak(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && active) stop(); });
  window.addEventListener('pagehide', () => synth.cancel());
})();
