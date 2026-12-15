// Highrise Hustle: game state, creation, saving and migration from v1
const $ = id => document.getElementById(id);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => {
  const neg = n < 0; n = Math.abs(n);
  let s;
  if (n < 1000) s = '' + Math.floor(n);
  else { const u = ['K','M','B','T','Q']; let i = -1; while (n >= 1000 && i < u.length - 1) { n /= 1000; i++ }
    s = (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n)) + u[i]; }
  return (neg ? '-' : '') + s;
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let S;

function freshState(site, meta) {
  const s = { v: 2, coins: 120, site: site || 'harbor', name: 'Highrise', crowned: false, meta: meta || { landmarks: 0, portfolio: [] }, t: .3, day: 1, last: Date.now(), mute: false, nextId: 1,
    floors: [], res: [], board: [], elev: { speed: 0, cars: 1 }, stars: 1, avgWait: 0, prestige: 0, heads: {}, deals: [], offers: [], boost: {},
    led: { d: blankLedger(), y: null }, stats: { built: 1, hired: 0, contracts: 0, trained: 0 } };
  S = s;
  s.floors.push(newFloor('lobby'));
  return s;
}
function blankLedger() { return { rent: 0, sales: 0, tips: 0, wages: 0, stock: 0 } }

function newFloor(type) {
  const T = TYPES[type];
  const f = { id: S.nextId++, type, level: 1, cash: 0, born: 0, dirt: 0, wear: 0, broken: false };
  if (T.kind === 'biz') {
    f.stock = [0, 0, 0]; f.prem = false; f.restock = null; f.price = 1; f.unpaid = false;
    f.hours = type === 'lounge' ? 'night' : type === 'hotel' ? '24' : 'day';
  }
  return f;
}

function newPerson(home) {
  const skill = pick(Object.keys(SKILLS));
  const passions = Object.keys(TYPES).filter(k => TYPES[k].skill === skill);
  const traits = [];
  for (let k = 0; k < 2; k++) if (Math.random() < .35) { const t = pick(Object.keys(TRAITS)); if (!traits.includes(t)) traits.push(t) }
  return { id: S.nextId++, name: pick(FIRST) + ' ' + pick(LAST) + '.', skill, passion: pick(passions),
    home, job: null, role: null, lvl: 1, xp: 0, mood: 70, low: 0, traits, look: [pick(SKIN), pick(HAIR), pick(SHIRT)] };
}

function save() { S.last = Date.now(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)) } catch (e) {} }

function loadState() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(SAVE_KEY)) } catch (e) {}
  if (!raw || !raw.floors) return { s: freshState(), migrated: false };
  if (raw.v >= 2) { S = raw; upgradeSave(S); return { s: S, migrated: false } }
  return { s: migrateV1(raw), migrated: true };
}

// Fill in fields added by later versions so older v2 saves keep working.
function upgradeSave(s) {
  s.res = s.res || []; s.board = s.board || []; s.elev = s.elev || { speed: 0, cars: 1 };
  s.elev.cars ??= 1; s.stars ??= 1; s.avgWait ??= 0; s.prestige ??= 0; s.heads ??= {}; s.deals ??= []; s.offers ??= []; s.boost ??= {};
  s.stats.contracts ??= 0; s.stats.trained ??= 0;
  s.site ??= 'harbor'; s.name ??= 'Highrise'; s.crowned ??= false; s.meta ??= { landmarks: 0, portfolio: [] };
  for (const r of s.res) { r.mood ??= 70; r.low ??= 0; r.role ??= null }
  s.led = s.led || { d: blankLedger(), y: null }; s.stats = s.stats || { built: s.floors.length, hired: 0 };
  for (const f of s.floors) {
    f.born = -1e9; f.dirt ??= 0; f.wear ??= 0; f.broken ??= false;
    if (TYPES[f.type].kind === 'biz') { f.stock = f.stock || [0,0,0]; f.price ??= 1; f.hours ??= 'day'; }
  }
}

// v1 had floors with a type, level and cash, an elevator level and a manager flag.
function migrateV1(old) {
  const s = freshState();
  s.floors = [];
  s.coins = (old.coins || 0) + (old.mgr ? 2500 : 0);   // refund the old Manager: it is replaced by department heads
  s.t = old.t ?? .3; s.day = old.day || 1; s.mute = !!old.mute;
  s.elev.speed = Math.min(5, old.elev || 0);
  for (const o of old.floors) {
    if (!TYPES[o.type]) continue;
    const f = newFloor(o.type); f.level = clamp(o.level || 1, 1, MAXLV); f.cash = o.cash || 0; f.born = -1e9;
    s.floors.push(f);
  }
  if (!s.floors.length || s.floors[0].type !== 'lobby') s.floors.unshift(newFloor('lobby'));
  // move residents into every apartment, then staff each business with two of them (or commuters)
  for (const f of s.floors) if (f.type === 'apt') for (let k = 0; k < aptCap(f); k++) s.res.push(newPerson(f.id));
  for (const f of s.floors) if (TYPES[f.type].kind === 'biz') {
    for (let k = 0; k < 2; k++) {
      let p = s.res.filter(r => !r.job).sort((a, b) => fit(b, f) - fit(a, f))[0];
      if (!p) { p = newPerson(null); s.res.push(p) }
      p.job = f.id;
    }
    f.stock = [stockMax(f), stockMax(f), 0];
  }
  s.stats.built = s.floors.length;
  return s;
}

const aptCap = f => 3 + Math.floor(f.level / 3);         // 3 at level 1, 6 at level 9+
const stockMax = f => 30 + 15 * (f.level - 1);
const fit = (r, f) => (r.skill === TYPES[f.type].skill ? 1 : 0) + (r.passion === f.type ? 2 : 0);
