// Highrise Hustle: panels and buttons
let view = null, sheetBusy = false;
const sheet = $('sheet'), sb = $('sb');

function openView(v) { view = v; sel = v.k === 'floor' ? v.id : null; render(); sheet.classList.add('open'); sheet.scrollTop = 0 }
function closeSheet() { view = null; sel = null; sheet.classList.remove('open') }
function render() { if (!view) return; reindex(); sb.innerHTML = VIEWS[view.k](view); refreshCosts() }
function refreshCosts() { sb.querySelectorAll('[data-cost]').forEach(b => b.disabled = S.coins < +b.dataset.cost) }
sheet.addEventListener('pointerdown', () => sheetBusy = true);
addEventListener('pointerup', () => setTimeout(() => sheetBusy = false, 250));
$('sx').onclick = closeSheet;
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet() });

// ---- small HTML helpers ----
const av = r => `<span class="av" style="--k:${r.look[0]};--h:${r.look[1]};--c:${r.look[2]}"></span>`;
const chip = s => `<span class="chip" style="background:${SKILLS[s].c}">${SKILLS[s].n}</span>`;
const heart = t => `<span class="heart">♥ ${esc(TYPES[t].name)}</span>`;
const btn = (a, v, label, cost, cls = '') => `<button class="${cls}" data-a="${a}" data-v="${v}"${cost != null ? ` data-cost="${Math.ceil(cost)}"` : ''}>${label}</button>`;
const seg = (a, id, opts, cur) => `<div class="seg">${opts.map(([v, n]) => `<button data-a="${a}" data-v="${id},${v}" class="${String(v) === String(cur) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
const per = v => (v < 10 ? v.toFixed(1) : fmt(v)) + '/s';
const fname = f => `${TYPES[f.type].name} · floor ${floorIndex(f) + 1}`;
const bar = (v, c) => `<span class="bar"><i style="width:${clamp(v, 0, 1) * 100}%;background:${c || '#7ef08a'}"></i></span>`;
function fitTags(r, f) {
  const t = [];
  if (r.passion === f.type) t.push('<span class="tag good">Dream job ×1.5</span>');
  t.push(r.skill === TYPES[f.type].skill ? '<span class="tag good">Right skill</span>' : '<span class="tag bad">Wrong skill ×0.6</span>');
  return t.join('');
}
function personRow(r, extra, right) {
  const mood = r.home != null || r.job != null ? ` <small class="mood" style="color:${moodColor(r.mood)}">mood ${Math.round(r.mood)}</small>` : '';
  return `<div class="row">${av(r)}<div class="t"><b>${esc(r.name)} <small>Lv ${r.lvl}</small>${mood}</b><span>${chip(r.skill)} ${heart(r.passion)}${r.traits?.length ? ' ' + traitTags(r) : ''}</span>${extra ? `<span>${extra}</span>` : ''}</div>${right || ''}</div>`;
}
let traitTags = () => '';   // filled in by a later phase

function upgradeRow(f, what) {
  if (f.level >= MAXLV) return `<div class="row"><div class="t"><b>Fully upgraded</b><span>Level ${MAXLV}</span></div></div>`;
  return `<div class="row"><div class="t"><b>Upgrade to level ${f.level + 1}</b><span>${what}</span></div>${btn('up', f.id, fmt(upCost(f)), upCost(f))}</div>`;
}

const VIEWS = {
  build() {
    const n = S.floors.length + 1;
    return `<h2>Build floor ${n}</h2><p>Homes bring residents. Businesses need staff, stock and the right opening hours.</p>` +
      Object.entries(TYPES).filter(([k]) => k !== 'lobby').map(([k, T]) => {
        const ok = unlocked(k), c = buildCost(k);
        const kind = T.kind === 'home' ? 'Homes' : T.kind === 'fac' ? 'Facility' : `Business · needs ${SKILLS[T.skill].n} staff`;
        return `<div class="row${ok ? '' : ' locked'}"><div class="sw" style="background:${T.body}">${T.name[0]}</div><div class="t"><b>${T.name}</b><span class="k">${kind}</span><span>${ok ? T.desc : unlockText(k)}</span></div>${ok ? btn('build', k, fmt(c), c) : '<button disabled>Locked</button>'}</div>`;
      }).join('');
  },

  floor(v) {
    const f = floorById(v.id); if (!f) return '';
    const T = TYPES[f.type], i = floorIndex(f);
    let h = `<h2>${T.name} <small>floor ${i + 1} · level ${f.level}</small></h2><p>${T.desc}</p>`;
    if (T.kind === 'lobby') {
      h += `<div class="stats"><div>Tips<b>${per(tipRate(f))}</b></div><div>Population<b>${population()}</b></div><div>Holds<b>${fmt(capOf(f))}</b></div></div>`;
      h += upgradeRow(f, '+30% tips');
    }
    if (T.kind === 'home') {
      const rs = homeOf(f);
      h += `<div class="stats"><div>Residents<b>${rs.length}/${aptCap(f)}</b></div><div>Rent<b>${per(homeRate(f))}</b></div><div>Holds<b>${fmt(capOf(f))}</b></div></div>`;
      const mf = moodFactors(f);
      h += `<h3>Mood</h3><p class="note">Happy residents pay up to 40% more rent. Very unhappy ones move out.</p><div class="factors">${mf.map(([n, v]) => `<span class="${v > 0 ? 'good' : v < 0 ? 'bad' : ''}">${n} <b>${v > 0 ? '+' : ''}${v}</b></span>`).join('')}</div>`;
      h += `<h3>Residents</h3><p class="note">Employed residents pay 30% more rent, and 70% more if they work their dream job.</p>`;
      h += rs.map(r => { const j = r.job != null && floorById(r.job);
        return personRow(r, j ? `Works at ${fname(j)}` : 'Looking for work', j ? btn('floorV', j.id, 'Visit', null, 'ghost') : btn('assignV', r.id, 'Find job')) }).join('') || '<p class="note">Nobody yet. New residents move in every few seconds while there is room.</p>';
      h += upgradeRow(f, `+30% rent${(f.level + 1) % 3 === 0 ? ', room for one more resident' : ''}`);
    }
    if (T.kind === 'biz') h += bizPanel(f);
    if (T.kind === 'fac') h += facPanel(f);
    h += conditionPanel(f);
    return h;
  },

  hire(v) {
    const f = floorById(v.id), T = TYPES[f.type], fac = T.kind === 'fac', role = v.role || 'janitor';
    const free = S.res.filter(r => r.job == null && r.home != null).sort((a, b) => fit(b, f) - fit(a, f) || b.lvl - a.lvl);
    let h = `<h2>Hire for ${fname(f)}</h2>`;
    if (fac) h += `<p>Any skill can do building work. Choose the job first. ${staffOf(f).length}/3 slots filled.</p>${seg('role', f.id, Object.entries(ROLES).map(([k, r]) => [k, r.n]), role)}<p class="note">${ROLES[role].d}</p>`;
    else h += `<p>Best fit: ${SKILLS[T.skill].n} skill, and anyone whose dream job is a ${T.name}. ${staffOf(f).length}/3 slots filled.</p>`;
    const tags = r => fac ? '' : fitTags(r, f) + ' · ';
    const rv = fac ? ',' + role : '';
    h += `<h3>Residents looking for work</h3>`;
    h += free.map(r => personRow(r, tags(r) + `wage ${per(wage(r))}`, btn('assign', `${r.id},${f.id}${rv}`, 'Hire'))).join('') || '<p class="note">No unemployed residents. Build more apartments, or hire from the job board.</p>';
    h += `<h3>Job board</h3><p class="note">Commuters cost a signing fee and 25% higher wages. New candidates every morning.</p>`;
    h += S.board.map((c, k) => personRow(c, tags(c) + `wage ${per(wage(c))}`, btn('board', `${k},${f.id}${rv}`, fmt(boardFee(c)), boardFee(c)))).join('') || '<p class="note">Everyone has been hired today. Check back tomorrow.</p>';
    h += btn('floorV', f.id, '← Back to the floor', null, 'ghost wide');
    return h;
  },

  assign(v) {
    const r = S.res.find(p => p.id === v.id); if (!r) return '';
    const fl = S.floors.filter(f => isBiz(f) && staffOf(f).length < 3).sort((a, b) => fit(r, b) - fit(r, a));
    let h = `<h2>Find a job for ${esc(r.name)}</h2><p>${chip(r.skill)} ${heart(r.passion)}</p>`;
    h += fl.map(f => `<div class="row"><div class="sw" style="background:${TYPES[f.type].body}">${TYPES[f.type].name[0]}</div><div class="t"><b>${fname(f)}</b><span>${fitTags(r, f)} · ${staffOf(f).length}/3 staff</span></div>${btn('assign', `${r.id},${f.id}`, 'Assign')}</div>`).join('')
      || '<p class="note">No business has a free slot. Build a café, office or shop first.</p>';
    return h + btn('people', 'free', '← All people', null, 'ghost wide');
  },

  people(v) {
    const tab = v.tab || 'free';
    const list = S.res.filter(r => tab === 'all' || (tab === 'free' ? r.job == null : r.job != null));
    let h = `<h2>People</h2><p>${population()} residents · ${S.res.filter(r => r.job != null).length} employed · ${S.res.filter(r => r.home == null).length} commuters</p>`;
    h += seg('people', '', [['free', 'Looking for work'], ['work', 'Working'], ['all', 'Everyone']], tab).replace(/data-v=",/g, 'data-v="');
    h += list.map(r => { const j = r.job != null && floorById(r.job), home = r.home != null && floorById(r.home);
      const where = (j ? `Works at ${fname(j)}` : 'Looking for work') + (home ? ` · lives on floor ${floorIndex(home) + 1}` : ' · commuter');
      return personRow(r, where, j ? btn('floorV', j.id, 'Visit', null, 'ghost') : btn('assignV', r.id, 'Find job')) }).join('') || '<p class="note">Nobody here.</p>';
    return h;
  },

  rating() {
    let h = `<h2>Tower rating</h2><p>${stars(S.stars)} Stars unlock new kinds of floor and attract residents faster.</p>`;
    for (let s = 2; s <= 5; s++) {
      const unl = Object.keys(TYPES).filter(k => TYPES[k].unlock === s - 1).map(k => TYPES[k].name).join(', ');
      h += `<h3>${s} stars ${S.stars >= s ? '<span class="tag good">Earned</span>' : ''}</h3>${unl ? `<p class="note">Unlocks: ${unl}</p>` : ''}`;
      if (S.stars < s) h += `<div class="factors">${STAR_REQ[s].map(q => { const m = METRIC[q[0]], ok = metReq(q);
        return `<span class="${ok ? 'good' : 'bad'}">${m.n}: ${m.f(m.v())} / ${q[1]} <b>${ok ? '✓' : '✗'}</b></span>` }).join('')}</div>`;
    }
    return h;
  },
  tower() {
    const L = S.led, row = (n, k, sign) => `<tr><td>${n}</td><td>${sign}${fmt(L.d[k])}</td><td>${L.y ? sign + fmt(L.y[k]) : '–'}</td></tr>`;
    const net = l => l.rent + l.sales + l.tips - l.wages - l.stock;
    let h = `<h2>Tower office</h2><p>Day ${S.day}. Your books, your people and the building itself.</p>`;
    h += `<div class="stats"><div>Floors<b>${S.floors.length}</b></div><div>Residents<b>${population()}</b></div><div>Staff<b>${S.res.filter(r => r.job != null).length}</b></div></div>`;
    h += `<h3>Ledger</h3><table class="led"><tr><th></th><th>Today</th><th>Yesterday</th></tr>${row('Rent', 'rent', '+')}${row('Sales', 'sales', '+')}${row('Lobby tips', 'tips', '+')}${row('Wages', 'wages', '−')}${row('Stock', 'stock', '−')}
      <tr class="net"><td>Profit</td><td>${fmt(net(L.d))}</td><td>${L.y ? fmt(net(L.y)) : '–'}</td></tr></table>`;
    h += `<h3>Rating</h3><div class="row"><div class="t"><b>${stars(S.stars)}</b><span>${S.stars < 5 ? 'See what the next star needs.' : 'Top rated tower.'}</span></div>${btn('rating', 0, 'Details', null, 'ghost')}</div>`;
    h += `<h3>Elevators</h3><p class="note">Average wait: ${S.avgWait.toFixed(1)} s. Waits over 12 s upset residents.</p>` + towerExtras();
    return h;
  }
};
let towerExtras = () => `<div class="row"><div class="t"><b>Faster motors · level ${S.elev.speed}</b><span>All cars move faster.</span></div>${btn('elevSpeed', 0, fmt(elevSpeedCost()), elevSpeedCost())}</div>` +
  (S.elev.cars < 4 ? `<div class="row"><div class="t"><b>Add a car · ${S.elev.cars}/4</b><span>Another shaft serves the whole tower.</span></div>${btn('elevCar', 0, fmt(carCost()), carCost())}</div>` : '');
const stars = n => '<span class="stars">' + '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i></span>';
function conditionPanel(f) {
  const cc = cleanCost(f), rc = repairCost(f);
  return `<h3>Condition</h3><div class="prod"><b>Clean</b><span>${Math.round((1 - f.dirt) * 100)}%</span>${bar(1 - f.dirt, f.dirt > .5 ? '#ff5a5a' : '#7ef08a')}${btn('clean', f.id, cc ? fmt(cc) : '—', cc || 1e18, 'mini')}</div>
    <div class="prod"><b>Repair</b><span>${f.broken ? 'Broken' : Math.round((1 - f.wear) * 100) + '%'}</span>${bar(1 - f.wear, f.wear > .6 ? '#ff5a5a' : '#8fd3ff')}${btn('repair', f.id, rc ? fmt(rc) : '—', rc || 1e18, 'mini')}</div>
    <p class="note">Dirt drives customers away and upsets residents. Fully worn floors break. Building staff from a staff room do this for free.</p>`;
}
function facPanel(f) {
  const st = staffOf(f);
  let h = `<div class="status ${f.unpaid ? 'off' : 'on'}">${f.unpaid ? 'Unpaid wages' : 'On duty'} · wages ${per(st.reduce((a, r) => a + wage(r), 0))}</div><h3>Building staff ${st.length}/3</h3>`;
  for (let k = 0; k < 3; k++) {
    const r = st[k];
    if (r) { const at = r.at != null && floorById(r.at);
      h += personRow(r, `<span class="chip" style="background:${ROLES[r.role].c}">${ROLES[r.role].n}</span> ${at ? 'working on floor ' + (floorIndex(at) + 1) : 'waiting for work'}`, btn('unassign', r.id, 'Let go', null, 'ghost')) }
    else h += `<div class="row empty"><div class="t"><b>Empty slot</b><span>Janitor, technician or security</span></div>${btn('hireV', f.id, 'Hire')}</div>`;
  }
  return h;
}

function bizPanel(f) {
  const T = TYPES[f.type], st = staffOf(f), cr = closedReason(f), n = nProducts(f);
  let h = `<div class="status ${cr ? 'off' : 'on'}">${cr ? cr : 'Open'} · selling ${per(bizRate(f))} · wages ${per(wageRate(f))}</div>`;
  h += `<h3>Staff ${st.length}/3</h3><p class="note">Each person unlocks one product. ${SKILLS[T.skill].n} skill works best; a dream job works 50% harder.</p>`;
  for (let k = 0; k < 3; k++) {
    const r = st[k];
    if (r) h += personRow(r, `${fitTags(r, f)} · wage ${per(wage(r))} ${r.lvl < 5 ? bar(r.xp / xpNeed(r), '#8fd3ff') : ''}`, btn('unassign', r.id, 'Let go', null, 'ghost'));
    else h += `<div class="row empty"><div class="t"><b>Empty slot</b><span>Unlocks ${T.products[k][0].toLowerCase()}</span></div>${btn('hireV', f.id, 'Hire')}</div>`;
  }
  h += `<h3>Products</h3>`;
  T.products.forEach(([name], p) => {
    h += `<div class="prod${p < n ? '' : ' locked'}"><b>${name}</b><span>${p < n ? fmt(unitPrice(f, p)) + ' each' : 'Needs ' + (p + 1) + ' staff'}</span>${p < n ? bar(f.stock[p] / stockMax(f), f.prem ? '#ffd34d' : null) + `<small>${Math.floor(f.stock[p])}/${stockMax(f)}</small>` : ''}</div>`;
  });
  if (f.restock) h += `<div class="status on">Delivery arriving in ${Math.ceil(f.restock.until - S.clock)}s${f.restock.prem ? ' (premium)' : ''}</div>`;
  else if (n) {
    const c0 = restockCost(f, false), c1 = restockCost(f, true);
    h += `<div class="two">${btn('restock', `${f.id},0`, `<b>Standard</b><small>15 s · ${fmt(c0)}</small>`, c0 || 1e18, 'alt')}${btn('restock', `${f.id},1`, `<b>Premium</b><small>40 s · ${fmt(c1)} · +60% price</small>`, c1 || 1e18, 'alt gold')}</div>`;
  }
  h += `<h3>Prices</h3>${seg('price', f.id, PRICE.map((p, k) => [k, p.n]), f.price)}<p class="note">Low prices bring 35% more customers. High prices earn 30% more per sale but scare people off.</p>`;
  h += `<h3>Opening hours</h3>${seg('hours', f.id, Object.entries(HOURS), f.hours)}<p class="note">Customers: ${Math.round(T.demand[0] * 100)}% by day, ${Math.round(T.demand[1] * 100)}% by night. Staff are only paid while open; 24 h shifts cost 25% more.</p>`;
  h += upgradeRow(f, '+25% prices, +15 stock per product');
  return h;
}

const ACT = {
  build(type) {
    const c = buildCost(type); if (S.coins < c || !unlocked(type)) return;
    S.coins -= c; const f = newFloor(type); f.born = now; S.floors.push(f); S.stats.built++; reindex();
    camTarget = Math.min(maxCam(), Math.max(camTarget, towerH() - (H - GROUND) * .55));
    blip(440); setTimeout(() => blip(880), 120); dust(S.floors.length - 1);
    onBuilt(f);
    openView({ k: 'floor', id: f.id });
  },
  up(id) { const f = floorById(+id), c = upCost(f); if (S.coins < c || f.level >= MAXLV) return; S.coins -= c; f.level++;
    pop(TX() + TW() / 2, floorY(floorIndex(f)) + FH / 2, 'Level ' + f.level, '#ffe27a'); blip(600); setTimeout(() => blip(900), 90) },
  restock(id, prem) { if (startRestock(floorById(+id), prem === '1')) blip(520) },
  price(id, k) { floorById(+id).price = +k },
  hours(id, h) { floorById(+id).hours = h },
  unassign(rid) { const r = S.res.find(p => p.id === +rid); if (r) unassign(r) },
  assign(rid, fid, role) { const r = S.res.find(p => p.id === +rid), f = floorById(+fid); if (r && f && assign(r, f, role)) { blip(700); openView({ k: 'floor', id: f.id }) } },
  board(k, fid, role) { const f = floorById(+fid); if (hireFromBoard(+k, f, role)) { blip(700); openView({ k: 'floor', id: f.id }) } },
  elevSpeed() { const c = elevSpeedCost(); if (S.coins < c) return; S.coins -= c; S.elev.speed++; blip(520) },
  floorV(id) { openView({ k: 'floor', id: +id }) },
  role(id, r) { openView({ k: 'hire', id: +id, role: r }) },
  rating() { openView({ k: 'rating' }) },
  clean(id) { if (cleanNow(floorById(+id))) blip(600) },
  repair(id) { if (repairNow(floorById(+id))) blip(500) },
  elevCar() { const c = carCost(); if (S.coins < c || S.elev.cars >= 4) return; S.coins -= c; S.elev.cars++; blip(520) },
  hireV(id) { openView({ k: 'hire', id: +id }) },
  assignV(id) { openView({ k: 'assign', id: +id }) },
  people(tab) { openView({ k: 'people', tab }) }
};
let onBuilt = () => {};
sb.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  ACT[b.dataset.a](...String(b.dataset.v).split(','));
  render(); hud(); save();
});
$('bBuild').onclick = () => openView({ k: 'build' });
$('bPeople').onclick = () => openView({ k: 'people', tab: 'free' });
$('bTower').onclick = () => openView({ k: 'tower' });
$('clock').onclick = () => openView({ k: 'rating' });

// ---- heads-up display and messages ----
let netRate = 0;
function hud() {
  $('coins').textContent = fmt(S.coins);
  $('rate').textContent = (netRate >= 0 ? '+' : '') + (Math.abs(netRate) < 100 ? netRate.toFixed(1) : fmt(netRate)) + ' / sec';
  const hh = Math.floor(S.t * 24), mm = Math.floor((S.t * 24 % 1) * 60);
  $('clock').innerHTML = `${stars(S.stars)}<span>Day ${S.day} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</span>`;
  const free = S.res.filter(r => r.job == null && r.home != null).length;
  $('bPeopleC').textContent = free ? `${free} need work` : `${S.res.length} people`;
  hudExtras();
}
let hudExtras = () => {};
const queue = []; let toastOn = false;
function toast(m, quiet) {
  if (quiet && (toastOn || queue.length)) return;
  queue.push(m); if (!toastOn) nextToast();
}
function nextToast() {
  const m = queue.shift(); if (!m) { toastOn = false; return }
  toastOn = true; const t = $('toast'); t.textContent = m; t.classList.add('on');
  setTimeout(() => { t.classList.remove('on'); setTimeout(nextToast, 300) }, 2600);
}

// ---- sound ----
let ac = null;
function blip(freq) {
  if (S.mute) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = freq;
    o.frequency.exponentialRampToValueAtTime(freq * 1.5, ac.currentTime + .08); g.gain.value = .08; g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .18);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .2) } catch (e) {}
}
$('mute').onclick = () => { S.mute = !S.mute; $('mute').textContent = S.mute ? '🔇' : '🔊'; save() };
