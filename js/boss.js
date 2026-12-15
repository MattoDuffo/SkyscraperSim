// Highrise Hustle: heads, traits, training, events and contracts
const has = (r, t) => r.traits?.includes(t);

// ---- traits ----
function traitPower(r) {
  let m = 1;
  if (has(r, 'Speedy')) m *= 1.25;
  if (has(r, 'Lazy')) m *= .75;
  if (has(r, 'Night owl') && !isDay()) m *= 1.4;
  if (has(r, 'Early bird') && isDay()) m *= 1.3;
  return m;
}
const floorHas = (f, t) => staffOf(f).some(r => has(r, t) && !r.train);

// ---- training centre ----
const SEATS = 2;
const trainees = f => S.res.filter(r => r.train?.at === f.id);
const courseCost = (r, kind) => Math.ceil({ learn: 250, unlearn: 350, level: 300 * r.lvl }[kind] * (1 + S.floors.length * .05));
const COURSE_TIME = { learn: 90, unlearn: 120, level: 60 };
function courses(r) {
  const out = [];
  if (r.lvl < 5) out.push(['level', 'Level up to ' + (r.lvl + 1)]);
  if (r.traits.length < 3) for (const t of Object.keys(TRAITS)) if (TRAITS[t].good && !has(r, t)) out.push(['learn:' + t, 'Learn: ' + t]);
  for (const t of r.traits) if (!TRAITS[t].good) out.push(['unlearn:' + t, 'Drop: ' + t]);
  return out;
}
function enrol(r, f, course) {
  const [kind, trait] = course.split(':'), c = courseCost(r, kind);
  if (r.train || trainees(f).length >= SEATS || S.coins < c) return false;
  S.coins -= c; S.led.d.stock += c;
  r.train = { at: f.id, kind, trait, until: S.clock + COURSE_TIME[kind], len: COURSE_TIME[kind] }; return true;
}
function trainTick() {
  for (const r of S.res) if (r.train && S.clock >= r.train.until) {
    const t = r.train; r.train = null; S.stats.trained++;
    if (t.kind === 'level') { r.lvl = Math.min(5, r.lvl + 1); r.xp = 0 }
    if (t.kind === 'learn' && !has(r, t.trait)) r.traits.push(t.trait);
    if (t.kind === 'unlearn') r.traits = r.traits.filter(x => x !== t.trait);
    notify(`${r.name} finished training${t.kind === 'level' ? ' and reached level ' + r.lvl : t.kind === 'learn' ? ': now ' + t.trait : ': no longer ' + t.trait}.`);
  }
}

// ---- department heads ----
const head = k => S.heads[k];
const headCost = k => Math.ceil(HEADS[k].cost * Math.pow(1.8, (head(k)?.lvl || 0)));
const headCd = k => HEADS[k].cd * (1 - .08 * ((head(k)?.lvl || 1) - 1));
function hireHead(k) {
  const h = head(k), c = headCost(k);
  if (S.stars < HEADS[k].stars || S.coins < c || h?.lvl >= 5) return false;
  S.coins -= c;
  if (h) h.lvl++; else { const p = newPerson(null); S.heads[k] = { lvl: 1, ready: 0, name: p.name, look: p.look } }
  return true;
}
const abilityLeft = k => Math.max(0, (head(k)?.ready || 0) - S.clock);
function useAbility(k) {
  if (!head(k) || abilityLeft(k) > 0) return false;
  head(k).ready = S.clock + headCd(k);
  if (k === 'res') { for (const r of S.res) r.mood = Math.min(100, r.mood + 25); notify('Block party! Everyone is in a great mood.') }
  if (k === 'com') { S.boost.sale = S.clock + HEADS.com.dur; notify('Flash sale! Everything sells three times as fast.') }
  if (k === 'fac') { for (const f of S.floors) { f.dirt = 0; f.wear = 0; f.broken = false } for (const c of E.cars) c.broken = false; notify('All hands! The whole tower is spotless and fixed.') }
  return true;
}
autoCollects = f => { const k = TYPES[f.type].kind; return (k === 'biz' && !!head('com')) || ((k === 'home' || k === 'lobby') && !!head('res')) };
const saleBoost = () => S.boost.sale > S.clock ? 3 : 1;
function headTick() {
  for (const f of S.floors) if (f.cash > 0 && autoCollects(f)) { S.coins += f.cash; f.cash = 0 }
  if (head('com')) for (const f of S.floors) if (isBiz(f) && !f.restock && nProducts(f) && stockLeft(f) < .2) startRestock(f, false);
  if (head('fac')) for (const f of S.floors) if (f.broken) repairNow(f);
}

// ---- events (only while the game is open) ----
const EVENTS = [
  { id: 'lift', when: () => E.cars.some(c => !c.broken) && S.floors.length > 3, run() {
      pick(E.cars.filter(c => !c.broken)).broken = true;
      const techs = bstaff().some(r => r.role === 'tech');
      return { t: 'Elevator breakdown', d: 'A car is stuck between floors. ' + (techs ? 'Your technicians are on their way.' : 'Without a technician it stays broken.'),
        opts: [['Call an engineer now', 400, () => { E.cars.forEach(c => c.broken = false) }], [techs ? 'Leave it to the team' : 'Leave it', 0, null]] } } },
  { id: 'vip', when: () => S.floors.some(f => f.type === 'hotel' && !closedReason(f)), run() {
      const f = S.floors.find(f => f.type === 'hotel' && !closedReason(f));
      return { t: 'A VIP wants a suite', d: 'A famous guest asks for the best room in the house tonight.',
        opts: [['Roll out the red carpet', 0, () => { const v = Math.ceil(30 * unitPrice(f, 0)); S.coins += v; S.prestige += 3; notify(`The VIP loved it: +${fmt(v)} coins, +3 prestige.`) }], ['Politely decline', 0, null]] } } },
  { id: 'film', when: () => S.floors.some(f => isBiz(f) && !closedReason(f)), run() {
      const f = pick(S.floors.filter(f => isBiz(f) && !closedReason(f))), pay = Math.ceil(800 + bizRate(f) * 120);
      return { t: 'Film crew', d: `A film crew wants to shoot in your ${TYPES[f.type].name} on floor ${floorIndex(f) + 1}. It would close for a minute.`,
        opts: [[`Rent it out (+${fmt(pay)})`, 0, () => { S.coins += pay; S.prestige += 4; f.film = S.clock + 60; notify('Lights, camera, action! +4 prestige.') }], ['Say no', 0, null]] } } },
  { id: 'critic', when: () => S.floors.some(f => f.type === 'cafe'), run() {
      const f = S.floors.find(f => f.type === 'cafe');
      return { t: 'Food critic', d: 'A food critic is heading to your café. Their review depends on staff, stock and how clean it is.',
        opts: [['Welcome them', 0, () => {
          const score = (closedReason(f) ? 0 : 1) + (staffOf(f).length === 3) + (f.dirt < .3) + (f.prem ? 1 : 0) + (stockLeft(f) > .2);
          if (score >= 4) { S.prestige += 5; notify('Glowing review! +5 prestige.') } else if (score >= 2) { S.prestige += 1; notify('A fair review. +1 prestige.') } else { S.prestige = Math.max(0, S.prestige - 2); notify('A harsh review. −2 prestige.') }
        }], ['Pretend to be closed', 0, null]] } } },
  { id: 'gala', when: () => S.stars >= 2, run() {
      const c = Math.ceil(600 * (1 + S.floors.length * .1));
      return { t: 'Charity gala', d: 'The city asks you to host a charity gala in the lobby.',
        opts: [['Host it', c, () => { S.prestige += 6; for (const r of S.res) r.mood = Math.min(100, r.mood + 10); notify('A wonderful evening. +6 prestige, everyone is happier.') }], ['Not this time', 0, null]] } } },
  { id: 'storm', when: () => true, passive: true, run() {
      const k = head('fac') ? .5 : 1; for (const f of S.floors) f.wear = Math.min(1, f.wear + .15 * k);
      notify('A storm battered the tower. Every floor took some wear.'); } },
  { id: 'theft', when: () => !isDay() && S.floors.some(f => (f.type === 'shop' || f.type === 'lounge') && stockLeft(f) > .2), passive: true, run() {
      const f = pick(S.floors.filter(f => (f.type === 'shop' || f.type === 'lounge') && stockLeft(f) > .2));
      if (guardsOnDuty()) { S.prestige += 2; notify(`Security caught a thief at the ${TYPES[f.type].name}. +2 prestige.`) }
      else { f.stock = f.stock.map(v => v / 2); notify(`Thieves took half the stock from the ${TYPES[f.type].name}. Security would have stopped them.`) } } },
  { id: 'influencer', when: () => S.floors.some(f => (f.type === 'gym' || f.type === 'lounge') && !closedReason(f)), passive: true, run() {
      const f = pick(S.floors.filter(f => (f.type === 'gym' || f.type === 'lounge') && !closedReason(f)));
      if (f.dirt < .3) { f.hype = S.clock + 120; S.prestige += 2; notify(`An influencer posted about your ${TYPES[f.type].name}: busy for 2 minutes, +2 prestige.`) }
      else notify(`An influencer visited your ${TYPES[f.type].name} and complained it was dirty.`) } }
];
let evt = null;
function eventTick(dt) {
  S.evtT = (S.evtT ?? 120) - dt;
  if (S.evtT > 0 || evt) return;
  S.evtT = 100 + Math.random() * 100;
  const ok = EVENTS.filter(e => e.when()); if (!ok.length) return;
  const e = pick(ok), card = e.run();
  if (card) { evt = card; showEvent() }
}
function chooseEvent(i) {
  const [, cost, fn] = evt.opts[i];
  if (cost && S.coins < cost) return;
  S.coins -= cost; if (fn) fn(); evt = null; hideEvent();
}
let showEvent = () => {}, hideEvent = () => {};

// ---- contracts ----
const DEALS = [
  { k: 'staff',  t: n => `Fully staff ${n} businesses`,        n: () => clamp(S.floors.filter(isBiz).length, 2, 6), v: () => S.floors.filter(f => isBiz(f) && staffOf(f).length === 3).length },
  { k: 'mood',   t: n => `Average mood of ${n} or more`,        n: () => clamp(Math.round(avgMood() / 5) * 5 + 5, 60, 90), v: () => avgMood() },
  { k: 'pop',    t: n => `Reach ${n} residents`,                n: () => population() + 6 + Math.floor(Math.random() * 8), v: () => population() },
  { k: 'sales',  t: n => `Sell ${fmt(n)} coins of goods today`, n: () => Math.ceil(Math.max(500, (S.led.y?.sales || 500) * 1.25) / 50) * 50, v: () => S.led.d.sales },
  { k: 'wait',   t: n => `Average elevator wait under ${n} s`,  n: () => 8, v: () => S.avgWait, low: true },
  { k: 'prem',   t: n => `Sell premium stock on ${n} floors`,   n: () => clamp(Math.ceil(S.floors.filter(isBiz).length / 2), 1, 5), v: () => S.floors.filter(f => isBiz(f) && f.prem && stockLeft(f) > 0).length },
  { k: 'clean',  t: n => `Every floor at least ${n}% clean`,     n: () => 85, v: () => Math.round(Math.min(...S.floors.map(f => 1 - f.dirt)) * 100) },
  { k: 'train',  t: n => `Finish ${n} training courses`,         n: () => 2, v: d => S.stats.trained - d.base, need: () => S.floors.some(f => f.type === 'training') },
  { k: 'types',  t: n => `Run ${n} kinds of business`,           n: () => Math.min(6, bizTypes() + 1), v: () => bizTypes() }
];
const dealDef = d => DEALS.find(x => x.k === d.k);
const dealVal = d => dealDef(d).v(d);
const dealDone = d => dealDef(d).low ? dealVal(d) <= d.n : dealVal(d) >= d.n;
function makeOffers() {
  const used = new Set(S.deals.map(d => d.k));
  const pool = DEALS.filter(x => !used.has(x.k) && (!x.need || x.need()));
  S.offers = [];
  for (let k = 0; k < 3 && pool.length; k++) {
    const x = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const n = x.n(), days = 2 + Math.floor(Math.random() * 2);
    const coins = Math.ceil(400 * (1 + S.floors.length * .15) * (1 + S.stars * .3) / 10) * 10;
    S.offers.push({ k: x.k, n, days, coins, prestige: 3 + Math.floor(Math.random() * 4) });
  }
}
function acceptDeal(i) {
  if (S.deals.length >= 2) return false;
  const o = S.offers.splice(i, 1)[0]; if (!o) return false;
  S.deals.push({ ...o, due: S.day + o.days, base: S.stats.trained }); return true;
}
function dealTick() {
  for (const d of [...S.deals]) {
    if (dealDone(d)) {
      S.deals.splice(S.deals.indexOf(d), 1); S.coins += d.coins; S.prestige += d.prestige; S.stats.contracts++;
      notify(`Contract complete: ${dealDef(d).t(d.n)}. +${fmt(d.coins)} coins, +${d.prestige} prestige.`);
    } else if (S.day > d.due) {
      S.deals.splice(S.deals.indexOf(d), 1); S.prestige = Math.max(0, S.prestige - 2);
      notify(`Contract missed: ${dealDef(d).t(d.n)}. −2 prestige.`);
    }
  }
}

function bossTick(dt, offline) {
  trainTick(); headTick(); dealTick();
  if (!offline) eventTick(dt);
  for (const f of S.floors) if (f.film && S.clock > f.film) f.film = 0;
}
