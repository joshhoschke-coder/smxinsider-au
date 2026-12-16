// SMXInsider.au: a small stand-in for the Claude dashboard runtime, so the
// dashboard's own scripts run unchanged on a plain website.
(function () {
  const BASE = (document.currentScript && document.currentScript.dataset.base) || 'data/';
  const manifest = { ready: false, sets: {}, params: {} };
  const store = {};          // id -> {status, data, columns, message}
  const calcs = {};          // id -> {inputs, fn}
  const calcCache = {};      // id -> {key, value}
  const draws = {};          // name -> spec
  const mounted = new WeakMap(); // el -> {name, made}
  const onDataFns = [];
  const loaders = {};        // id -> {fn} for data kept as calendar-event JSON
  let params = {};
  let gen = 0;               // bumps on any data or filter change

  // ---------- CSV ----------
  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    const first = text.split(/\r?\n/, 1)[0] || '';
    const count = ch => (first.match(new RegExp('\\' + ch, 'g')) || []).length;
    const delim = [',', ';', '\t'].sort((a, b) => count(b) - count(a))[0];
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === delim) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    const head = rows.shift() || [];
    const out = rows.filter(r => !(r.length === 1 && r[0] === '')).map(r => {
      const o = {}; head.forEach((h, j) => { const v = r[j]; o[h] = v === undefined || v === '' ? null : v; }); return o;
    });
    out.columns = head;
    return out;
  }

  // ---------- loading ----------
  function changed() { gen++; schedule(); }
  async function load(id) {
    const meta = manifest.sets[id];
    if (!meta) { store[id] = { status: 'missing', data: [] }; return; }
    store[id] = { status: 'loading', data: [] };
    try {
      const r = await fetch(BASE + meta.file + (meta.blob ? '?v=' + meta.blob.slice(0, 10) : ''), { cache: 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const t = await r.text();
      let data;
      if (meta.kind === 'event') {
        // the dashboard reads these from a hidden calendar event: hand its loader the same shape
        const answer = { events: [{ summary: 'SMX dashboard data: ' + id, description: t, updated: meta.updated && meta.updated.at || '' }] };
        if (!loaders[id]) throw new Error('no loader for ' + id);
        const out = loaders[id].fn({ answer, items: [answer] });
        data = out.rows; data.columns = out.columns;
      }
      else if (meta.format === 'csv' || meta.format === 'tsv') data = parseCSV(t);
      else if (meta.format === 'json') {
        const j = JSON.parse(t);
        if (j && Array.isArray(j.rows)) { data = j.rows; data.meta = j.meta || null; data.columns = j.rows.length ? Object.keys(j.rows[0]) : []; }
        else data = j;
      }
      else data = t;
      store[id] = { status: 'ok', data, columns: data && data.columns };
    } catch (e) {
      store[id] = { status: 'error', data: [], message: 'Could not load ' + id };
    }
    changed();
  }
  function source(id) {
    if (calcs[id]) return calcValue(id);
    if (!manifest.ready) return { status: 'loading', data: [] };
    if (!store[id]) load(id);
    const s = store[id];
    return { status: s.status, data: s.data, columns: s.columns, message: s.message, refreshing: false, truncated: false, meta: null };
  }
  function calcValue(id) {
    const c = calcs[id];
    const ins = c.inputs.map(source);
    const bad = ins.find(x => x.status === 'error' || x.status === 'missing');
    if (bad) return { status: 'error', data: null };
    if (ins.some(x => x.status !== 'ok')) return { status: 'loading', data: null };
    const key = gen + '|' + JSON.stringify(params);
    const hit = calcCache[id];
    if (hit && hit.key === key) return hit.value;
    let value;
    try { value = { status: 'ok', data: c.fn(...ins.map(x => x.data)) }; }
    catch (e) { console.error('calc', id, e); value = { status: 'error', data: null }; }
    calcCache[id] = { key, value };
    return value;
  }

  // ---------- drawing ----------
  function visible(el) {
    for (let n = el; n && n !== document; n = n.parentElement) if (n.hidden) return false;
    return el.isConnected;
  }
  function runOne(name, el) {
    const spec = draws[name]; if (!spec) return;
    try {
      if (typeof spec === 'function') { spec(el); return; }
      let m = mounted.get(el);
      if (!m) { el.replaceChildren(); m = { made: spec.mount ? spec.mount(el) : undefined }; mounted.set(el, m); }
      if (spec.update) spec.update(el, m.made);
    } catch (e) { console.error('draw', name, e); }
  }
  function runDraw(name) {
    document.querySelectorAll('[data-draw="' + CSS.escape(name) + '"]').forEach(el => { if (visible(el)) runOne(name, el); });
  }
  let observer = null;
  function runAll() {
    onDataFns.forEach(fn => { try { fn(); } catch (e) { console.error('onData', e); } });
    Object.keys(draws).forEach(runDraw);
    if (observer) observer.takeRecords(); // what the drawings changed themselves is not a reason to redraw
  }
  let pending = false, started = false;
  function schedule() {
    if (!started || pending) return; pending = true;
    requestAnimationFrame(() => { pending = false; runAll(); });
  }

  // ---------- the dash object ----------
  window.dash = {
    data: source,
    calc(id, spec) { calcs[id] = spec; },
    loader(id, spec) { loaders[id] = spec; },
    draw(name, spec) {
      if (spec === undefined) { runDraw(name); return; }
      draws[name] = spec;
      if (started) runDraw(name);
    },
    onData(fn) { onDataFns.push(fn); try { fn(); } catch (e) { console.error('onData', e); } },
    params: () => Object.assign({}, params),
    setParams(p) { Object.keys(p).forEach(k => { if (p[k] == null) delete params[k]; else params[k] = p[k]; }); changed(); },
    resetParams() { params = Object.assign({}, manifest.params); changed(); },
    setLink(id) { try { history.replaceState(null, '', '#' + id); } catch (e) { /* ignore */ } },
    refresh(id) { delete store[id]; changed(); },
    colors: ['#F5B800', '#2FBF71', '#4FA3E0', '#E3197E', '#A9B8CC', '#F57921']
  };

  // ---------- claude.use: only what a public site can offer ----------
  const downloads = {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data]);
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename || 'download';
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
  };
  const db = {
    doc(path) {
      return {
        onSnapshot(cb) {
          const m = /^datasets\/(.+)$/.exec(path);
          const fire = () => { const meta = m && manifest.sets[m[1]]; const d = meta ? { updated: meta.updated || null } : null; cb({ exists: !!d, data: () => d }); };
          if (manifest.ready) setTimeout(fire, 0); else readyCbs.push(fire);
          return () => {};
        },
        async get() { return { exists: false, data: () => null }; },
        async set() { /* nothing is saved on the public site */ },
        async update() {}
      };
    }
  };
  const readyCbs = [];
  window.claude = { use: async (name) => name === 'downloads' ? downloads : name === 'db' ? db : null };

  // ---------- start ----------
  fetch(BASE + 'datasets.json', { cache: 'no-cache' }).then(r => r.json()).then(j => {
    manifest.sets = j.datasets || {}; manifest.params = j.params || {};
    params = Object.assign({}, manifest.params, params);
  }).catch(() => {}).finally(() => { manifest.ready = true; readyCbs.splice(0).forEach(f => f()); changed(); });

  function start() {
    started = true; runAll();
    // redraw when a tab or section is shown, but not for the drawings' own changes
    const holdsDrawing = el => el.nodeType === 1 && (el.hasAttribute('data-draw') || !!el.querySelector('[data-draw]'));
    observer = new MutationObserver(muts => { if (muts.some(m => !m.target.hidden && holdsDrawing(m.target))) schedule(); });
    observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
    let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; schedule(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
