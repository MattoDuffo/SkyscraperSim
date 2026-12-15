// Highrise Hustle: economy and simulation (no drawing here)
const isDay = () => S.t > .25 && S.t < .75;
const unlocked = k => S.stars > TYPES[k].unlock;
const unlockText = k => `Needs a ${TYPES[k].unlock + 1}-star tower`;

const lvPrice = f => 1 + .25 * (f.level - 1);
const wage = r => .22 * (1 + .15 * (r.lvl - 1)) * (r.home == null && !r.legend ? 1.25 : 1) * siteMod('wage');
const xpNeed = r => 90 * r.lvl;
const buildCost = type => Math.ceil(30 * Math.pow(1.3, S.floors.length - 1) * TYPES[type].cost);
const upCost = f => Math.ceil(45 * Math.max(.8, TYPES[f.type].cost) * Math.pow(1.75, f.level) * (1 + floorIndex(f) * .04));
const elevSpeedCost = () => Math.ceil(300 * Math.pow(2.2, S.elev.speed));
const boardFee = c => Math.ceil(60 * c.lvl * c.lvl * (1 + S.floors.length * .08));

let IX = { job: {}, home: {}, floor: {}, idx: {} };
function reindex() {
  IX = { job: {}, home: {}, floor: {}, idx: {} };
  S.floors.forEach((f, i) => { IX.floor[f.id] = f; IX.idx[f.id] = i });
  for (const r of S.res) {
    if (r.job != null) (IX.job[r.job] ??= []).push(r);
    if (r.home != null) (IX.home[r.home] ??= []).push(r);
  }
}
const staffOf = f => IX.job[f.id] || [];
const homeOf = f => IX.home[f.id] || [];
const floorById = id => IX.floor[id];
const floorIndex = f => IX.idx[f.id] ?? S.floors.indexOf(f);
const population = () => S.res.filter(r => r.home != null).length;
const isBiz = f => TYPES[f.type].kind === 'biz';

// ---- businesses ----
const hoursOk = f => f.hours === '24' || (f.hours === 'day') === isDay();
const nProducts = f => Math.min(3, staffOf(f).length);
function closedReason(f) {
  if (f.broken) return 'Broken';
  if (f.film > S.clock) return 'Film shoot';
  if (!staffOf(f).some(r => !r.train)) return staffOf(f).length ? 'Staff in training' : 'No staff';
  if (f.unpaid) return 'Unpaid wages';
  if (!hoursOk(f)) return 'Closed for the ' + (isDay() ? 'day' : 'night');
  return '';
}
function workPower(r, f) {
  if (r.train) return 0;
  return traitPower(r) * (r.legend ? 1.25 : 1) * (r.skill === TYPES[f.type].skill ? 1 : .6) * (r.passion === f.type ? 1.5 : 1) * (1 + .1 * (r.lvl - 1));
}
const power = f => staffOf(f).reduce((a, r) => a + workPower(r, f), 0);
const demand = f => TYPES[f.type].demand[isDay() ? 0 : 1] * PRICE[f.price].d * (1 - .5 * (f.dirt || 0)) * siteDemand(f.type);
const sellRate = f => .08 * power(f) * demand(f) * saleBoost() * (f.hype > S.clock ? 1.5 : 1);                  // units per second, per product
const unitPrice = (f, p) => TYPES[f.type].products[p][1] * lvPrice(f) * PRICE[f.price].p * (f.prem ? 1.6 : 1) * (floorHas(f, 'Charming') ? 1.1 : 1);
const restockTime = prem => (prem ? 40 : 15) * (1 - .1 * (head('com')?.lvl || 0));
function restockCost(f, prem) {
  let c = 0; const n = nProducts(f);
  for (let p = 0; p < n; p++) c += (stockMax(f) - f.stock[p]) * TYPES[f.type].products[p][1] * lvPrice(f) * (prem ? .75 : .3);
  return Math.ceil(c);
}
function startRestock(f, prem) {
  const c = restockCost(f, prem);
  if (f.restock || !nProducts(f) || c <= 0 || S.coins < c) return false;
  S.coins -= c; S.led.d.stock += c;
  f.restock = { until: S.clock + restockTime(prem), prem, len: restockTime(prem) };
  return true;
}
function finishRestock(f) {
  const n = nProducts(f);
  if (f.restock.prem !== f.prem) for (let p = 0; p < 3; p++) f.stock[p] = 0;  // a new range replaces what is left
  for (let p = 0; p < n; p++) f.stock[p] = stockMax(f);
  f.prem = f.restock.prem; f.restock = null;
}
const stockLeft = f => { const n = nProducts(f); let a = 0; for (let p = 0; p < n; p++) a += f.stock[p]; return n ? a / (n * stockMax(f)) : 0 };
function bizRate(f) {             // coins per second right now (before wages)
  if (closedReason(f)) return 0;
  const n = nProducts(f), r = sellRate(f); let v = 0;
  for (let p = 0; p < n; p++) if (f.stock[p] > 0) v += r * unitPrice(f, p);
  return v;
}
const wageRate = f => closedReason(f) && !f.unpaid ? 0 : staffOf(f).reduce((a, r) => a + wage(r), 0) * (f.hours === '24' ? 1.25 : 1);

// ---- homes and lobby ----
function rentOf(r, f) {
  const job = r.job == null ? 1 : r.job != null && floorById(r.job)?.type === r.passion ? 1.7 : 1.3;
  return .35 * (1 + .3 * (f.level - 1)) * job * moodRent(r) * (f.broken ? .5 : 1);
}
const homeRate = f => homeOf(f).reduce((a, r) => a + rentOf(r, f), 0);
const tipRate = f => (.15 + .03 * population()) * (1 + .3 * (f.level - 1));
function capOf(f) {
  const k = TYPES[f.type].kind;
  if (k === 'home') return Math.max(30, homeRate(f) * 240);
  if (k === 'lobby') return Math.max(20, tipRate(f) * 240);
  return Infinity;
}

function addCash(f, v, key) {
  if (autoCollects(f)) S.coins += v;
  else { const room = capOf(f) - f.cash; v = Math.min(v, Math.max(0, room)); f.cash += v } S.led.d[key] += v; flow += v;
}
function payWages(f, w) {
  S.led.d.wages += w; flow -= w;
  if (f.cash >= w) { f.cash -= w; return }
  w -= f.cash; f.cash = 0;
  if (S.coins >= w) { S.coins -= w; return }
  S.coins = 0; f.unpaid = true; notify(`${TYPES[f.type].name} on floor ${floorIndex(f) + 1} closed: you could not pay the staff.`);
}

// ---- people ----
function freeHome() {
  for (const f of S.floors) if (f.type === 'apt' && homeOf(f).length < aptCap(f)) return f;
  return null;
}
function moveIn() {
  const f = freeHome(); if (!f) return;
  const p = newPerson(f.id); S.res.push(p); reindex();
  notify(`${p.name} moved in on floor ${floorIndex(f) + 1}.`, true);
}
function refreshBoard() {
  S.board = [0, 1, 2].map(() => { const p = newPerson(null); p.lvl = 1 + Math.floor(Math.random() * Math.min(5, 1 + S.day / 3)); return p });
}
function assign(r, f, role) {
  if (staffOf(f).length >= 3) return false;
  r.job = f.id; r.role = TYPES[f.type].kind === 'fac' ? role || 'janitor' : null; reindex(); return true;
}
function hireFromBoard(i, f, role) {
  const c = S.board[i]; if (!c || staffOf(f).length >= 3) return false;
  const fee = boardFee(c); if (S.coins < fee) return false;
  S.coins -= fee; S.board.splice(i, 1); S.res.push(c); assign(c, f, role); S.stats.hired++; reindex(); return true;
}
function unassign(r) {
  r.job = null; r.role = null; r.at = null;
  if (r.home == null && !r.legend) S.res.splice(S.res.indexOf(r), 1);   // commuters leave when let go
  reindex();
}
function levelUp(r) {
  if (r.lvl >= 5 || r.xp < xpNeed(r)) return;
  r.xp -= xpNeed(r); r.lvl++;
  notify(`${r.name} reached level ${r.lvl}.`, true);
}

// ---- day cycle ----
function newDay() {
  S.led.y = S.led.d; S.led.d = blankLedger();
  refreshBoard(); makeOffers();
  const y = S.led.y, net = y.rent + y.sales + y.tips - y.wages - y.stock;
  notify(`Day ${S.day - 1} closed with ${net >= 0 ? 'a profit' : 'a loss'} of ${fmt(Math.abs(net))} coins.`);
}

// ---- main tick ----
function tick(dt, offline) {
  S.clock = (S.clock || 0) + dt;
  S.t += dt / DAY_LEN; if (S.t >= 1) { S.t -= 1; S.day++; newDay() }
  reindex();
  for (const f of S.floors) {
    const k = TYPES[f.type].kind;
    upkeepTick(f, dt);
    if (k === 'home') addCash(f, homeRate(f) * dt, 'rent');
    else if (k === 'lobby') addCash(f, tipRate(f) * dt, 'tips');
    else if (k === 'biz') {
      if (f.restock && S.clock >= f.restock.until) finishRestock(f);
      if (f.unpaid && S.coins >= 20) f.unpaid = false;
      if (closedReason(f)) continue;
      const n = nProducts(f), u = sellRate(f) * dt;
      for (let p = 0; p < n; p++) if (f.stock[p] > 0) {
        const sold = Math.min(f.stock[p], u); f.stock[p] -= sold; addCash(f, sold * unitPrice(f, p), 'sales');
      }
      for (const r of staffOf(f)) if (!r.train) { r.xp += dt * (has(r, 'Ambitious') ? 1.5 : 1); levelUp(r) }
      payWages(f, wageRate(f) * dt);
    }
  }
  bstaffTick(dt);
  bossTick(dt, offline);
  if (!offline) elevTick(dt);
  S.moodT = (S.moodT || 0) + dt;
  if (S.moodT >= 1) { updateMoods(S.moodT); S.moodT = 0; checkStars() }
  S.moveT = (S.moveT || 0) + dt;
  if (S.moveT > moveInDelay()) { S.moveT = 0; moveIn() }
}

let flow = 0;   // running total of income minus wages, used for the coins-per-second readout
// The UI sets this; offline catch-up runs with it muted.
let notify = () => {};
