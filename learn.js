// Interactive backend diagrams. Everything is simplified teaching material, not a real company's system.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SIMS = {
    flow: {
      h: 270, mh: 440,
      nodes: [
        { id: 'client', t: 'Client', s: 'app or partner', x: 9, y: 24, mx: 28, my: 8 },
        { id: 'api', t: 'REST API', s: 'front door', x: 31, y: 24, mx: 28, my: 28 },
        { id: 'svc', t: 'Service', s: 'business rules', x: 54, y: 24, mx: 28, my: 50 },
        { id: 'kafka', t: 'Kafka', s: 'message queue', x: 77, y: 24, mx: 28, my: 72 },
        { id: 'auth', t: 'Auth check', s: 'who is asking?', x: 31, y: 78, mx: 74, my: 28 },
        { id: 'db', t: 'Database', s: 'PostgreSQL', x: 54, y: 78, mx: 74, my: 50 },
        { id: 'worker', t: 'Worker', s: 'sends email', x: 77, y: 78, mx: 74, my: 72 }
      ],
      edges: [['client', 'api'], ['api', 'auth'], ['api', 'svc'], ['svc', 'db'], ['svc', 'kafka'], ['kafka', 'worker']],
      scenarios: {
        ok: { label: 'Place an order', steps: [
          { from: 'client', to: 'api', label: 'POST /orders', cap: 'The client sends an HTTP request. The REST API is the front door of the backend.' },
          { from: 'api', to: 'auth', label: 'who is this?', cap: 'Before doing anything, the API checks the token to see who is calling.' },
          { from: 'auth', to: 'api', label: 'valid', mark: { auth: ['ok', 'valid'] }, cap: 'The caller is who they say they are, so the request can continue.' },
          { from: 'api', to: 'svc', label: 'checked order', cap: 'The service applies the business rules: is the order allowed, is the data complete?' },
          { from: 'svc', to: 'db', label: 'save order', cap: 'The order is stored in the database, the single source of truth.' },
          { from: 'db', to: 'svc', label: 'saved', mark: { db: ['ok', 'saved'] }, cap: 'The database confirms the order is safely stored.' },
          { from: 'svc', to: 'kafka', label: 'order.created', cap: 'Slower follow-up work is published as a message. The user does not have to wait for it.' },
          { from: 'svc', to: 'api', label: 'done', cap: 'The service tells the API it is finished.' },
          { from: 'api', to: 'client', label: '201 Created', cap: 'The client gets a quick answer: 201 Created.' },
          { from: 'kafka', to: 'worker', label: 'deliver', mark: { worker: ['ok', 'email sent'] }, cap: 'Meanwhile a separate worker reads the message and sends the confirmation, at its own pace.' }
        ] },
        bad: { label: 'Invalid token', steps: [
          { from: 'client', to: 'api', label: 'POST /orders', cap: 'The same request arrives, but this time with an expired token.' },
          { from: 'api', to: 'auth', label: 'who is this?', cap: 'The API asks the auth check to verify the token.' },
          { from: 'auth', to: 'api', label: 'invalid', mark: { auth: ['bad', 'expired token'] }, cap: 'The token has expired, so the caller cannot be trusted.' },
          { from: 'api', to: 'client', label: '401 Unauthorized', cap: 'The request is rejected at the door. Nothing reached the service or the database, which keeps them safe.' }
        ] }
      }
    },
    rest: {
      h: 200, mh: 400,
      nodes: [
        { id: 'client', t: 'Client', s: 'app or browser', x: 14, y: 50, mx: 50, my: 10 },
        { id: 'api', t: 'REST API', s: 'endpoints', x: 50, y: 50, mx: 50, my: 50 },
        { id: 'db', t: 'Database', s: 'tables', x: 86, y: 50, mx: 50, my: 90 }
      ],
      edges: [['client', 'api'], ['api', 'db']],
      scenarios: {
        get: { label: 'Read data (GET)', steps: [
          { from: 'client', to: 'api', label: 'GET /prices', cap: 'GET means "give me data". It changes nothing on the server.' },
          { from: 'api', to: 'db', label: 'SELECT', cap: 'The API asks the database for the rows it needs.' },
          { from: 'db', to: 'api', label: 'rows', cap: 'The database returns the data.' },
          { from: 'api', to: 'client', label: '200 OK + JSON', cap: '200 OK means success. The data is sent back as JSON, a format every language can read.' }
        ] },
        post: { label: 'Create data (POST)', steps: [
          { from: 'client', to: 'api', label: 'POST /orders', cap: 'POST means "create something new", and the request carries the details.' },
          { at: 'api', label: 'validate', cap: 'The API validates the input: are all fields present and sensible?' },
          { from: 'api', to: 'db', label: 'INSERT', cap: 'Valid data is written to the database.' },
          { from: 'db', to: 'api', label: 'saved', cap: 'The database confirms the write.' },
          { from: 'api', to: 'client', label: '201 Created', cap: '201 Created tells the client the new record exists.' }
        ] },
        bad: { label: 'Bad input (400)', steps: [
          { from: 'client', to: 'api', label: 'POST quantity -5', cap: 'The client sends an order with a quantity of minus five.' },
          { at: 'api', label: 'validate', mark: { api: ['bad', 'invalid'] }, cap: 'Validation fails. A negative quantity makes no sense.' },
          { from: 'api', to: 'client', label: '400 Bad Request', cap: '400 Bad Request: the client made a mistake. The database was never touched, so bad data never gets in.' }
        ] },
        missing: { label: 'Unknown address (404)', steps: [
          { from: 'client', to: 'api', label: 'GET /pricez', cap: 'The client calls an address with a typing mistake.' },
          { from: 'api', to: 'client', label: '404 Not Found', mark: { api: ['bad', 'no such endpoint'] }, cap: 'No endpoint matches, so the API answers 404 Not Found. Standard codes make problems easy to diagnose.' }
        ] }
      }
    },
    kafka: {
      h: 250, mh: 400,
      nodes: [
        { id: 'prod', t: 'Order service', s: 'producer', x: 13, y: 50, mx: 50, my: 9 },
        { id: 'topic', t: 'Kafka topic', s: 'orders', x: 47, y: 50, mx: 50, my: 38 },
        { id: 'a', t: 'Email service', s: 'consumer', x: 83, y: 22, mx: 27, my: 78 },
        { id: 'b', t: 'Ledger service', s: 'consumer', x: 83, y: 78, mx: 73, my: 78 }
      ],
      edges: [['prod', 'topic'], ['topic', 'a'], ['topic', 'b']],
      scenarios: {
        normal: { label: 'Publish an event', steps: [
          { from: 'prod', to: 'topic', label: 'order.created', cap: 'The order service publishes an event to a topic and moves on. It does not know who will read it.' },
          { from: 'topic', to: 'a', label: 'deliver', mark: { a: ['ok', 'got it'] }, cap: 'The email service subscribes to the topic and receives the event.' },
          { from: 'topic', to: 'b', label: 'deliver', mark: { b: ['ok', 'got it'] }, cap: 'The ledger service receives the same event independently. One message, many readers.' }
        ] },
        down: { label: 'A service is down', steps: [
          { at: 'a', mark: { a: ['down', 'offline'] }, label: 'offline', cap: 'The email service crashes or is being updated.' },
          { from: 'prod', to: 'topic', label: 'order.created', cap: 'The order service publishes as usual. It is not blocked by the failure.' },
          { from: 'topic', to: 'b', label: 'deliver', mark: { b: ['ok', 'got it'] }, cap: 'The ledger service still receives its copy straight away.' },
          { at: 'topic', label: 'message waits', cap: 'The message for the email service stays safely in Kafka.' },
          { at: 'a', mark: { a: ['', ''] }, label: 'back online', cap: 'The email service comes back online.' },
          { from: 'topic', to: 'a', label: 'catch up', mark: { a: ['ok', 'caught up'] }, cap: 'It reads the waiting message and catches up. Nothing was lost, and no other service was affected.' }
        ] }
      }
    },
    auth: {
      h: 200, mh: 400,
      nodes: [
        { id: 'client', t: 'Client', s: 'app or browser', x: 14, y: 50, mx: 50, my: 10 },
        { id: 'api', t: 'API', s: 'checks tokens', x: 50, y: 50, mx: 50, my: 50 },
        { id: 'db', t: 'User store', s: 'database', x: 86, y: 50, mx: 50, my: 90 }
      ],
      edges: [['client', 'api'], ['api', 'db']],
      scenarios: {
        login: { label: 'Log in', steps: [
          { from: 'client', to: 'api', label: 'email + password', cap: 'The user sends their credentials once, at login.' },
          { from: 'api', to: 'db', label: 'look up user', cap: 'The API looks the user up. Passwords are stored only as secure hashes, never as plain text.' },
          { from: 'db', to: 'api', label: 'hash matches', mark: { db: ['ok', 'match'] }, cap: 'The password check passes.' },
          { from: 'api', to: 'client', label: 'token', cap: 'The API returns a signed token with an expiry time. The password is not sent again.' }
        ] },
        use: { label: 'Use the token', steps: [
          { from: 'client', to: 'api', label: 'GET /appointments + token', cap: 'Each request now carries the token instead of the password.' },
          { at: 'api', label: 'verify', mark: { api: ['ok', 'token valid'] }, cap: 'The API checks the signature and the expiry time. No database lookup is needed for this check.' },
          { from: 'api', to: 'db', label: 'this user\'s data', cap: 'The token says who the user is and what role they have, so the API fetches only their data.' },
          { from: 'db', to: 'api', label: 'rows', cap: 'The data comes back.' },
          { from: 'api', to: 'client', label: '200 OK', cap: 'The user sees only what they are allowed to see.' }
        ] },
        expired: { label: 'Expired token', steps: [
          { from: 'client', to: 'api', label: 'request + old token', cap: 'The token was issued hours ago and has expired.' },
          { at: 'api', label: 'verify', mark: { api: ['bad', 'expired'] }, cap: 'The expiry check fails.' },
          { from: 'api', to: 'client', label: '401 Unauthorized', cap: 'The API answers 401, and the client asks the user to log in again. Short-lived tokens limit the damage if one is ever stolen.' }
        ] }
      }
    },
    tx: {
      h: 200, mh: 300, state0: 'Account A: 100   Account B: 50',
      nodes: [
        { id: 'svc', t: 'Service', s: 'moves money', x: 18, y: 50, mx: 50, my: 14 },
        { id: 'db', t: 'PostgreSQL', s: 'transaction', x: 78, y: 50, mx: 50, my: 80 }
      ],
      edges: [['svc', 'db']],
      scenarios: {
        ok: { label: 'Transfer 30 (works)', steps: [
          { from: 'svc', to: 'db', label: 'BEGIN', cap: 'BEGIN opens a transaction. From here, the steps succeed or fail together.' },
          { from: 'svc', to: 'db', label: 'A: minus 30', state: 'Account A: 70   Account B: 50   (not saved yet)', cap: 'Thirty is taken from account A.' },
          { from: 'svc', to: 'db', label: 'B: plus 30', state: 'Account A: 70   Account B: 80   (not saved yet)', cap: 'Thirty is added to account B.' },
          { from: 'svc', to: 'db', label: 'COMMIT', mark: { db: ['ok', 'committed'] }, state: 'Account A: 70   Account B: 80   (saved)', cap: 'COMMIT makes both changes permanent at the same moment.' }
        ] },
        fail: { label: 'Something fails midway', steps: [
          { from: 'svc', to: 'db', label: 'BEGIN', cap: 'The same transaction starts.' },
          { from: 'svc', to: 'db', label: 'A: minus 30', state: 'Account A: 70   Account B: 50   (not saved yet)', cap: 'Thirty is taken from account A.' },
          { at: 'db', label: 'error', mark: { db: ['bad', 'error'] }, cap: 'Something goes wrong before account B is credited: a crash, a timeout, a rule that fails.' },
          { from: 'svc', to: 'db', label: 'ROLLBACK', mark: { db: ['ok', 'rolled back'] }, state: 'Account A: 100   Account B: 50   (restored)', cap: 'ROLLBACK undoes everything since BEGIN. Without a transaction, thirty would have vanished. Money-style data stays consistent.' }
        ] }
      }
    },
    tdd: {
      h: 200, mh: 400,
      nodes: [
        { id: 'test', t: 'Test', s: 'expected behaviour', x: 14, y: 50, mx: 50, my: 10 },
        { id: 'code', t: 'Code', s: 'the feature', x: 50, y: 50, mx: 50, my: 50 },
        { id: 'res', t: 'Result', s: 'pass or fail', x: 86, y: 50, mx: 50, my: 90 }
      ],
      edges: [['test', 'code'], ['code', 'res']],
      scenarios: {
        cycle: { label: 'Red, green, refactor', steps: [
          { at: 'test', label: 'write test', cap: 'First write a small test that describes the behaviour you want. For example: the fee for 100 should be 2.' },
          { from: 'test', to: 'code', label: 'run', cap: 'Run the test before the feature exists.' },
          { from: 'code', to: 'res', label: 'FAIL', mark: { res: ['bad', 'red: fails'] }, cap: 'It fails. That is expected, and it proves the test can really detect a missing feature.' },
          { at: 'code', label: 'write code', cap: 'Now write the simplest code that makes the test pass.' },
          { from: 'test', to: 'code', label: 'run', mark: { res: ['', ''] }, cap: 'Run the test again.' },
          { from: 'code', to: 'res', label: 'PASS', mark: { res: ['ok', 'green: passes'] }, cap: 'It passes. The feature does what the test describes.' },
          { at: 'code', label: 'refactor', cap: 'Clean up the code. The test is a safety net: if the cleanup breaks anything, the test tells you straight away.' },
          { from: 'code', to: 'res', label: 'PASS', cap: 'Still green. Refactoring is safe, and the test now documents what the code should do.' }
        ] },
        bug: { label: 'A bug gets caught', steps: [
          { at: 'code', label: 'change code', cap: 'Later, someone changes the code for a new feature and accidentally breaks the fee calculation.' },
          { from: 'test', to: 'code', label: 'run', cap: 'The tests run automatically.' },
          { from: 'code', to: 'res', label: 'FAIL', mark: { res: ['bad', 'fails'] }, cap: 'The old test fails at once. The bug is found by a developer, before any user sees it.' },
          { at: 'code', label: 'fix', cap: 'The developer fixes the code.' },
          { from: 'code', to: 'res', label: 'PASS', mark: { res: ['ok', 'passes'] }, cap: 'Green again. Tests protect existing behaviour while the product keeps growing.' }
        ] }
      }
    }
  };

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const small = () => window.matchMedia('(max-width: 700px)').matches;

  function init(root) {
    const cfg = SIMS[root.dataset.sim];
    if (!cfg) return;
    root.innerHTML = '<div class="scen" role="group" aria-label="Choose a scenario"></div><div class="stage"><svg class="wires" aria-hidden="true"></svg></div><p class="state" aria-live="off"></p><p class="cap" aria-live="polite"></p>';
    const scen = root.querySelector('.scen'), stage = root.querySelector('.stage'), wires = root.querySelector('.wires');
    const state = root.querySelector('.state'), cap = root.querySelector('.cap');
    const HINT = 'Pick a scenario to watch it run.';
    const nodes = {};
    cfg.nodes.forEach((n) => {
      const el = document.createElement('div');
      el.className = 'node';
      el.innerHTML = `<b>${n.t}</b><small>${n.s || ''}</small>`;
      stage.append(el);
      nodes[n.id] = { el, cfg: n };
    });
    const packet = document.createElement('div');
    packet.className = 'packet'; packet.hidden = true;
    const tag = document.createElement('span'); tag.className = 'ptag';
    packet.append(tag); stage.append(packet);

    const center = (id) => {
      const s = stage.getBoundingClientRect(), r = nodes[id].el.getBoundingClientRect();
      return { x: r.left - s.left + r.width / 2, y: r.top - s.top + r.height / 2 };
    };
    const layout = () => {
      const m = small();
      stage.style.height = (m ? cfg.mh : cfg.h) + 'px';
      Object.values(nodes).forEach(({ el, cfg: n }) => { el.style.left = (m ? n.mx : n.x) + '%'; el.style.top = (m ? n.my : n.y) + '%'; });
      wires.setAttribute('width', stage.clientWidth); wires.setAttribute('height', stage.clientHeight);
      wires.innerHTML = cfg.edges.map(([a, b]) => { const p = center(a), q = center(b); return `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`; }).join('');
    };
    const setMark = (id, v) => { const el = nodes[id].el; el.dataset.s = v[0] || ''; el.dataset.t = v[1] || ''; };
    const reset = () => {
      Object.keys(nodes).forEach((k) => setMark(k, ['', '']));
      packet.hidden = true; packet.getAnimations().forEach((a) => a.cancel());
      state.textContent = cfg.state0 || ''; cap.textContent = HINT;
    };
    const move = async (from, to, label) => {
      const a = center(from), b = center(to);
      tag.textContent = label || ''; packet.hidden = false;
      const anim = packet.animate([{ transform: `translate(${a.x}px, ${a.y}px)` }, { transform: `translate(${b.x}px, ${b.y}px)` }], { duration: reduce ? 0 : 1000, easing: 'ease-in-out', fill: 'forwards' });
      try { await anim.finished; } catch (e) {}
    };
    const pulse = (id, label) => {
      const c = center(id); tag.textContent = label || ''; packet.hidden = false;
      packet.getAnimations().forEach((x) => x.cancel());
      packet.style.transform = `translate(${c.x}px, ${c.y}px)`;
      nodes[id].el.dataset.pulse = '1'; setTimeout(() => delete nodes[id].el.dataset.pulse, 900);
    };

    let token = 0;
    const play = async (key, btn) => {
      const mine = ++token;
      reset();
      scen.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const steps = cfg.scenarios[key].steps;
      for (let i = 0; i < steps.length; i += 1) {
        if (mine !== token) return;
        const st = steps[i];
        cap.textContent = st.cap || '';
        if (st.state) state.textContent = st.state;
        if (st.mark) Object.entries(st.mark).forEach(([k, v]) => setMark(k, v));
        if (st.from) await move(st.from, st.to, st.label); else if (st.at) pulse(st.at, st.label);
        await wait(reduce ? 1700 : 1700);
      }
      if (mine !== token) return;
      packet.hidden = true;
      const done = document.createElement('em'); done.textContent = 'Done. Pick a scenario to run it again.';
      cap.append(done);
    };

    Object.entries(cfg.scenarios).forEach(([key, s]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = s.label; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => play(key, b));
      scen.append(b);
    });
    layout(); reset();
    let w = stage.clientWidth;
    window.addEventListener('resize', () => { if (stage.clientWidth !== w) { w = stage.clientWidth; token += 1; layout(); reset(); scen.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false')); } });
    if ('IntersectionObserver' in window && !reduce) {
      const io = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) { io.disconnect(); if (token === 0) scen.querySelector('button').click(); }
      }, { threshold: 0.7 });
      io.observe(stage);
    }
  }
  document.querySelectorAll('.sim').forEach(init);
})();
