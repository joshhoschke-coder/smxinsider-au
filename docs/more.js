(function () {
/* Compare riders: two riders' 2026 seasons side by side */
(() => {
const A = document.getElementById('cmp-a'), B = document.getElementById('cmp-b');
if (!A || !B) return;
const norm = (n) => window.SMX.normName(n || '');
const ord = (v) => { const m = v % 100; return v + ((m > 10 && m < 14) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[v % 10] || 'th')); };
const known = () => { const m = new Map(); window.SMX.roster().list.forEach((n) => m.set(norm(n), n)); return m; };
const resolve = (v) => { const k = norm(v); if (!k) return null; const m = known(); return m.get(k) || null; };
const withRider = (name, fn) => { const o = window.SMX.rider; window.SMX.rider = name; try { return fn(); } finally { window.SMX.rider = o; } };
const prof = (name) => window.SMX.profileOf(name);
const champ = (name, ids) => {
const n = norm(name);
for (const [label, id] of ids) {
const d = dash.data(id);
const hit = d.status === 'ok' ? d.data.find((x) => norm(x.rider) === n) : null;
if (hit) return { pos: +hit.pos, txt: `${ord(+hit.pos)} ${label}`, pts: hit.points };
}
return null;
};
const stats = (name) => {
const n = norm(name); let w = 0, p = 0, t = 0, starts = 0;
(window.SMX.last2026 || []).forEach((r) => ['c450', 'c250'].forEach((c) => {
const top = r[c] && r[c].top; if (!top) return;
const i = top.findIndex((q) => norm(q[0]) === n); if (i < 0) return;
t++; if (i < 3) p++; if (i === 0) w++;
}));
const l5 = (window.SMX.last5For && window.SMX.last5For(name)) || [];
const avg = l5.length ? Math.round(l5.reduce((a, r) => a + r.p, 0) / l5.length * 10) / 10 : null;
const pr = prof(name);
const team = withRider(name, () => window.SMX.rcTeamHit && window.SMX.rcTeamHit());
const age = pr && pr.age_2027 ? pr.age_2027 : (pr && pr.born_year ? 2027 - pr.born_year : null);
return {
w, p, t, avg, l5: l5.length,
sx: champ(name, [['450SX', 'sx450'], ['250SX East', 'sx250e'], ['250SX West', 'sx250w']]),
mx: champ(name, [['450 MX', 'mx450'], ['250 MX', 'mx250']]),
smx: champ(name, [['450SMX', 's450'], ['250SMX', 's250']]),
team: team ? team.team : 'Not announced', cls: team && team.cls && team.cls !== 'TBA' ? team.cls : '—',
mfr: window.SMX.riderMfr(name, pr), age: age ? String(age) : '—',
from: pr && pr.hometown ? pr.hometown : '—', t26: pr && pr.team_2026 ? pr.team_2026 : '—'
};
};
const el = (tag, cls, txt) => { const x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; };

/* Share button for the compare pages: the 1080×1350 picture, a short line and a link back to this match-up on smxinsider.au */
window.SMX.shareCmp = (o) => {
const row = el('div', 'cmp-share');
const btn = el('button', 'pk-share cmp-share-btn', 'Share'); btn.type = 'button'; btn.setAttribute('aria-label', 'Share ' + o.label);
const note = el('span', 'gp-copied'); note.setAttribute('aria-live', 'polite');
const url = 'https://smxinsider.au/?' + o.key + '=' + encodeURIComponent(o.a) + '|' + encodeURIComponent(o.b);
const text = o.text + '\n' + url;
const copy = async () => { try { await navigator.clipboard.writeText(text); note.textContent = 'Link copied. Paste it anywhere.'; } catch (e) { note.replaceChildren(); const i = el('input', 'cmp-share-link'); i.value = url; i.readOnly = true; i.setAttribute('aria-label', 'Link to this comparison'); note.append(i); i.select(); } };
btn.addEventListener('click', async () => {
note.textContent = '';
if (navigator.share) {
let file = null;
if (navigator.canShare) { try { const cv = await o.render('post'); const blob = await new Promise((r) => cv.toBlob(r, 'image/png')); file = blob ? new File([blob], o.file + '.png', { type: 'image/png' }) : null; } catch (e) { file = null; } }
const data = file && navigator.canShare({ files: [file] }) ? { files: [file], text } : { title: o.label + ' · SMXInsider.au', text: o.text, url };
try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; }
}
copy();
});
row.append(btn, note); return row;
};
/* open a shared match-up: ?c=Rider|Rider or ?t=Team|Team */
window.SMX.openShared = (key, tab, A, B, go) => {
let q = null; try { q = new URLSearchParams(location.search).get(key); } catch (e) { q = null; }
if (!q || q.indexOf('|') < 0) return;
const [a, b] = q.split('|'); A.value = a; B.value = b;
const open = () => { const nav = document.getElementById('nav-' + tab); if (nav) nav.click(); go(); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(open, 0)); else setTimeout(open, 0);
};

/* Instagram post and story of a comparison (dashboard only: the public site hides these buttons) */
const shortTeam = (t) => String(t || '').replace(/^Monster Energy /, '').replace(/ Factory Racing$/, '').replace(/ Racing$/, ' Racing');
const shortName = (n, other) => { const p = n.split(' '), q = other.split(' '); const sur = p.slice(1).join(' '); return sur && sur === q.slice(1).join(' ') ? p[0][0] + '. ' + sur : (sur || n); };
const cmpRows = (sa, sb) => {
const pos = (c) => (c ? c.pos : null);
return [['WINS', sa.w, sb.w, true], ['PODIUMS', sa.p, sb.p, true], ['TOP 10s', sa.t, sb.t, true],
['SUPERCROSS', pos(sa.sx), pos(sb.sx), false, true], ['MOTOCROSS', pos(sa.mx), pos(sb.mx), false, true], ['SMX', pos(sa.smx), pos(sb.smx), false, true],
['AVG FINISH · LAST 5', sa.avg, sb.avg, false]];
};
async function cmpRender(fmt, a, b, sa, sb) {
const G = window.SMX.ig; const story = fmt === 'story';
const W = 1080, H = story ? 1920 : 1350;
const fam = getComputedStyle(document.getElementById('smx')).fontFamily || 'system-ui, sans-serif';
try { await document.fonts.ready; } catch (e) { /* ok */ }
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
G.background(ctx, W, H);
const X = 64, CA = '#F5B800', CB = '#4FC3D9';
let y = story ? 200 : 88;
ctx.fillStyle = G.GOLD; ctx.font = `800 24px ${fam}`; G.spaced(ctx, 'SMXINSIDER.AU', X, y, 7);
y += 40; ctx.fillStyle = G.GREEN2; ctx.font = `800 24px ${fam}`; G.spaced(ctx, 'HEAD TO HEAD · THE 2026 SEASON', X, y, 5);
y += story ? 40 : 28;
const colW = (W - X * 2 - 20) / 2, hH = story ? 240 : 176;
[[a, b, sa, CA, X], [b, a, sb, CB, X + colW + 20]].forEach(([n, o, s, col, x]) => {
G.rr(ctx, x, y, colW, hH, 22); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
const tc = s.mfr && window.SMX.mfr[s.mfr] ? window.SMX.mfr[s.mfr][1] : G.LINE;
ctx.save(); G.rr(ctx, x, y, colW, hH, 22); ctx.clip(); ctx.fillStyle = tc; ctx.fillRect(x, y, colW, 10); ctx.restore();
const parts = n.split(' '); const first = parts[0].toUpperCase(), last = parts.slice(1).join(' ').toUpperCase() || first;
ctx.fillStyle = '#E6ECF2'; ctx.font = `800 26px ${fam}`; ctx.fillText(first, x + 26, y + 58);
const fs = G.fit(ctx, last, colW - 52, story ? 72 : 64, 900, fam, 34);
ctx.font = `italic 900 ${fs}px ${fam}`; ctx.fillStyle = col; ctx.fillText(last, x + 26, y + 58 + fs + 4);
ctx.font = `700 22px ${fam}`; ctx.fillStyle = G.MUTED;
const full = shortTeam(s.team) + (s.cls !== '—' ? ' · ' + s.cls : ''); let t = full; while (ctx.measureText(t).width > colW - 52 && t.length > 4) t = t.slice(0, -2);
if (t !== full) t = t.trim() + '…';
ctx.fillText(t, x + 26, y + hH - 26);
});
y += hH + (story ? 70 : 46);
ctx.fillStyle = '#FFFFFF'; ctx.font = `italic 900 ${story ? 40 : 34}px ${fam}`; ctx.fillText('2026 BY THE NUMBERS', X, y);
y += story ? 30 : 20;
const rows = cmpRows(sa, sb); const rh = story ? 148 : 110; const mid = W / 2, lw = 190;
const maxN = Math.max(sa.t, sb.t, 1);
rows.forEach(([l, x1, x2, hi, isPos], i) => {
const ry = y + i * rh;
G.rr(ctx, X, ry, W - X * 2, rh - 12, 16); ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.28)'; ctx.fill();
const cy = ry + (rh - 12) / 2;
ctx.textAlign = 'center'; ctx.fillStyle = G.MUTED; ctx.font = `900 ${story ? 21 : 19}px ${fam}`; ctx.fillText(l, mid, cy + 7); 
const best = x1 == null && x2 == null ? '' : (x2 == null || (x1 != null && (hi ? x1 > x2 : x1 < x2))) ? 'a' : (x1 === x2 ? 'both' : 'b');
const val = (v) => v == null ? '—' : isPos ? ord(v) : String(v);
const frac = (v) => v == null ? 0 : hi ? v / maxN : isPos ? Math.max(0.06, (21 - v) / 20) : Math.max(0.06, (21 - Math.min(v, 20)) / 20);
const barW = mid - lw / 2 - X - 150;
[[x1, 'a', CA], [x2, 'b', CB]].forEach(([v, who, col]) => {
const on = best === who || best === 'both';
const bx = who === 'a' ? mid - lw / 2 - 20 - barW : mid + lw / 2 + 20;
G.rr(ctx, bx, cy - 9, barW, 18, 9); ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
const fw = Math.max(0, barW * frac(v));
if (fw > 0) { G.rr(ctx, who === 'a' ? bx + barW - fw : bx, cy - 9, fw, 18, 9); ctx.fillStyle = col; ctx.globalAlpha = on ? 1 : 0.4; ctx.fill(); ctx.globalAlpha = 1; }
ctx.font = `italic 900 ${story ? 50 : 44}px ${fam}`; ctx.fillStyle = on && v != null ? '#FFFFFF' : G.MUTED;
ctx.textAlign = who === 'a' ? 'right' : 'left';
ctx.fillText(val(v), who === 'a' ? bx - 18 : bx + barW + 18, cy + 16);
});
ctx.textAlign = 'left';
});
y += rows.length * rh + (story ? 30 : 10);
ctx.font = `500 ${story ? 22 : 19}px ${fam}`; ctx.fillStyle = G.MUTED;
ctx.fillText('Overall results across all 31 rounds of 2026. Championship finishes from the final standings.', X, H - (story ? 230 : 104));
ctx.font = `800 ${story ? 38 : 32}px ${fam}`; ctx.fillStyle = '#FFFFFF'; ctx.fillText(story ? 'Who are you backing?' : 'Who are you backing in 2027?', X, H - (story ? 170 : 56));
ctx.font = `600 ${story ? 28 : 24}px ${fam}`; ctx.textAlign = 'right'; ctx.fillText('@smxinsider.au', W - X, H - (story ? 170 : 56)); ctx.textAlign = 'left';
return cv;
}
const cmpCaption = (a, b, sa, sb) => {
const A1 = shortName(a, b), B1 = shortName(b, a);
const pos = (c) => (c ? ord(c.pos) + (c.txt ? ' (' + c.txt.replace(/^\d+\w\w /, '') + ')' : '') : '—');
const t = (s) => (s.team && s.team !== 'Not announced' ? shortTeam(s.team) : 'TBA');
return `HEAD TO HEAD: ${a} v ${b} 🆚

2026 by the numbers:
🏆 Wins: ${A1} ${sa.w} v ${B1} ${sb.w}
🥇 Podiums: ${sa.p} v ${sb.p}
🔟 Top 10s: ${sa.t} v ${sb.t}
🏟️ Supercross: ${pos(sa.sx)} v ${pos(sb.sx)}
🌲 Motocross: ${pos(sa.mx)} v ${pos(sb.mx)}
🏁 SMX: ${pos(sa.smx)} v ${pos(sb.smx)}

2027: ${A1} on ${t(sa)}, ${B1} on ${t(sb)}

Who are you backing in 2027? 👇

Compare any two riders at smxinsider.au 🔗 link in bio

#SMX #Supercross #Motocross #SMX2027 #SMXInsider`;
};
const igActs = (a, b, sa, sb) => {
const wrap = el('div', 'cmp-ig');
const acts = el('div', 'smx-lr-acts');
const panel = el('div', 'smx-ig-panel'); panel.hidden = true;
[['post', 'Post + caption'], ['story', 'Story']].forEach(([fmt, lab]) => {
const btn = el('button', 'smx-ig-btn', lab); btn.type = 'button';
btn.setAttribute('aria-label', `Make an Instagram ${fmt} comparing ${a} and ${b}`);
btn.addEventListener('click', async () => {
panel.hidden = false; panel.replaceChildren(el('p', 'smx-ig-note', 'Making the graphic…'));
let cv; try { cv = await cmpRender(fmt, a, b, sa, sb); } catch (e) { panel.replaceChildren(el('p', 'smx-ig-note', 'Could not make the graphic.')); return; }
const img = el('img', 'smx-ig-img'); img.src = cv.toDataURL('image/png'); img.alt = `Instagram ${fmt}: ${a} v ${b}, 2026 head to head`;
const row = el('div', 'smx-ig-actions'); const save = el('button', 'smx-ig-save', 'Save image'); save.type = 'button';
const close = el('button', 'smx-ig-close', 'Close'); close.type = 'button'; row.append(save, close);
const note = el('p', 'smx-ig-note', fmt === 'story' ? '1080 × 1920 Instagram story.' : '1080 × 1350 Instagram post.');
const parts = [img, row, note];
if (fmt === 'post') {
const lab2 = el('label', 'smx-ig-caplab', 'Caption'); const ta = el('textarea', 'smx-ig-cap'); ta.value = cmpCaption(a, b, sa, sb); ta.rows = 14; ta.id = 'cap-cmp'; lab2.htmlFor = ta.id;
const copy = el('button', 'smx-ig-save smx-ig-copy', 'Copy caption'); copy.type = 'button';
copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(ta.value); copy.textContent = 'Copied'; } catch (e) { ta.select(); copy.textContent = 'Select all and copy'; } setTimeout(() => { copy.textContent = 'Copy caption'; }, 2000); });
parts.push(lab2, ta, copy);
}
panel.replaceChildren(...parts);
close.addEventListener('click', () => { panel.replaceChildren(); panel.hidden = true; });
let dl = null; try { dl = await claude.use('downloads'); } catch (e) { dl = null; }
if (!dl) { save.hidden = true; note.textContent += ' Press and hold (or right-click) the image to save it.'; return; }
save.addEventListener('click', () => { save.disabled = true; cv.toBlob(async (blob) => {
const name = `smxinsider-compare-${norm(a).replace(/\W+/g, '-')}-v-${norm(b).replace(/\W+/g, '-')}-${fmt}.png`;
try { await dl.save({ filename: name, data: blob }); note.textContent = 'Saved ' + name + '.'; } catch (e) { note.textContent = e && e.code === 'declined' ? 'Not saved.' : 'Could not save here: press and hold (or right-click) the image to save it.'; }
save.disabled = false; }, 'image/png'); });
});
acts.append(btn);
});
wrap.append(acts, panel); return wrap;
};
dash.draw('cmp-names', (dl) => { dl.replaceChildren(); window.SMX.roster().list.slice().sort().forEach((n) => { const o = document.createElement('option'); o.value = n; dl.append(o); }); });
dash.draw('cmp-out', (out) => {
out.replaceChildren();
const a = resolve(A.value), b = resolve(B.value);
if (!a || !b) { out.append(el('p', 'cmp-empty', !A.value && !B.value ? 'Pick two riders above, or tap one of the match-ups.' : 'Pick a rider from the list for both sides.')); return; }
const sa = stats(a), sb = stats(b);
const heads = el('div', 'cmp-heads');
[[a, sa, 'is-a'], [b, sb, 'is-b']].forEach(([n, s, c]) => {
const h = el('div', 'cmp-head ' + c); const col = s.mfr && window.SMX.mfr[s.mfr] ? window.SMX.mfr[s.mfr][1] : '#24406A'; h.style.setProperty('--team', col);
const nm = el('button', 'cmp-name', n); nm.type = 'button'; nm.addEventListener('click', () => window.SMX.openRider(n));
const sub = el('div', 'cmp-sub'); if (s.mfr && window.SMX.mfr[s.mfr]) sub.append(window.SMX.badge(s.mfr)); sub.append(el('span', null, s.team + (s.cls !== '—' ? ' · ' + s.cls : '')));
h.append(nm, sub); heads.append(h);
});
out.append(heads);
const facts = el('div', 'cmp-facts');
[['Age in 2027', sa.age, sb.age], ['From', sa.from, sb.from], ['2026 team', sa.t26, sb.t26]].forEach(([l, x, y]) => {
const r = el('div', 'cmp-fact'); r.append(el('div', 'cmp-fv is-a', x), el('div', 'cmp-fl', l), el('div', 'cmp-fv is-b', y)); facts.append(r);
});
out.append(facts);
const block = (title, rows) => {
const st = el('div', 'cmp-stats'); st.append(el('h3', null, title));
rows.forEach(([l, x, y, hi, fmt, max]) => {
const r = el('div', 'cmp-row');
const best = x == null && y == null ? null : (y == null || (x != null && (hi ? x > y : x < y))) ? 'a' : (x === y ? 'both' : 'b');
const side = (v, who) => {
const s = el('div', 'cmp-side is-' + who + ((best === who || best === 'both') && v != null ? ' is-best' : ''));
const bar = el('span', 'cmp-bar'); const pct = v == null ? 0 : hi ? (max ? v / max * 100 : 0) : Math.max(6, (21 - v) / 20 * 100);
bar.style.setProperty('--w', Math.min(100, pct) + '%');
s.append(bar, el('span', 'cmp-v', v == null ? '—' : fmt(v))); return s;
};
r.append(side(x, 'a'), el('div', 'cmp-l', l), side(y, 'b')); st.append(r);
});
return st;
};
const mx = Math.max(sa.t, sb.t, 1);
const n0 = (v) => String(v);
out.append(block('2026 results', [['Wins', sa.w, sb.w, true, n0, mx], ['Podiums', sa.p, sb.p, true, n0, mx], ['Top 10s', sa.t, sb.t, true, n0, mx]]));
const pos = (c) => (c ? c.pos : null);
const lab = (s, k) => (s[k] ? s[k].txt.replace(/^\d+\w\w /, '') : '');
out.append(block('2026 championships', [
['Supercross' + (lab(sa, 'sx') && lab(sa, 'sx') === lab(sb, 'sx') ? ' · ' + lab(sa, 'sx') : ''), pos(sa.sx), pos(sb.sx), false, ord],
['Motocross' + (lab(sa, 'mx') && lab(sa, 'mx') === lab(sb, 'mx') ? ' · ' + lab(sa, 'mx') : ''), pos(sa.mx), pos(sb.mx), false, ord],
['SMX' + (lab(sa, 'smx') && lab(sa, 'smx') === lab(sb, 'smx') ? ' · ' + lab(sa, 'smx') : ''), pos(sa.smx), pos(sb.smx), false, ord],
['Avg finish, last 5', sa.avg, sb.avg, false, (v) => String(v)]
]));
out.append(igActs(a, b, sa, sb));
out.append(window.SMX.shareCmp({ key: 'c', a, b, label: `${a} v ${b}`, file: `smxinsider-${norm(a)}-v-${norm(b)}`, render: (fmt) => cmpRender(fmt, a, b, sa, sb),
text: `${a} v ${b}, 2026 head to head: ${sa.w}–${sb.w} wins, ${sa.p}–${sb.p} podiums. Compare any two riders on SMXInsider.au` }));
out.append(el('p', 'sub cmp-note', 'Wins, podiums and top 10s are overall results across all 31 rounds of 2026, in whichever class each rider raced. Championship finishes are from the final 2026 standings (top 20 shown). Tap a name for the full profile.'));
});
const go = () => dash.draw('cmp-out');
[A, B].forEach((i) => { i.addEventListener('change', go); i.addEventListener('input', () => { if (resolve(i.value)) go(); }); });
document.getElementById('cmp-swap').addEventListener('click', () => { const t = A.value; A.value = B.value; B.value = t; go(); });
document.querySelectorAll('.cmp-quick button').forEach((b) => b.addEventListener('click', () => { A.value = b.dataset.a; B.value = b.dataset.b; go(); }));
window.SMX.openShared('c', 'compare', A, B, go);
})();


/* ---------- shared bits for the More pages ---------- */
const MX = {
  el(tag, cls, txt) { const x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; },
  ok(id) { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : null; },
  ord(v) { v = +v; const m = v % 100; return v + ((m > 10 && m < 14) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[v % 10] || 'th')); },
  store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } return null; }
};
window.SMX.more = MX;

/* ---------- Track guide ---------- */
(() => {
  let filt = 'all';
  document.querySelectorAll('.tg-filter button').forEach((b) => b.addEventListener('click', () => {
    filt = b.dataset.f;
    document.querySelectorAll('.tg-filter button').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    dash.draw('tracks-list');
  }));
  window.SMX.goTrack = (r) => {
    filt = 'all';
    document.querySelectorAll('.tg-filter button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.f === 'all' ? 'true' : 'false'));
    const nav = document.getElementById('nav-tracks'); if (nav) nav.click();
    dash.draw('tracks-list');
    const k = r.series + '|' + r.round;
    requestAnimationFrame(() => setTimeout(() => {
      const card = Array.from(document.querySelectorAll('.tg-card')).find((c) => c.dataset.key === k);
      if (!card) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
      card.classList.remove('is-hit'); void card.offsetWidth; card.classList.add('is-hit');
    }, 60));
  };
  dash.draw('tracks-list', (root) => {
    const sch = MX.ok('schedule'); const el = MX.el;
    root.replaceChildren();
    if (!sch) { root.append(el('p', 'sub', 'Loading the 2027 calendar…')); return; }
    const sers = { sx: 'Supercross', mx: 'Motocross', po: 'SMX Playoffs' };
    const rows = sch.filter((r) => filt === 'all' || r.series === sers[filt]);
    rows.forEach((r) => {
      const h = window.SMX.histFor ? window.SMX.histFor(r.venue) : null;
      const mp = window.SMX.mapFor ? window.SMX.mapFor(r.round) : null;
      const card = el('article', 'tg-card'); card.style.setProperty('--ser', window.SMX.col[r.series] || '#24406A'); card.dataset.key = r.series + '|' + r.round;
      const top = el('div', 'tg-top');
      const txt = el('div', 'tg-txt');
      const tag = el('span', 'tg-tag', (window.SMX.short[r.series] || r.series) + ' · Rd ' + r.round);
      const tags = el('div', 'tg-tags'); tags.append(tag);
      if (r.conference && window.SMX.conf) tags.append(window.SMX.conf(r));
      if (r.triple_crown === 'yes') tags.append(el('span', 'tg-tc', 'Triple Crown'));
      txt.append(tags, el('h3', 'tg-venue', r.venue), el('div', 'tg-place', [r.stadium, r.location].filter(Boolean).join(' · ')), el('div', 'tg-when', window.SMX.syd(r)));
      top.append(txt);
      if (mp && mp.map) {
        const b = el('button', 'tg-map'); b.type = 'button'; b.setAttribute('aria-label', 'Show the ' + r.venue + ' track map larger'); b.setAttribute('aria-expanded', 'false');
        const im = new Image(); im.src = mp.map; im.alt = ''; im.loading = 'lazy'; b.append(im);
        b.addEventListener('click', () => { const on = card.classList.toggle('is-big'); b.setAttribute('aria-expanded', on ? 'true' : 'false'); });
        top.append(b);
      }
      card.append(top);
      if (h) {
        const dl = el('dl', 'tg-facts');
        const add = (k, v) => { if (!v) return; const d = el('div'); d.append(el('dt', null, k), el('dd', null, v)); dl.append(d); };
        add('Racing here since', h.first_raced);
        add('2026 · 450 winner', h.last_450);
        add('2026 · 250 winner', h.last_250);
        add('Most wins', h.most_wins);
        card.append(dl);
        if (h.history) card.append(el('p', 'tg-hist', h.history));
      } else card.append(el('p', 'tg-hist', 'New venue or no SMX history on file yet.'));
      root.append(card);
    });
  });
})();

/* ---------- Bike brand battle ---------- */
(() => {
  dash.draw('brands-out', (root) => {
    const el = MX.el; root.replaceChildren();
    const mfrOf = new Map();
    ['sx450', 'sx250e', 'sx250w', 'mx450', 'mx250', 's450', 's250'].forEach((id) => (MX.ok(id) || []).forEach((r) => { const k = window.SMX.normName(r.rider); if (r.manufacturer && !mfrOf.has(k)) mfrOf.set(k, r.manufacturer); }));
    const last = window.SMX.last2026 || [];
    if (!last.length || !mfrOf.size) { root.append(el('p', 'sub', 'Loading 2026 results…')); return; }
    const B = {};
    const get = (m) => (B[m] = B[m] || { m, w450: 0, w250: 0, p450: 0, p250: 0, r27: [] });
    last.forEach((r) => [['c450', '450'], ['c250', '250']].forEach(([c, cls]) => {
      const top = r[c] && r[c].top; if (!top) return;
      top.slice(0, 3).forEach((q, i) => { const m = mfrOf.get(window.SMX.normName(q[0])); if (!m) return; const b = get(m); b['p' + cls]++; if (i === 0) b['w' + cls]++; });
    }));
    (MX.ok('teams') || []).forEach((t) => { if (t.manufacturer && t.rider) get(t.manufacturer).r27.push(t); });
    const list = Object.values(B).filter((b) => window.SMX.mfr[b.m]).sort((a, b) => (b.w450 + b.w250) - (a.w450 + a.w250) || (b.p450 + b.p250) - (a.p450 + a.p250));
    const maxW = Math.max(1, ...list.map((b) => b.w450 + b.w250));
    const chart = el('div', 'bb-chart'); chart.setAttribute('role', 'list');
    list.forEach((b) => {
      const c = window.SMX.mfr[b.m];
      const row = el('div', 'bb-row'); row.setAttribute('role', 'listitem');
      const bar = el('div', 'bb-bar');
      const s1 = el('span', 'bb-seg'); s1.style.width = (b.w450 / maxW * 100) + '%'; s1.style.background = c[1];
      const s2 = el('span', 'bb-seg is-250'); s2.style.width = (b.w250 / maxW * 100) + '%'; s2.style.background = c[1];
      bar.append(s1, s2);
      row.append(window.SMX.badge(b.m), bar, el('b', 'bb-n', String(b.w450 + b.w250)));
      row.setAttribute('aria-label', `${b.m}: ${b.w450 + b.w250} wins, ${b.w450} in 450 and ${b.w250} in 250`);
      chart.append(row);
    });
    root.append(el('h3', 'bb-h', '2026 wins by brand'), el('p', 'sub bb-key', 'Solid = 450 wins · striped = 250 wins. Overall results across all 31 rounds.'), chart);
    const grid = el('div', 'bb-grid');
    list.forEach((b) => {
      const c = window.SMX.mfr[b.m];
      const card = el('article', 'bb-card'); card.style.setProperty('--brand', c[1]);
      const hd = el('div', 'bb-hd'); hd.append(window.SMX.badge(b.m), el('h3', null, b.m));
      const nums = el('div', 'bb-nums');
      [['450 wins', b.w450], ['250 wins', b.w250], ['450 podiums', b.p450], ['250 podiums', b.p250]].forEach(([k, v]) => { const d = el('div'); d.append(el('b', null, String(v)), el('span', null, k)); nums.append(d); });
      card.append(hd, nums);
      const f450 = b.r27.filter((t) => t.cls === '450'), f250 = b.r27.filter((t) => t.cls === '250');
      const line = (lab, arr) => { if (!arr.length) return; const p = el('p', 'bb-27'); p.append(el('b', null, lab + ': ')); arr.forEach((t, i) => { if (i) p.append(', '); p.append(window.SMX.nameBtn ? window.SMX.nameBtn(t.rider) : t.rider); }); card.append(p); };
      card.append(el('div', 'bb-27h', '2027 riders'));
      line('450', f450); line('250', f250);
      if (!f450.length && !f250.length) card.append(el('p', 'bb-27', 'None announced yet.'));
      grid.append(card);
    });
    root.append(grid);
  });
})();

/* ---------- 2027 predictions ---------- */
(() => {
  const KEY = 'smx-picks-2027';
  const SLOTS = [
    ['sx450_1', '450SX champion', '450'], ['sx450_2', '450SX 2nd', '450'], ['sx450_3', '450SX 3rd', '450'],
    ['sx250w', '250SX West champion', '250'], ['sx250e', '250SX East champion', '250'],
    ['mx450', '450 Motocross champion', '450'], ['mx250', '250 Motocross champion', '250'],
    ['smx450', '450 SMX World Champion', '450'], ['smx250', '250 SMX World Champion', '250']
  ];
  const picks = () => MX.store(KEY) || {};
  const locked = () => { const s = MX.ok('schedule'); const a1 = s && s.find((r) => +r.round === 1); return !!(a1 && a1.start_utc && Date.now() >= new Date(a1.start_utc).getTime()); };
  const riders = (cls) => { const t = MX.ok('teams') || []; return Array.from(new Set(t.filter((r) => r.cls === cls && r.rider).map((r) => r.rider))).sort(); };
  const region = () => { const m = new Map(); (MX.ok('teams') || []).forEach((r) => { if (r.cls !== '250' || !r.rider) return; const n = r.note || ''; if (/250SX West/i.test(n)) m.set(r.rider, 'W'); else if (/250SX East/i.test(n)) m.set(r.rider, 'E'); }); return m; };
  dash.draw('picks-form', (root) => {
    const el = MX.el; root.replaceChildren();
    const t = MX.ok('teams'); if (!t) { root.append(el('p', 'sub', 'Loading the 2027 riders…')); return; }
    const p = picks(); const lock = locked();
    root.append(el('p', 'pk-state' + (lock ? ' is-locked' : ''), lock ? 'Picks locked at Anaheim 1. Here’s what you went with.' : 'Picks save on this device as you go, and lock when the gate drops at Anaheim 1.'));
    const grid = el('div', 'pk-grid');
    SLOTS.forEach(([k, lab, cls]) => {
      const f = el('label', 'pk-field'); f.append(el('span', null, lab));
      const sel = el('select'); sel.disabled = lock; sel.setAttribute('aria-label', lab);
      sel.append(new Option('Pick a rider', ''));
      const reg = k === 'sx250w' ? 'W' : k === 'sx250e' ? 'E' : null;
      if (!reg) riders(cls).forEach((n) => sel.append(new Option(n, n)));
      else {
        const rg = region(); const all = riders('250');
        const mine = all.filter((n) => rg.get(n) === reg), tba = all.filter((n) => !rg.has(n));
        const g1 = document.createElement('optgroup'); g1.label = reg === 'W' ? 'Confirmed for West' : 'Confirmed for East';
        mine.forEach((n) => g1.append(new Option(n, n)));
        const g2 = document.createElement('optgroup'); g2.label = 'Region not announced yet';
        tba.forEach((n) => g2.append(new Option(n, n)));
        sel.append(g1, g2);
        const cnt = el('small', 'pk-reg', `${mine.length} confirmed ${reg === 'W' ? 'West' : 'East'} · ${tba.length} still to be announced`); f._cnt = cnt;
      }
      sel.value = p[k] || '';
      sel.addEventListener('change', () => { const q = picks(); if (sel.value) q[k] = sel.value; else delete q[k]; q.at = new Date().toISOString(); MX.store(KEY, q); dash.draw('picks-sum'); });
      f.append(sel); if (f._cnt) f.append(f._cnt); grid.append(f);
    });
    root.append(grid);
  });
  dash.draw('picks-sum', (root) => {
    const el = MX.el; root.replaceChildren();
    const p = picks(); const n = SLOTS.filter(([k]) => p[k]).length;
    root.append(el('span', 'pk-count', `${n} of ${SLOTS.length} picked`));
    const b = el('button', 'pk-share', 'Make my picks graphic'); b.type = 'button'; b.disabled = n === 0;
    const out = el('div', 'pk-out');
    b.addEventListener('click', async () => {
      out.replaceChildren(el('p', 'sub', 'Making your graphic…'));
      const G = window.SMX.ig; if (!G) { out.replaceChildren(el('p', 'sub', 'Graphics aren’t available here.')); return; }
      const fam = getComputedStyle(document.getElementById('smx')).fontFamily || 'system-ui, sans-serif';
      try { await document.fonts.ready; } catch (e) { /* ok */ }
      const W = 1080, H = 1350, X = 64; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
      G.background(ctx, W, H);
      ctx.fillStyle = G.GOLD; ctx.font = `800 24px ${fam}`; G.spaced(ctx, 'SMXINSIDER.AU', X, 88, 7);
      ctx.fillStyle = G.GREEN2; ctx.font = `800 24px ${fam}`; G.spaced(ctx, 'MY 2027 PREDICTIONS', X, 128, 5);
      ctx.fillStyle = '#FFFFFF'; ctx.font = `italic 900 104px ${fam}`; ctx.fillText('MY PICKS', X, 240);
      let y = 290; const rh = 96;
      SLOTS.forEach(([k, lab], i) => {
        G.rr(ctx, X, y, W - X * 2, rh - 12, 16); ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.3)'; ctx.fill();
        ctx.fillStyle = G.MUTED; ctx.font = `900 20px ${fam}`; G.spaced(ctx, lab.toUpperCase(), X + 24, y + 48, 2);
        const v = p[k] || '—'; ctx.textAlign = 'right'; ctx.fillStyle = p[k] ? (i === 0 ? G.GOLD : '#FFFFFF') : G.MUTED;
        const fs = G.fit(ctx, v.toUpperCase(), 470, 40, 900, fam, 24); ctx.font = `italic 900 ${fs}px ${fam}`; ctx.fillText(v.toUpperCase(), W - X - 24, y + 56); ctx.textAlign = 'left';
        y += rh;
      });
      ctx.font = `800 32px ${fam}`; ctx.fillStyle = '#FFFFFF'; ctx.fillText('Make yours at smxinsider.au', X, H - 56);
      ctx.font = `600 24px ${fam}`; ctx.textAlign = 'right'; ctx.fillText('@smxinsider.au', W - X, H - 56); ctx.textAlign = 'left';
      const img = el('img', 'pk-img'); img.src = cv.toDataURL('image/png'); img.alt = 'My 2027 SMX predictions graphic';
      const save = el('button', 'pk-share', 'Save image'); save.type = 'button';
      const note = el('p', 'sub', '1080 × 1350, ready for Instagram.');
      out.replaceChildren(img, save, note);
      let dl = null; try { dl = await claude.use('downloads'); } catch (e) { dl = null; }
      if (!dl) { save.hidden = true; note.textContent += ' Press and hold (or right-click) the image to save it.'; return; }
      save.addEventListener('click', () => cv.toBlob(async (blob) => { try { await dl.save({ filename: 'my-smx-2027-picks.png', data: blob }); note.textContent = 'Saved.'; } catch (e) { note.textContent = 'Press and hold (or right-click) the image to save it.'; } }, 'image/png'));
    });
    root.append(b, out);
  });
})();

/* ---------- Glossary ---------- */
(() => {
  const G = [
    ['Main event', 'The final race of a Supercross night. Its result decides the points.'],
    ['Heat race', 'Short qualifying races early in the night. The top finishers go straight to the main event.'],
    ['LCQ', 'Last Chance Qualifier: the final race for riders who missed out in their heat. Only the top few make the main.'],
    ['Holeshot', 'Leading into the first corner. Getting it is a big edge in Supercross, where passing is hard.'],
    ['Triple Crown', 'A Supercross format with three shorter main events instead of one. The overall result comes from all three.'],
    ['250 East / West', 'In Supercross the 250 class splits into two regions, each with its own champion.'],
    ['East/West Showdown', 'A round where both 250 regions race together.'],
    ['Moto', 'One race of a Motocross round. There are two per class, and the overall combines both.'],
    ['Overall', 'The weekend result when there is more than one race, worked out from the points in each.'],
    ['SMX Playoffs', 'The three post-season rounds after Motocross. They decide the SuperMotocross World Championship.'],
    ['Seeding points', 'Points from the regular season that set who starts the Playoffs with an advantage.'],
    ['Whoops', 'A long row of small, tightly spaced bumps. Fast riders skim across the tops of them.'],
    ['Rhythm section', 'A run of jumps riders can combine in different ways to go faster.'],
    ['Red plate', 'The number plate background worn by the points leader in Supercross.'],
    ['Factory team', 'A team run or backed directly by a bike maker, like Red Bull KTM or Honda HRC.'],
    ['Privateer', 'A rider or small team without full factory support.']
  ];
  const root = document.getElementById('gloss-list'); if (!root) return;
  G.forEach(([t, d]) => { const x = document.createElement('div'); x.className = 'gl-item'; const dt = document.createElement('dt'); dt.textContent = t; const dd = document.createElement('dd'); dd.textContent = d; x.append(dt, dd); root.append(x); });
})();

})();
