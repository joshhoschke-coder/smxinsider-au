(function () {
/* More pages, part 2: team comparison, rider rankings, championship calculator, records & milestones */
(() => {
const MX = window.SMX.more;
const el = MX.el, ord = MX.ord;
const norm = (n) => window.SMX.normName(n || '');
const PTS = (p) => (p === 1 ? 25 : p === 2 ? 22 : p === 3 ? 20 : p === 4 ? 18 : p >= 5 && p <= 21 ? 22 - p : 0);
const shortTeam = (t) => String(t || '').replace(/^Monster Energy\/?/, '').replace(/ Factory Racing$/, '').replace(/ Racing$/, '').replace(/^\s+/, '').replace(/ Progressive$/, '').replace(/^Troy Lee Designs Red Bull /, 'TLD ');
const teamRows = () => MX.ok('teams') || [];
const teamNames = () => Array.from(new Set(teamRows().map((r) => r.team))).filter(Boolean);

/* each rider's 2026 numbers from the 31 rounds of overall results */
const season = (() => {
let cache = null;
return () => {
if (cache) return cache;
const m = new Map();
(window.SMX.last2026 || []).forEach((r) => ['c450', 'c250'].forEach((c) => {
const top = r[c] && r[c].top; if (!top) return;
top.forEach((q, i) => {
const k = norm(q[0]); if (!m.has(k)) m.set(k, { name: q[0], c450: { w: 0, p: 0, t: 0, pts: 0, n: 0 }, c250: { w: 0, p: 0, t: 0, pts: 0, n: 0 } });
const s = m.get(k)[c]; s.t++; s.n++; if (i < 3) s.p++; if (i === 0) s.w++; s.pts += PTS(i + 1);
});
}));
cache = m; return m;
};
})();
const both = (name) => { const s = season().get(norm(name)); if (!s) return { w: 0, p: 0, t: 0, pts: 0 }; return { w: s.c450.w + s.c250.w, p: s.c450.p + s.c250.p, t: s.c450.t + s.c250.t, pts: s.c450.pts + s.c250.pts }; };
const champPos = (name, ids) => { const n = norm(name); let best = null; ids.forEach((id) => { const hit = (MX.ok(id) || []).find((x) => norm(x.rider) === n); if (hit && (!best || +hit.pos < best.pos)) best = { pos: +hit.pos, id }; }); return best; };
const SET_LABEL = { sx450: '450SX', sx250e: '250SX East', sx250w: '250SX West', mx450: '450 MX', mx250: '250 MX', s450: '450 SMX', s250: '250 SMX' };
const l5avg = (name) => { const l5 = (window.SMX.last5For && window.SMX.last5For(name)) || []; return l5.length ? l5.reduce((a, r) => a + r.p, 0) / l5.length : null; };

/* ---------- shared: one side-by-side stat block (same look as Compare riders) ---------- */
const block = (title, rows) => {
const st = el('div', 'cmp-stats'); st.append(el('h3', null, title));
rows.forEach(([l, x, y, hi, fmt, max]) => {
const r = el('div', 'cmp-row');
const best = x == null && y == null ? null : (y == null || (x != null && (hi ? x > y : x < y))) ? 'a' : (x === y ? 'both' : 'b');
const side = (v, who) => {
const s = el('div', 'cmp-side is-' + who + ((best === who || best === 'both') && v != null ? ' is-best' : ''));
const bar = el('span', 'cmp-bar'); const pct = v == null ? 0 : hi ? (max ? v / max * 100 : 0) : Math.max(6, (21 - Math.min(v, 20)) / 20 * 100);
bar.style.setProperty('--w', Math.min(100, pct) + '%');
s.append(bar, el('span', 'cmp-v', v == null ? '—' : fmt(v))); return s;
};
r.append(side(x, 'a'), el('div', 'cmp-l', l), side(y, 'b')); st.append(r);
});
return st;
};

/* ---------- shared: Instagram post/story buttons (dashboard only; the public site hides them) ---------- */
const igButtons = (label, render, caption, file) => {
const wrap = el('div', 'cmp-ig');
const acts = el('div', 'smx-lr-acts');
const panel = el('div', 'smx-ig-panel'); panel.hidden = true;
[['post', 'Post + caption'], ['story', 'Story']].forEach(([fmt, lab]) => {
const btn = el('button', 'smx-ig-btn', lab); btn.type = 'button'; btn.setAttribute('aria-label', `Make an Instagram ${fmt}: ${label}`);
btn.addEventListener('click', async () => {
panel.hidden = false; panel.replaceChildren(el('p', 'smx-ig-note', 'Making the graphic…'));
let cv; try { cv = await render(fmt); } catch (e) { panel.replaceChildren(el('p', 'smx-ig-note', 'Could not make the graphic.')); return; }
const img = el('img', 'smx-ig-img'); img.src = cv.toDataURL('image/png'); img.alt = `Instagram ${fmt}: ${label}`;
const row = el('div', 'smx-ig-actions'); const save = el('button', 'smx-ig-save', 'Save image'); save.type = 'button';
const close = el('button', 'smx-ig-close', 'Close'); close.type = 'button'; row.append(save, close);
const note = el('p', 'smx-ig-note', fmt === 'story' ? '1080 × 1920 Instagram story.' : '1080 × 1350 Instagram post.');
const parts = [img, row, note];
if (fmt === 'post' && caption) {
const lab2 = el('label', 'smx-ig-caplab', 'Caption'); const ta = el('textarea', 'smx-ig-cap'); ta.value = caption(); ta.rows = 14; ta.id = 'cap-' + file; lab2.htmlFor = ta.id;
const copy = el('button', 'smx-ig-save smx-ig-copy', 'Copy caption'); copy.type = 'button';
copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(ta.value); copy.textContent = 'Copied'; } catch (e) { ta.select(); copy.textContent = 'Select all and copy'; } setTimeout(() => { copy.textContent = 'Copy caption'; }, 2000); });
parts.push(lab2, ta, copy);
}
panel.replaceChildren(...parts);
close.addEventListener('click', () => { panel.replaceChildren(); panel.hidden = true; });
let dl = null; try { dl = await claude.use('downloads'); } catch (e) { dl = null; }
if (!dl) { save.hidden = true; note.textContent += ' Press and hold (or right-click) the image to save it.'; return; }
save.addEventListener('click', () => { save.disabled = true; cv.toBlob(async (blob) => {
const name = `smxinsider-${file}-${fmt}.png`;
try { await dl.save({ filename: name, data: blob }); note.textContent = 'Saved ' + name + '.'; } catch (e) { note.textContent = e && e.code === 'declined' ? 'Not saved.' : 'Could not save here: press and hold (or right-click) the image to save it.'; }
save.disabled = false; }, 'image/png'); });
});
acts.append(btn);
});
wrap.append(acts, panel); return wrap;
};
const fam = () => getComputedStyle(document.getElementById('smx')).fontFamily || 'system-ui, sans-serif';

/* ---------- Compare teams ---------- */
(() => {
const A = document.getElementById('tc-a'), B = document.getElementById('tc-b');
if (!A || !B) return;
const teamStats = (team) => {
const rows = teamRows().filter((r) => r.team === team);
const riders = rows.filter((r) => r.rider);
const by = (c) => riders.filter((r) => r.cls === c).map((r) => r.rider);
let w = 0, p = 0, t = 0; const avgs = []; let champs = [];
riders.forEach((r) => { const s = both(r.rider); w += s.w; p += s.p; t += s.t; const a = l5avg(r.rider); if (a != null) avgs.push(a);
Object.keys(SET_LABEL).forEach((id) => { const hit = (MX.ok(id) || []).find((x) => norm(x.rider) === norm(r.rider) && +x.pos === 1); if (hit) champs.push(r.rider.split(' ').slice(-1)[0] + ' (' + SET_LABEL[id] + ')'); });
});
const b450 = riders.filter((r) => r.cls === '450').map((r) => champPos(r.rider, ['sx450', 'mx450', 's450'])).filter(Boolean).sort((x, y) => x.pos - y.pos)[0];
const b250 = riders.filter((r) => r.cls === '250').map((r) => champPos(r.rider, ['sx250e', 'sx250w', 'mx250', 's250'])).filter(Boolean).sort((x, y) => x.pos - y.pos)[0];
const mfr = rows[0] ? rows[0].manufacturer : '';
return { team, mfr, tier: rows[0] ? rows[0].tier : '', r450: by('450'), r250: by('250'), n: riders.length, w, p, t,
avg: avgs.length ? Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length * 10) / 10 : null,
b450: b450 ? b450.pos : null, b450l: b450 ? SET_LABEL[b450.id] : '', b250: b250 ? b250.pos : null, b250l: b250 ? SET_LABEL[b250.id] : '', champs };
};
const resolve = (v) => { const k = String(v || '').trim().toLowerCase(); if (!k) return null; const names = teamNames(); return names.find((n) => n.toLowerCase() === k) || names.find((n) => shortTeam(n).toLowerCase() === k) || null; };
async function render(fmt, a, b) {
const G = window.SMX.ig; const story = fmt === 'story'; const f = fam();
const W = 1080, H = story ? 1920 : 1350, X = 64, CA = '#F5B800', CB = '#4FC3D9';
try { await document.fonts.ready; } catch (e) { /* ok */ }
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
G.background(ctx, W, H);
let y = story ? 200 : 88;
ctx.fillStyle = G.GOLD; ctx.font = `800 24px ${f}`; G.spaced(ctx, 'SMXINSIDER.AU', X, y, 7);
y += 40; ctx.fillStyle = G.GREEN2; G.spaced(ctx, 'TEAM V TEAM · 2027 LINE-UPS, 2026 RESULTS', X, y, 4);
y += story ? 40 : 28;
const colW = (W - X * 2 - 20) / 2, hH = story ? 250 : 196;
[[a, CA, X], [b, CB, X + colW + 20]].forEach(([s, col, x]) => {
G.rr(ctx, x, y, colW, hH, 22); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
const tc = s.mfr && window.SMX.mfr[s.mfr] ? window.SMX.mfr[s.mfr][1] : G.LINE;
ctx.save(); G.rr(ctx, x, y, colW, hH, 22); ctx.clip(); ctx.fillStyle = tc; ctx.fillRect(x, y, colW, 10); ctx.restore();
ctx.fillStyle = '#E6ECF2'; ctx.font = `800 24px ${f}`; ctx.fillText((s.mfr || '').toUpperCase(), x + 26, y + 54);
const nm = shortTeam(s.team).toUpperCase(); const words = nm.split(' ');
let l1 = nm, l2 = ''; if (words.length > 2) { const h = Math.ceil(words.length / 2); l1 = words.slice(0, h).join(' '); l2 = words.slice(h).join(' '); }
const fs = Math.min(G.fit(ctx, l1, colW - 52, 54, 900, f, 28), l2 ? G.fit(ctx, l2, colW - 52, 54, 900, f, 28) : 99);
ctx.font = `italic 900 ${fs}px ${f}`; ctx.fillStyle = col; ctx.fillText(l1, x + 26, y + 60 + fs); if (l2) ctx.fillText(l2, x + 26, y + 66 + fs * 2);
ctx.font = `700 22px ${f}`; ctx.fillStyle = G.MUTED; ctx.fillText(`${s.n} riders · ${s.r450.length} on 450 · ${s.r250.length} on 250`, x + 26, y + hH - 26);
});
y += hH + (story ? 70 : 46);
ctx.fillStyle = '#FFFFFF'; ctx.font = `italic 900 ${story ? 40 : 34}px ${f}`; ctx.fillText('THEIR 2027 RIDERS IN 2026', X, y);
y += story ? 30 : 20;
const rows = [['WINS', a.w, b.w, true], ['PODIUMS', a.p, b.p, true], ['TOP 10s', a.t, b.t, true], ['BEST 450 TITLE FINISH', a.b450, b.b450, false, true], ['BEST 250 TITLE FINISH', a.b250, b.b250, false, true], ['AVG FINISH · LAST 5', a.avg, b.avg, false]];
const rh = story ? 150 : 112, mid = W / 2, lw = 250, maxN = Math.max(a.t, b.t, 1);
rows.forEach(([l, x1, x2, hi, isPos], i) => {
const ry = y + i * rh; G.rr(ctx, X, ry, W - X * 2, rh - 12, 16); ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.28)'; ctx.fill();
const cy = ry + (rh - 12) / 2;
ctx.textAlign = 'center'; ctx.fillStyle = G.MUTED; ctx.font = `900 ${story ? 20 : 18}px ${f}`; ctx.fillText(l, mid, cy + 7);
const best = x1 == null && x2 == null ? '' : (x2 == null || (x1 != null && (hi ? x1 > x2 : x1 < x2))) ? 'a' : (x1 === x2 ? 'both' : 'b');
const val = (v) => (v == null ? '—' : isPos ? ord(v) : String(v));
const frac = (v) => (v == null ? 0 : hi ? v / maxN : Math.max(0.06, (21 - Math.min(v, 20)) / 20));
const barW = mid - lw / 2 - X - 140;
[[x1, 'a', CA], [x2, 'b', CB]].forEach(([v, who, col]) => {
const on = best === who || best === 'both'; const bx = who === 'a' ? mid - lw / 2 - 16 - barW : mid + lw / 2 + 16;
G.rr(ctx, bx, cy - 9, barW, 18, 9); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
const fw = Math.max(0, barW * frac(v)); if (fw > 0) { G.rr(ctx, who === 'a' ? bx + barW - fw : bx, cy - 9, fw, 18, 9); ctx.fillStyle = col; ctx.globalAlpha = on ? 1 : 0.4; ctx.fill(); ctx.globalAlpha = 1; }
ctx.font = `italic 900 ${story ? 50 : 42}px ${f}`; ctx.fillStyle = on && v != null ? '#FFFFFF' : G.MUTED; ctx.textAlign = who === 'a' ? 'right' : 'left';
ctx.fillText(val(v), who === 'a' ? bx - 16 : bx + barW + 16, cy + 15);
});
ctx.textAlign = 'left';
});
ctx.font = `500 ${story ? 22 : 19}px ${f}`; ctx.fillStyle = G.MUTED;
ctx.fillText('Each team’s announced 2027 riders and what they did across all 31 rounds of 2026.', X, H - (story ? 230 : 104));
ctx.font = `800 ${story ? 38 : 32}px ${f}`; ctx.fillStyle = '#FFFFFF'; ctx.fillText('Which team has the stronger 2027?', X, H - (story ? 170 : 56));
ctx.font = `600 ${story ? 28 : 24}px ${f}`; ctx.textAlign = 'right'; ctx.fillText('@smxinsider.au', W - X, H - (story ? 170 : 56)); ctx.textAlign = 'left';
return cv;
}
const caption = (a, b) => {
const A1 = shortTeam(a.team), B1 = shortTeam(b.team); const pos = (v, l) => (v ? ord(v) + ' (' + l + ')' : '—');
return `TEAM V TEAM: ${A1} v ${B1} 🆚

Their 2027 riders, by what they did in 2026:
🏆 Wins: ${A1} ${a.w} v ${B1} ${b.w}
🥇 Podiums: ${a.p} v ${b.p}
🔟 Top 10s: ${a.t} v ${b.t}
🏍️ Best 450 title finish: ${pos(a.b450, a.b450l)} v ${pos(b.b450, b.b450l)}
🏍️ Best 250 title finish: ${pos(a.b250, a.b250l)} v ${pos(b.b250, b.b250l)}

${A1}: ${a.r450.concat(a.r250).join(', ') || 'riders TBA'}
${B1}: ${b.r450.concat(b.r250).join(', ') || 'riders TBA'}

Which team has the stronger 2027? 👇

Compare any two teams at smxinsider.au 🔗 link in bio

#SMX #Supercross #Motocross #SMX2027 #SMXInsider`;
};
dash.draw('tc-names', (dl) => { dl.replaceChildren(); teamNames().forEach((n) => { dl.append(new Option(n, n)); }); });
dash.draw('tc-out', (out) => {
out.replaceChildren();
if (!teamRows().length) { out.append(el('p', 'cmp-empty', 'Loading the 2027 teams…')); return; }
const a = resolve(A.value), b = resolve(B.value);
if (!a || !b) { out.append(el('p', 'cmp-empty', !A.value && !B.value ? 'Pick two teams above, or tap one of the match-ups.' : 'Pick a team from the list for both sides.')); return; }
const sa = teamStats(a), sb = teamStats(b);
const heads = el('div', 'cmp-heads');
[[sa, 'is-a'], [sb, 'is-b']].forEach(([s, c]) => {
const h = el('div', 'cmp-head ' + c); h.style.setProperty('--team', s.mfr && window.SMX.mfr[s.mfr] ? window.SMX.mfr[s.mfr][1] : '#24406A');
h.append(el('div', 'cmp-name tc-name', s.team));
const sub = el('div', 'cmp-sub'); if (s.mfr && window.SMX.mfr[s.mfr]) sub.append(window.SMX.badge(s.mfr)); sub.append(el('span', null, s.tier + ' · ' + s.n + ' riders'));
h.append(sub); heads.append(h);
});
out.append(heads);
const facts = el('div', 'cmp-facts');
const names = (list) => { const d = el('div', 'tc-riders'); if (!list.length) d.textContent = '—'; list.forEach((n, i) => { if (i) d.append(document.createTextNode(', ')); d.append(window.SMX.nameBtn ? window.SMX.nameBtn(n) : el('span', null, n)); }); return d; };
[['450 riders', sa.r450, sb.r450], ['250 riders', sa.r250, sb.r250]].forEach(([l, x, y]) => {
const r = el('div', 'cmp-fact'); const fa = el('div', 'cmp-fv is-a'); fa.append(names(x)); const fb = el('div', 'cmp-fv is-b'); fb.append(names(y));
r.append(fa, el('div', 'cmp-fl', l), fb); facts.append(r);
});
const ch = el('div', 'cmp-fact'); ch.append(el('div', 'cmp-fv is-a', sa.champs.join(', ') || '—'), el('div', 'cmp-fl', '2026 champions'), el('div', 'cmp-fv is-b', sb.champs.join(', ') || '—')); facts.append(ch);
out.append(facts);
const mx = Math.max(sa.t, sb.t, 1); const n0 = (v) => String(v);
out.append(block('Their riders’ 2026 results', [['Wins', sa.w, sb.w, true, n0, mx], ['Podiums', sa.p, sb.p, true, n0, mx], ['Top 10s', sa.t, sb.t, true, n0, mx]]));
out.append(block('Best 2026 championship finish', [
['450 class', sa.b450, sb.b450, false, ord], ['250 class', sa.b250, sb.b250, false, ord], ['Avg finish, last 5', sa.avg, sb.avg, false, n0]
]));
out.append(window.SMX.shareCmp({ key: 't', a, b, label: `${shortTeam(a)} v ${shortTeam(b)}`, file: 'smxinsider-teams-' + norm(shortTeam(a)).replace(/\W+/g, '-') + '-v-' + norm(shortTeam(b)).replace(/\W+/g, '-'), render: (fmt) => render(fmt, sa, sb),
text: `${shortTeam(a)} v ${shortTeam(b)}: their 2027 riders won ${sa.w}–${sb.w} races and took ${sa.p}–${sb.p} podiums in 2026. Compare any two teams on SMXInsider.au` }));
out.append(igButtons(`${shortTeam(a)} v ${shortTeam(b)}`, (fmt) => render(fmt, sa, sb), () => caption(sa, sb), 'teams-' + norm(shortTeam(a)).replace(/\W+/g, '-') + '-v-' + norm(shortTeam(b)).replace(/\W+/g, '-')));
out.append(el('p', 'sub cmp-note', 'Each team’s announced 2027 riders, and what those riders did across all 31 rounds of 2026 (overall results, either class). Championship finishes are from the final 2026 standings. Riders still to be announced aren’t counted.'));
});
const go = () => dash.draw('tc-out');
[A, B].forEach((i) => { i.addEventListener('change', go); i.addEventListener('input', () => { if (resolve(i.value)) go(); }); });
document.getElementById('tc-swap').addEventListener('click', () => { const t = A.value; A.value = B.value; B.value = t; go(); });
document.querySelectorAll('.tc-quick button').forEach((b) => b.addEventListener('click', () => { A.value = b.dataset.a; B.value = b.dataset.b; go(); }));
window.SMX.openShared('t', 'tcompare', A, B, go);
})();

/* ---------- Rider rankings ---------- */
(() => {
let cls = '450', sortBy = 'pts', only27 = true;
document.querySelectorAll('.rk-cls button').forEach((b) => b.addEventListener('click', () => { cls = b.dataset.c; document.querySelectorAll('.rk-cls button').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); dash.draw('rank-out'); }));
document.querySelectorAll('.rk-sort button').forEach((b) => b.addEventListener('click', () => { sortBy = b.dataset.s; document.querySelectorAll('.rk-sort button').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); dash.draw('rank-out'); }));
const chk = document.getElementById('rk-27'); if (chk) chk.addEventListener('change', () => { only27 = chk.checked; dash.draw('rank-out'); });
dash.draw('rank-out', (root) => {
root.replaceChildren();
const teams = teamRows(); const on = new Map(); teams.filter((r) => r.rider).forEach((r) => on.set(norm(r.rider), r));
const key = 'c' + cls;
let list = Array.from(season().values()).filter((s) => s[key].n > 0).map((s) => {
const t = on.get(norm(s.name)); const avg = l5avg(s.name);
return { name: s.name, ...s[key], avg: avg == null ? null : Math.round(avg * 10) / 10, team: t ? t.team : null, c27: t ? t.cls : null, mfr: t ? t.manufacturer : window.SMX.riderMfr(s.name, window.SMX.profileOf(s.name)) };
});
if (only27) list = list.filter((r) => r.team);
const keyFn = { pts: (r) => r.pts, w: (r) => r.w * 1000 + r.p * 10 + r.pts / 1000, p: (r) => r.p * 1000 + r.w * 10 + r.pts / 1000, t: (r) => r.t * 1000 + r.pts / 1000 }[sortBy];
list.sort((x, y) => keyFn(y) - keyFn(x));
if (!list.length) { root.append(el('p', 'cmp-empty', 'No riders to show.')); return; }
const top = list[0].pts || 1;
const ol = el('ol', 'rk-list');
list.forEach((r, i) => {
const li = el('li', 'rk-row' + (i < 3 ? ' is-top' : ''));
li.append(el('span', 'rk-n', String(i + 1)));
const who = el('div', 'rk-who');
const nm = el('div', 'rk-name'); if (r.mfr && window.SMX.mfr[r.mfr]) nm.append(window.SMX.badge(r.mfr)); nm.append(window.SMX.nameBtn ? window.SMX.nameBtn(r.name) : el('span', null, r.name));
const sub = el('div', 'rk-sub', r.team ? shortTeam(r.team) : '2027 ride not announced');
if (r.c27 && r.c27 !== cls && (r.c27 === '450' || r.c27 === '250')) sub.append(el('span', 'rk-tag', r.c27 === '450' ? 'Moving up to 450' : 'Back on a 250'));
const bar = el('span', 'rk-bar'); bar.style.setProperty('--w', Math.max(3, r.pts / top * 100) + '%');
who.append(nm, sub, bar);
const nums = el('div', 'rk-nums');
[['Pts', r.pts, 'pts'], ['W', r.w, 'w'], ['Pod', r.p, 'p'], ['T10', r.t, 't']].forEach(([l, v, k]) => { const d = el('div', k === sortBy ? 'is-on' : null); d.append(el('b', null, String(v)), el('span', null, l)); nums.append(d); });
li.append(who, nums); ol.append(li);
});
root.append(ol);
});
})();

/* ---------- Championship calculator ---------- */
(() => {
const CH = {
sx450: { label: '450SX', set: 'sx450', series: 'Supercross', conf: null, per: 25, kind: 'sx' },
sx250w: { label: '250SX West', set: 'sx250w', series: 'Supercross', conf: ['West', 'Showdown'], per: 25, kind: 'sx' },
sx250e: { label: '250SX East', set: 'sx250e', series: 'Supercross', conf: ['East', 'Showdown'], per: 25, kind: 'sx' },
mx450: { label: '450 Motocross', set: 'mx450', series: 'Motocross', conf: null, per: 50, kind: 'mx' },
mx250: { label: '250 Motocross', set: 'mx250', series: 'Motocross', conf: null, per: 50, kind: 'mx' },
s450: { label: '450 SMX playoffs', set: 's450', series: 'SMX Playoffs', conf: null, per: 25, kind: 'po' },
s250: { label: '250 SMX playoffs', set: 's250', series: 'SMX Playoffs', conf: null, per: 25, kind: 'po' }
};
const $ = (id) => document.getElementById(id);
const sel = $('calc-ch'), left = $('calc-left'), aN = $('calc-an'), aP = $('calc-ap'), bN = $('calc-bn'), bP = $('calc-bp');
if (!sel) return;
const rounds = (k) => { const c = CH[k]; const s = MX.ok('schedule') || []; return s.filter((r) => r.series === c.series && (!c.conf || c.conf.includes(r.conference))); };
const leftRounds = (k) => { const all = rounds(k); const up = window.SMX.upcoming ? window.SMX.upcoming(all) : all; return { total: all.length, left: up.length }; };
const mult = (k, nLeft) => { if (CH[k].kind !== 'po') return Array(nLeft).fill(1); return [2, 2, 3].slice(3 - Math.min(3, nLeft)); };
const avail = (k, nLeft) => mult(k, nLeft).reduce((a, m) => a + CH[k].per * m, 0);
const fill = () => {
const k = sel.value; const d = MX.ok(CH[k].set) || [];
const top = d.slice().sort((x, y) => +x.pos - +y.pos);
if (top[0]) { aN.value = top[0].rider; aP.value = top[0].points; }
if (top[1]) { bN.value = top[1].rider; bP.value = top[1].points; }
};
const setLeft = () => { const r = leftRounds(sel.value); left.value = r.left; left.max = r.total || 31; };
const finishOpts = (s) => { s.replaceChildren(new Option('—', '')); for (let p = 1; p <= 22; p++) s.append(new Option(ord(p), String(p))); };
['calc-s1', 'calc-s2', 'calc-s3', 'calc-s4'].forEach((id) => finishOpts($(id)));
const scenPts = (k, f1, f2, m) => { const c = CH[k]; if (c.kind === 'mx') return (f1 ? PTS(+f1) : 0) + (f2 ? PTS(+f2) : 0); return (f1 ? PTS(+f1) : 0) * m; };
let primed = false;
dash.draw('calc-out', (out) => {
out.replaceChildren();
if (!primed && MX.ok('schedule') && MX.ok(CH[sel.value].set)) { primed = true; setLeft(); fill(); }
const k = sel.value, c = CH[k];
document.querySelectorAll('.calc-m2').forEach((x) => { x.hidden = c.kind !== 'mx'; });
const n = Math.max(0, Math.min(+left.value || 0, 40));
const pa = +aP.value || 0, pb = +bP.value || 0;
const lead = pa >= pb ? { n: aN.value || 'Rider 1', p: pa } : { n: bN.value || 'Rider 2', p: pb };
const chase = pa >= pb ? { n: bN.value || 'Rider 2', p: pb } : { n: aN.value || 'Rider 1', p: pa };
const gap = lead.p - chase.p; const av = avail(k, n);
const card = (lab, val, sub, cls) => { const d = el('div', 'calc-card' + (cls ? ' ' + cls : '')); d.append(el('span', null, lab), el('b', null, val)); if (sub) d.append(el('small', null, sub)); return d; };
const grid = el('div', 'calc-grid');
grid.append(card('Points gap', String(gap), `${lead.n} leads ${chase.n}`), card('Still up for grabs', String(av), n ? `${n} round${n === 1 ? '' : 's'} × ${c.kind === 'po' ? 'playoff points (×2, ×2, ×3)' : c.per + ' a round'}` : 'No rounds left'));
out.append(grid);
let verdict, cls;
if (gap === 0 && n === 0) { verdict = 'Dead level with nothing left to race: it goes to the tie-breaker (most wins).'; cls = 'is-warn'; }
else if (gap > av) { verdict = `${lead.n} has clinched the ${c.label} title.`; cls = 'is-done'; }
else if (gap === av) { verdict = `${chase.n} can only tie: they need to win every remaining ${c.kind === 'mx' ? 'moto' : 'round'} with ${lead.n} scoring nothing, then win the tie-breaker.`; cls = 'is-warn'; }
else {
const nextMax = n ? CH[k].per * mult(k, n)[0] : 0; const afterNext = av - nextMax;
const need = Math.max(0, afterNext + 1);
const by = need - gap;
const clinch = n <= 1 ? 'It all comes down to the last round.' : by > nextMax ? `It can’t be settled at the next round: ${lead.n} can clinch once the lead is more than the points still left.` : by <= 0 ? `${lead.n} clinches at the next round unless ${chase.n} outscores them there.` : `${lead.n} clinches at the next round by outscoring ${chase.n} by ${by} or more.`;
verdict = `${chase.n} is still in it. ${clinch}`;
if (n && gap > 0) verdict += ` On average, ${chase.n} needs to outscore ${lead.n} by ${Math.ceil(gap / n * 10) / 10} points a round to catch up.`;
cls = 'is-live';
}
out.append(el('p', 'calc-verdict ' + cls, verdict));
const s1 = $('calc-s1').value, s2 = $('calc-s2').value, s3 = $('calc-s3').value, s4 = $('calc-s4').value;
if (n && (s1 || s3)) {
const m = mult(k, n)[0];
const ga = scenPts(k, s1, s2, m), gb = scenPts(k, s3, s4, m);
const na = pa + ga, nb = pb + gb; const ng = Math.abs(na - nb); const ld = na >= nb ? (aN.value || 'Rider 1') : (bN.value || 'Rider 2'); const ch = na >= nb ? (bN.value || 'Rider 2') : (aN.value || 'Rider 1');
const av2 = avail(k, n - 1);
const st = ng > av2 ? `${ld} would clinch the title.` : ng === av2 ? `${ch} could still only tie.` : `${ch} would still be in it, ${ng} back with ${av2} points left.`;
out.append(el('p', 'calc-scen', `After the next round: ${aN.value || 'Rider 1'} ${na} (+${ga}), ${bN.value || 'Rider 2'} ${nb} (+${gb}). ${st}`));
}
});
const go = () => dash.draw('calc-out');
sel.addEventListener('change', () => { setLeft(); fill(); go(); });
[left, aN, aP, bN, bP, $('calc-s1'), $('calc-s2'), $('calc-s3'), $('calc-s4')].forEach((i) => i.addEventListener('input', go));
$('calc-fill').addEventListener('click', () => { fill(); go(); });
})();

/* ---------- Records & milestones ---------- */
(() => {
const ALL = [['Jeremy McGrath', 72], ['Eli Tomac', 57, 'retired after 2026'], ['James Stewart', 50], ['Ricky Carmichael', 48], ['Chad Reed', 44], ['Ryan Villopoto', 41], ['Ryan Dungey', 34], ['Cooper Webb', 31, 'active'], ['Rick Johnson', 28], ['Ken Roczen', 28, 'active']];
const ACTIVE = [['Cooper Webb', 31, '8th'], ['Ken Roczen', 28, 'T-9th'], ['Chase Sexton', 18, 'T-14th'], ['Jason Anderson', 14, '19th'], ['Jett Lawrence', 9, '26th'], ['Justin Barcia', 6, '32nd'], ['Hunter Lawrence', 5, 'T-33rd'], ['Aaron Plessinger', 2, 'T-44th'], ['Malcolm Stewart', 1, 'T-47th']];
const MILE = [
['Ken Roczen', 'One more 450SX win takes him past Rick Johnson into ninth on his own. He goes into 2027 as the reigning 450SX champion.'],
['Cooper Webb', 'Three wins from Ryan Dungey’s 34, which is seventh all-time. Webb is now the winningest active 450SX rider.'],
['Chase Sexton', 'One win ties Damon Bradshaw (19) and two ties Jeff Ward (20) on the 450SX list.'],
['Jett Lawrence', '28 450 Motocross overall wins, fifth all-time, after passing Bob Hannah in 2026.'],
['Hunter Lawrence', 'The 2026 450 Motocross champion goes into 2027 with 12 premier-class wins: 5 in Supercross and 7 outdoors.'],
['Eli Tomac', 'Retired after 2026 with 57 450SX wins (second all-time), 32 450MX wins and a record eight Daytona wins. 2027 is the first season without him since 2010.']
];
const tbl = (rows, cols) => { const t = el('div', 'rc-table'); rows.forEach((r, i) => { const row = el('div', 'rc-row' + (r[2] === 'active' ? ' is-active' : '')); row.append(el('span', 'rc-n', cols === 'rank' ? String(i + 1) : r[2]), el('span', 'rc-who', r[0]), el('b', 'rc-v', String(r[1]))); if (cols === 'rank' && r[2] && r[2] !== 'active') row.append(el('small', 'rc-note', r[2])); t.append(row); }); return t; };
dash.draw('records-out', (root) => {
root.replaceChildren();
const sec = (h, sub) => { const s = el('section', 'rc-sec'); s.append(el('h3', null, h)); if (sub) s.append(el('p', 'sub', sub)); root.append(s); return s; };
const m = sec('Milestones to watch in 2027');
const mg = el('div', 'rc-miles'); MILE.forEach(([n, t]) => { const d = el('div', 'rc-mile'); const b = el('b'); b.append(window.SMX.nameBtn ? window.SMX.nameBtn(n) : n); d.append(b, el('p', null, t)); mg.append(d); }); m.append(mg);
const a = sec('All-time 450SX wins', 'Premier-class Supercross main event wins, top 10 going into 2027. Active riders highlighted.'); a.append(tbl(ALL, 'rank'));
const b = sec('Active riders: 450SX wins', 'Career wins and where each rider sits on the all-time list.'); b.append(tbl(ACTIVE, 'pos'));
/* 2026 season records, worked out from the 31 rounds of results */
const s = sec('2026 season records', 'Overall results across all 31 rounds of 2026: 17 Supercross, 11 Motocross and 3 playoffs.');
const g = el('div', 'rc-grid');
const L = window.SMX.last2026 || [];
['c450', 'c250'].forEach((c) => {
const cnt = (fn) => { const m2 = new Map(); L.forEach((r) => { const v = r[c] && fn(r[c]); (Array.isArray(v) ? v : [v]).filter(Boolean).forEach((n) => m2.set(n, (m2.get(n) || 0) + 1)); }); return Array.from(m2.entries()).sort((x, y) => y[1] - x[1]); };
const lead = (arr) => { if (!arr.length) return ['—', 0]; const top = arr.filter((x) => x[1] === arr[0][1]).map((x) => x[0]); return [top.join(' & '), arr[0][1]]; };
const wins = cnt((x) => x.top && x.top[0] && x.top[0][0]);
const items = [
['Most wins', lead(wins)], ['Most podiums', lead(cnt((x) => (x.top || []).slice(0, 3).map((q) => q[0])))],
['Most top 10s', lead(cnt((x) => (x.top || []).map((q) => q[0])))], ['Most fastest qualifier', lead(cnt((x) => x.qual && x.qual[0]))],
['Most heat and moto wins', lead(cnt((x) => (x.heats || []).map((h) => h[1]).concat((x.races || []).filter((rr) => /Moto|Race/.test(rr[0])).map((rr) => rr[1]))))],
['Different winners', [wins.length ? wins.map((w) => w[0].split(' ').slice(-1)[0]).join(', ') : '—', wins.length]]
];
const box = el('div', 'rc-class'); box.append(el('h4', null, c === 'c450' ? '450 class' : '250 class'));
items.forEach(([l, [who, v]]) => { const r = el('div', 'rc-stat'); r.append(el('span', null, l), el('b', null, String(v)), el('small', null, who)); box.append(r); });
g.append(box);
});
s.append(g);
/* youngest and oldest on the 2027 gate */
const ages = teamRows().filter((r) => r.rider && (r.cls === '450' || r.cls === '250')).map((r) => { const p = window.SMX.profileOf(r.rider); const a2 = p && (p.age_2027 || (p.born_year ? 2027 - p.born_year : null)); return a2 ? { n: r.rider, c: r.cls, a: +a2 } : null; }).filter(Boolean);
if (ages.length) {
const y = sec('The 2027 gate', 'Youngest and oldest announced riders in each class (age during 2027).');
const yg = el('div', 'rc-grid');
['450', '250'].forEach((c) => { const l = ages.filter((x) => x.c === c).sort((p, q) => p.a - q.a); if (!l.length) return;
const box = el('div', 'rc-class'); box.append(el('h4', null, c + ' class'));
[['Youngest', l[0]], ['Oldest', l[l.length - 1]]].forEach(([lab, x]) => { const r = el('div', 'rc-stat'); r.append(el('span', null, lab), el('b', null, String(x.a)), el('small', null, x.n)); box.append(r); });
const avg = Math.round(l.reduce((s2, x) => s2 + x.a, 0) / l.length * 10) / 10; const r = el('div', 'rc-stat'); r.append(el('span', null, 'Average age'), el('b', null, String(avg)), el('small', null, l.length + ' riders')); box.append(r);
yg.append(box); });
y.append(yg);
}
root.append(el('p', 'sub rc-src', 'All-time and active-rider win counts: Vurbmoto’s all-time Supercross wins list (November 2026) and team and series announcements. 2026 season records are worked out from each round’s overall results.'));
});
})();

/* ---------- Guess the rider: a daily mystery rider from the 2027 teams ---------- */
(() => {
const q = document.getElementById('gr-q'), go = document.getElementById('gr-go'), err = document.getElementById('gr-err');
if (!q || !go) return;
const KEY = 'smxinsider-guess', MAX = 8, START = Date.UTC(2026, 11, 29);
const FOREIGN = ['Australia', 'Denmark', 'England', 'France', 'Japan', 'New Zealand', 'Norway', 'Spain', 'Switzerland', 'Venezuela', 'Germany', 'Belgium', 'Netherlands', 'Italy', 'Canada', 'Brazil', 'South Africa'];
const country = (home) => { const h = String(home || ''); const born = h.match(/born in ([A-Za-z ]+)/); if (born) return born[1].trim(); const last = h.split(',').pop().trim(); if (!last) return ''; return FOREIGN.includes(last) ? last : 'USA'; };
const FROM = { 'Lucas Coenen': 'Belgium', 'Sacha Coenen': 'Belgium', 'Jeremy Seewer': 'Switzerland', 'Dean Wilson': 'Scotland', 'Brodie Connolly': 'Australia', 'Benjamin Garib': 'Chile', 'Enzo Temmerman': 'France' };
['Nick Romano', 'Deacon Denno', 'RJ Hampshire', 'Gage Linville', 'Ryder Malinoski', 'Evan Ferry', 'Jack Chambers', 'Hamden Hudson', 'Luke Fauser', 'Trevor Colip', 'CJ Benard', 'Leum Oehlhof', 'Jaxen Driskell', 'Leo Tucker', 'Jalek Swoll', 'Mitchell Oldenburg'].forEach((n) => { FROM[n] = 'USA'; });
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const gameNo = (day) => Math.round((Date.parse(day + 'T00:00:00Z') - START) / 86400000) + 1;
let st = {};
try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { st = {}; }
st.stats = st.stats || { played: 0, won: 0, streak: 0, best: 0 };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage blocked: this visit only */ } };
const fresh = () => { const d = today(); if (st.day !== d) { st.day = d; st.guesses = []; st.done = ''; save(); } };
fresh();
let cache = null, cacheKey = '';
const pool = () => {
const rows = teamRows().filter((r) => r.rider && (r.cls === '450' || r.cls === '250'));
if (!rows.length || !window.SMX.profileOf) return null;
const k = rows.length + ':' + (MX.ok('riders') || []).length;
if (cache && cacheKey === k) return cache;
const seen = new Set(); const all = [];
rows.forEach((r) => {
if (seen.has(r.rider)) return; seen.add(r.rider);
const p = window.SMX.profileOf(r.rider);
const age = p && (p.age_2027 || (p.born_year ? 2027 - p.born_year : null));
const b2 = both(r.rider);
all.push({ name: r.rider, team: r.team, mfr: r.manufacturer, cls: r.cls, age: age ? +age : null, from: p && p.hometown ? country(p.hometown) : (FROM[r.rider] || ''), home: p && p.hometown ? p.hometown.replace(/\s*\(.*\)/, '') : '', wins: b2.w, pods: b2.p, t10: b2.t });
});
all.sort((a, b) => a.name.localeCompare(b.name));
cache = { all, byName: new Map(all.map((p) => [p.name.toLowerCase(), p])), answers: all.filter((p) => p.from && p.t10 >= 3) };
cacheKey = k; return cache;
};
const answer = (P) => { let h = 2166136261; const s = 'smx-guess-' + st.day; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return P.answers[h % P.answers.length]; };
const score = (g, a) => {
const num = (x, y, near) => (x == null || y == null ? ['n', ''] : x === y ? ['g', ''] : [Math.abs(x - y) <= near ? 'y' : 'n', y > x ? '↑' : '↓']);
return [[g.team === a.team ? 'g' : g.mfr && g.mfr === a.mfr ? 'y' : 'n', ''], [g.cls === a.cls ? 'g' : 'n', ''], [g.from && g.from === a.from ? 'g' : 'n', ''], num(g.pods, a.pods, 2), num(g.wins, a.wins, 2)];
};
const GT = { 'Monster Energy Kawasaki': 'Kawasaki', 'Monster Energy Yamaha Star Racing': 'Star Yamaha', 'Honda HRC Progressive': 'Honda HRC', 'Suzuki / Pipes Motorsports Group': 'Suzuki', 'Dirt Legal DBDRacing WMR KTM': 'DBD KTM', 'AEO Powersports Husqvarna': 'AEO Husky', 'Toyota Redlands BarX Husqvarna': 'BarX Husky', 'Phoenix Racing Honda': 'Phoenix Honda', 'Team Tedder Husqvarna': 'Tedder Husky', 'Partzilla ROKiT PRMX Yamaha': 'PRMX Yamaha', 'RWR ClubMX Yamaha': 'ClubMX', 'Liqui Moly Beta Racing': 'Beta', '5.11 Triumph Factory Racing': 'Triumph', 'Monster Energy Pro Circuit Kawasaki': 'Pro Circuit', 'Red Bull KTM Factory Racing': 'Red Bull KTM', 'Troy Lee Designs Red Bull Ducati Factory Racing': 'Ducati' };
const gTeam = (t) => GT[t] || shortTeam(t);
const guess = () => {
const P = pool(); if (!P || st.done) return;
const v = q.value.trim(), p = P.byName.get(v.toLowerCase());
if (!v) { err.textContent = 'Type a rider first.'; return; }
if (!p) { err.textContent = 'Pick a rider from the list: they need to be on a 2027 team.'; return; }
if (st.guesses.includes(p.name)) { err.textContent = 'You’ve already guessed ' + p.name + '.'; return; }
err.textContent = ''; st.guesses.push(p.name);
const a = answer(P);
if (p.name === a.name || st.guesses.length >= MAX) {
st.done = p.name === a.name ? 'won' : 'lost'; st.stats.played++;
if (st.done === 'won') { st.stats.won++; st.stats.streak = st.stats.last === gameNo(st.day) - 1 ? st.stats.streak + 1 : 1; st.stats.best = Math.max(st.stats.best, st.stats.streak); } else st.stats.streak = 0;
st.stats.last = gameNo(st.day);
}
save(); q.value = ''; dash.draw('gr-board'); dash.draw('gr-home-status'); dash.draw('home-game');
};
go.addEventListener('click', guess);
q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); guess(); } });
q.addEventListener('input', () => { err.textContent = ''; });
dash.draw('gr-home-status', (elx) => {
fresh(); const n = (st.guesses || []).length;
elx.textContent = st.done === 'won' ? 'Solved today in ' + n + (n === 1 ? ' guess' : ' guesses') + (st.stats.streak > 1 ? ' · ' + st.stats.streak + '-day streak' : '') + '. Back tomorrow!' : st.done ? 'Today’s rider beat you. A new one at midnight.' : n ? 'Keep going: ' + (MAX - n) + ' guesses left today ›' : 'Play today’s game ›';
});
dash.draw('gr-names', (dl) => { dl.replaceChildren(); const P = pool(); if (!P) return; P.all.forEach((p) => { const o = new Option(p.name, p.name); o.label = shortTeam(p.team) + ' · ' + p.cls; dl.append(o); }); });
dash.draw('gr-board', (root) => {
fresh(); root.replaceChildren();
const P = pool();
if (!P || !P.answers.length) { root.append(el('p', 'sub', 'Loading the 2027 riders…')); return; }
const a = answer(P), n = st.guesses.length;
q.disabled = go.disabled = !!st.done; { const sec = root.closest('section'); if (sec) sec.classList.toggle('is-done', !!st.done); }
const top = el('div', 'gp-top'); const myst = el('div', 'gp-myst');
const face = el('div', 'gp-face', st.done ? '' : '?');
if (st.done) { const m = window.SMX.mfr[a.mfr]; face.style.background = m ? m[1] : '#24406A'; face.style.color = m ? m[2] : '#fff'; face.textContent = a.name.split(' ').map((w) => w[0]).join('').slice(0, 2); }
const txt = el('div', 'gp-myst-txt');
txt.append(el('b', null, st.done ? a.name : 'Today’s mystery rider'));
if (st.done) { const s = el('span'); if (a.mfr && window.SMX.mfr[a.mfr]) s.append(window.SMX.badge(a.mfr)); s.append(' ' + shortTeam(a.team) + ' · ' + a.cls + ' · ' + a.from + ' · 2026: ' + a.wins + (a.wins === 1 ? ' win, ' : ' wins, ') + a.pods + (a.pods === 1 ? ' podium' : ' podiums')); txt.append(s); }
else txt.append(el('span', null, n >= 5 ? (a.home ? 'Clue: from ' + a.home + '.' : 'Clue: his 2026 top-10 finishes: ' + a.t10 + '.') : 'Clue unlocks after guess 5.'));
myst.append(face, txt);
const cnt = el('div', 'gp-count'); cnt.append(el('span', null, '#' + gameNo(st.day)), el('b', null, st.done ? (st.done === 'won' ? 'Got it in ' + n : 'Out of guesses') : 'Guess ' + Math.min(n + 1, MAX) + ' of ' + MAX));
top.append(myst, cnt); root.append(top);
if (st.done) {
const res = el('div', 'gp-result ' + (st.done === 'won' ? 'is-won' : 'is-lost'));
res.append(el('b', null, st.done === 'won' ? '✓ ' + a.name + ', in ' + n : '✗ It was ' + a.name));
const sl = el('div', 'gp-stats'); [['Played', st.stats.played], ['Won', st.stats.won], ['Streak', st.stats.streak], ['Best', st.stats.best]].forEach(([l, v]) => { const d = el('div'); d.append(el('b', null, String(v)), el('span', null, l)); sl.append(d); }); res.append(sl, el('span', 'gp-next', 'Next one at midnight (Sydney).'));
const sh = el('button', 'pk-share', 'Share result'); sh.type = 'button';
const note = el('span', 'gp-copied'); note.setAttribute('aria-live', 'polite');
sh.addEventListener('click', () => {
const grid = st.guesses.map((g) => score(P.byName.get(g.toLowerCase()), a).map(([c]) => (c === 'g' ? '🟩' : c === 'y' ? '🟨' : '⬛')).join('')).join('\n');
const t = 'SMXInsider.au Guess the rider #' + gameNo(st.day) + ' ' + (st.done === 'won' ? n : 'X') + '/' + MAX + '\n' + grid + '\nsmxinsider.au';
if (navigator.share) navigator.share({ text: t }).catch(() => {});
else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => { note.textContent = 'Copied. Paste it anywhere.'; }, () => { note.textContent = 'Could not copy here.'; });
});
const story = el('button', 'pk-share tm-ghost', 'Share to story'); story.type = 'button';
story.addEventListener('click', () => {
const [y, m, d] = st.day.split('-').map(Number);
window.insStory({ mark: document.querySelector('.smx-mark svg'), brand: ['SMX', 'Insider'], tag: 'SUPERMOTOCROSS  ·  DAILY GAME', title: 'GUESS THE RIDER', sub: '#' + gameNo(st.day) + '  ·  ' + new Date(y, m - 1, d).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }), won: st.done === 'won', n, max: MAX,
cols: ['Team', 'Class', 'From', 'Podiums', 'Wins'], rows: st.guesses.map((g) => score(P.byName.get(g.toLowerCase()), a)), stats: [['PLAYED', st.stats.played], ['WON', st.stats.won], ['STREAK', st.stats.streak], ['BEST', st.stats.best]],
cta: 'Can you beat me? Play at smxinsider.au', handle: '@smxinsider.au', file: 'smxinsider-guess-' + gameNo(st.day) + '.png', note });
});
const row = el('div', 'gp-share'); row.append(sh, story, note); res.append(row); root.append(res);
}
if (!n) { root.append(el('p', 'gp-empty', 'Start typing a name above. Every rider on a 2027 team counts as a guess.')); return; }
const LAB = ['Team', 'Class', 'From', '2026 podiums', '2026 wins'];
const head = el('div', 'gp-row gp-head'); LAB.forEach((h) => head.append(el('span', null, h))); root.append(head);
st.guesses.slice().reverse().forEach((name) => {
const g = P.byName.get(name.toLowerCase()); if (!g) return;
const sc = score(g, a);
root.append(el('div', 'gp-name', g.name));
const row = el('div', 'gp-row');
[gTeam(g.team), g.cls, g.from || '?', g.pods, g.wins].forEach((v, i) => {
const c = el('div', 'gp-c is-' + sc[i][0]); c.append(el('span', null, String(v))); if (sc[i][1]) c.append(el('i', null, sc[i][1]));
c.setAttribute('aria-label', LAB[i] + ' ' + v + ': ' + (sc[i][0] === 'g' ? 'match' : sc[i][0] === 'y' ? 'close' : 'no match') + (sc[i][1] === '↑' ? ', answer is higher' : sc[i][1] === '↓' ? ', answer is lower' : ''));
row.append(c);
});
root.append(row);
});
});
})();

/* ---------- Pick your team: a dream team of three 450 riders and three 250 riders ---------- */
(() => {
const field = document.getElementById('tm-field'), msg = document.getElementById('tm-msg');
if (!field) return;
const KEY = 'smxinsider-pickteam';
const SLOTS = [['450', 1], ['450', 2], ['450', 3], ['250', 1], ['250', 2], ['250', 3]];
let st = {};
try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { st = {}; }
st.picks = st.picks || {};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage blocked */ } };
const pool = () => {
const seen = new Set(), out = [];
teamRows().forEach((r) => { if (!r.rider || (r.cls !== '450' && r.cls !== '250') || seen.has(r.rider)) return; seen.add(r.rider); out.push({ name: r.rider, team: r.team, mfr: r.manufacturer, cls: r.cls, pts: both(r.rider).pts }); });
return out.sort((a, b) => a.name.localeCompare(b.name));
};
const keyOf = (c, n) => c + '-' + n;
const mfr = (m) => window.SMX.mfr && window.SMX.mfr[m];
dash.draw('tm-field', (root) => {
root.replaceChildren();
const P = pool();
if (!P.length) { root.append(el('p', 'sub', 'Loading the 2027 riders…')); return; }
const by = new Map(P.map((p) => [p.name, p]));
Object.keys(st.picks).forEach((k) => { if (!by.has(st.picks[k])) delete st.picks[k]; });
['450', '250'].forEach((cls) => {
root.append(el('h3', 'tm-h', cls + ' class'));
const line = el('div', 'tm-line');
SLOTS.filter((s) => s[0] === cls).forEach(([c, n]) => {
const k = keyOf(c, n), cur = st.picks[k] ? by.get(st.picks[k]) : null;
const card = el('label', 'tm-slot'); const m = cur && mfr(cur.mfr);
if (m) card.style.setProperty('--tc', m[1]);
const top = el('span', 'tm-top'); top.append(el('b', 'tm-no', String(n)), el('span', 'tm-pos', c + ' rider ' + n));
const s = document.createElement('select'); s.className = 'smx-tsel tm-sel'; s.dataset.ddMin = '330'; s.setAttribute('aria-label', c + ' rider ' + n);
s.append(new Option('Pick a rider', ''));
// this class's riders first, then the other class; each rider tagged with his bike
[c, c === '450' ? '250' : '450'].forEach((g) => {
const list = P.filter((p) => p.cls === g); if (!list.length) return;
const og = document.createElement('optgroup'); og.label = g + ' riders';
list.forEach((p) => {
const o = new Option(p.name + ' · ' + shortTeam(p.team) + (p.mfr ? ' · ' + p.mfr : ''), p.name);
o.dataset.label = p.name + ' · ' + shortTeam(p.team);
const at = Object.keys(st.picks).find((x) => st.picks[x] === p.name && x !== k); if (at) { o.disabled = true; o.dataset.label += ' · picked (' + at.replace('-', ' rider ') + ')'; }
const mm = mfr(p.mfr); if (p.mfr) { o.dataset.tag = mm ? mm[0] : p.mfr; if (mm) { o.dataset.tagBg = mm[1]; o.dataset.tagFg = mm[2]; } }
og.append(o);
});
s.append(og);
});
s.value = cur ? cur.name : '';
s.addEventListener('change', () => {
const v = s.value;
if (v) Object.keys(st.picks).forEach((x) => { if (st.picks[x] === v && x !== k) { delete st.picks[x]; msg.textContent = v + ' moved to ' + c + ' rider ' + n + '.'; } });
if (v) st.picks[k] = v; else delete st.picks[k];
save(); dash.draw('tm-field');
});
card.append(top, s);
if (cur) { const t = el('span', 'tm-team'); if (m) t.append(window.SMX.badge(cur.mfr)); t.append(' ' + shortTeam(cur.team) + (cur.cls !== c ? ' · races ' + cur.cls : '')); card.append(t); }
line.append(card);
});
root.append(line);
});
});
document.getElementById('tm-fill').addEventListener('click', () => {
const P = pool(); if (!P.length) return;
const used = new Set(Object.values(st.picks)); let filled = 0;
SLOTS.forEach(([c, n]) => {
const k = keyOf(c, n); if (st.picks[k]) return;
const p = P.filter((x) => x.cls === c && !used.has(x.name)).sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name))[0];
if (p) { st.picks[k] = p.name; used.add(p.name); filled++; }
});
save(); msg.textContent = filled ? 'Filled ' + filled + (filled === 1 ? ' spot' : ' spots') + ' with the riders who scored the most points in 2026. Change any of them.' : 'Every spot is already picked.';
dash.draw('tm-field');
});
document.getElementById('tm-clear').addEventListener('click', () => { st.picks = {}; save(); msg.textContent = 'Cleared.'; dash.draw('tm-field'); });
document.getElementById('tm-save').addEventListener('click', () => {
const P = pool(), by = new Map(P.map((p) => [p.name, p]));
const n = SLOTS.filter(([c, i]) => st.picks[keyOf(c, i)]).length;
if (n < SLOTS.length) { msg.textContent = 'Pick all 6 riders first (' + n + ' of 6 so far). "Fill empty spots" can do the rest.'; return; }
const rows = [];
['450', '250'].forEach((cls) => {
rows.push({ head: cls + ' class' });
SLOTS.filter((s) => s[0] === cls).forEach(([c, i]) => { const p = by.get(st.picks[keyOf(c, i)]), m = mfr(p.mfr); rows.push({ no: i, name: p.name, sub: shortTeam(p.team) + (p.mfr ? ' · ' + p.mfr : ''), color: m ? m[1] : '#12804A' }); });
});
window.insTeamImage({ mark: document.querySelector('.smx-mark svg'), brand: ['SMX', 'Insider'], tag: 'SUPERMOTOCROSS  ·  PICK YOUR TEAM', kicker: 'MY 2027 TEAM', title: 'Dream team', rows, cta: 'Pick yours at smxinsider.au', handle: '@smxinsider.au', file: 'my-smx-dream-team.png', note: msg });
});
})();


/* ---------- 2027 ladder: every announced rider, A to Z, until the first points are scored ---------- */
(() => {
let cls = '450';
dash.draw('l27', (root) => {
root.replaceChildren();
const rows = teamRows().filter((r) => r.rider && r.cls === cls);
const sw = el('div', 'smx-league'); sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Class');
['450', '250'].forEach((c) => { const b = el('button', 'smx-pick', c); b.type = 'button'; b.setAttribute('aria-pressed', c === cls ? 'true' : 'false'); b.addEventListener('click', () => { cls = c; dash.draw('l27'); }); sw.append(b); });
const wrapSw = el('div', 'smx-switches'); wrapSw.append(sw); root.append(wrapSw);
root.append(el('p', 'lede', 'The 2027 season starts at Anaheim 1. Until the first points are scored, every announced 2027 rider is listed here in alphabetical order on 0 points. Last season’s final ladders are under More › 2026 season.'));
const box = el('section', 'smx-box');
box.append(el('h2', null, cls + ' riders'));
const div = (r) => (/250SX West/i.test(r.note || '') ? 'West' : /250SX East/i.test(r.note || '') ? 'East' : 'TBA');
box.append(el('p', 'sub', `${rows.length} announced riders, sorted by surname.` + (cls === '250' ? ' Division is their 250SX region, where it has been announced.' : '')));
if (!rows.length) { box.append(el('p', 'sub', MX.ok('teams') ? 'No riders announced yet.' : 'Loading the 2027 riders…')); root.append(box); return; }
const last = (n) => n.split(' ').slice(-1)[0];
const list = rows.slice().sort((a, b) => last(a.rider).localeCompare(last(b.rider)) || a.rider.localeCompare(b.rider));
const wrap = el('div', 'smx-wrap'); const t = el('table', 'smx-l27');
const hr = el('tr'); ['#', 'Rider', 'Team'].concat(cls === '250' ? ['Division'] : []).concat(['Pts']).forEach((h) => { hr.append(el('th', h === '#' || h === 'Pts' ? 'n' : null, h)); });
const th = el('thead'); th.append(hr); t.append(th);
const tb = el('tbody');
list.forEach((r) => {
const tr = el('tr');
const nm = el('td'); const w = el('span', 'l27-rider'); if (r.manufacturer && window.SMX.mfr[r.manufacturer]) w.append(window.SMX.badge(r.manufacturer)); w.append(window.SMX.nameBtn ? window.SMX.nameBtn(r.rider) : el('span', null, r.rider)); nm.append(w);
tr.append(el('td', 'n', '–'), nm, el('td', 'l27-team', shortTeam(r.team)));
if (cls === '250') { const d = div(r); tr.append(el('td', null, d === 'TBA' ? 'Not announced' : d)); }
tr.append(el('td', 'n', '0'));
tb.append(tr);
});
t.append(tb); wrap.append(t); box.append(wrap); root.append(box);
});
})();




/* ---------- Career path: a daily game — name the rider from the teams he's raced for ---------- */
(() => {
const q = document.getElementById('cp-q'), btn = document.getElementById('cp-go'), err = document.getElementById('cp-err');
if (!q || !btn) return;
const KEY = 'smxinsider-career', MAX = 6, START = Date.UTC(2026, 11, 31);
/* each stint: [team, first season, last season]. US race seasons, compiled from Wikipedia and team announcements */
const CAREERS = {
'Ken Roczen': [['Red Bull KTM', 2011, 2014], ['RCH Suzuki', 2015, 2016], ['Team Honda HRC', 2017, 2022], ['HEP / Progressive Suzuki', 2023, 2026]],
'Cooper Webb': [['Yamaha (Star Racing, then factory)', 2013, 2018], ['Red Bull KTM', 2019, 2023], ['Star Racing Yamaha', 2024, 2026]],
'Aaron Plessinger': [['Star Racing Yamaha', 2015, 2021], ['Red Bull KTM', 2022, 2026]],
'Chase Sexton': [['GEICO Honda / Team Honda HRC', 2017, 2023], ['Red Bull KTM', 2024, 2025], ['Monster Energy Kawasaki', 2026, 2026]],
'Justin Hill': [['Pro Circuit Kawasaki', 2013, 2014], ['Red Bull KTM', 2015, 2015], ['Troy Lee Designs KTM', 2016, 2016], ['Pro Circuit Kawasaki', 2017, 2017], ['JGR Suzuki', 2018, 2019], ['MotoConcepts Honda', 2020, 2020], ['Team Tedder', 2023, 2026]],
'Joey Savatgy': [['JDR / FMF KTM', 2013, 2013], ['Rockstar Energy Racing', 2014, 2014], ['Pro Circuit Kawasaki', 2015, 2018], ['Monster Energy Kawasaki', 2019, 2019], ['JGR Suzuki', 2020, 2020], ['Rocky Mountain ATV/MC KTM', 2021, 2022], ['Rick Ware Racing', 2023, 2023], ['Triumph / Fire Power Honda', 2024, 2024], ['Quad Lock Honda', 2025, 2026]],
'Dean Wilson': [['Pro Circuit Kawasaki', 2010, 2014], ['Red Bull KTM', 2015, 2016], ['Rockstar Energy Husqvarna', 2017, 2022], ['Fire Power Honda', 2023, 2024], ['Honda HRC (fill-in), then Quad Lock Honda', 2025, 2026]],
'RJ Hampshire': [['GEICO Honda', 2014, 2019], ['Rockstar Energy Husqvarna', 2020, 2026]],
'Malcolm Stewart': [['ARMA Suzuki', 2011, 2011], ['GEICO Honda', 2014, 2016], ['MotoConcepts Honda', 2017, 2019], ['Star Racing Yamaha', 2020, 2021], ['Rockstar Energy Husqvarna', 2022, 2026]],
'Jason Anderson': [['Rockstar Energy (Suzuki, then KTM)', 2011, 2014], ['Rockstar Energy Husqvarna', 2015, 2020], ['Monster Energy Kawasaki', 2021, 2025], ['Twisted Tea Suzuki', 2026, 2026]],
'Justin Barcia': [['Honda (GEICO, then factory)', 2009, 2014], ['JGR (Yamaha, then Suzuki)', 2015, 2017], ['Star Racing Yamaha', 2018, 2020], ['Troy Lee Designs GasGas', 2021, 2025], ['Troy Lee Designs Ducati', 2026, 2026]],
'Levi Kitchen': [['Star Racing Yamaha', 2021, 2023], ['Pro Circuit Kawasaki', 2024, 2026]],
'Jo Shimoda': [['GEICO Honda', 2019, 2020], ['Pro Circuit Kawasaki', 2021, 2023], ['Honda HRC', 2024, 2026]],
'Seth Hammaker': [['GEICO Honda', 2021, 2022], ['Pro Circuit Kawasaki', 2023, 2026]],
'Haiden Deegan': [['Star Racing Yamaha', 2022, 2026]],
'Justin Cooper': [['Star Racing Yamaha', 2017, 2026]]
};
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const gameNo = (day) => Math.round((Date.parse(day + 'T00:00:00Z') - START) / 86400000) + 1;
let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { st = {}; }
st.stats = st.stats || { played: 0, won: 0, streak: 0, best: 0 };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage blocked */ } };
const fresh = () => { const d = today(); if (st.day !== d) { st.day = d; st.guesses = []; st.done = ''; save(); } };
fresh();
const names = Object.keys(CAREERS);
const answer = () => { let h = 2166136261; const s = 'smx-career-' + st.day; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return names[h % names.length]; };
const all = () => Array.from(new Set(teamRows().filter((r) => r.rider && (r.cls === '450' || r.cls === '250')).map((r) => r.rider))).sort();
const yrs = (a, b) => b - a + 1;
const guess = () => {
if (st.done) return;
const v = q.value.trim(); const list = all(); const p = list.find((n) => n.toLowerCase() === v.toLowerCase());
if (!v) { err.textContent = 'Type a rider first.'; return; }
if (!p) { err.textContent = 'Pick a rider from the list: they need to be on a 2027 team.'; return; }
if (st.guesses.includes(p)) { err.textContent = 'You’ve already guessed ' + p + '.'; return; }
err.textContent = ''; st.guesses.push(p);
const a = answer();
if (p === a || st.guesses.length >= MAX) {
st.done = p === a ? 'won' : 'lost'; st.stats.played++;
if (st.done === 'won') { st.stats.won++; st.stats.streak = st.stats.last === gameNo(st.day) - 1 ? st.stats.streak + 1 : 1; st.stats.best = Math.max(st.stats.best, st.stats.streak); } else st.stats.streak = 0;
st.stats.last = gameNo(st.day);
}
save(); q.value = ''; dash.draw('cp-board'); dash.draw('home-game');
};
btn.addEventListener('click', guess);
q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); guess(); } });
q.addEventListener('input', () => { err.textContent = ''; });
dash.draw('cp-names', (dl) => { dl.replaceChildren(); all().forEach((n) => dl.append(new Option(n, n))); });
dash.draw('cp-board', (root) => {
fresh(); root.replaceChildren();
if (!teamRows().length) { root.append(el('p', 'sub', 'Loading the 2027 riders…')); return; }
const a = answer(), C = CAREERS[a], n = st.guesses.length, done = !!st.done;
q.disabled = btn.disabled = done; { const sec = root.closest('section'); if (sec) sec.classList.toggle('is-done', done); }
const t27 = teamRows().find((r) => r.rider === a);
const total = C.reduce((s, c) => s + yrs(c[1], c[2]), 0);
const head = el('div', 'gp-top');
const myst = el('div', 'gp-myst'); const face = el('div', 'gp-face', done ? a.split(' ').map((w) => w[0]).join('').slice(0, 2) : '?');
const txt = el('div', 'gp-myst-txt'); txt.append(el('b', null, done ? a : 'Whose career is this?'), el('span', null, `${C.length} team${C.length === 1 ? '' : 's'} · ${total} season${total === 1 ? '' : 's'} up to 2026`));
myst.append(face, txt);
const cnt = el('div', 'gp-count'); cnt.append(el('span', null, '#' + gameNo(st.day)), el('b', null, done ? (st.done === 'won' ? 'Got it in ' + n : 'Out of guesses') : 'Guess ' + Math.min(n + 1, MAX) + ' of ' + MAX));
head.append(myst, cnt); root.append(head);
const path = el('ol', 'cp-path');
C.forEach(([team, y1, y2], i) => {
const li = el('li', 'cp-stint');
li.append(el('span', 'cp-n', String(i + 1)));
const body = el('div', 'cp-body'); body.append(el('b', null, team));
const showYears = done || n >= 2;
body.append(el('span', 'cp-yrs', `${yrs(y1, y2)} season${yrs(y1, y2) === 1 ? '' : 's'}` + (showYears ? ` · ${y1 === y2 ? y1 : y1 + '–' + y2}` : '')));
li.append(body); path.append(li);
});
const next = el('li', 'cp-stint is-next'); next.append(el('span', 'cp-n', '27'));
const nb = el('div', 'cp-body'); nb.append(el('b', null, done || n >= 4 ? (t27 ? shortTeam(t27.team) : '—') : '2027 team hidden'), el('span', 'cp-yrs', done || n >= 4 ? 'His 2027 ride' : 'Shown after guess 4'));
next.append(nb); path.append(next);
root.append(path);
const clues = el('div', 'cp-clues');
const clue = (on, lab, val) => { const c = el('div', 'cp-clue' + (on ? ' is-on' : '')); c.append(el('span', null, lab), el('b', null, on ? val : 'Locked')); clues.append(c); };
clue(done || n >= 2, 'After guess 2', 'Years shown');
clue(done || n >= 3, 'After guess 3', t27 ? t27.cls + ' class in 2027' : '—');
clue(done || n >= 4, 'After guess 4', '2027 team shown');
clue(done || n >= 5, 'After guess 5', 'Starts with ' + a.split(' ').slice(-1)[0][0] + '…');
root.append(clues);
if (done) {
const res = el('div', 'gp-result ' + (st.done === 'won' ? 'is-won' : 'is-lost'));
res.append(el('b', null, st.done === 'won' ? `✓ ${a}, in ${n}` : `✗ It was ${a}`));
const sl = el('div', 'gp-stats'); [['Played', st.stats.played], ['Won', st.stats.won], ['Streak', st.stats.streak], ['Best', st.stats.best]].forEach(([l, v]) => { const d = el('div'); d.append(el('b', null, String(v)), el('span', null, l)); sl.append(d); }); res.append(sl, el('span', 'gp-next', 'Next one at midnight (Sydney).'));
const sh = el('button', 'pk-share', 'Share result'); sh.type = 'button'; const note = el('span', 'gp-copied'); note.setAttribute('aria-live', 'polite');
sh.addEventListener('click', () => {
const t = `SMXInsider.au Career path #${gameNo(st.day)} ${st.done === 'won' ? n : 'X'}/${MAX}\n` + st.guesses.map((g) => (g === a ? '🟩' : '⬛')).join('') + '\nsmxinsider.au';
if (navigator.share) navigator.share({ text: t }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => { note.textContent = 'Copied. Paste it anywhere.'; }, () => { note.textContent = 'Could not copy here.'; });
});
const sb = el('button', 'pk-share tm-ghost', 'Share to story'); sb.type = 'button';
sb.addEventListener('click', () => window.SMX.textStory(`SMXInsider.au Career path #${gameNo(st.day)} ${st.done === 'won' ? n : 'X'}/${MAX}\n` + st.guesses.map((g) => (g === a ? '🟩' : '⬛')).join('') + '⬜'.repeat(Math.max(0, MAX - n)), st.done === 'won' ? 'Got him from his career!' : 'Stumped me today', note));
const row = el('div', 'gp-share'); row.append(sh, sb, note); res.append(row); root.append(res);
}
if (n) { const g = el('div', 'cp-guesses'); g.append(el('span', null, 'Your guesses:')); st.guesses.forEach((x) => g.append(el('span', 'cp-g' + (x === a ? ' is-right' : ''), x))); root.append(g); }
});
})();

/* ---------- Home: last finishes for the riders you follow, one card per rider ---------- */
(() => {
const ser = { Supercross: 'SX', Motocross: 'MX', 'SMX Playoffs': 'SMX' };
const lastFor = (name) => {
const L = window.SMX.last5 || {}; const k = norm(name);
const key = Object.keys(L).find((x) => norm(x) === k); if (!key) return [];
return L[key].map((t) => { const [rd, c, kind, m, p] = t.split('|'); const R = (window.SMX.last2026 || []).find((x) => x.rd === +rd) || {};
const stadium = R.series === 'Motocross' ? '' : String(R.place || '').split(' · ')[0];
return { rd: +rd, d: R.date, ev: R.venue || ('Round ' + rd), track: stadium, s: ser[R.series] || '', c, k: kind, m: m ? m.split('-') : [], p: +p }; }).reverse();
};
const fmtDate = (d) => (d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '');
window.SMX.followResults = (root) => {
root.replaceChildren();
const f = window.SMX.followSets ? window.SMX.followSets() : { riders: [], teamRiders: [] };
const list = f.riders.map((n) => ({ n, tag: 'Your ' + window.SMX.riderClass(n) + ' rider' }))
.concat((f.teamRiders || []).filter((n) => !f.riders.some((x) => norm(x) === norm(n))).map((n) => ({ n, tag: shortTeam(f.team) })));
if (!list.length) return;
const grid = el('div', 'fr-grid');
const on = new Map(teamRows().filter((r) => r.rider).map((r) => [norm(r.rider), r]));
list.forEach(({ n, tag }) => {
const card = el('article', 'fr-card');
const t = on.get(norm(n)); const mfr = t ? t.manufacturer : window.SMX.riderMfr(n, window.SMX.profileOf(n));
const m = mfr && window.SMX.mfr[mfr]; if (m) card.style.setProperty('--fr-c', m[1]);
const head = el('div', 'fr-head'); const nm = el('div', 'fr-name'); if (m) nm.append(window.SMX.badge(mfr)); nm.append(window.SMX.nameBtn(n));
head.append(nm, el('span', 'fr-tag', tag)); card.append(head);
const rows = lastFor(n);
if (!rows.length) { card.append(el('p', 'fr-none', 'No 2026 race results to show.')); grid.append(card); return; }
const ul = el('ol', 'fr-list');
rows.forEach((r) => {
const li = el('li', 'fr-row');
const ev = el('div', 'fr-ev');
const top = el('div', 'fr-top'); top.append(el('span', 'smx-l5-tag is-' + r.s.toLowerCase(), r.s + ' · Rd ' + r.rd), el('span', 'fr-date', fmtDate(r.d) + ' · ' + r.c));
ev.append(top, el('b', 'fr-track', r.ev));
if (r.track) ev.append(el('span', 'fr-stad', r.track));
const chips = el('div', 'fr-chips');
const chip = (lab, v) => chips.append(el('span', 'fr-chip' + (v === '1' ? ' is-win' : (+v > 0 && +v <= 3 ? ' is-pod' : '')) + (v === 'DNS' ? ' is-out' : ''), lab + ' ' + (v === 'DNS' ? 'DNS' : ord(+v))));
if (r.k === 'm') r.m.forEach((v, i) => chip('M' + (i + 1), v));
else if (r.k === 't') r.m.forEach((v, i) => chip('R' + (i + 1), v));
else if (r.k === 'l') chips.append(el('span', 'fr-chip is-out', 'LCQ ' + ord(+r.m[0])));
if (chips.childNodes.length) ev.append(chips);
const pos = el('div', 'fr-pos' + (r.p === 1 ? ' is-win' : r.p <= 3 ? ' is-pod' : ''));
pos.append(el('b', null, r.k === 'l' ? '—' : ord(r.p)), el('span', null, r.k === 'l' ? 'DNQ' : 'Overall'));
li.append(ev, pos); ul.append(li);
});
card.append(ul); grid.append(card);
});
root.append(grid);
};
dash.draw('home-follow-results');
})();

/* ---------- Home: today's game card and the Play and explore tools ---------- */
(() => {
const go = (k) => { const nav = document.getElementById('nav-' + k); if (nav) { nav.click(); window.scrollTo({ top: 0 }); } };
dash.draw('home-game', (box) => {
box.replaceChildren();
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const grid = el('div', 'hm-games');
[{ key: 'smxinsider-guess', start: Date.UTC(2026, 11, 29), max: 8, title: 'Guess the rider', go: 'guess', blurb: 'A new mystery rider every day. 8 guesses, with a clue after guess 5.' },
{ key: 'smxinsider-career', start: Date.UTC(2026, 11, 31), max: 6, title: 'Career path', go: 'career', blurb: 'Name the rider from the teams he’s raced for and how long he was there. 6 guesses.' },
{ key: 'smxinsider-hilo', start: Date.UTC(2026, 11, 31), max: 10, title: 'Higher or lower', go: 'hilo', ico: '⇅', blurb: 'Ten match-ups: who had more 2026 podiums, top 10s or wins?' },
{ key: 'smxinsider-track', start: Date.UTC(2026, 11, 31), max: 5, title: 'Name the track', go: 'track', ico: '⌁', blurb: 'One Supercross track map a day. Name the round in 5 guesses.' }].forEach((g) => {
let st = {}; try { st = JSON.parse(localStorage.getItem(g.key) || '{}') || {}; } catch (e) { st = {}; }
const no = Math.round((Date.parse(day + 'T00:00:00Z') - g.start) / 86400000) + 1;
const today = st.day === day; const n = today ? (st.guesses || st.picks || []).length : 0; let done = today ? st.done : ''; let hiloTxt = '';
if (g.go === 'hilo' && done && window.SMX.hiloState) { const hs = window.SMX.hiloState(); hiloTxt = `${hs.score}/10 right`; done = hs.score >= 7 ? 'won' : 'lost'; }
const stats = st.stats || {};
const card = el('div', 'hm-game2');
card.append(el('div', 'hm-g-ico' + (done === 'won' ? ' is-won' : ''), done === 'won' ? '✓' : g.ico || (g.go === 'career' ? '⇢' : '?')));
const txt = el('div', 'hm-g-txt');
txt.append(el('span', 'hm-g-k', 'Daily game · #' + no), el('b', 'hm-g-t', g.title));
txt.append(el('span', 'hm-g-s' + (n || done ? ' is-status' : ''), hiloTxt ? (done === 'won' ? '✓ ' : '✗ ') + hiloTxt : done === 'won' ? `✓ Solved in ${n}` : done ? '✗ Not today' : n ? (g.go === 'hilo' ? `${n} of ${g.max} answered` : `${g.max - n} of ${g.max} guesses left`) : g.blurb));
if (done) card.classList.add('is-done');
const dots = el('div', 'hm-g-dots'); dots.setAttribute('aria-label', `${n} of ${g.max} guesses used`);
for (let i = 0; i < g.max; i++) dots.append(el('i', i < n ? (done === 'won' && i === n - 1 ? 'is-win' : 'is-used') : null));
txt.append(dots);
const side = el('div', 'hm-g-side');
if (stats.played) { const s2 = el('div', 'hm-g-stats'); [['Played', stats.played], ['Won', stats.won || 0], ['Streak', stats.streak || 0]].forEach(([l, v]) => { const d = el('div'); d.append(el('b', null, String(v)), el('span', null, l)); s2.append(d); }); side.append(s2); }
const b = el('button', 'pk-share hm-g-btn', done ? 'Result' : n ? 'Continue' : 'Play'); b.type = 'button';
b.addEventListener('click', () => go(g.go)); side.append(b);
card.append(txt, side); grid.append(card);
});
box.append(grid);
});
dash.draw('home-tools', (grid) => {
grid.replaceChildren();
document.querySelectorAll('#play .smx-mlink, #more .smx-mlink').forEach((m) => {
const k = m.dataset.go; if (!['pickteam', 'pick', 'compare', 'tcompare', 'calc', 'picks'].includes(k)) return;
const b = m.cloneNode(true); b.classList.add('hm-tool'); if (k === 'calc') { const t = b.querySelector('.ml-txt b'); if (t) t.textContent = 'Title calculator'; }
b.addEventListener('click', () => go(k));
grid.append(b);
});
});
})();

})();

/* Share to story: a 1080×1920 picture of a finished daily game. Coloured squares and arrows only, so it never gives away the answer. */
window.insStory = function (o) {
  var W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var x = cv.getContext('2d'), F = getComputedStyle(document.body).fontFamily || 'sans-serif';
  function rr(px, py, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(px, py, w, h, r); else x.rect(px, py, w, h); }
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
    x.font = '800 30px ' + F; var tw = x.measureText(o.title).width;
    x.fillStyle = '#F5B800'; rr(88, 330, tw + 44, 58, 29); x.fill();
    x.fillStyle = '#0A1A2F'; x.fillText(o.title, 110, 370);
    x.fillStyle = '#A9B8CC'; x.font = '700 32px ' + F; x.fillText(o.sub, 88 + tw + 70, 370);
    x.fillStyle = o.won ? '#F5B800' : '#F4F6F8'; x.font = 'italic 900 170px ' + F; x.fillText((o.won ? o.n : 'X') + '/' + o.max, 80, 560);
    x.fillStyle = '#F4F6F8'; x.font = 'italic 900 56px ' + F;
    x.fillText(o.won ? (o.n <= 2 ? 'Genius!' : o.n <= 4 ? 'Got him!' : o.n <= 6 ? 'Nice work!' : 'Phew, just!') : 'Stumped me today', 88, 640);
    var cols = o.cols.length, gap = 12, sz = Math.min(92, Math.floor((W - 176 - (cols - 1) * gap) / cols)), gw = cols * sz + (cols - 1) * gap, gx = (W - gw) / 2, gy = 724;
    x.font = '800 16px ' + F; x.fillStyle = '#A9B8CC'; x.textAlign = 'center';
    o.cols.forEach(function (h, i) { x.fillText(h.toUpperCase(), gx + i * (sz + gap) + sz / 2, gy - 18); });
    for (var r = 0; r < o.max; r++) for (var c = 0; c < cols; c++) {
      var cell = o.rows[r] && o.rows[r][c], v = cell ? cell[0] : '', px = gx + c * (sz + gap), py = gy + r * (sz + gap);
      rr(px, py, sz, sz, 16);
      if (v) { x.fillStyle = v === 'g' ? '#12804A' : v === 'y' ? '#F5B800' : '#1B3355'; x.fill(); if (v === 'n') { x.strokeStyle = '#2C4A75'; x.lineWidth = 2; x.stroke(); } }
      else { x.strokeStyle = 'rgba(169,184,204,.22)'; x.lineWidth = 2; x.setLineDash([8, 8]); x.stroke(); x.setLineDash([]); }
      if (v && cell[1]) { x.fillStyle = v === 'y' ? '#3A2A00' : '#FFFFFF'; x.font = '900 ' + Math.round(sz * .46) + 'px ' + F; x.fillText(cell[1], px + sz / 2, py + sz / 2 + sz * .16); }
      if (v === 'g') { var k = sz / 92; x.strokeStyle = '#FFFFFF'; x.lineWidth = 9 * k; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(px + 28 * k, py + 48 * k); x.lineTo(px + 41 * k, py + 61 * k); x.lineTo(px + 66 * k, py + 35 * k); x.stroke(); }
    }
    x.textAlign = 'left';
    var by = gy + o.max * (sz + gap) + 24;
    o.stats.forEach(function (s, i) {
      var bx = 88 + i * 232; x.fillStyle = '#10243F'; x.strokeStyle = '#24406A'; x.lineWidth = 2; rr(bx, by, 212, 104, 20); x.fill(); x.stroke();
      x.fillStyle = '#F5B800'; x.font = 'italic 900 54px ' + F; x.fillText(String(s[1]), bx + 24, by + 58); x.fillStyle = '#A9B8CC'; x.font = '800 20px ' + F; x.fillText(s[0], bx + 24, by + 88);
    });
    if (!o.stats.length) by -= 128;
    x.strokeStyle = '#24406A'; x.lineWidth = 2; x.beginPath(); x.moveTo(88, by + 136); x.lineTo(W - 88, by + 136); x.stroke();
    x.fillStyle = '#F4F6F8'; x.font = '800 36px ' + F; x.fillText(o.cta, 88, by + 196);
    x.fillStyle = '#F5B800'; x.font = '800 30px ' + F; x.fillText(o.handle, 88, by + 242);
    cv.toBlob(function (b) {
      if (!b) { o.note.textContent = 'Could not make the image here.'; return; }
      var file = new File([b], o.file, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () {}); return; }
      var plain = function () {
        var ln = document.createElement('a'); ln.href = URL.createObjectURL(b); ln.download = o.file; document.body.append(ln); ln.click(); ln.remove();
        setTimeout(function () { URL.revokeObjectURL(ln.href); }, 4000);
        o.note.textContent = 'Saved ' + o.file + '. Add it to your story from your photos.';
      };
      if (typeof claude !== 'undefined' && claude.use) claude.use('downloads').then(function (dl) {
        if (!dl) { plain(); return; }
        return dl.save({ filename: o.file, data: b }).then(function () { o.note.textContent = 'Saved ' + o.file + '. Add it to your story from your photos.'; }, function (e) { o.note.textContent = e && e.code === 'declined' ? 'Not saved.' : 'Could not save here.'; });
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

/* Pick your team: a 1080×1350 picture of a picked team, to save or share */
window.insTeamImage = function (o) {
  var W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var x = cv.getContext('2d'), F = getComputedStyle(document.body).fontFamily || 'sans-serif';
  function rr(px, py, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(px, py, w, h, r); else x.rect(px, py, w, h); }
  function ink(hex) { var m = /^#([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return '#FFFFFF'; var n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 > 0.6 ? '#0A1A2F' : '#FFFFFF'; }
  function paint(logo) {
    x.fillStyle = '#0A1A2F'; x.fillRect(0, 0, W, H);
    var g = x.createRadialGradient(W, 130, 0, W, 130, 780); g.addColorStop(0, 'rgba(18,128,74,.31)'); g.addColorStop(1, 'rgba(18,128,74,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    g = x.createLinearGradient(0, 1000, 0, 1240); g.addColorStop(0, 'rgba(12,54,54,0)'); g.addColorStop(1, '#0C3636'); x.fillStyle = g; x.fillRect(0, 1000, W, H - 1000);
    [['#F5B800', 783, 385], ['#12804A', 839, 302], ['#F5B800', 895, 219]].forEach(function (s) { x.fillStyle = s[0]; x.globalAlpha = .92; x.beginPath(); x.moveTo(s[1], 0); x.lineTo(s[1] + 37, 0); x.lineTo(W, s[2]); x.lineTo(W, s[2] + 55); x.closePath(); x.fill(); });
    x.globalAlpha = 1;
    if (logo) x.drawImage(logo, 88, 53, 106, 125);
    x.font = '800 58px ' + F; x.fillStyle = '#F4F6F8'; x.fillText(o.brand[0], 224, 125); var w = x.measureText(o.brand[0]).width;
    x.fillStyle = '#F5B800'; x.fillText(o.brand[1], 224 + w, 125); w += x.measureText(o.brand[1]).width;
    x.fillStyle = '#12804A'; rr(224 + w + 14, 89, 64, 44, 10); x.fill(); x.fillStyle = '#FFFFFF'; x.font = '800 30px ' + F; x.fillText('.au', 224 + w + 26, 121);
    x.fillStyle = '#DCE4EE'; x.font = '600 24px ' + F; x.fillText(o.tag, 226, 163);
    x.fillStyle = '#F5B800'; x.font = '800 30px ' + F; x.fillText(o.kicker, 88, 262);
    x.fillStyle = '#F4F6F8'; x.font = 'italic 900 76px ' + F; x.fillText(String(o.title).toUpperCase(), 84, 338);
    var y = 392, heads = o.rows.filter(function (r) { return r.head; }).length, rh = Math.min(110, Math.floor((808 - heads * 46) / Math.max(1, o.rows.length - heads)));
    o.rows.forEach(function (r) {
      if (r.head) { x.fillStyle = '#F5B800'; x.font = '800 24px ' + F; x.fillText(r.head.toUpperCase(), 88, y + 30); y += 46; return; }
      x.fillStyle = r.color || '#12804A'; x.beginPath(); x.arc(114, y + rh / 2 - 4, 26, 0, Math.PI * 2); x.fill();
      x.fillStyle = ink(r.color || '#12804A'); x.font = '800 24px ' + F; x.textAlign = 'center'; x.fillText(String(r.no), 114, y + rh / 2 + 4); x.textAlign = 'left';
      x.fillStyle = '#F4F6F8'; x.font = '800 32px ' + F; x.fillText(r.name, 160, y + rh / 2 - 6);
      x.fillStyle = '#A9B8CC'; x.font = '600 21px ' + F; x.fillText(r.sub, 160, y + rh / 2 + 22);
      y += rh;
    });
    x.strokeStyle = '#24406A'; x.lineWidth = 2; x.beginPath(); x.moveTo(88, 1250); x.lineTo(992, 1250); x.stroke();
    x.fillStyle = '#A9B8CC'; x.font = '600 28px ' + F; x.fillText(o.cta, 88, 1300);
    x.fillStyle = '#F5B800'; x.font = '800 28px ' + F; x.textAlign = 'right'; x.fillText(o.handle, 992, 1300); x.textAlign = 'left';
    cv.toBlob(function (b) {
      if (!b) { o.note.textContent = 'Could not make the image here.'; return; }
      var file = new File([b], o.file, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () {}); return; }
      var plain = function () {
        var ln = document.createElement('a'); ln.href = URL.createObjectURL(b); ln.download = o.file; document.body.append(ln); ln.click(); ln.remove();
        setTimeout(function () { URL.revokeObjectURL(ln.href); }, 4000);
        o.note.textContent = 'Saved ' + o.file + '.';
      };
      if (typeof claude !== 'undefined' && claude.use) claude.use('downloads').then(function (dl) {
        if (!dl) { plain(); return; }
        return dl.save({ filename: o.file, data: b }).then(function () { o.note.textContent = 'Saved ' + o.file + '.'; }, function (e) { o.note.textContent = e && e.code === 'declined' ? 'Not saved.' : 'Could not save here.'; });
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

/* Logo and site name take you to the Home page */
(function () {
  var goHome = function () { var n = document.getElementById('nav-home'); if (n) n.click(); window.scrollTo({ top: 0 }); };
  var mark = document.querySelector('#top .smx-mark'), h1 = document.querySelector('#top .smx-brand h1');
  if (mark) { mark.classList.add('smx-homelink'); mark.addEventListener('click', goHome); }
  if (h1) {
    h1.classList.add('smx-homelink'); h1.setAttribute('role', 'link'); h1.tabIndex = 0; h1.setAttribute('aria-label', 'SMXInsider.au, go to the Home page');
    h1.addEventListener('click', goHome);
    h1.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goHome(); } });
  }
})();

/* Stripe down the left edge in thirds: your team, your 450 rider and your 250 rider (bike colours) */
(function () {
  var root = document.documentElement;
  var colOf = function (mfr) { var m = mfr && window.SMX.mfr && window.SMX.mfr[mfr]; return m ? m[1] : null; };
  var paint = function () {
    var rows = []; try { var d = dash.data('teams'); rows = d.status === 'ok' ? d.data : []; } catch (e) { rows = []; }
    var norm = window.SMX.normName || function (s) { return String(s || '').toLowerCase(); };
    var team = window.SMX.myTeam;
    var tRow = team ? rows.find(function (r) { return r.team === team; }) : null;
    var my = (window.SMX.myRiders) || {};
    var rc = function (n) {
      if (!n) return null;
      var r = rows.find(function (x) { return x.rider && norm(x.rider) === norm(n); });
      var mf = r ? r.manufacturer : (window.SMX.riderMfr ? window.SMX.riderMfr(n, window.SMX.profileOf && window.SMX.profileOf(n)) : null);
      return colOf(mf);
    };
    root.style.setProperty('--fl-team', colOf(tRow && tRow.manufacturer) || '#12804A');
    root.style.setProperty('--fl-450', rc(my['450']) || '#F5B800');
    root.style.setProperty('--fl-250', rc(my['250']) || '#5B6B7E');
  };
  paint();
  var grid = document.querySelector('.smx-follow-grid');
  if (grid && window.MutationObserver) new MutationObserver(paint).observe(grid, { childList: true, subtree: true });
  window.SMX.paintStripe = paint;
})();

/* Instagram posts gallery for the Insider.au sites.
   insIG(el, { posts, url, handle }) draws every saved post, newest first,
   with its slides, the date it was made, its caption and a copy button. */
(function () {
  if (window.insIG) return;
  var CSS = '\
.igp{display:flex;flex-direction:column;gap:14px}\
.igp-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px}\
.igp-head p{margin:0;color:#A9B8CC;font-size:13.5px;line-height:1.45}\
.igp-head a{color:#F5B800;font-weight:700;text-decoration:none}\
.igp-filt{display:flex;flex-wrap:wrap;gap:6px}\
.igp-filt button{font:inherit;font-size:12.5px;font-weight:700;padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.16);background:transparent;color:#DCE4EE;cursor:pointer}\
.igp-filt button[aria-pressed="true"]{background:#F5B800;border-color:#F5B800;color:#0A1A2F}\
.igp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}\
.igp-card{display:flex;flex-direction:column;border-radius:14px;overflow:hidden;background:#0F2238;border:1px solid rgba(255,255,255,.09)}\
.igp-media{position:relative;aspect-ratio:4/5;background:#061222;overflow:hidden}\
.igp-track{display:flex;width:100%;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}\
.igp-track::-webkit-scrollbar{display:none}\
.igp-track img,.igp-media video{flex:0 0 100%;width:100%;height:100%;object-fit:contain;scroll-snap-align:start;display:block;background:#061222}\
.igp-nav{position:absolute;top:50%;transform:translateY(-50%);width:32px;height:32px;border-radius:50%;border:0;background:rgba(10,26,47,.78);color:#fff;font-size:18px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center}\
.igp-nav[disabled]{opacity:0;pointer-events:none}\
.igp-prev{left:8px}.igp-next{right:8px}\
.igp-count{position:absolute;top:8px;right:8px;padding:3px 8px;border-radius:999px;background:rgba(10,26,47,.8);color:#fff;font-size:11.5px;font-weight:700;font-variant-numeric:tabular-nums}\
.igp-dots{position:absolute;left:0;right:0;bottom:8px;display:flex;justify-content:center;gap:5px;pointer-events:none}\
.igp-dots i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.45)}\
.igp-dots i.on{background:#F5B800}\
.igp-body{display:flex;flex-direction:column;gap:7px;padding:12px 14px 14px;flex:1}\
.igp-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:#A9B8CC}\
.igp-tag{padding:2px 8px;border-radius:6px;background:rgba(245,184,0,.14);color:#F5B800;font-weight:800;font-size:11px;letter-spacing:.04em;text-transform:uppercase}\
.igp-date{font-weight:600;font-variant-numeric:tabular-nums}\
.igp-title{margin:0;font-size:16px;font-weight:800;line-height:1.25;color:#F4F6F8}\
.igp-cap{margin:0;font-size:13.5px;line-height:1.5;color:#DCE4EE;white-space:pre-line;overflow-wrap:anywhere}\
.igp-cap.clamp{display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}\
.igp-cap .ht{color:#F5B800}\
.igp-acts{display:flex;gap:8px;margin-top:auto;padding-top:4px}\
.igp-acts button{font:inherit;font-size:12.5px;font-weight:700;padding:7px 12px;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:transparent;color:#F4F6F8;cursor:pointer}\
.igp-acts .igp-copy{background:#F5B800;border-color:#F5B800;color:#0A1A2F}\
.igp-more{align-self:center;font:inherit;font-size:13.5px;font-weight:700;padding:10px 18px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:#0F2238;color:#F4F6F8;cursor:pointer}\
@media(max-width:600px){.igp-grid{grid-template-columns:1fr}}';

  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var KIND = { post: 'Post', carousel: 'Carousel', story: 'Story', reel: 'Reel' };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtDate(at) {
    var p = at.split(/[- :]/).map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return DAYS[d.getUTCDay()] + ' ' + p[2] + ' ' + MONTHS[p[1] - 1] + ' ' + p[0];
  }
  function capHTML(c) {
    return esc(c).replace(/(^|\s)(#[A-Za-z0-9_]+)/g, '$1<span class="ht">$2</span>');
  }
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea');
      ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); }
      ta.remove();
    });
  }

  function card(p, url) {
    var el = document.createElement('article');
    el.className = 'igp-card';
    var n = p.slides ? p.slides.length : 1;
    var tag = KIND[p.kind] + (p.kind === 'carousel' ? ' · ' + n : '');
    var media;
    if (p.video) {
      media = '<video controls playsinline preload="none" poster="' + esc(url(p.poster)) + '" src="' + esc(url(p.video)) + '" aria-label="' + esc(p.title) + '"></video>';
    } else {
      media = '<div class="igp-track">' + p.slides.map(function (s, i) {
        return '<img loading="lazy" decoding="async" src="' + esc(url(s)) + '" alt="' + esc(p.title + (n > 1 ? ', slide ' + (i + 1) + ' of ' + n : '')) + '">';
      }).join('') + '</div>';
      if (n > 1) {
        media += '<button type="button" class="igp-nav igp-prev" aria-label="Previous slide" disabled>‹</button>' +
          '<button type="button" class="igp-nav igp-next" aria-label="Next slide">›</button>' +
          '<span class="igp-count">1/' + n + '</span>' +
          '<span class="igp-dots" aria-hidden="true">' + p.slides.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</span>';
      }
    }
    el.innerHTML = '<div class="igp-media">' + media + '</div>' +
      '<div class="igp-body">' +
      '<div class="igp-meta"><span class="igp-tag">' + tag + '</span><span class="igp-date">Made ' + fmtDate(p.at) + '</span></div>' +
      '<h4 class="igp-title">' + esc(p.title) + '</h4>' +
      '<p class="igp-cap clamp">' + capHTML(p.caption) + '</p>' +
      '<div class="igp-acts"><button type="button" class="igp-copy">Copy caption</button><button type="button" class="igp-full" hidden>Show all</button></div>' +
      '</div>';

    var track = el.querySelector('.igp-track');
    if (track && n > 1) {
      var prev = el.querySelector('.igp-prev'), next = el.querySelector('.igp-next');
      var count = el.querySelector('.igp-count'), dots = el.querySelectorAll('.igp-dots i');
      var cur = 0;
      var go = function (i) { track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' }); };
      prev.addEventListener('click', function () { go(Math.max(0, cur - 1)); });
      next.addEventListener('click', function () { go(Math.min(n - 1, cur + 1)); });
      track.addEventListener('scroll', function () {
        var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
        if (i === cur) return;
        cur = i;
        count.textContent = (i + 1) + '/' + n;
        prev.disabled = i === 0; next.disabled = i === n - 1;
        for (var k = 0; k < dots.length; k++) dots[k].className = k === i ? 'on' : '';
      }, { passive: true });
    }
    var cap = el.querySelector('.igp-cap'), full = el.querySelector('.igp-full');
    // long captions start folded to four lines, with a button to open them
    if (p.caption.length > 150 || p.caption.split('\n').length > 4) full.hidden = false;
    else cap.classList.remove('clamp');
    full.addEventListener('click', function () {
      var open = cap.classList.toggle('clamp');
      full.textContent = open ? 'Show all' : 'Show less';
    });
    var cp = el.querySelector('.igp-copy');
    cp.addEventListener('click', function () {
      copyText(p.caption).then(function () { cp.textContent = 'Copied ✓'; }, function () { cp.textContent = 'Copy failed'; });
      setTimeout(function () { cp.textContent = 'Copy caption'; }, 1800);
    });
    return el;
  }

  window.insIG = function (el, opt) {
    if (!el || el.dataset.igpReady) return;
    el.dataset.igpReady = '1';
    if (!document.getElementById('igp-css')) {
      var st = document.createElement('style'); st.id = 'igp-css'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    var posts = opt.posts.slice(), url = opt.url, STEP = 9, shown = 0, filter = 'all';
    var kinds = ['all'].concat(['post', 'carousel', 'story', 'reel'].filter(function (k) {
      return posts.some(function (p) { return p.kind === k; });
    }));
    el.classList.add('igp');
    el.innerHTML = '<div class="igp-head"><p>Every post made for <a href="https://www.instagram.com/' + esc(opt.handle) + '/" target="_blank" rel="noopener">@' + esc(opt.handle) + '</a>, newest first, with the date it was made and its caption.</p>' +
      '<div class="igp-filt" role="group" aria-label="Show">' + kinds.map(function (k) {
        return '<button type="button" data-k="' + k + '" aria-pressed="' + (k === 'all') + '">' + (k === 'all' ? 'All ' + posts.length : KIND[k] + 's') + '</button>';
      }).join('') + '</div></div>' +
      '<div class="igp-grid"></div><button type="button" class="igp-more" hidden>Show more posts</button>';
    var grid = el.querySelector('.igp-grid'), more = el.querySelector('.igp-more');
    var list = function () { return posts.filter(function (p) { return filter === 'all' || p.kind === filter; }); };
    var draw = function () {
      var l = list(), upto = Math.min(l.length, shown + STEP);
      for (var i = shown; i < upto; i++) grid.appendChild(card(l[i], url));
      shown = upto;
      more.hidden = shown >= l.length;
      more.textContent = 'Show more posts (' + (l.length - shown) + ' more)';
    };
    more.addEventListener('click', draw);
    el.querySelector('.igp-filt').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-k]');
      if (!b) return;
      filter = b.dataset.k;
      el.querySelectorAll('.igp-filt button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      grid.innerHTML = ''; shown = 0; draw();
    });
    draw();
  };
})();

/* the Instagram posts section at the bottom of the More page */
(function () {
  var D = {"handle":"smxinsider.au","posts":[{"id":"ages-450","title":"2027 450 class: ages and seasons","kind":"carousel","at":"2026-12-29 16:56","slides":["ages-450-1.jpg","ages-450-2.jpg","ages-450-3.jpg"],"tall":false,"caption":"Age vs mileage. Justin Barcia is 34 and Lucas Coenen 20, and they line up on the same gate at Anaheim 1. Barcia starts his 15th 450 season, the most in the field.\n\nExperience or youth in 2027?\n\n#Supercross #SMX #Anaheim1 #Motocross #SMXInsider"},{"id":"davies-season","title":"Cole Davies: 2026 season","kind":"carousel","at":"2026-12-27 18:35","slides":["davies-season-1.jpg","davies-season-2.jpg","davies-season-3.jpg","davies-season-4.jpg"],"tall":false,"caption":"Cole Davies, every race of 2026 🏆 250SX East champion and 250 Motocross champion, with 11 wins and 17 podiums from 24 races.\n\nSwipe for every finish 👉\n\n#Supercross #SMX #ColeDavies #Motocross #SMXInsider"},{"id":"davies-last5","title":"Cole Davies: last 5 races","kind":"post","at":"2026-12-27 18:32","slides":["davies-last5-1.jpg"],"tall":false,"caption":"How Cole Davies finished 2026: four moto wins from his last 10, ending with a 1-1 at the SMX Final in Ridgedale.\n\n#Supercross #SMX #ColeDavies #Motocross #SMXInsider"},{"id":"hunter","title":"Hunter Lawrence: 2026 by the numbers","kind":"carousel","at":"2026-12-23 15:26","slides":["hunter-1.jpg","hunter-2.jpg","hunter-3.jpg","hunter-4.jpg"],"tall":false,"caption":"11 wins. 23 podiums. 0 SMX titles. Hunter Lawrence was on the 450 podium in 23 of 31 rounds in 2026, and won more rounds than Ken Roczen and Eli Tomac combined.\n\nIs 2027 finally his year?\n\n#Supercross #SMX #HunterLawrence #Motocross #SMXInsider"},{"id":"lineups-2027","title":"2027 line-ups confirmed","kind":"carousel","at":"2026-12-22 15:10","slides":["lineups-2027-1.jpg","lineups-2027-2.jpg","lineups-2027-3.jpg","lineups-2027-4.jpg","lineups-2027-5.jpg","lineups-2027-6.jpg","lineups-2027-7.jpg","lineups-2027-8.jpg"],"tall":false,"caption":"Confirmed ✅ Six teams named their 2027 line-ups this week: Star Yamaha, Suzuki / PMG, Triumph, Kawasaki, Honda HRC and Ducati.\n\nSwipe for every rider 👉 Which team looks strongest?\n\n#Supercross #SMX #Motocross #SMX2027 #SMXInsider"},{"id":"cooper","title":"Justin Cooper: every finish","kind":"carousel","at":"2026-12-21 15:50","slides":["cooper-1.jpg","cooper-2.jpg","cooper-3.jpg","cooper-4.jpg"],"tall":false,"caption":"Justin Cooper, every finish since his 2017 pro debut. The 2021 250SX West title, eight AMA wins and a Motocross of Nations win with Team USA.\n\nIs 2027 the year he wins in the 450 class?\n\n#Supercross #SMX #JustinCooper #Motocross #SMXInsider"},{"id":"deegan","title":"Haiden Deegan: every finish","kind":"carousel","at":"2026-12-20 13:20","slides":["deegan-1.jpg","deegan-2.jpg","deegan-3.jpg","deegan-4.jpg"],"tall":false,"caption":"Haiden Deegan, every finish since 2022 🏁 Six titles and 28 AMA wins, and in 2027 he starts his first 450 Supercross season.\n\nSwipe for every Supercross, Motocross and SMX finish 👉\n\n#Supercross #SMX #HaidenDeegan #Motocross #SMXInsider"}],"blobs":{"ages-450-1.jpg":"c30f02afbafd54448eaca4a50c0b4590","ages-450-2.jpg":"5400c47358e3cfd003e2121d071e8d1a","ages-450-3.jpg":"4059029f47e8bc1cd5857d125e504dd4","cooper-1.jpg":"7cd6a90990d4474ce2f5dd7902d5a3c2","cooper-2.jpg":"dd2f63785bb9720133c089e7672b4c06","cooper-3.jpg":"ad61b4cae57e94b252bcf14da54ebe8e","cooper-4.jpg":"2b148f6ffcc4e9ddffa3047e3ca0c651","davies-last5-1.jpg":"27f02f960d3ca0640ee84f40fc1d2eb9","davies-season-1.jpg":"92240696751e7aa7f83e0df8ced371ff","davies-season-2.jpg":"1c09f3d118d76e0ed338cf088eeaed13","davies-season-3.jpg":"f7690b771a4dabf1a54fa597db34b31b","davies-season-4.jpg":"8fcd5cbee59bb7449be9d62e0721599e","deegan-1.jpg":"ab73c4426a2507360982c17b8af3ee64","deegan-2.jpg":"fa69d8e7d47d10ece6681ad8b028172a","deegan-3.jpg":"360453cb377426ba5115d539cf0de0c1","deegan-4.jpg":"c27cd7be51bea2b524a94824c6f827bf","hunter-1.jpg":"851216b66ef0173a851fff84ba6044ee","hunter-2.jpg":"c757de5e972763cb0a51887c900d0067","hunter-3.jpg":"7442efaa4c2422af8d58e8cffa60c270","hunter-4.jpg":"b6666a6ff43dacf9c58fc8b2aace86ba","lineups-2027-1.jpg":"875142859b45d9791ba196beb262dab1","lineups-2027-2.jpg":"d3844bfbb2d05f999dfdf11b0bd453ca","lineups-2027-3.jpg":"4a64f8d908c65ac6153f7d1216a79f35","lineups-2027-4.jpg":"4f7e2bd1212532010fbe0f048c097c7b","lineups-2027-5.jpg":"1a9488c41303235d1426a35ecb397838","lineups-2027-6.jpg":"c952fcb5b5835db4b5af2cdfa150f660","lineups-2027-7.jpg":"522fbf1b9fbbf4d4d47d1830cd9f4faf","lineups-2027-8.jpg":"4af40f7e0b11a1e170e97fd1d94b0fb7"}};
  var art = !/(^|\.)\w*insider\.au$/i.test(location.hostname) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var url = function (n) { return art && D.blobs && D.blobs[n] ? '/_blob/' + D.blobs[n] : "/ig/" + n; };
  var start = function () {
    var menu = document.querySelector("#more-menu");
    if (!menu || document.getElementById('igp-feed')) return;
    var h = document.createElement('h3');
    h.className = "smx-mhead"; h.id = 'igp-head'; h.textContent = 'Instagram posts';
    var box = document.createElement('div'); box.id = 'igp-feed';
    menu.appendChild(h); menu.appendChild(box);
    window.insIG(box, { posts: D.posts, url: url, handle: D.handle });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

})();
