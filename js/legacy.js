// Highrise Hustle: the end game (landmark status, new sites, legends and the portfolio)
const site = () => SITES[S.site] || SITES.harbor;
const siteDemand = t => site().mods.demand?.[t] || 1;
const siteMod = k => site().mods[k] || 1;
const allTypes = () => Object.keys(TYPES).filter(k => k !== 'lobby').length;
const typesBuilt = () => new Set(S.floors.map(f => f.type).filter(t => t !== 'lobby')).size;

Object.assign(METRIC, {
  stars:    { n: 'Star rating',            v: () => S.stars,           f: v => v },
  floors:   { n: 'Floors',                 v: () => S.floors.length,   f: v => v },
  alltypes: { n: 'Every kind of floor',    v: () => typesBuilt(),      f: v => v }
});
LANDMARK_REQ.find(q => q[0] === 'alltypes')[1] = allTypes();

const landmarkReady = () => LANDMARK_REQ.every(metReq);
const crownCost = () => Math.ceil(100000 * (1 + .5 * S.meta.landmarks));
const legendSlots = () => 3 + S.meta.landmarks - 1;
function crown() {
  if (S.crowned || !landmarkReady() || S.coins < crownCost()) return false;
  S.coins -= crownCost(); S.crowned = true; S.meta.landmarks++; S.prestige += 25;
  S.meta.portfolio.push({ name: S.name, site: S.site, floors: S.floors.length, pop: population(), day: S.day });
  notify(`${S.name} is now a city landmark! You can start a new tower in another city whenever you like.`);
  return true;
}

// Leave this tower (it stays in your portfolio) and start again somewhere new.
function newTower(siteKey, name, legendIds) {
  if (!S.crowned) return false;
  const legends = S.res.filter(r => legendIds.includes(r.id)).slice(0, legendSlots());
  const meta = S.meta, mute = S.mute;
  freshState(siteKey, meta);
  S.mute = mute; S.name = (name || 'Highrise').slice(0, 16); S.coins = 300 + 1000 * meta.landmarks;
  for (const r of legends) {
    r.id = S.nextId++; r.home = null; r.job = null; r.role = null; r.train = null; r.at = null; r.legend = true; r.mood = 80;
    S.res.push(r);
  }
  reindex(); refreshBoard(); makeOffers();
  E.cars.length = 0; E.waiting.length = 0;
  camTarget = camY = 0;
  return true;
}
