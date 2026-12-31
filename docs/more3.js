(function () {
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
const shareBtn = (text, root) => {
const sh = el('button', 'pk-share', 'Share result'); sh.type = 'button'; const note = el('span', 'gp-copied'); note.setAttribute('aria-live', 'polite');
sh.addEventListener('click', () => { const t = text(); if (navigator.share) navigator.share({ text: t }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => { note.textContent = 'Copied. Paste it anywhere.'; }, () => { note.textContent = 'Could not copy here.'; }); });
const row = el('div', 'gp-share'); row.append(sh, note); root.append(row);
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
shareBtn(() => `SMXInsider.au Higher or lower #${gameNo(st.day, START)} ${score}/${N}\n` + Q.map((q, i) => (st.picks[i] === (q.va > q.vb ? 'a' : 'b') ? '🟩' : '🟥')).join('') + '\nsmxinsider.au', res);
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
shareBtn(() => `SMXInsider.au Name the track #${gameNo(st.day, START)} ${st.done === 'won' ? n : 'X'}/${MAX}\n` + st.guesses.map((g) => (g === a.venue || sameStadium(g, a) ? '🟩' : '⬛')).join('') + '\nsmxinsider.au', res);
root.append(res);
}
if (n) { const g = el('div', 'cp-guesses'); g.append(el('span', null, 'Your guesses:')); st.guesses.forEach((x) => g.append(el('span', 'cp-g' + (x === a.venue || sameStadium(x, a) ? ' is-right' : ''), x))); root.append(g); }
});
})();
})();

})();
