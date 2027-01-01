(function () {
/* Story graphic for any daily game: a 1080×1920 picture built from the game's share text.
   Coloured squares only, so it never gives the answer away. Shared by all three Insider sites. */
window.insStoryText = function (o) {
  var TILE = { '🟩': 'g', '🟨': 'y', '🟥': 'r', '⬛': 'n', '⬜': 'e', '🟦': 'b', '🟪': 'p' };
  var FILL = { g: '#12804A', y: '#F5B800', r: '#C23B3B', n: '#1B3355', b: '#3B82F6', p: '#9B5DE5' };
  // ---- read the share text ----
  var lines = String(o.text || '').replace(/\uFE0F/g, '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
  var head = (lines.shift() || '').replace(/^[A-Za-z]+Insider\.au\s*(·\s*)?/i, '');
  var title = head, sub = o.sub || '', big = null, m;
  if (head.indexOf(' · ') > 0) { var parts = head.split(' · '); title = parts[0]; if (!sub && /^\d{4}-\d{2}-\d{2}$/.test(parts[1] || '')) { var d = parts[1].split('-').map(Number); sub = new Date(d[0], d[1] - 1, d[2]).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }); } }
  else if ((m = /^(.*?)\s+#(\d+)\s*(.*)$/.exec(head))) { title = m[1]; sub = sub || ('#' + m[2] + '  ·  ' + new Date().toLocaleDateString('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'short', year: 'numeric' })); if (/^(X|\d+)\/\d+$/.test(m[3])) big = m[3]; else if (m[3]) lines.unshift(m[3]); }
  var rows = [];
  lines.forEach(function (l) {
    if (/^[a-z]+insider\.au$/i.test(l)) return;
    l = l.replace(/\s*·?\s*[a-z]+insider\.au$/i, '').trim(); if (!l) return;
    if (!big && (m = /^((?:X|\d+)\/\d+)(?:\s+(.*))?$/.exec(l)) && (!m[2] || Array.from(m[2].replace(/\s/g, '')).every(function (c) { return TILE[c]; }))) { big = m[1]; l = m[2] || ''; if (!l) return; }
    var ch = Array.from(l.replace(/\s/g, ''));
    if (ch.length && ch.every(function (c) { return TILE[c]; })) rows.push({ t: ch.map(function (c) { return TILE[c]; }) });
    else rows.push({ s: l });
  });
  if (!big) rows.some(function (r) { var k = r.s && (/((?:X|\d+)\/\d+)/.exec(r.s) || /(\d+) in a row/.exec(r.s)); if (k) { big = k[1]; return true; } return false; });
  var won = o.won != null ? o.won : big ? !/^X/.test(big) : true;
  // ---- draw ----
  var W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var x = cv.getContext('2d'), F = getComputedStyle(document.body).fontFamily || 'sans-serif';
  function rr(px, py, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(px, py, w, h, r); else x.rect(px, py, w, h); }
  function wrap(txt, max) { var out = [], cur = ''; String(txt).split(/\s+/).forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > max && cur) { out.push(cur); cur = w; } else cur = t; }); if (cur) out.push(cur); return out; }
  function paint(logo) {
    x.fillStyle = '#0A1A2F'; x.fillRect(0, 0, W, H);
    var g = x.createRadialGradient(W, 160, 0, W, 160, 900); g.addColorStop(0, 'rgba(18,128,74,.34)'); g.addColorStop(1, 'rgba(18,128,74,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    g = x.createLinearGradient(0, H - 700, 0, H); g.addColorStop(0, 'rgba(12,54,54,0)'); g.addColorStop(1, '#0C3636'); x.fillStyle = g; x.fillRect(0, H - 700, W, 700);
    [['#F5B800', 783, 385], ['#12804A', 839, 302], ['#F5B800', 895, 219]].forEach(function (s) { x.fillStyle = s[0]; x.globalAlpha = .92; x.beginPath(); x.moveTo(s[1], 0); x.lineTo(s[1] + 37, 0); x.lineTo(W, s[2]); x.lineTo(W, s[2] + 55); x.closePath(); x.fill(); });
    x.globalAlpha = 1;
    if (logo) x.drawImage(logo, 88, 110, 106, 125);
    x.font = '800 58px ' + F; x.fillStyle = '#F4F6F8'; x.fillText(o.brand[0], 224, 182); var w = x.measureText(o.brand[0]).width;
    x.fillStyle = '#F5B800'; x.fillText(o.brand[1], 224 + w, 182); w += x.measureText(o.brand[1]).width;
    x.fillStyle = '#12804A'; rr(224 + w + 14, 146, 64, 44, 10); x.fill(); x.fillStyle = '#FFFFFF'; x.font = '800 30px ' + F; x.fillText('.au', 224 + w + 26, 178);
    x.fillStyle = '#DCE4EE'; x.font = '600 24px ' + F; x.fillText(o.tag, 226, 220);
    // game name pill and date
    var T = title.toUpperCase(); x.font = '800 30px ' + F; var tw = Math.min(x.measureText(T).width, 560);
    x.fillStyle = '#F5B800'; rr(88, 330, tw + 44, 58, 29); x.fill();
    x.fillStyle = '#0A1A2F'; x.fillText(T, 110, 370, 560);
    x.fillStyle = '#A9B8CC'; x.font = '700 32px ' + F; x.fillText(sub, 88 + tw + 70, 370, W - 88 - (88 + tw + 70));
    // score and headline
    var y = 470;
    if (big) { x.fillStyle = won ? '#F5B800' : '#F4F6F8'; x.font = 'italic 900 170px ' + F; x.fillText(big, 80, 560); y = 640; }
    var hs = big ? 56 : 72; x.fillStyle = '#F4F6F8'; x.font = 'italic 900 ' + hs + 'px ' + F;
    var hl = wrap(o.headline || '', W - 176);
    while (hl.length > 3 && hs > 40) { hs -= 4; x.font = 'italic 900 ' + hs + 'px ' + F; hl = wrap(o.headline || '', W - 176); }
    if (!big) y = 470 + hs;
    hl.slice(0, 3).forEach(function (l, i) { x.fillText(l, 88, y + i * hs * 1.15); });
    y += (Math.min(hl.length, 3) - 1) * hs * 1.15 + 90;
    // rows of squares and lines of text, centred, scaled to fit above the footer
    var cols = Math.max.apply(null, rows.map(function (r) { return r.t ? r.t.length : 0; }).concat([1])), gap = 14;
    var sz = Math.min(120, Math.floor((W - 176 - (cols - 1) * gap) / cols)), TS = rows.some(function (r) { return r.t; }) ? 44 : 56;
    var room = H - 330 - y, need = function () { return rows.reduce(function (a, r) { return a + (r.t ? sz + gap : TS * 1.5); }, 0); };
    while (need() > room && sz > 36) { sz -= 4; gap = Math.max(8, Math.round(sz * .12)); TS = Math.max(30, TS - 1); }
    y += Math.max(0, (room - need()) / 2 - 40);
    rows.forEach(function (r) {
      if (r.s) {
        x.font = '800 ' + TS + 'px ' + F; x.fillStyle = '#F4F6F8'; x.textAlign = 'center';
        wrap(r.s, W - 176).slice(0, 2).forEach(function (l, i) { x.fillText(l, W / 2, y + TS + i * TS * 1.2); if (i) y += TS * 1.2; });
        x.textAlign = 'left'; y += TS * 1.5; return;
      }
      var gw = r.t.length * sz + (r.t.length - 1) * gap, gx = (W - gw) / 2;
      r.t.forEach(function (v, c) {
        var px = gx + c * (sz + gap); rr(px, y, sz, sz, Math.round(sz * .17));
        if (v === 'e') { x.strokeStyle = 'rgba(169,184,204,.35)'; x.lineWidth = 3; x.setLineDash([10, 9]); x.stroke(); x.setLineDash([]); return; }
        x.fillStyle = FILL[v]; x.fill(); if (v === 'n') { x.strokeStyle = '#2C4A75'; x.lineWidth = 2; x.stroke(); }
        var k = sz / 92; x.lineCap = 'round'; x.lineJoin = 'round';
        if (v === 'g') { x.strokeStyle = '#FFFFFF'; x.lineWidth = 9 * k; x.beginPath(); x.moveTo(px + 28 * k, y + 48 * k); x.lineTo(px + 41 * k, y + 61 * k); x.lineTo(px + 66 * k, y + 35 * k); x.stroke(); }
        if (v === 'r') { x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 8 * k; x.beginPath(); x.moveTo(px + 32 * k, y + 32 * k); x.lineTo(px + 60 * k, y + 60 * k); x.moveTo(px + 60 * k, y + 32 * k); x.lineTo(px + 32 * k, y + 60 * k); x.stroke(); }
      });
      y += sz + gap;
    });
    // footer
    var fy = H - 290;
    x.strokeStyle = '#24406A'; x.lineWidth = 2; x.beginPath(); x.moveTo(88, fy); x.lineTo(W - 88, fy); x.stroke();
    x.fillStyle = '#F4F6F8'; x.font = '800 38px ' + F; x.fillText(o.cta, 88, fy + 66, W - 176);
    x.fillStyle = '#F5B800'; x.font = '800 32px ' + F; x.fillText(o.handle, 88, fy + 116);
    x.fillStyle = '#A9B8CC'; x.font = '700 26px ' + F; x.fillText('A new game every day at midnight, Sydney time.', 88, fy + 164);
    cv.toBlob(function (b) {
      var say = function (t) { if (o.note) o.note.textContent = t; };
      if (!b) { say('Could not make the image here.'); return; }
      var file = new File([b], o.file, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () {}); return; }
      var plain = function () {
        var ln = document.createElement('a'); ln.href = URL.createObjectURL(b); ln.download = o.file; document.body.append(ln); ln.click(); ln.remove();
        setTimeout(function () { URL.revokeObjectURL(ln.href); }, 4000);
        say('Saved ' + o.file + '. Add it to your story from your photos.');
      };
      if (typeof claude !== 'undefined' && claude.use) claude.use('downloads').then(function (dl) {
        if (!dl) { plain(); return; }
        return dl.save({ filename: o.file, data: b }).then(function () { say('Saved ' + o.file + '. Add it to your story from your photos.'); }, function (e) { say(e && e.code === 'declined' ? 'Not saved.' : 'Could not save here.'); });
      }).catch(plain);
      else plain();
    }, 'image/png');
  }
  var svg = o.mark && o.mark.cloneNode(true);
  if (!svg) { paint(null); return; }
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', '132'); svg.setAttribute('height', '156');
  var img = new Image();
  img.onload = function () { paint(img); };
  img.onerror = function () { paint(null); };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
};

window.SMX = window.SMX || {};
window.SMX.textStory = function (text, headline, note) {
  var slug = String(text).split('\n')[0].replace(/^SMXInsider\.au\s*/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  window.insStoryText({ mark: document.querySelector('.smx-mark svg'), brand: ['SMX', 'Insider'], tag: 'SUPERMOTOCROSS  ·  DAILY GAME', text: text, headline: String(headline || '').replace(/^[✓✗]\s*/, ''), cta: 'Can you beat me? Play at smxinsider.au', handle: '@smxinsider.au', file: 'smxinsider-' + (slug || 'daily-game') + '.png', note: note });
};
/* More pages, part 3: two more daily games — Higher or Lower, Name the track */
(() => {
const MX = window.SMX.more;
const el = MX.el;
const norm = (n) => window.SMX.normName(n || '');
const day = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const gameNo = (d, start) => Math.round((Date.parse(d + 'T00:00:00Z') - start) / 86400000) + 1;
const seeded = (seed) => { let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return () => { h ^= h << 13; h >>>= 0; h ^= h >>> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; }; };
const load = (key) => { let s = {}; try { s = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { s = {}; } s.stats = s.stats || { played: 0, won: 0, streak: 0, best: 0 }; return s; };
const store = (key, s) => { try { localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* storage blocked */ } };
const teamRows = () => MX.ok('teams') || [];
const shareBtn = (text, root, headline) => {
const sh = el('button', 'pk-share', 'Share result'); sh.type = 'button'; const note = el('span', 'gp-copied'); note.setAttribute('aria-live', 'polite');
const sb = el('button', 'pk-share tm-ghost', 'Share to story'); sb.type = 'button';
sb.addEventListener('click', () => window.SMX.textStory(text(), typeof headline === 'function' ? headline() : (headline || (root.querySelector('b') || {}).textContent || ''), note));
sh.addEventListener('click', () => { const t = text(); if (navigator.share) navigator.share({ text: t }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => { note.textContent = 'Copied. Paste it anywhere.'; }, () => { note.textContent = 'Could not copy here.'; }); });
const row = el('div', 'gp-share'); row.append(sh, sb, note); root.append(row);
};
const statsRow = (st) => { const sl = el('div', 'gp-stats'); [['Played', st.stats.played], ['Won', st.stats.won], ['Streak', st.stats.streak], ['Best', st.stats.best]].forEach(([l, v]) => { const d = el('div'); d.append(el('b', null, String(v)), el('span', null, l)); sl.append(d); }); return sl; };
const finish = (st, won, start) => {
st.stats.played++;
if (won) { st.stats.won++; st.stats.streak = st.stats.last === gameNo(st.day, start) - 1 ? st.stats.streak + 1 : 1; st.stats.best = Math.max(st.stats.best, st.stats.streak); } else st.stats.streak = 0;
st.stats.last = gameNo(st.day, start);
};
const markDone = (root, done) => { const sec = root.closest('section'); if (sec) sec.classList.toggle('is-done', !!done); };

/* ---------- Higher or Lower: 10 pairs a day, who had more in 2026? ---------- */
(() => {
const KEY = 'smxinsider-hilo', START = Date.UTC(2026, 11, 31), N = 10, PASS = 7;
const STATS = [['p', 'podiums'], ['t', 'top-10 finishes'], ['w', 'wins']];
let st = load(KEY);
const fresh = () => { const d = day(); if (st.day !== d) { st.day = d; st.picks = []; st.done = ''; store(KEY, st); } };
let qs = null, qsDay = '';
const questions = () => {
if (qs && qsDay === st.day && qs.length) return qs;
const m = new Map();
(window.SMX.last2026 || []).forEach((r) => ['c450', 'c250'].forEach((c) => { const top = r[c] && r[c].top; if (!top) return; top.forEach((q, i) => { const k = q[0]; const s = m.get(k) || { name: k, w: 0, p: 0, t: 0 }; s.t++; if (i < 3) s.p++; if (i === 0) s.w++; m.set(k, s); }); }));
const on = new Set(teamRows().filter((r) => r.rider).map((r) => norm(r.rider))); if (!on.size) return null;
const pool = Array.from(m.values()).filter((s) => s.t >= 4 && on.has(norm(s.name))).sort((x, y) => x.name.localeCompare(y.name));
if (pool.length < 4) return null;
const rnd = seeded('smx-hilo-' + st.day); const out = []; let guard = 0;
while (out.length < N && guard++ < 500) {
const [k, lab] = STATS[Math.floor(rnd() * (out.length < 4 ? 2 : 3))];
const a = pool[Math.floor(rnd() * pool.length)], b = pool[Math.floor(rnd() * pool.length)];
if (a === b || a[k] === b[k]) continue;
if (k === 'w' && a.w + b.w === 0) continue;
if (out.some((q) => (q.a === a.name && q.b === b.name) || (q.a === b.name && q.b === a.name))) continue;
out.push({ k, lab, a: a.name, b: b.name, va: a[k], vb: b[k] });
}
qs = out; qsDay = st.day; return qs;
};
const team = (n) => { const r = teamRows().find((x) => x.rider && norm(x.rider) === norm(n)); return r || null; };
dash.draw('hl-board', (root) => {
fresh(); root.replaceChildren();
const Q = questions();
if (!Q) { root.append(el('p', 'sub', 'Loading the 2026 results…')); return; }
const n = st.picks.length, score = st.picks.filter((p, i) => p === (Q[i].va > Q[i].vb ? 'a' : 'b')).length;
markDone(root, st.done);
const head = el('div', 'gp-top'); const myst = el('div', 'gp-myst');
myst.append(el('div', 'gp-face', st.done ? String(score) : '⇅'));
const txt = el('div', 'gp-myst-txt'); txt.append(el('b', null, st.done ? `${score} out of ${N}` : 'Who had more in 2026?'), el('span', null, st.done ? (score >= PASS ? 'That counts as a win.' : `${PASS} or more counts as a win.`) : `${N} match-ups. Get ${PASS} or more right to win the day.`));
myst.append(txt);
const cnt = el('div', 'gp-count'); cnt.append(el('span', null, '#' + gameNo(st.day, START)), el('b', null, st.done ? 'Done' : `Question ${n + 1} of ${N}`));
head.append(myst, cnt); root.append(head);
const dots = el('div', 'hl-dots'); Q.forEach((q, i) => { const right = st.picks[i] && st.picks[i] === (q.va > q.vb ? 'a' : 'b'); dots.append(el('i', i < n ? (right ? 'is-right' : 'is-wrong') : i === n && !st.done ? 'is-now' : null)); }); root.append(dots);
const showQ = (q, i, live) => {
const box = el('div', 'hl-q' + (live ? ' is-live' : ''));
box.append(el('p', 'hl-ask', `Who had more ${q.lab} in 2026?`));
const pair = el('div', 'hl-pair');
const pick = st.picks[i]; const win = q.va > q.vb ? 'a' : 'b';
[['a', q.a, q.va], ['b', q.b, q.vb]].forEach(([side, name, v]) => {
const t = team(name); const mfr = t ? t.manufacturer : window.SMX.riderMfr && window.SMX.riderMfr(name, window.SMX.profileOf && window.SMX.profileOf(name));
const b = el('button', 'hl-card' + (pick ? (side === win ? ' is-win' : ' is-lose') + (pick === side ? ' is-picked' : '') : '')); b.type = 'button';
const m = mfr && window.SMX.mfr[mfr]; if (m) b.style.setProperty('--hl-c', m[1]);
const top = el('span', 'hl-name'); if (m) top.append(window.SMX.badge(mfr)); top.append(el('span', null, name));
b.append(top, el('span', 'hl-team', t ? t.team.replace(/^Monster Energy /, '').replace(/ Factory Racing$/, '') : 'No 2027 ride announced'));
b.append(el('b', 'hl-val', pick ? String(v) : '?'));
if (!pick && live) b.addEventListener('click', () => { st.picks.push(side); if (st.picks.length >= N) { st.done = 'done'; const sc = st.picks.filter((p, j) => p === (Q[j].va > Q[j].vb ? 'a' : 'b')).length; finish(st, sc >= PASS, START); } store(KEY, st); dash.draw('hl-board'); dash.draw('home-game'); });
else b.disabled = !live;
b.setAttribute('aria-label', pick ? `${name}: ${v} ${q.lab}` : `${name}: pick if he had more ${q.lab}`);
pair.append(b);
if (side === 'a') pair.append(el('span', 'hl-vs', 'v'));
});
box.append(pair);
if (pick) box.append(el('p', 'hl-verdict ' + (pick === win ? 'is-right' : 'is-wrong'), pick === win ? '✓ Right' : '✗ Wrong'));
return box;
};
if (!st.done) {
if (n > 0) { const prev = showQ(Q[n - 1], n - 1, false); prev.classList.add('is-prev'); root.append(prev); }
root.append(showQ(Q[n], n, true));
} else {
const res = el('div', 'gp-result ' + (score >= PASS ? 'is-won' : 'is-lost'));
res.append(el('b', null, (score >= PASS ? '✓ ' : '✗ ') + score + '/' + N), statsRow(st), el('span', 'gp-next', 'New match-ups at midnight (Sydney).'));
shareBtn(() => `SMXInsider.au Higher or lower #${gameNo(st.day, START)} ${score}/${N}\n` + Q.map((q, i) => (st.picks[i] === (q.va > q.vb ? 'a' : 'b') ? '🟩' : '🟥')).join('') + '\nsmxinsider.au', res, score >= PASS ? (score === N ? 'Perfect run!' : 'Great run!') : 'Tough one');
root.append(res);
const list = el('ol', 'hl-recap'); Q.forEach((q, i) => { const ok = st.picks[i] === (q.va > q.vb ? 'a' : 'b'); const li = el('li', ok ? 'is-right' : 'is-wrong'); li.append(el('span', null, ok ? '✓' : '✗'), el('span', null, `${q.a} ${q.va} v ${q.vb} ${q.b}`), el('small', null, q.lab)); list.append(li); }); root.append(list);
}
});
window.SMX.hiloState = () => { const s = load(KEY); const d = day(); const Q = s.day === d ? questions() : null; const sc = Q && s.picks ? s.picks.filter((p, i) => Q[i] && p === (Q[i].va > Q[i].vb ? 'a' : 'b')).length : 0; return { n: s.day === d ? (s.picks || []).length : 0, done: s.day === d ? s.done : '', score: sc, stats: s.stats }; };
})();

/* ---------- Name the track: a Supercross track map a day, 5 guesses ---------- */
(() => {
const q = document.getElementById('nt-q'), btn = document.getElementById('nt-go'), err = document.getElementById('nt-err');
if (!q || !btn) return;
const KEY = 'smxinsider-track', START = Date.UTC(2026, 11, 31), MAX = 5;
let st = load(KEY);
const fresh = () => { const d = day(); if (st.day !== d) { st.day = d; st.guesses = []; st.done = ''; store(KEY, st); } };
fresh();
const rows = () => { const s = MX.ok('schedule') || []; const m = MX.ok('track_maps') || []; return s.filter((r) => r.series === 'Supercross' && m.some((x) => String(x.round) === String(r.round) && /\/_?blob\//.test(String(x.map)))); };
const venues = () => Array.from(new Set(rows().map((r) => r.venue)));
const answer = () => { const R = rows().filter((r) => r.venue !== 'Daytona'); if (!R.length) return null; const rnd = seeded('smx-track-' + st.day); return R[Math.floor(rnd() * R.length)]; };
const sameStadium = (g, a) => { const r = rows().find((x) => x.venue === g); return r && r.stadium === a.stadium; };
const guess = () => {
const a = answer(); if (!a || st.done) return;
const v = q.value.trim(); const p = venues().find((n) => n.toLowerCase() === v.toLowerCase());
if (!v) { err.textContent = 'Type a round first.'; return; }
if (!p) { err.textContent = 'Pick a round from the list: one of the 17 Supercross rounds.'; return; }
if (st.guesses.includes(p)) { err.textContent = 'You’ve already guessed ' + p + '.'; return; }
err.textContent = ''; st.guesses.push(p);
const right = p === a.venue || sameStadium(p, a);
if (right || st.guesses.length >= MAX) { st.done = right ? 'won' : 'lost'; finish(st, right, START); }
store(KEY, st); q.value = ''; dash.draw('nt-board'); dash.draw('home-game');
};
btn.addEventListener('click', guess);
q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); guess(); } });
q.addEventListener('input', () => { err.textContent = ''; });
dash.draw('nt-names', (dl) => { dl.replaceChildren(); venues().forEach((n) => dl.append(new Option(n, n))); });
dash.draw('nt-board', (root) => {
fresh(); root.replaceChildren();
const a = answer();
if (!a) { root.append(el('p', 'sub', 'Loading the track maps…')); return; }
const n = st.guesses.length, done = !!st.done;
q.disabled = btn.disabled = done; markDone(root, done);
const mp = window.SMX.mapFor ? window.SMX.mapFor(a.round) : null;
const head = el('div', 'gp-top'); const myst = el('div', 'gp-myst');
myst.append(el('div', 'gp-face', done ? (st.done === 'won' ? '✓' : '✗') : '?'));
const txt = el('div', 'gp-myst-txt'); txt.append(el('b', null, done ? a.venue : 'Which round is this?'), el('span', null, done ? [a.stadium, a.location].filter(Boolean).join(' · ') : '2027 Supercross · ' + (MAX - n) + ' guess' + (MAX - n === 1 ? '' : 'es') + ' left'));
myst.append(txt);
const cnt = el('div', 'gp-count'); cnt.append(el('span', null, '#' + gameNo(st.day, START)), el('b', null, done ? (st.done === 'won' ? 'Got it in ' + n : 'Out of guesses') : 'Guess ' + Math.min(n + 1, MAX) + ' of ' + MAX));
head.append(myst, cnt); root.append(head);
const fig = el('figure', 'nt-map');
if (mp && mp.map) { const im = new Image(); im.src = mp.map; im.alt = done ? `Track map for ${a.venue}` : 'Mystery Supercross track map'; fig.append(im); } else fig.append(el('p', 'sub', 'Track map loading…'));
root.append(fig);
const h = window.SMX.histFor ? window.SMX.histFor(a.venue) : null;
const date = new Date(a.date + 'T12:00:00Z').toLocaleDateString('en-AU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const clues = el('div', 'cp-clues nt-clues');
const clue = (on, lab, val) => { const c = el('div', 'cp-clue' + (on ? ' is-on' : '')); c.append(el('span', null, lab), el('b', null, on ? val : 'Locked')); clues.append(c); };
clue(done || n >= 1, 'After guess 1', `Round ${a.round} · ${date}`);
clue(done || n >= 2, 'After guess 2', a.conference ? a.conference + (a.conference === 'Showdown' ? ' (East v West)' : ' 250s') : 'Supercross');
clue(done || n >= 3, 'After guess 3', h && h.first_raced ? 'First raced ' + h.first_raced : (a.location || '').split(',').pop().trim());
clue(done || n >= 4, 'After guess 4', a.stadium || a.location || '');
root.append(clues);
if (done) {
const res = el('div', 'gp-result ' + (st.done === 'won' ? 'is-won' : 'is-lost'));
res.append(el('b', null, st.done === 'won' ? `✓ ${a.venue}, in ${n}` : `✗ It was ${a.venue}`), statsRow(st), el('span', 'gp-next', 'A new track at midnight (Sydney).'));
shareBtn(() => `SMXInsider.au Name the track #${gameNo(st.day, START)} ${st.done === 'won' ? n : 'X'}/${MAX}\n` + st.guesses.map((g) => (g === a.venue || sameStadium(g, a) ? '🟩' : '⬛')).join('') + '\nsmxinsider.au', res, st.done === 'won' ? (n <= 2 ? 'Genius! Named the track.' : 'Named the track!') : 'Stumped me today');
root.append(res);
}
if (n) { const g = el('div', 'cp-guesses'); g.append(el('span', null, 'Your guesses:')); st.guesses.forEach((x) => g.append(el('span', 'cp-g' + (x === a.venue || sameStadium(x, a) ? ' is-right' : ''), x))); root.append(g); }
});
})();
})();

/* Birthdays: this week on each team page, today on Home (hidden when none), with Story / Post / Caption on the dashboard only */
(() => {
// riders' dates of birth, from their Racer X profiles
const DOB = {"Julien Beaumer": "2006-05-12", "Jorge Prado": "2001-01-05", "Lucas Coenen": "2006-11-09", "Ryder DiFrancesco": "2005-03-28", "Daxton Bennick": "2006-01-12", "Sacha Coenen": "2006-11-09", "Levi Kitchen": "2001-02-16", "Seth Hammaker": "2000-09-29", "Drew Adams": "2008-03-31", "Nick Romano": "2005-03-09", "Nate Thrasher": "2002-12-09", "Aaron Plessinger": "1996-01-25", "Cooper Webb": "1995-11-10", "Haiden Deegan": "2006-01-10", "Jordon Smith": "1995-02-05", "RJ Hampshire": "1996-01-26", "Joey Savatgy": "1994-02-19", "Justin Cooper": "1997-08-31", "Cole Davies": "2007-08-28", "Pierce Brown": "2002-06-03", "Casey Cochran": "2006-06-24", "Caden Dudney": "2009-07-24", "Landen Gordon": "2007-03-29", "Jett Lawrence": "2003-08-07", "Hunter Lawrence": "1999-08-01", "Chance Hymas": "2005-05-25", "Jo Shimoda": "2002-05-16", "Malcolm Stewart": "1992-10-27", "Garrett Marchbanks": "2001-08-26", "Shane McElrath": "1994-08-11", "Benny Bloss": "1997-03-27", "Derek Kelley": "1998-11-18", "Gage Linville": "2003-03-10", "Justin Hill": "1995-05-07", "Ken Roczen": "1994-04-29", "Justin Barcia": "1992-03-25", "Jason Anderson": "1993-02-17", "Jeremy Seewer": "1994-07-18", "Cullin Park": "2001-06-13", "Chase Sexton": "1999-09-23", "Christian Craig": "1991-07-19", "Dean Wilson": "1991-12-28", "Cameron McAdoo": "1997-12-16", "Michael Mosiman": "1999-07-16", "Max Anstie": "1993-04-25", "Devin Simonson": "2001-06-20", "Max Vohland": "2003-03-16", "Keegan Rowley": "2003-10-15", "Coty Schock": "1997-10-12", "Ryder Malinoski": "2007-05-27", "Colt Nichols": "1994-03-22", "Mitchell Harrison": "1998-01-27", "Evan Ferry": "2004-10-12", "Gavin Towers": "2004-05-25", "Jack Chambers": "2002-10-30", "Hamden Hudson": "2004-05-22", "Luke Fauser": "2007-03-09", "Trevor Colip": "2004-01-15", "CJ Benard": "2006-01-18", "Leum Oehlhof": "2006-09-15", "Jaxen Driskell": "2005-05-10", "Carson Mumford": "2001-12-22", "Leo Tucker": "2006-05-04", "Lux Turner": "2005-05-24", "Enzo Temmerman": "2007-01-20", "Dilan Schwartz": "2002-05-08", "Parker Ross": "2005-09-15", "Avery Long": "2005-01-05", "Jalek Swoll": "2000-04-16", "Vince Friese": "1990-10-19", "Mitchell Oldenburg": "1994-07-13"};
const css = document.createElement('style');
css.textContent = `
.smx-bd-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.smx-bd-list li{display:grid;grid-template-columns:92px minmax(0,1fr) auto;align-items:center;gap:12px;background:var(--smx-panel);border:1px solid var(--smx-line);border-radius:12px;padding:10px 12px}
.smx-bd-list li.is-none{display:block;color:var(--smx-muted)}
.smx-bd-list li.is-today{border-color:var(--smx-accent)}
.smx-bd-when{font-size:13px;font-weight:800;color:var(--smx-muted)}.smx-bd-list li.is-today .smx-bd-when{color:var(--smx-accent)}
.smx-bd-who{display:flex;align-items:center;justify-content:flex-start;flex-wrap:wrap;gap:4px 8px;font-weight:700;font-size:15px;min-width:0;text-align:left}
.smx-bd-cls{padding:2px 8px;border-radius:999px;border:1px solid var(--smx-line);font-size:11.5px;font-weight:700;color:var(--smx-muted)}
.smx-bd-age{font-size:13px;font-weight:700;color:var(--smx-muted);white-space:nowrap}
#home-bday.is-none{display:none}
#home-bday h2{display:flex;align-items:center;gap:10px}
#home-bday h2 svg{width:24px;height:24px;fill:none;stroke:var(--smx-accent);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.smx-bd-today{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.smx-bd-today li{display:flex;flex-direction:column;gap:2px;padding:10px 14px;border-radius:12px;background:var(--smx-panel);border:1px solid var(--smx-line)}
.smx-bd-today b{font-size:15px;font-weight:800}.smx-bd-today span{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:var(--smx-muted)}
.smx-bd-today i{width:10px;height:10px;border-radius:50%;display:inline-block;border:1px solid rgba(255,255,255,.25)}
.smx-bd-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.smx-bd-cap{width:100%;box-sizing:border-box;min-height:220px;font:inherit;font-size:14px;color:var(--smx-fg);background:var(--smx-panel);border:1px solid var(--smx-line);border-radius:12px;padding:10px 12px}
`;
document.head.append(css);
const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const today = () => { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); };
const next = (d, t) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); if (!m) return null; const y = +m[1], mo = +m[2] - 1, dd = +m[3]; let yr = t.getUTCFullYear();
  const on = (Y) => { const lp = (Y % 4 === 0 && Y % 100 !== 0) || Y % 400 === 0; return new Date(Date.UTC(Y, mo, mo === 1 && dd === 29 && !lp ? 28 : dd)); };
  let n = on(yr); if (n < t) n = on(++yr); return { date: n, days: Math.round((n - t) / 864e5), age: yr - y }; };
const clsOf = (r) => r.cls === 'TBA' ? '' : r.cls + (r.note && /250SX (East|West)/.test(r.note) ? ' ' + r.note.replace('250SX ', '') : '');
const fmt = new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' });

// ---- team page: birthdays in the next 7 days ----
const tv = document.getElementById('team-view'), fav = tv && tv.querySelector('.smx-fav-row');
const tsec = mk('section', 'smx-box'); tsec.id = 'team-bday';
tsec.append(mk('h2', null, 'Birthdays this week'), mk('p', 'sub', 'Riders with a birthday today or in the next 6 days, in Sydney time.'));
const tul = mk('ul', 'smx-bd-list'); tsec.append(tul);
if (fav) fav.after(tsec);
function drawTeam() {
  tul.replaceChildren();
  if (dash.data('teams').status !== 'ok') { tul.append(mk('li', 'is-none', 'Loading…')); return; }
  const t = window.SMX.curTeam(); if (!t) return;
  const d0 = today(), list = [];
  t.riders.forEach((r) => { const b = next(DOB[r.rider], d0); if (b && b.days < 7) list.push({ ...b, r }); });
  if (!list.length) { tul.append(mk('li', 'is-none', 'No birthdays in the next 7 days.')); return; }
  list.sort((a, b) => a.days - b.days || a.r.rider.localeCompare(b.r.rider)).forEach((b) => {
    const li = mk('li', b.days === 0 ? 'is-today' : null);
    const who = mk('span', 'smx-bd-who'); who.append(window.SMX.nameBtn(b.r.rider)); if (clsOf(b.r)) who.append(mk('span', 'smx-bd-cls', clsOf(b.r)));
    li.append(mk('span', 'smx-bd-when', b.days === 0 ? 'Today' : b.days === 1 ? 'Tomorrow' : fmt.format(b.date)), who, mk('span', 'smx-bd-age', (b.days === 0 ? 'Turns ' : 'Turning ') + b.age));
    tul.append(li);
  });
}

// ---- Home: every rider whose birthday is today ----
const hg = document.getElementById('home-game');
const hsec = mk('section', 'smx-box smx-nofold is-none'); hsec.id = 'home-bday'; hsec.setAttribute('aria-labelledby', 'home-bday-h');
const hh = mk('h2'); hh.id = 'home-bday-h';
hh.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21h16M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M5 16c1.2 1 2.4 1 3.5 0s2.3-1 3.5 0 2.3 1 3.5 0 2.3-1 3.5 0M12 12V8M12 5.5c.9-.9.9-1.9 0-2.5-.9.6-.9 1.6 0 2.5z"/></svg>';
hh.append('Birthdays today');
const hul = mk('ul', 'smx-bd-today'), acts = mk('div', 'smx-bd-acts'), panel = mk('div', 'smx-ig-panel'); panel.hidden = true;
hsec.append(hh, hul, acts, panel);
if (hg) hg.after(hsec);
let TODAY = [];
function drawHome() {
  hul.replaceChildren(); TODAY = [];
  if (dash.data('teams').status === 'ok') {
    const d0 = today();
    window.SMX.teamList().forEach((t) => t.riders.forEach((r) => { const b = next(DOB[r.rider], d0); if (b && b.days === 0) TODAY.push({ ...b, r, t }); }));
  }
  TODAY.sort((a, b) => a.r.rider.localeCompare(b.r.rider));
  hsec.classList.toggle('is-none', !TODAY.length);
  TODAY.forEach((b) => {
    const li = mk('li'), nm = mk('b'); nm.append(window.SMX.nameBtn(b.r.rider));
    const c = (window.SMX.mfr[b.t.mfr] || [])[1] || '#A9B8CC', dot = mk('i'); dot.style.background = c;
    const line = mk('span'); line.append(dot, b.t.team + (clsOf(b.r) ? ' · ' + clsOf(b.r) : '') + ' · turns ' + b.age);
    li.append(nm, line); hul.append(li);
  });
}

// ---- Story / Post graphics and a caption (the website hides .smx-ig-btn and .smx-ig-panel) ----
const NAVY = '#0A1A2F', PANEL = '#10243F', LINE = '#24406A', FG = '#F4F6F8', MUTED = '#A9B8CC', GOLD = '#F5B800', GREEN = '#12804A';
const SHIELD = 'M66 4 L124 22 V78 C124 114 98 138 66 152 C34 138 8 114 8 78 V22 Z';
const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
function logo(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const p = new Path2D(SHIELD); ctx.fillStyle = GREEN; ctx.fill(p);
  ctx.save(); ctx.clip(p); for (let r = 0; r < 2; r++) for (let i = 0; i < 13; i++) { ctx.fillStyle = (i + r) % 2 ? NAVY : '#FFFFFF'; ctx.fillRect(8 + i * 9, 22 + r * 7, 9, 7); } ctx.restore();
  ctx.fillStyle = GOLD; ctx.fillRect(33, 80, 18, 38); ctx.fillRect(81, 92, 18, 26); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(57, 58, 18, 60); ctx.fillRect(28, 118, 76, 5);
  ctx.lineWidth = 7; ctx.strokeStyle = GOLD; ctx.stroke(p); ctx.restore();
}
const fitF = (ctx, text, style, start, min, maxW, fam) => { for (let s = start; s > min; s -= 2) { ctx.font = `${style} ${s}px ${fam}`; if (ctx.measureText(text).width <= maxW) return s; } ctx.font = `${style} ${min}px ${fam}`; return min; };
async function render(kind) {
  const W = 1080, H = kind === 'story' ? 1920 : 1350, S = kind === 'story', X = 88, MAXW = W - X * 2;
  const fam = getComputedStyle(document.getElementById('smx')).fontFamily || 'system-ui, sans-serif';
  try { await document.fonts.ready; } catch (e) { /* ok */ }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
  ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * 0.85, H * 0.12, 40, W * 0.85, H * 0.12, 1100); g.addColorStop(0, GOLD + '55'); g.addColorStop(1, GOLD + '00'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const g2 = ctx.createLinearGradient(0, H * 0.55, 0, H); g2.addColorStop(0, 'rgba(18,128,74,0)'); g2.addColorStop(1, 'rgba(18,128,74,0.28)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = GREEN; ctx.fillRect(0, 0, W / 2, 12); ctx.fillStyle = GOLD; ctx.fillRect(W / 2, 0, W / 2, 12);
  // brand
  const by = S ? 200 : 60; logo(ctx, X, by, 0.8);
  ctx.font = `800 58px ${fam}`; ctx.fillStyle = FG; ctx.fillText('SMX', X + 141, by + 67); let bx = X + 141 + ctx.measureText('SMX').width;
  ctx.fillStyle = GOLD; ctx.fillText('Insider', bx, by + 67); bx += ctx.measureText('Insider').width + 14;
  ctx.font = `800 30px ${fam}`; const aw = ctx.measureText('.au').width + 24; rr(ctx, bx, by + 31, aw, 44, 10); ctx.fillStyle = GREEN; ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.fillText('.au', bx + 12, by + 64);
  ctx.font = `600 24px ${fam}`; ctx.fillStyle = MUTED; ctx.fillText('SUPERMOTOCROSS 2027 · BIRTHDAYS', X + 142, by + 109);
  // kicker + date
  let y = S ? 470 : 300;
  ctx.font = `800 30px ${fam}`; const kw = ctx.measureText('BIRTHDAYS TODAY').width + 40; rr(ctx, X, y - 38, kw, 54, 27); ctx.fillStyle = GOLD; ctx.fill(); ctx.fillStyle = NAVY; ctx.fillText('BIRTHDAYS TODAY', X + 20, y - 1);
  const dstr = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()).replace(',', '').toUpperCase();
  ctx.font = `700 30px ${fam}`; ctx.fillStyle = MUTED; ctx.fillText(dstr, X + kw + 22, y - 1);
  // headline
  y += S ? 60 : 40;
  if (S) { ctx.font = `italic 900 150px ${fam}`; ctx.fillStyle = FG; ctx.fillText('HAPPY', X, y + 130); ctx.fillStyle = GOLD; ctx.fillText('BIRTHDAY', X, y + 260); y += 300; }
  else { fitF(ctx, 'HAPPY BIRTHDAY', 'italic 900', 118, 60, MAXW, fam); ctx.fillStyle = FG; ctx.fillText('HAPPY ', X, y + 100); const w0 = ctx.measureText('HAPPY ').width; ctx.fillStyle = GOLD; ctx.fillText('BIRTHDAY', X + w0, y + 100); y += 136; }
  ctx.fillStyle = GOLD; ctx.fillRect(X, y, 140, 8); y += 44;
  // rider cards
  const foot = H - (S ? 268 : 110), n = TODAY.length || 1, room = foot - 50 - y;
  const gap = n > 1 ? 16 : 0, ch = Math.min(S ? 220 : 190, (room - gap * (n - 1)) / n), k = Math.min(1, ch / 190);
  TODAY.forEach((b) => {
    const col = (window.SMX.mfr[b.t.mfr] || [])[1] || MUTED;
    rr(ctx, X, y, MAXW, ch, 22); ctx.fillStyle = PANEL; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = LINE; ctx.stroke();
    ctx.fillStyle = col; rr(ctx, X + 24, y + ch * 0.2, 12, ch * 0.6, 6); ctx.fill();
    const as = Math.round(100 * k), ax = X + MAXW - 30;
    ctx.textAlign = 'right'; ctx.font = `800 ${Math.round(22 * k + 4)}px ${fam}`; ctx.fillStyle = MUTED; ctx.fillText('TURNS', ax, y + ch / 2 - as * 0.42);
    ctx.font = `italic 900 ${as}px ${fam}`; ctx.fillStyle = GOLD; ctx.fillText(String(b.age), ax, y + ch / 2 + as * 0.5); ctx.textAlign = 'left';
    const nm = b.r.rider.toUpperCase(), IW = MAXW - 64 - 220;
    const ns = fitF(ctx, nm, 'italic 900', Math.round(64 * k + 6), 24, IW, fam); ctx.fillStyle = FG; ctx.fillText(nm, X + 62, y + ch / 2 - 4);
    const sub = b.t.team + (clsOf(b.r) ? ' · ' + clsOf(b.r) : '');
    fitF(ctx, sub, '700', Math.round(28 * k + 4), 16, IW, fam); ctx.fillStyle = '#C9D3DF'; ctx.fillText(sub, X + 62, y + ch / 2 + ns * 0.35 + 18);
    y += ch + gap;
  });
  // footer
  ctx.fillStyle = LINE; ctx.fillRect(X, foot - 52, MAXW, 2);
  ctx.font = `700 28px ${fam}`; ctx.fillStyle = MUTED; ctx.fillText('Happy birthday from SMXInsider.au', X, foot);
  ctx.font = `900 30px ${fam}`; ctx.fillStyle = GOLD; const hd = '@smxinsider.au'; ctx.fillText(hd, X + MAXW - ctx.measureText(hd).width, foot);
  return cv;
}
const tag = (s) => '#' + String(s).replace(/[^A-Za-z0-9]/g, '');
function caption() {
  const L = ['🎂 HAPPY BIRTHDAY', '', 'Birthday wishes today to:'];
  TODAY.forEach((b) => L.push('• ' + b.r.rider + ' (' + b.t.team + '), ' + b.age + ' today'));
  L.push('', 'Drop your birthday wishes below 👇', '');
  const tags = ['#SMX', '#HappyBirthday', ...[...new Set(TODAY.map((b) => tag(b.r.rider)))].slice(0, 2), '#Supercross', '#SMXInsider'];
  L.push([...new Set(tags)].slice(0, 5).join(' ')); return L.join('\n');
}
async function showGraphic(kind) {
  panel.hidden = false; panel.replaceChildren(); const note = mk('p', 'sub', 'Making the graphic…'); panel.append(note);
  let cv; try { cv = await render(kind); } catch (e) { note.textContent = 'Could not make the graphic.'; return; }
  const img = mk('img'); img.src = cv.toDataURL('image/png'); img.alt = 'Instagram ' + kind + ' graphic: happy birthday to ' + TODAY.map((b) => b.r.rider).join(', ');
  img.style.cssText = 'width:min(100%,' + (kind === 'story' ? 320 : 420) + 'px);height:auto;border-radius:12px;border:1px solid var(--smx-line)';
  const row = mk('div', 'smx-bd-acts'), save = mk('button', 'smx-ig-btn', 'Save image'), close = mk('button', 'smx-ig-btn', 'Close'); save.type = close.type = 'button'; row.append(save, close);
  note.textContent = kind === 'story' ? '1080 × 1920 Instagram story.' : '1080 × 1350 Instagram post.';
  panel.replaceChildren(img, row, note);
  close.addEventListener('click', () => { panel.replaceChildren(); panel.hidden = true; });
  let dl = null; try { dl = (typeof claude !== 'undefined' && claude.use) ? await claude.use('downloads') : null; } catch (e) { dl = null; }
  if (!dl) { save.hidden = true; note.textContent += ' Press and hold (or right-click) the image to save it.'; return; }
  save.addEventListener('click', () => { save.disabled = true; cv.toBlob(async (blob) => {
    const name = 'smxinsider-birthdays-' + new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney' }).format(new Date()) + '-' + kind + '.png';
    try { await dl.save({ filename: name, data: blob }); note.textContent = 'Saved ' + name + '.'; } catch (e) { note.textContent = e && e.code === 'declined' ? 'Not saved.' : 'Could not save here: press and hold (or right-click) the image to save it.'; }
    save.disabled = false; }, 'image/png'); });
}
function showCaption() {
  panel.hidden = false; const ta = mk('textarea', 'smx-bd-cap'); ta.rows = 11; ta.value = caption(); ta.setAttribute('aria-label', "Instagram caption for today's birthdays");
  const row = mk('div', 'smx-bd-acts'), copy = mk('button', 'smx-ig-btn', 'Copy caption'), close = mk('button', 'smx-ig-btn', 'Close'), note = mk('span', 'sub'); copy.type = close.type = 'button'; row.append(copy, close, note);
  panel.replaceChildren(ta, row);
  close.addEventListener('click', () => { panel.replaceChildren(); panel.hidden = true; });
  copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(ta.value); note.textContent = 'Copied.'; } catch (e) { ta.focus(); ta.select(); note.textContent = 'Select the text and copy it.'; } });
}
[['story', 'Story graphic'], ['post', 'Post graphic'], ['caption', 'Caption']].forEach(([k, lab]) => {
  const b = mk('button', 'smx-ig-btn', lab); b.type = 'button';
  b.addEventListener('click', () => { if (!TODAY.length) return; if (k === 'caption') showCaption(); else showGraphic(k); });
  acts.append(b);
});

// ---- keep both up to date ----
const go = () => { try { drawTeam(); drawHome(); } catch (e) { /* data not ready */ } };
const pick = window.SMX.pickTeam; window.SMX.pickTeam = function () { const r = pick.apply(this, arguments); try { drawTeam(); } catch (e) { /* ok */ } return r; };
let ready = false, last = today().getTime();
const tick = setInterval(() => { if (!ready && dash.data('teams').status === 'ok') { ready = true; go(); } }, 400);
setInterval(() => { const t = today().getTime(); if (t !== last) { last = t; go(); } }, 60000);
void tick; go();
})();

})();
