// Highrise Hustle: running the building (moods, elevators, upkeep, building staff, star rating)

// ---- moods ----
function moodFactors(f) {                 // floor-level reasons a resident is happy or not
  const i = floorIndex(f), out = [], w = S.avgWait;
  out.push(['Elevator wait ' + w.toFixed(0) + ' s', i === 0 ? 0 : w < 6 ? 10 : w < 12 ? 3 : w < 20 ? -8 : -18]);
  const calm = guardsOnDuty() > 0 ? .5 : 1;
  for (const j of [i - 1, i + 1]) {
    const n = S.floors[j]; if (!n || TYPES[n.type].kind !== 'biz' || closedReason(n)) continue;
    if (n.type === 'gym') out.push(['Noisy gym next door', Math.round(-10 * calm)]);
    if (n.type === 'lounge') out.push(['Loud lounge next door', Math.round(-15 * calm)]);
  }
  if (f.dirt > .05) out.push(['Dirty floor', Math.round(-25 * f.dirt)]);
  if (f.broken) out.push(['Broken fittings', -20]);
  const near = S.floors.some((n, j) => n.type === 'cafe' && Math.abs(j - i) <= 3 && !closedReason(n));
  out.push([near ? 'Café nearby' : 'No café within 3 floors', near ? 8 : -3]);
  if (S.floors.some(n => n.type === 'shop' && !closedReason(n))) out.push(['Shop in the tower', 5]);
  if (S.floors.some(n => n.type === 'gym' && !closedReason(n))) out.push(['Gym in the tower', 5]);
  return out;
}
function jobFactor(r) {
  if (r.job == null) return ['Looking for work', -6];
  const j = floorById(r.job);
  if (j?.unpaid) return ['Not being paid', -15];
  return j?.type === r.passion ? ['Working their dream job', 12] : ['Has a job', 6];
}
const moodColor = m => m >= 65 ? '#2fbf6f' : m >= 40 ? '#ffb13b' : '#ff5a5a';
const avgMood = () => { const h = S.res.filter(r => r.home != null); return h.length ? h.reduce((a, r) => a + r.mood, 0) / h.length : 70 };
const moodRent = r => .6 + .8 * r.mood / 100;

function updateMoods(dt) {
  const cache = {};
  for (const r of S.res) {
    let target = 55 + jobFactor(r)[1] + (has(r, 'Grumpy') ? -10 : 0) + 2 * (head('res')?.lvl || 0);
    if (r.home != null) {
      const f = floorById(r.home);
      cache[f.id] ??= moodFactors(f).reduce((a, x) => a + x[1], 0);
      target += cache[f.id];
    }
    r.mood += (clamp(target, 0, 100) - r.mood) * Math.min(1, dt * .05);
    r.low = r.mood < 20 ? r.low + dt : 0;
    if (r.low > 60 && !r.traits?.includes('Loyal') && !r.legend) {
      if (r.home != null) { notify(`${r.name} was unhappy and moved out.`); r.home = null; r.job = null; S.res.splice(S.res.indexOf(r), 1) }
      else if (r.job != null) { notify(`${r.name} quit.`); unassign(r) }
      reindex(); return;
    }
  }
}
function moveInDelay() {
  const m = avgMood(); if (m < 35) return Infinity;
  return 12 / (.4 + m / 100 + .15 * S.stars);
}

// ---- elevators (only simulated while the game is open) ----
const E = { cars: [], waiting: [], spawnT: 0 };
const carSpeed = () => 1.3 + .55 * S.elev.speed;
const carCost = () => Math.ceil(900 * Math.pow(3, S.elev.cars - 1));
function syncCars() { while (E.cars.length < S.elev.cars) E.cars.push({ y: 0, target: null, riders: [], door: 0, broken: false }) }
function spawnTrip() {
  const n = S.floors.length; if (n < 2 || E.waiting.length + E.cars.reduce((a, c) => a + c.riders.length, 0) > 40) return;
  const biz = S.floors.map((f, i) => [f, i]).filter(([f]) => TYPES[f.type].kind === 'biz' && !closedReason(f));
  const homes = S.floors.map((f, i) => [f, i]).filter(([f]) => f.type === 'apt' && homeOf(f).length);
  let a = 0, b = 0, look = crowd(Math.floor(Math.random() * 99));
  const roll = Math.random();
  if (roll < .45 && homes.length) { const [h, i] = pick(homes), r = pick(homeOf(h)); look = r.look; a = i; b = biz.length && Math.random() < .7 ? pick(biz)[1] : 0; if (Math.random() < .5) [a, b] = [b, a] }
  else if (biz.length) { b = pick(biz)[1]; if (Math.random() < .5) [a, b] = [b, a] }
  if (a === b) return;
  E.waiting.push({ from: a, to: b, t0: now, look });
}
function elevTick(dt) {
  syncCars();
  E.spawnT += dt * (.015 * population() + .06 * S.floors.filter(f => isBiz(f) && !closedReason(f)).length);
  while (E.spawnT > 1) { E.spawnT--; spawnTrip() }
  const sp = carSpeed() * dt;
  for (const c of E.cars) {
    if (c.broken) continue;
    if (c.door > 0) { c.door -= dt; continue }
    if (c.target == null) {
      if (c.riders.length) c.target = c.riders.reduce((b, r) => Math.abs(r.to - c.y) < Math.abs(b - c.y) ? r.to : b, c.riders[0].to);
      else {
        const claimed = new Set(E.cars.filter(o => o !== c).map(o => o.target));
        let best = null;
        for (const w of E.waiting) if (!claimed.has(w.from) && (best == null || Math.abs(w.from - c.y) < Math.abs(best - c.y))) best = w.from;
        c.target = best;
      }
      if (c.target == null) continue;
    }
    const d = c.target - c.y;
    if (Math.abs(d) > sp) { c.y += Math.sign(d) * sp; continue }
    c.y = c.target; const fl = c.target; c.target = null; c.door = .9;
    c.riders = c.riders.filter(r => r.to !== fl);
    for (const w of E.waiting.filter(w => w.from === fl)) {
      if (c.riders.length >= 8) break;
      E.waiting.splice(E.waiting.indexOf(w), 1); c.riders.push(w);
      S.avgWait = S.avgWait * .92 + ((now - w.t0) / 1000) * .08;
    }
  }
  // people stuck waiting a long time drag the average up too
  const oldest = E.waiting.reduce((m, w) => Math.max(m, (now - w.t0) / 1000), 0);
  if (oldest > S.avgWait * 1.5) S.avgWait += (oldest - S.avgWait) * .01 * dt;
}

// ---- wear and tear ----
const cleanCost = f => Math.ceil(f.dirt * 60 * (1 + .15 * f.level));
const repairCost = f => Math.ceil(f.wear * 150 * (1 + .2 * f.level));
function upkeepTick(f, dt) {
  const k = TYPES[f.type].kind; let d = 0, w = 0;
  if (k === 'biz' && !closedReason(f)) { d = .0025 * (.5 + demand(f)) * (floorHas(f, 'Tidy') ? .5 : 1); w = .0006 * (floorHas(f, 'Clumsy') ? 1.5 : 1) }
  else if (k === 'home') { d = .0007 * homeOf(f).length; w = .0003 }
  else if (k === 'lobby') { d = .0003 * (1 + population() / 10); w = .0002 }
  const slow = 1 - .08 * (head('fac')?.lvl || 0); d *= slow * siteMod('dirt'); w *= slow * siteMod('wear');
  f.dirt = Math.min(1, f.dirt + d * dt); f.wear = Math.min(1, f.wear + w * dt);
  if (f.wear >= 1 && !f.broken) { f.broken = true; notify(`${TYPES[f.type].name} on floor ${floorIndex(f) + 1} broke down. Send a technician or call repairs.`) }
}
function cleanNow(f) { const c = cleanCost(f); if (S.coins < c || c <= 0) return false; S.coins -= c; f.dirt = 0; return true }
function repairNow(f) { const c = repairCost(f); if (S.coins < c || c <= 0) return false; S.coins -= c; f.wear = 0; f.broken = false; return true }

// ---- building staff ----
const isBStaff = r => r.role != null;
const bstaff = () => S.res.filter(r => r.role && r.job != null && !floorById(r.job)?.unpaid);
const guardsOnDuty = () => bstaff().filter(r => r.role === 'guard').length;
function bstaffTick(dt) {
  const taken = new Set();
  for (const r of bstaff()) {
    if (r.train) { r.at = null; continue }
    const pw = (1 + .1 * (r.lvl - 1)) * traitPower(r);
    r.xp += dt * (has(r, 'Ambitious') ? 1.5 : 1); levelUp(r);
    if (r.role === 'janitor') {
      const t = S.floors.filter(f => f.dirt > .08 && !taken.has(f.id)).sort((a, b) => b.dirt - a.dirt)[0];
      r.at = t?.id ?? null; if (t) { taken.add(t.id); t.dirt = Math.max(0, t.dirt - .05 * pw * dt) }
    } else if (r.role === 'tech') {
      const t = S.floors.filter(f => (f.broken || f.wear > .25) && !taken.has(f.id)).sort((a, b) => b.broken - a.broken || b.wear - a.wear)[0];
      r.at = t?.id ?? null; if (t) { taken.add(t.id); t.wear = Math.max(0, t.wear - .03 * pw * dt); if (t.broken && t.wear < .3) { t.broken = false; notify(`${r.name} fixed floor ${floorIndex(t) + 1}.`, true) } }
      const car = E.cars.find(c => c.broken); if (car && Math.random() < dt * .1 * pw) { car.broken = false; notify(`${r.name} got the elevator running again.`, true) }
    } else r.at = null;
  }
  // building staff are paid from the bank, since the staff room earns nothing
  for (const f of S.floors) if (f.type === 'staffroom' && staffOf(f).length) {
    if (f.unpaid && S.coins >= 20) f.unpaid = false;
    if (!f.unpaid) payWages(f, staffOf(f).reduce((a, r) => a + wage(r), 0) * dt);
  }
}

// ---- star rating ----
const bizTypes = () => new Set(S.floors.filter(f => TYPES[f.type].kind === 'biz').map(f => f.type)).size;
const METRIC = {
  pop:    { n: 'Residents',             v: () => population(),      f: v => Math.floor(v) },
  mood:   { n: 'Average mood',          v: () => avgMood(),         f: v => Math.round(v) },
  bstaff: { n: 'Building staff',        v: () => bstaff().length,   f: v => v },
  types:  { n: 'Kinds of business',     v: () => bizTypes(),        f: v => v },
  wait:   { n: 'Elevator wait (s), max', v: () => S.avgWait, f: v => v.toFixed(1), low: true },
  prestige:  { n: 'Prestige',            v: () => S.prestige,        f: v => Math.floor(v) },
  contracts: { n: 'Contracts completed', v: () => S.stats.contracts, f: v => v }
};
const metReq = ([k, n]) => METRIC[k].low ? METRIC[k].v() <= n : METRIC[k].v() >= n;
function checkStars() {
  while (S.stars < 5 && STAR_REQ[S.stars + 1].every(metReq)) {
    S.stars++;
    const unl = Object.keys(TYPES).filter(k => TYPES[k].unlock === S.stars - 1).map(k => TYPES[k].name);
    notify(`Your tower earned ${S.stars} stars!${unl.length ? ' Unlocked: ' + unl.join(', ') + '.' : ''}`);
    onStar();
  }
}
let onStar = () => {};
