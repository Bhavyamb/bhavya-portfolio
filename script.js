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

  const sel = document.getElementById('vVoice');
  const score = (v) => {
    const n = v.name, l = v.lang.replace('_', '-');
    let x = 0;
    if (/natural|neural|online/i.test(n)) x += 6;
    if (/google/i.test(n)) x += 4;
    if (/premium|enhanced|siri/i.test(n)) x += 4;
    if (/^en-IN/i.test(l)) x += 3; else if (/^en-GB/i.test(l)) x += 2; else if (/^en-US/i.test(l)) x += 1;
    return x;
  };
  let saved = ''; try { saved = localStorage.getItem('voice') || ''; } catch (e) {}
  const pickVoice = () => {
    const en = synth.getVoices().filter((v) => /^en/i.test(v.lang)).sort((x, y) => score(y) - score(x));
    voice = en.find((v) => v.name === saved) || en[0] || null;
    if (sel) {
      sel.innerHTML = en.map((v) => `<option value="${v.name}">${v.name} (${v.lang})</option>`).join('');
      if (voice) sel.value = voice.name;
      sel.closest('label').hidden = en.length < 2;
    }
  };
  pickVoice();
  synth.addEventListener?.('voiceschanged', pickVoice);
  sel?.addEventListener('change', () => {
    voice = synth.getVoices().find((v) => v.name === sel.value) || voice;
    try { localStorage.setItem('voice', sel.value); } catch (e) {}
    if (active && !paused) { token += 1; synth.cancel(); speak(); }
  });

  // Say tricky words the way a person would
  const SAY = [
    [/\bPostgreSQL\b/gi, 'Postgres Q L'], [/\bMySQL\b/gi, 'My S Q L'], [/\bMongoDB\b/gi, 'Mongo D B'], [/\bpgAdmin\b/gi, 'P G Admin'],
    [/\bYOLOv(\d+)/gi, 'YOLO version $1'], [/\bSQL\b/g, 'S Q L'], [/\bAPIs\b/g, 'A P Is'], [/\bAPI\b/g, 'A P I'],
    [/\bB\.Tech\b/g, 'B Tech'], [/\bM\.Tech\b/g, 'M Tech'], [/\bCGPA\b/g, 'C G P A'], [/\bKTU\b/g, 'K T U'], [/\bSSLC\b/g, 'S S L C'],
    [/\bNSS\b/g, 'N S S'], [/\bGDC\b/g, 'G D C'], [/\bCSI\b/g, 'C S I'], [/\bSDLC\b/g, 'S D L C'], [/\bTDD\b/g, 'T D D'],
    [/\bCV\b/g, 'C V'], [/\bAI\b/g, 'A I'], [/\bHTML\b/g, 'H T M L'], [/\bCSS\b/g, 'C S S'], [/\bJSON\b/g, 'Jason'], [/\bHTTP\b/g, 'H T T P'],
    [/\bREST\b/g, 'rest'], [/\bGitHub\b/g, 'Git Hub'], [/\bStreamlit\b/gi, 'Stream lit'], [/\bZoho\b/gi, 'Zo ho'],
    [/\bClickHouse\b/g, 'Click House'], [/\bBhavya\b/g, 'Bhuv yaa'], [/\bEquicom\b/gi, 'Ek wi com'],
    [/\bNPTEL\b/g, 'N P T E L'], [/\bTCS\b/g, 'T C S'], [/\bICT\b/g, 'I C T'], [/\bBHSS\b/g, 'B H S S'],
    [/(\d+)\.(\d+)\s*\/\s*(\d+)/g, (m, x, y, z) => `${x} point ${y.split('').join(' ')} out of ${z}`],
    [/\+/g, ' plus '], [/&/g, ' and '], [/%/g, ' percent'], [/\//g, ' slash '], [/\b201\b/g, 'two oh one'], [/\b401\b/g, 'four oh one'], [/\b404\b/g, 'four oh four'], [/\b400\b/g, 'four hundred']
  ];
  // Respellings for non-Indian voices only; Indian English voices already say these correctly
  const NAMES = [[/\bKochi\b/g, 'Ko chee'], [/\bKalady\b/g, 'Kaa la dee'], [/\bManickamangalam\b/g, 'Manikka mangalam']];
  const say = (t) => (/^en-IN/i.test(voice?.lang.replace('_', '-') || '') ? SAY : SAY.concat(NAMES)).reduce((x, [re, to]) => x.replace(re, to), t).replace(/\s+/g, ' ').trim();
  const chunks = (t) => t.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [t];

  const collect = () => {
    const out = [];
    document.querySelectorAll('main h1, main h2, main h3, main p, main li, main dd, main .tags, main .flow, main .concept .what').forEach((el) => {
      if (el.closest('.pager, .nodes, .note, .sim, svg, [hidden]')) return;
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
      if (text) out.push({ el, text: el.dataset.say || text });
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
    const parts = chunks(say(text));
    const next = (k) => {
      if (mine !== token) return;
      if (k >= parts.length) { index += 1; speak(); return; }
      const u = new SpeechSynthesisUtterance(parts[k].trim());
      if (voice) { u.voice = voice; u.lang = voice.lang; }
      u.rate = parseFloat(rate.value);
      u.onend = () => next(k + 1);
      u.onerror = (e) => { if (e.error !== 'canceled' && e.error !== 'interrupted') next(k + 1); };
      synth.speak(u);
    };
    next(0);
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

// Scroll progress bar
(() => {
  const bar = document.querySelector('.trace');
  if (!bar) return;
  const f = () => { const h = document.documentElement; const m = h.scrollHeight - h.clientHeight; bar.style.transform = `scaleX(${m > 0 ? Math.min(1, h.scrollTop / m) : 0})`; };
  addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f();
})();
