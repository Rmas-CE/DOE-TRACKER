/* Iisang code para sa index.html (TS) at promoter.html (Promoter). window.PROMOTER = true sa form ng promoter. */
const API = String(window.TRACKER_API || '').trim(), BUS = ['AV', 'HA', 'AC'], BN = { AV: 'AV · TV / Audio', HA: 'HA · Ref / Washer / Kitchen', AC: 'AC · Aircon' };
const $ = s => document.querySelector(s), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (self.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).replace(/-/g, '');
const get = k => { try { return JSON.parse(localStorage.getItem('doetrk:' + k)); } catch (e) { return null; } };
const set = (k, v) => { try { v == null ? localStorage.removeItem('doetrk:' + k) : localStorage.setItem('doetrk:' + k, JSON.stringify(v)); } catch (e) {} };
const PROMO = window.PROMOTER === true, MEK = PROMO ? 'pme' : 'me', NMK = PROMO ? 'pname' : 'name', TITLE = PROMO ? 'DOE Label Deployment' : 'DOE Energy Label Tracker';
let ME = get(MEK) || null, LIST = null, A = null, F = null, BUSY = false, UP = 0, Q = '';
const thumb = id => (window.DOE_THUMB || (x => 'https://drive.google.com/thumbnail?id=' + x + '&sz=w400'))(id);
const D8 = d => { if (!d) return ''; const x = new Date(String(d).slice(0, 10) + 'T00:00:00'); return isNaN(x) ? '' : x.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' }); };
const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const pl = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

async function post(body, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 60000);
  try { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: c.signal }); return await r.json(); }
  catch (e) { return { ok: false, code: 'NET', error: 'No connection. Your work is saved on this phone - please try again.' }; }
  finally { clearTimeout(t); }
}
let tt; function toast(m, k) { let e = $('.toast'); if (!e) { e = document.createElement('div'); e.setAttribute('role', 'status'); document.body.appendChild(e); } e.className = 'toast ' + (k || ''); e.textContent = m; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => e.hidden = true, 4500); }
function head(a, b, back) { $('#t1').textContent = a; $('#t2').textContent = b; $('#back').hidden = !back; $('#ref').hidden = !A || !!F; }
function nav(label, why, dis) { $('#nav').hidden = !label; $('#go').textContent = label || ''; $('#go').disabled = !!dis; $('#why').hidden = !why; $('#why').textContent = why || ''; }

/* ---------- routes: #receive at #deploy ay puwedeng ipadala nang hiwalay na link ---------- */
const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
window.addEventListener('hashchange', route);
$('#back').onclick = () => { const h = location.hash.slice(1); go(h.indexOf('/') > 0 && !PROMO ? h.split('/')[0] : 'home'); };
$('#ref').onclick = () => load();
async function load() {
  $('#app').innerHTML = '<div class="load">Loading your labels…</div>'; nav();
  const r = await post(PROMO ? { action: 'tsData', storeKey: ME.store } : { action: 'tsData', ts: ME.ts }, 90000);
  if (!r.ok) {
    if (r.code === 'BAD') { ME = null; set(MEK, null); return route(); }
    $('#app').innerHTML = '<div class="note bad">' + esc(r.error) + '</div><button class="btn" id="rt">Try again</button>'; $('#rt').onclick = load; return;
  }
  if (PROMO) r.stores.forEach(s => { s.lines = s.lines.filter(l => ME.bus.indexOf(l[0]) >= 0); });
  A = r; A.me = ME; route();
}
function route() {
  F = null; nav(); window.scrollTo(0, 0);
  if (!API) { $('#app').innerHTML = '<div class="note bad">The tracker is not connected yet. Put the Web app URL in config.js.</div>'; return; }
  if (!ME) return vPick();
  if (!A || A.me !== ME) return load();
  const h = decodeURIComponent(location.hash.slice(1)), p = h.split('/');
  if (PROMO) return p[0] === 'deploy' && ready().length ? vDeploy(A.stores[0].key) : vPromo();
  if (p[0] === 'receive') return p[1] ? vReceive(p[1]) : vReceiveList();
  if (p[0] === 'deploy') return p[1] ? vDeploy(p[1]) : vDeployList();
  vHome();
}
const waiting = () => A.dispatches.filter(d => d.status === 'IN TRANSIT');
const cnt = (s, st) => s.lines.filter(l => st.indexOf(l[2]) >= 0).length;
const ready = () => A.stores.filter(s => cnt(s, ['RECEIVED']));
const pendBu = s => BUS.filter((b, i) => s.survey.charAt(i) === '-' && (!PROMO || ME.bus.indexOf(b) >= 0));
const deadline = () => { const left = gap(A.today, A.deployBy); return '<div class="note ' + (left < 5 ? 'bad' : 'warn') + '"><b>' + (left < 0 ? 'Deadline passed ' + pl(-left, 'day') + ' ago.' : left === 0 ? 'Deadline is today.' : pl(left, 'day') + ' left.') + '</b> All labels must be deployed by ' + D8(A.deployBy) + '.</div>'; };

async function vPick() {
  head('Samsung CE · RMAS', TITLE);
  if (!LIST) { $('#app').innerHTML = '<div class="load">Loading list…</div>'; try { const r = await (await fetch(API + '?action=list&t=' + Date.now())).json(); if (!r.ok) throw new Error(r.error); LIST = PROMO ? r.stores : r.ts; } catch (e) { $('#app').innerHTML = '<div class="note bad">Cannot load the list. ' + esc(e.message) + '</div><button class="btn" id="rt">Try again</button>'; $('#rt').onclick = vPick; return; } }
  if (PROMO) return vPickStore();
  const rg = [...new Set(LIST.map(x => x[0]))].sort();
  $('#app').innerHTML = '<section class="card"><h2>Who are you?</h2><p class="sub">This page is for TS. Promoters have their own link.</p><label class="f" for="rg">Region</label><select id="rg"><option value="">Choose region</option>' + rg.map(r => '<option>' + esc(r) + '</option>').join('') +
    '</select><label class="f" for="ts">TS name</label><select id="ts" disabled><option value="">Choose TS</option></select><div style="height:16px"></div><button class="btn" id="ok" disabled>Continue</button></section>';
  $('#rg').onchange = e => { $('#ts').innerHTML = '<option value="">Choose TS</option>' + LIST.filter(x => x[0] === e.target.value).map(x => '<option>' + esc(x[1]) + '</option>').join(''); $('#ts').disabled = !e.target.value; $('#ok').disabled = true; };
  $('#ts').onchange = e => { $('#ok').disabled = !e.target.value; };
  $('#ok').onclick = () => { ME = { ts: $('#ts').value, region: $('#rg').value }; set(MEK, ME); A = null; route(); };
}

/* ---------- PROMOTER: sariling store at BU lang, isang beses pipiliin ---------- */
function vPickStore() {
  const rg = [...new Set(LIST.map(x => x[3]))].sort(), on = {}; let key = '', q = '';
  $('#app').innerHTML = '<section class="card"><h2>Your store</h2><p class="sub">You only need to do this once on this phone.</p><label class="f" for="rg">Region</label><select id="rg"><option value="">Choose region</option>' + rg.map(r => '<option>' + esc(r) + '</option>').join('') +
    '</select><div id="sb" hidden><label class="f" for="sq">Store</label><input type="search" id="sq" placeholder="Type part of the store name" autocomplete="off"><div id="sr"></div></div><label class="f" id="bl">What do you handle?</label><div class="seg" role="group" aria-labelledby="bl">' + BUS.map(b => '<button data-b="' + b + '" aria-pressed="false">' + b + '</button>').join('') + '</div><p class="sub" style="margin:6px 0 0">AV: TV and audio. HA: ref, washer, kitchen. AC: aircon.</p><div style="height:16px"></div><button class="btn" id="ok" disabled>Continue</button></section>';
  const chk = () => { $('#ok').disabled = !key || !BUS.some(b => on[b]); };
  const draw = () => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean), L = LIST.filter(x => x[3] === $('#rg').value && (key ? x[0] === key : w.every(z => x[1].toLowerCase().indexOf(z) >= 0)));
    $('#sr').innerHTML = !key && !w.length ? '' : L.slice(0, 12).map(x => '<button class="row" data-k="' + esc(x[0]) + '"' + (key ? ' style="border-color:var(--blue);background:var(--blue-soft)"' : '') + '><b>' + esc(x[1]) + '</b><div class="s">TS: ' + esc(x[2]) + (key ? ' · tap to change' : '') + '</div></button>').join('') + (L.length > 12 ? '<p class="sub">' + (L.length - 12) + ' more. Type more of the name.</p>' : '') + (L.length ? '' : '<p class="sub" style="margin-top:8px">No store found. Check the region or ask your TS for the store name.</p>');
    document.querySelectorAll('#sr [data-k]').forEach(b => b.onclick = () => { key = key ? '' : b.dataset.k; $('#sq').hidden = !!key; draw(); }); chk();
  };
  $('#rg').onchange = e => { key = ''; q = ''; $('#sq').value = ''; $('#sq').hidden = false; $('#sb').hidden = !e.target.value; draw(); };
  $('#sq').oninput = e => { q = e.target.value; draw(); };
  document.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { on[b.dataset.b] = !on[b.dataset.b]; b.setAttribute('aria-pressed', on[b.dataset.b]); chk(); });
  $('#ok').onclick = () => { ME = { store: key, bus: BUS.filter(b => on[b]) }; set(MEK, ME); A = null; route(); };
}
function vPromo() {
  const s = A.stores[0], n = cnt(s, ['RECEIVED']), tr = cnt(s, ['TRANSIT']), nd = cnt(s, ['NEED', 'SHORT']), dn = cnt(s, ['DEPLOYED', 'GONE']), p = pendBu(s), rj = A.deployments.filter(d => d.review === 'REJECTED' && n && d.bus.some(b => ME.bus.indexOf(b) >= 0)).slice(0, 1);
  head(s.name, TITLE);
  $('#app').innerHTML = deadline() + rj.map(d => '<div class="note bad"><b>Please redo your photo:</b> ' + esc(d.revNote) + '</div>').join('') +
    '<button class="big' + (n ? '' : ' zero') + '" id="dp"' + (n ? '' : ' disabled') + '><div class="n">' + n + '</div><div><b>Deploy labels</b><span>' + (n ? 'Ready to install. Tap to submit with photo.' : 'Nothing to install right now') + '</span></div></button>' +
    '<section class="card"><h2>' + dn + ' of ' + s.lines.length + ' labels done</h2><p class="sub" style="margin:0">' + ME.bus.join(', ') + ' · TS: ' + esc(A.ts) + '</p>' + (tr ? '<span class="pill warn">' + tr + ' on the way. Your TS must confirm the package first.</span>' : '') + (nd ? '<span class="pill">' + nd + ' not yet sent by RMAS</span>' : '') + (p.length ? '<span class="pill bad">DOE survey not answered: ' + p.join(', ') + '</span>' : '') + '</section>' +
    '<a class="btn ghost" style="text-decoration:none" href="viewer.html#promoter">View my status</a><div style="height:10px"></div><button class="btn ghost" id="sw">Change store or BU</button>';
  $('#dp').onclick = () => go('deploy'); $('#sw').onclick = () => { ME = null; A = null; set(MEK, null); go('home'); };
}

function vHome() {
  head(ME.ts, TITLE);
  const w = waiting(), r = ready(), all = A.stores.reduce((n, s) => n + s.lines.length, 0), dep = A.stores.reduce((n, s) => n + cnt(s, ['DEPLOYED', 'GONE']), 0);
  const rej = A.deployments.filter(d => d.review === 'REJECTED' && ready().some(s => s.key === d.key)), ns = A.stores.filter(s => pendBu(s).length);
  $('#app').innerHTML = deadline() +
    '<button class="big' + (w.length ? '' : ' zero') + '" data-h="receive"><div class="n">' + w.length + '</div><div><b>Receive labels</b><span>' + (w.length ? pl(w.length, 'package') + ' to confirm with photo' : 'No package waiting') + '</span></div></button>' +
    '<button class="big' + (r.length ? '' : ' zero') + '" data-h="deploy"><div class="n">' + r.length + '</div><div><b>Deploy in store</b><span>' + (r.length ? pl(r.length, 'store') + ' with labels ready to install' : 'No store with labels to install') + '</span></div></button>' +
    (rej.length ? '<div class="note bad"><b>Please redo:</b> ' + rej.map(d => esc(d.store) + ' - ' + esc(d.revNote)).join('<br>') + '</div>' : '') +
    '<section class="card"><h2>' + dep.toLocaleString() + ' of ' + all.toLocaleString() + ' labels done</h2><p class="sub" style="margin:0">' + pl(A.stores.length, 'store') + ' assigned to you.</p></section>' +
    (ns.length ? '<details class="card"><summary>' + pl(ns.length, 'store') + ' still without a complete DOE survey</summary><p class="sub">Labels cannot be prepared for these until the survey is answered.</p>' + ns.map(s => '<div class="m"><div class="i">' + esc(s.name) + '<div class="d">Pending: ' + pendBu(s).join(', ') + '</div></div></div>').join('') + '</details>' : '') +
    '<a class="btn ghost" style="text-decoration:none" href="viewer.html">View my status</a><div style="height:10px"></div><button class="btn ghost" id="sw">Change TS</button>';
  document.querySelectorAll('[data-h]').forEach(b => b.onclick = () => go(b.dataset.h));
  $('#sw').onclick = () => { ME = null; A = null; set(MEK, null); route(); };
}

/* ---------- 1. RECEIVE ---------- */
function vReceiveList() {
  head(ME.ts, 'Receive labels', true);
  const w = waiting(), d = A.dispatches.filter(x => x.status !== 'IN TRANSIT');
  const row = x => '<button class="row" ' + (x.status === 'IN TRANSIT' ? 'data-d="' + esc(x.id) + '"' : 'disabled') + '><b>' + pl(x.qty, 'label') + ' · ' + x.bus.join(', ') + '</b><div class="s">From ' + esc(x.source) + ' · sent ' + D8(x.sent) + (x.eta ? ' · expected ' + D8(x.eta) : '') + '</div><div class="s">' + esc([x.method, x.courier, x.track].filter(Boolean).join(' · ')) + '</div><div class="s">' + esc(x.id) + '</div>' +
    (x.status === 'IN TRANSIT' ? '<span class="pill warn">Not yet confirmed</span>' + (/^Receipt returned/.test(x.anote) ? '<span class="pill bad">' + esc(x.anote) + '</span>' : '') : '<span class="pill ok">Received ' + D8(x.recDate) + ' · ' + x.recQty + '/' + x.qty + '</span>' + (x.short ? '<span class="pill bad">Short: ' + esc(x.short) + '</span>' : '')) + '</button>';
  $('#app').innerHTML = (w.length ? '<p class="sub" style="margin-top:14px">Tap a package once it is in your hands.</p>' + w.map(row).join('') : '<div class="card"><h2>Nothing to receive</h2><p class="sub" style="margin:0">A package appears here when RMAS records it as sent.</p></div>') +
    (d.length ? '<details><summary>Received (' + d.length + ')</summary>' + d.map(row).join('') + '</details>' : '');
  document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => go('receive/' + b.dataset.d));
}
function vReceive(id) {
  const d = A.dispatches.find(x => x.id === id && x.status === 'IN TRANSIT'); if (!d) return go('receive');
  F = Object.assign({ kind: 'r', key: 'r:' + id, token: uid(), name: get(NMK) || '', date: A.today, qty: {}, photos: [], note: '' }, get('r:' + id) || {}); F.d = d; F.ref = id; F.kindP = 'RECEIPT';
  head('From ' + d.source, 'Confirm ' + pl(d.qty, 'label'), true); $('#ref').hidden = true;
  $('#app').innerHTML = '<section class="card"><h2>1. Count the labels</h2><p class="sub">Lower the number if a label is missing or damaged. RMAS will send it again.</p>' + BUS.map(b => { const g = (d.models || []).filter(m => m[0] === b); return g.length ? '<h3 style="margin:14px 0 4px;font-size:15px">' + BN[b] + '</h3>' + g.map(m => { const k = m[0] + '|' + m[1]; return '<div class="m"><div class="i"><div class="c">' + esc(m[1]) + '</div><div class="d">' + esc(A.desc[k] || '') + '</div></div><div class="qty" data-k="' + esc(k) + '" data-max="' + m[2] + '"><button data-s="-1" aria-label="One less ' + esc(m[1]) + '">−</button><span></span><button data-s="1" aria-label="One more ' + esc(m[1]) + '">+</button></div></div>'; }).join('') : ''; }).join('') + '</section>' +
    '<section class="card"><h2>2. Photo proof</h2><p class="sub">Show the package and the labels inside.</p><div class="ph" data-bu=""></div></section>' +
    '<section class="card"><h2>3. Receipt details</h2><label class="f" for="nm">Received by</label><input type="text" id="nm" autocomplete="name" value="' + esc(F.name) + '"><label class="f" for="dt">Date received</label><input type="date" id="dt" min="' + d.sent + '" max="' + A.today + '" value="' + F.date + '"><label class="f" for="nt">Note (optional)</label><textarea id="nt" rows="2">' + esc(F.note) + '</textarea></section>';
  const qd = () => document.querySelectorAll('.qty').forEach(q => { const mx = +q.dataset.max, v = F.qty[q.dataset.k] == null ? mx : F.qty[q.dataset.k], s = q.querySelector('span'); s.textContent = v + ' / ' + mx; s.className = v < mx ? 'less' : ''; });
  document.querySelectorAll('.qty button').forEach(b => b.onclick = () => { const q = b.parentNode, mx = +q.dataset.max, v = F.qty[q.dataset.k] == null ? mx : F.qty[q.dataset.k]; F.qty[q.dataset.k] = Math.max(0, Math.min(mx, v + +b.dataset.s)); qd(); save(); });
  bind(); qd(); photos(); state();
}

/* ---------- 2. DEPLOY ---------- */
function vDeployList() {
  head(ME.ts, 'Deploy in store', true);
  const draw = () => {
    const q = Q.toLowerCase(), L = A.stores.filter(s => !q || s.name.toLowerCase().indexOf(q) >= 0), r = L.filter(s => cnt(s, ['RECEIVED'])), other = L.filter(s => !cnt(s, ['RECEIVED']));
    const row = s => { const n = cnt(s, ['RECEIVED']), dn = cnt(s, ['DEPLOYED', 'GONE']), tr = cnt(s, ['TRANSIT']), nd = cnt(s, ['NEED', 'SHORT']), p = pendBu(s);
      return '<button class="row" data-s="' + s.key + '"' + (n || cnt(s, ['SHORT']) ? '' : ' disabled') + '><b>' + esc(s.name) + '</b>' + (n ? '<span class="pill blue">' + n + ' ready to install</span>' : '') + (dn ? '<span class="pill ok">' + dn + ' done</span>' : '') + (tr ? '<span class="pill warn">' + tr + ' on the way</span>' : '') + (nd ? '<span class="pill">' + nd + ' not yet sent</span>' : '') + (p.length ? '<span class="pill bad">No survey: ' + p.join(', ') + '</span>' : '') + (!s.lines.length && !p.length ? '<span class="pill ok">No label needed</span>' : '') + '</button>'; };
    $('#sl').innerHTML = (r.length ? r.map(row).join('') : '<div class="card"><h2>' + (q ? 'No matching store is ready' : 'No store is ready yet') + '</h2><p class="sub" style="margin:0">Confirm your package under Receive labels first. The stores then appear here.</p></div>') + (other.length ? '<details' + (q ? ' open' : '') + '><summary>Other stores (' + other.length + ')</summary>' + other.map(row).join('') + '</details>' : '');
    document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => go('deploy/' + b.dataset.s));
  };
  $('#app').innerHTML = '<div style="height:12px"></div><input type="search" id="q" aria-label="Search store" placeholder="Search store" value="' + esc(Q) + '"><div id="sl"></div>'; $('#q').oninput = e => { Q = e.target.value; draw(); }; draw();
}
function vDeploy(key) {
  const s = A.stores.find(x => x.key === key); if (!s) return go('deploy');
  const dk = (PROMO ? 'pd:' : 'd:') + key;
  F = Object.assign({ kind: 'd', token: uid(), name: get(NMK) || '', st: {}, photos: [], note: '' }, get(dk) || {}); F.key = dk; F.role = PROMO ? 'Promoter' : 'TS'; F.s = s; F.ref = key; F.kindP = 'DEPLOY';
  head('Deploy in store', s.name, true); $('#ref').hidden = true;
  const can = l => l[2] === 'RECEIVED' || l[2] === 'SHORT'; Object.keys(F.st).forEach(k => { if (!s.lines.some(l => can(l) && l[0] + '|' + l[1] === k)) delete F.st[k]; });
  const done = s.lines.filter(l => l[2] === 'DEPLOYED' || l[2] === 'GONE'), wait = s.lines.filter(l => l[2] === 'TRANSIT' || l[2] === 'NEED');
  $('#app').innerHTML = BUS.map(b => { const g = s.lines.filter(l => l[0] === b && can(l)); if (!g.length) return ''; return '<section class="card"><div class="hd"><h2>' + BN[b] + '</h2><button class="link" data-all="' + b + '">Tick all</button></div><p class="sub">Tick each model once the new label is on the unit.</p>' +
      g.map(l => { const k = l[0] + '|' + l[1]; return '<div class="m"><label><input type="checkbox" data-k="' + esc(k) + '"><span class="i"><span class="c">' + esc(l[1]) + '</span><span class="d" style="display:block">' + esc(A.desc[k] || '') + (l[2] === 'SHORT' ? ' Reported short. Tick only if you have this label.' : '') + '</span></span></label><button class="gone" data-g="' + esc(k) + '" aria-pressed="false">Not on display</button></div>'; }).join('') +
      '<h3 style="margin:14px 0 0;font-size:15px">Photo execution for ' + b + '</h3><p class="sub" style="margin:2px 0 0">The label must be readable and the unit visible.</p><div class="ph" data-bu="' + b + '"></div></section>'; }).join('') +
    '<section class="card"><h2>Submitted by</h2><label class="f" for="nm">' + (PROMO ? 'Promoter' : 'TS') + ' name</label><input type="text" id="nm" autocomplete="name" value="' + esc(F.name) + '"><label class="f" for="nt">Note (optional)</label><textarea id="nt" rows="2">' + esc(F.note) + '</textarea></section>' +
    (wait.length ? '<details class="card"><summary>Not yet with you (' + wait.length + ')</summary>' + wait.map(l => '<div class="m"><div class="i"><div class="c">' + esc(l[1]) + '</div><div class="d">' + l[0] + ' · ' + (l[2] === 'TRANSIT' ? PROMO ? 'on the way, waiting for your TS to confirm' : 'on the way, confirm under Receive labels' : 'not yet sent by RMAS') + '</div></div></div>').join('') + '</details>' : '') +
    (done.length ? '<details class="card"><summary>Already done (' + done.length + ')</summary>' + done.map(l => '<div class="m"><div class="i"><div class="c">' + esc(l[1]) + '</div><div class="d">' + l[0] + ' · ' + (l[2] === 'GONE' ? 'not on display' : 'deployed') + '</div></div></div>').join('') + '</details>' : '');
  const dr = () => { document.querySelectorAll('[data-k]').forEach(i => i.checked = F.st[i.dataset.k] === 'D'); document.querySelectorAll('[data-g]').forEach(i => i.setAttribute('aria-pressed', F.st[i.dataset.g] === 'G')); state(); };
  document.querySelectorAll('[data-k]').forEach(i => i.onchange = () => { if (i.checked) F.st[i.dataset.k] = 'D'; else delete F.st[i.dataset.k]; save(); dr(); });
  document.querySelectorAll('[data-g]').forEach(i => i.onclick = () => { if (F.st[i.dataset.g] === 'G') delete F.st[i.dataset.g]; else F.st[i.dataset.g] = 'G'; save(); dr(); });
  document.querySelectorAll('[data-all]').forEach(i => i.onclick = () => { s.lines.filter(l => l[0] === i.dataset.all && l[2] === 'RECEIVED').forEach(l => { const k = l[0] + '|' + l[1]; if (F.st[k] !== 'G') F.st[k] = 'D'; }); save(); dr(); });
  bind(); photos(); dr();
}

/* ---------- shared form parts ---------- */
function save() { const x = Object.assign({}, F); delete x.d; delete x.s; x.photos = x.photos.filter(p => p.id); set(F.key, x); }
function bind() {
  const f = F; $('#nm').oninput = e => { f.name = e.target.value; set(NMK, f.name); save(); state(); }; $('#nt').oninput = e => { f.note = e.target.value; save(); };
  if ($('#dt')) $('#dt').onchange = e => { f.date = e.target.value; save(); state(); };
}
function photos() {
  document.querySelectorAll('.ph').forEach(box => {
    const bu = box.dataset.bu, L = F.photos.filter(p => p.bu === bu); box.classList.toggle('has', L.length > 0);
    box.innerHTML = L.map(p => '<figure class="' + (p.id ? '' : 'up') + '"><img src="' + p.th + '" alt="Proof photo">' + (p.id ? '<button data-x="' + p.id + '" aria-label="Remove photo">×</button>' : '') + '</figure>').join('') + '<label class="add"><span>' + (L.length ? '+ Add' : 'Take or choose a photo') + '</span><input type="file" accept="image/*" multiple></label>';
    box.querySelector('input').onchange = e => addPhotos([...e.target.files], bu);
    box.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { F.photos = F.photos.filter(p => p.id !== b.dataset.x); save(); photos(); state(); });
  });
}
async function shrink(file, lines) {
  const u = URL.createObjectURL(file), im = new Image();
  await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error('This file is not a photo the phone can read.')); im.src = u; });
  const mk = (max, q, stamp) => { const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s)); const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
    if (stamp) { const f = Math.max(12, Math.round(c.width / 46)), h = f * 1.4 * lines.length + f * .8; x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, c.height - h, c.width, h); x.fillStyle = '#fff'; x.font = '600 ' + f + 'px sans-serif'; lines.forEach((t, i) => x.fillText(t, f * .6, c.height - h + f * 1.4 * (i + 1) - f * .05, c.width - f * 1.2)); }
    return c.toDataURL('image/jpeg', q); };
  const r = { full: mk(1400, .78, true), th: mk(180, .6) }; URL.revokeObjectURL(u); return r;
}
async function hashOf(file) { try { const h = await crypto.subtle.digest('SHA-256', await file.arrayBuffer()); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); } catch (e) { return ''; } }
async function addPhotos(files, bu) {
  const f = F;
  for (const file of files.slice(0, 8)) {
    const p = { bu, id: null, th: '' }; UP++; state();
    try {
      const who = f.kind === 'r' ? f.ref + ' · ' + ME.ts : f.s.name + ' · ' + bu, hash = await hashOf(file), im = await shrink(file, [who, 'Uploaded ' + new Date().toLocaleString('en-PH')]);
      p.th = im.th; f.photos.push(p); if (F === f) photos();
      let r; for (let i = 0; i < 3; i++) { r = await post({ action: 'photo', kind: f.kindP, ref: f.ref, bu, photo: im.full, hash }, 90000); if (r.ok || (r.code !== 'NET' && r.code !== 'ERROR')) break; }
      if (!r.ok) throw new Error(r.error); p.id = r.id; if (F === f) save();
    } catch (e) { f.photos = f.photos.filter(x => x !== p); toast('Photo not uploaded. ' + e.message, 'bad'); }
    UP--; if (F === f) { photos(); state(); }
  }
}
function missing() {
  if (UP) return 'Photo is uploading…';
  if (F.kind === 'd') {
    const k = Object.keys(F.st); if (!k.length) return 'Tick the models with the new label';
    const np = BUS.filter(b => k.some(x => F.st[x] === 'D' && x.slice(0, 2) === b) && !F.photos.some(p => p.bu === b && p.id)); if (np.length) return 'Add a photo for ' + np.join(', ');
    if (!F.name.trim()) return 'Enter your name';
  } else {
    if (!F.photos.some(p => p.id)) return 'Add a photo of the labels'; if (!F.name.trim()) return 'Enter who received the labels'; if (!F.date) return 'Enter the date received';
  }
  return '';
}
function state() {
  if (!F) return; const w = missing(), n = F.kind === 'd' ? Object.keys(F.st).length : F.d.models.reduce((a, m) => a + (F.qty[m[0] + '|' + m[1]] == null ? m[2] : F.qty[m[0] + '|' + m[1]]), 0);
  nav(BUSY ? 'Sending…' : F.kind === 'd' ? 'Submit ' + (n ? pl(n, 'model') : '') : 'Confirm ' + pl(n, 'label') + ' received', w, !!w || BUSY);
}
$('#go').onclick = async () => {
  if (!F || BUSY || missing()) return; BUSY = true; state(); const f = F;
  const r = await post(f.kind === 'r' ? { action: 'receive', id: f.ref, token: f.token, name: f.name, date: f.date, qty: f.qty, photos: f.photos.map(p => p.id), note: f.note }
    : { action: 'deploy', storeKey: f.ref, token: f.token, name: f.name, role: f.role, items: Object.keys(f.st).map(k => [k.slice(0, 2), k.slice(3), f.st[k]]), photos: f.photos.map(p => p.id), note: f.note }, 90000);
  BUSY = false;
  if (!r.ok) { state(); toast(r.error, 'bad'); return; }
  set(f.key, null); toast(f.kind === 'r' ? 'Receipt saved. You can now deploy these labels.' : 'Saved. Reference ' + r.deployment.id, 'ok'); A = null; go(f.kind === 'r' ? 'receive' : PROMO ? 'home' : 'deploy');
};
route();
