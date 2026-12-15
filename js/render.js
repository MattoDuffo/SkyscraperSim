// Highrise Hustle: drawing
const cv = $('c'), cx = cv.getContext('2d');
let W, H, dpr, now = 0, camY = 0, camTarget = 0, sel = null;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
const TW = () => Math.min(W - 130, 340 + 26 * (S.elev.cars - 1)), TX = () => Math.max(28, (W - TW()) / 2 - 30);
const shaftW = () => 8 + 26 * S.elev.cars;
const floorY = i => H - GROUND - (i + 1) * FH + camY;
const towerH = () => S.floors.length * FH;
const maxCam = () => Math.max(0, towerH() + 160 - (H - GROUND - 90));

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const far = [], near = [];
for (let x = -40; x < 2400;) { const w = 30 + rnd() * 50; far.push([x, w, 60 + rnd() * 170]); x += w + 4 }
for (let x = -40; x < 2400;) { const w = 40 + rnd() * 60; near.push([x, w, 40 + rnd() * 120, rnd()]); x += w + 10 }
const starsBg = [...Array(90)].map(() => [rnd(), rnd(), rnd()]);
const clouds = [...Array(7)].map(() => [rnd() * 1.4, rnd(), .6 + rnd() * .8]);
const cars = [...Array(5)].map((_, i) => ({ x: rnd() * 1500, v: (i % 2 ? -1 : 1) * (50 + rnd() * 60), c: ['#e94f4f','#3f7fe0','#f2c230','#47b36b','#fff'][i], lane: i % 2 }));
const walkers = [...Array(8)].map(() => ({ x: rnd() * 1200, v: (rnd() < .5 ? -1 : 1) * (18 + rnd() * 14), look: [SKIN[Math.floor(rnd() * 5)], HAIR[Math.floor(rnd() * 7)], SHIRT[Math.floor(rnd() * 8)]] }));
let pops = [], parts = [], elevAnim = { y: 0, to: 0, wait: 0 };
const crowd = i => [SKIN[i % 5], HAIR[(i * 3) % 7], SHIRT[(i * 5) % 8]];

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c1, c2, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const a = p(c1), b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})` };
function light() { const d = Math.cos((S.t - .5) * Math.PI * 2); return clamp((d + .25) / .7, 0, 1) }
function rr(x, y, w, h, r) { cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, r) : cx.rect(x, y, w, h) }

function drawSky(L) {
  const g = cx.createLinearGradient(0, 0, 0, H), dusk = Math.max(0, 1 - Math.abs(L - .5) * 3);
  const P = site().sky;
  g.addColorStop(0, mix(P[0], P[1], L)); g.addColorStop(.7, mix(P[2], P[3], L)); g.addColorStop(1, mix(P[4], P[5], L));
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  if (dusk > 0) { const d = cx.createLinearGradient(0, H * .35, 0, H); d.addColorStop(0, 'rgba(255,140,90,0)'); d.addColorStop(1, `rgba(255,140,90,${dusk * .6})`); cx.fillStyle = d; cx.fillRect(0, 0, W, H) }
  if (L < .6) { cx.fillStyle = '#fff'; for (const [s, y, b] of starsBg) { cx.globalAlpha = (1 - L / .6) * (.4 + .6 * Math.abs(Math.sin(now / 900 + b * 9))); cx.fillRect(s * W, y * H * .65, 1.6, 1.6) } cx.globalAlpha = 1 }
  const a = (S.t - .25) * Math.PI * 2, sx = W / 2 - Math.cos(a) * W * .42, sy = H * .62 - Math.sin(a) * H * .5;
  if (sy < H) { cx.fillStyle = '#ffe27a'; cx.shadowColor = '#ffd34d'; cx.shadowBlur = 40; cx.beginPath(); cx.arc(sx, sy, 26, 0, 7); cx.fill(); cx.shadowBlur = 0 }
  const mx = W / 2 + Math.cos(a) * W * .42, my = H * .62 + Math.sin(a) * H * .5;
  if (my < H) { cx.fillStyle = '#f4f1e6'; cx.beginPath(); cx.arc(mx, my, 18, 0, 7); cx.fill(); cx.fillStyle = mix(P[0], P[1], L); cx.beginPath(); cx.arc(mx + 7, my - 5, 16, 0, 7); cx.fill() }
  cx.fillStyle = `rgba(255,255,255,${.35 + .55 * L})`;
  for (const c of clouds) { const x = ((c[0] * W * 1.4 + now * .008 * c[2]) % (W * 1.4 + 200)) - 150, y = 40 + c[1] * H * .35 + camY * .15;
    cx.beginPath(); cx.arc(x, y, 22 * c[2], 0, 7); cx.arc(x + 24 * c[2], y - 10 * c[2], 28 * c[2], 0, 7); cx.arc(x + 52 * c[2], y, 20 * c[2], 0, 7); cx.rect(x, y, 52 * c[2], 20 * c[2]); cx.fill() }
}
function drawCity(L) {
  const gy = H - GROUND + camY;
  const C = site().city;
  cx.fillStyle = mix(C[0], C[1], Math.min(1, L + .15));
  for (const [x, w, h] of far) cx.fillRect(x - 200 + (W - 1000) / 2, gy - h, w, h + 40);
  for (const [x, w, h, r] of near) { const sx = x - 260 + (W - 1000) / 2; cx.fillStyle = mix(C[0], C[1], L); cx.fillRect(sx, gy - h, w, h + 40);
    cx.fillStyle = L < .5 ? 'rgba(255,214,110,.7)' : 'rgba(255,255,255,.25)';
    for (let yy = gy - h + 8; yy < gy - 8; yy += 14) for (let xx = sx + 6; xx < sx + w - 8; xx += 12) if (((xx * 7 + yy * 3 + r * 99) | 0) % 5 < 2) cx.fillRect(xx, yy, 5, 7) }
}
function drawGround(L, dt) {
  const gy = H - GROUND + camY;
  cx.fillStyle = mix('#5a5f6e', '#b8bcc6', L); cx.fillRect(0, gy, W, 16);
  cx.fillStyle = mix('#25272f', '#444852', L); cx.fillRect(0, gy + 16, W, 62);
  cx.fillStyle = '#f0d25a'; for (let x = 0; x < W; x += 60) cx.fillRect(x, gy + 46, 30, 3);
  cx.fillStyle = mix(site().ground[0], site().ground[1], L); cx.fillRect(0, gy + 78, W, H);
  for (const c of cars) { c.x += c.v * dt; if (c.x > W + 80) c.x = -80; if (c.x < -80) c.x = W + 80; const y = gy + (c.lane ? 24 : 52);
    cx.fillStyle = c.c; rr(c.x - 18, y - 8, 36, 14, 5); cx.fill(); rr(c.x - 10, y - 15, 20, 9, 4); cx.fill();
    cx.fillStyle = '#222'; cx.beginPath(); cx.arc(c.x - 10, y + 6, 4, 0, 7); cx.arc(c.x + 10, y + 6, 4, 0, 7); cx.fill();
    if (L < .5) { cx.fillStyle = 'rgba(255,240,170,.8)'; cx.fillRect(c.v > 0 ? c.x + 18 : c.x - 22, y - 4, 4, 4) } }
  for (const w of walkers) { w.x += w.v * dt; if (w.x > W + 20) w.x = -20; if (w.x < -20) w.x = W + 20; person(w.x, gy + 2, w.look, now / 120 + w.x) }
}
function person(x, y, look, ph, still) {
  cx.fillStyle = look[2]; rr(x - 3, y - 13, 6, 9, 3); cx.fill();
  cx.fillStyle = look[0]; cx.beginPath(); cx.arc(x, y - 16, 3.2, 0, 7); cx.fill();
  cx.fillStyle = look[1]; cx.beginPath(); cx.arc(x, y - 17.2, 3.3, Math.PI, 0); cx.fill();
  cx.strokeStyle = '#333'; cx.lineWidth = 1.6; cx.beginPath(); const s = still ? 0 : Math.sin(ph) * 2.5;
  cx.moveTo(x - 1, y - 4); cx.lineTo(x - 1 - s, y); cx.moveTo(x + 1, y - 4); cx.lineTo(x + 1 + s, y); cx.stroke();
}

function interior(f, x, wy, iw, wh, lit) {
  const t = f.type;
  if (t === 'lobby') { cx.fillStyle = '#7a5a32'; cx.fillRect(x + iw / 2 - 6, wy + wh - 28, 30, 28); cx.fillStyle = '#ffe9a8'; cx.fillRect(x + iw / 2 - 2, wy + wh - 24, 10, 24); cx.fillRect(x + iw / 2 + 12, wy + wh - 24, 10, 24);
    cx.fillStyle = TYPES.lobby.trim; cx.font = '600 12px Fredoka'; cx.fillText(S.name.toUpperCase(), x + 16, wy + 14) }
  if (t === 'apt') for (let k = 0; k < 3; k++) { const px = x + 16 + k * iw / 3; cx.fillStyle = '#e05a7a'; cx.fillRect(px, wy, 8, wh); cx.fillRect(px + iw / 3 - 22, wy, 8, wh); cx.fillStyle = '#3e8e4e'; cx.beginPath(); cx.arc(px + iw / 6 - 4, wy + wh - 12, 6, 0, 7); cx.fill(); cx.fillStyle = '#a0522d'; cx.fillRect(px + iw / 6 - 8, wy + wh - 8, 8, 8) }
  if (t === 'office') for (let k = 0; k < 4; k++) { const px = x + 18 + k * iw / 4; cx.fillStyle = '#5b5f73'; cx.fillRect(px, wy + wh - 14, iw / 4 - 14, 4); cx.fillStyle = '#22263a'; cx.fillRect(px + 6, wy + wh - 26, 14, 10); cx.fillStyle = lit ? '#9ff' : '#5ad'; cx.fillRect(px + 8, wy + wh - 24, 10, 6) }
  if (t === 'cafe') { for (let k = 0; k < iw; k += 16) { cx.fillStyle = (k / 16) % 2 ? '#fff' : '#e2483c'; cx.fillRect(x + 10 + k, wy, Math.min(16, iw - k), 9) }
    for (let k = 0; k < 3; k++) { const px = x + 30 + k * iw / 3; cx.fillStyle = '#7a4a2a'; cx.fillRect(px, wy + wh - 16, 22, 4); cx.fillRect(px + 9, wy + wh - 12, 4, 12) } }
  if (t === 'shop') { for (let k = 0; k < 3; k++) { const px = x + 24 + k * iw / 3; cx.fillStyle = '#8a5a3a'; cx.fillRect(px, wy + 8, 34, 3); cx.fillRect(px, wy + 20, 34, 3);
      for (let j = 0; j < 4; j++) { cx.fillStyle = ['#ff6b6b', '#ffd34d', '#6bc4ff', '#7ad37a'][(j + k) % 4]; cx.fillRect(px + 2 + j * 8, wy + 2, 6, 6); cx.fillRect(px + 2 + j * 8, wy + 14, 6, 6) } } }
  if (t === 'gym') for (let k = 0; k < 3; k++) { const px = x + 26 + k * iw / 3; cx.fillStyle = '#333'; cx.fillRect(px, wy + wh - 20, 24, 3); cx.fillRect(px - 3, wy + wh - 25, 5, 13); cx.fillRect(px + 22, wy + wh - 25, 5, 13) }
  if (t === 'hotel') { cx.fillStyle = '#7d58a6'; cx.font = '700 13px Fredoka'; cx.fillText('HOTEL', x + 16, wy + 15); for (let k = 0; k < 4; k++) { cx.fillStyle = '#fff'; cx.fillRect(x + 20 + k * iw / 4, wy + wh - 12, iw / 4 - 18, 8); cx.fillStyle = '#c3a0e8'; cx.fillRect(x + 20 + k * iw / 4, wy + wh - 16, 8, 5) } }
  if (t === 'staffroom') { for (let k = 0; k < 6; k++) { cx.fillStyle = k % 2 ? '#7d879c' : '#8f99ae'; cx.fillRect(x + 18 + k * 14, wy + 6, 12, wh - 8); cx.fillStyle = '#ddd'; cx.fillRect(x + 27 + k * 14, wy + 14, 2, 4) }
    cx.fillStyle = '#6a4a30'; cx.fillRect(x + iw / 2 + 20, wy + wh - 14, 50, 4) }
  if (t === 'training') { cx.fillStyle = '#fff'; cx.fillRect(x + 20, wy + 4, 70, 22); cx.fillStyle = '#3f7fd6'; cx.fillRect(x + 26, wy + 10, 40, 2); cx.fillRect(x + 26, wy + 16, 28, 2);
    for (let k = 0; k < 2; k++) { cx.fillStyle = '#8a6a40'; cx.fillRect(x + 110 + k * 70, wy + wh - 14, 40, 4) }
    trainees(f).forEach((r, k) => person(x + 125 + k * 70, wy + wh, r.look, 0, true)) }
  if (t === 'lounge') { for (let k = 0; k < 8; k++) { cx.fillStyle = ['#ff6b9a', '#ffd34d', '#6be3ff'][k % 3]; cx.globalAlpha = .5 + .5 * Math.sin(now / 300 + k); cx.beginPath(); cx.arc(x + 18 + k * iw / 8, wy + 6, 3, 0, 7); cx.fill() } cx.globalAlpha = 1;
    cx.fillStyle = '#1d2140'; cx.fillRect(x + 20, wy + wh - 16, iw - 24, 6) }
}

function bubble(x, y, f) {
  const full = f.cash >= capOf(f) * .98, s = full ? 1 + .08 * Math.sin(now / 150) : 1;
  cx.save(); cx.translate(x + 14, y); cx.scale(s, s); cx.font = '700 13px Fredoka';
  cx.fillStyle = full ? '#ff8a1f' : '#fff'; rr(-14, -14, Math.max(44, cx.measureText(fmt(f.cash)).width + 34), 28, 14); cx.fill();
  cx.fillStyle = '#ffc22e'; cx.beginPath(); cx.arc(0, 0, 9, 0, 7); cx.fill(); cx.fillStyle = '#8a4a00'; cx.font = '700 11px Fredoka'; cx.textAlign = 'center'; cx.fillText('$', 0, 4);
  cx.textAlign = 'left'; cx.fillStyle = full ? '#fff' : '#1c1b33'; cx.font = '700 13px Fredoka'; cx.fillText(fmt(f.cash), 13, 5); cx.restore();
}
function sign(x, y, text, bg) {
  cx.font = '700 11px Fredoka'; const w = cx.measureText(text).width + 14;
  cx.fillStyle = bg; rr(x - w / 2, y - 9, w, 18, 6); cx.fill(); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.fillText(text, x, y + 4); cx.textAlign = 'left';
}

function drawFloor(f, i, L) {
  const x = TX(), w = TW(), y = floorY(i); if (y > H + FH || y < -FH * 2) return;
  const T = TYPES[f.type], grow = clamp((now - (f.born || 0)) / 600, 0, 1), h = FH * grow, yy = y + FH - h;
  cx.save();
  cx.fillStyle = T.body; cx.fillRect(x, yy, w, h);
  cx.fillStyle = T.trim; cx.fillRect(x - 4, yy + h - 6, w + 8, 6);
  if (grow < 1) { cx.restore(); return }
  const shaft = x + w - shaftW(), lit = L < .45, wy = y + 8, wh = FH - 24, iw = shaft - x - 18;
  const closed = T.kind === 'biz' ? closedReason(f) : f.broken ? 'Broken' : f.unpaid ? 'Unpaid wages' : '';
  cx.fillStyle = lit && !closed ? (f.type === 'lounge' ? '#ffcf5a' : '#ffe7a6') : mix('#9bd4ff', '#d8f0ff', .4);
  rr(x + 10, wy, iw, wh, 6); cx.fill();
  interior(f, x, wy, iw, wh, lit);
  cx.fillStyle = T.trim; for (let k = 1; k < 4; k++) cx.fillRect(x + 10 + k * iw / 4 - 1, wy, 2, wh);

  // people inside
  cx.save(); rr(x + 10, wy, iw, wh, 6); cx.clip();
  if (T.kind === 'home') {
    homeOf(f).forEach((r, k) => { const j = r.job != null && floorById(r.job); if (j && !closedReason(j)) return;
      const ph = now / 1000 * (.2 + k * .05) + i * 1.7 + k * 2.1; person(x + 18 + (Math.sin(ph) * .5 + .5) * (iw - 16), wy + wh, r.look, ph * 14) });
  } else if (T.kind === 'biz') {
    if (!closed) {
      staffOf(f).forEach((r, k) => person(x + 22 + k * 14, wy + wh, r.look, 0, true));
      const n = Math.min(5, Math.round(demand(f) * 2 + (stockLeft(f) > 0 ? 1 : -2)));
      for (let k = 0; k < n; k++) { const ph = now / 1000 * (.3 + k * .06) + i * 2.3 + k * 1.9; person(x + 70 + (Math.sin(ph) * .5 + .5) * (iw - 70), wy + wh, crowd(f.id + k), ph * 14) }
    }
  } else if (T.kind === 'lobby') {
    const n = Math.min(4, 1 + Math.floor(population() / 8));
    for (let k = 0; k < n; k++) { const ph = now / 1000 * (.3 + k * .05) + k * 2.6; person(x + 18 + (Math.sin(ph) * .5 + .5) * (iw - 16), wy + wh, crowd(k + 3), ph * 14) }
  }
  // building staff at work here
  for (const r of S.res) if (r.at === f.id && r.role) { const ph = now / 700 + r.id; const px = x + 30 + (Math.sin(ph * .3) * .5 + .5) * (iw - 40);
    person(px, wy + wh, [r.look[0], r.look[1], ROLES[r.role].c], ph * 6);
    cx.strokeStyle = r.role === 'janitor' ? '#c9a46a' : '#555'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(px + 4, wy + wh - 10); cx.lineTo(px + 9, wy + wh); cx.stroke() }
  cx.restore();
  if (f.dirt > .1) { cx.fillStyle = `rgba(110,80,40,${f.dirt * .45})`; for (let k = 0; k < 7; k++) { cx.beginPath(); cx.arc(x + 20 + ((k * 53 + f.id * 31) % (iw - 20)), wy + wh - 4 - ((k * 17) % 14), 4 + (k % 3) * 2, 0, 7); cx.fill() } }
  if (closed) { cx.fillStyle = 'rgba(20,22,50,.35)'; rr(x + 10, wy, iw, wh, 6); cx.fill(); sign(x + 10 + iw / 2, wy + wh / 2, closed.toUpperCase(), f.unpaid || f.broken ? '#d93d3d' : '#2a2f6b') }

  // strip under the windows: stock bars or residents
  const sy = y + FH - 15;
  if (T.kind === 'biz') {
    const n = nProducts(f);
    for (let p = 0; p < 3; p++) { const bx = x + 12 + p * 34;
      cx.fillStyle = 'rgba(0,0,0,.25)'; cx.fillRect(bx, sy, 30, 6);
      if (p < n) { const v = f.stock[p] / stockMax(f); cx.fillStyle = v > .3 ? (f.prem ? '#ffd34d' : '#7ef08a') : v > 0 ? '#ffb13b' : '#ff5a5a'; cx.fillRect(bx, sy, 30 * v, 6) } }
    if (f.restock) { const p = 1 - (f.restock.until - S.clock) / f.restock.len; cx.fillStyle = '#fff'; rr(x + iw - 40, wy + 3, 46, 14, 5); cx.fill();
      cx.fillStyle = '#3f7fd6'; cx.fillRect(x + iw - 37, wy + 8, 40 * clamp(p, 0, 1), 4) }
    else if (n && stockLeft(f) === 0 && !closed) sign(x + iw - 18, wy + 12, 'SOLD OUT', '#d93d3d');
  } else if (T.kind === 'home') {
    const cap = aptCap(f), n = homeOf(f).length;
    const hs = homeOf(f);
    for (let k = 0; k < cap; k++) { cx.fillStyle = k < n ? moodColor(hs[k].mood) : 'rgba(0,0,0,.25)'; cx.beginPath(); cx.arc(x + 16 + k * 11, sy + 3, 3.5, 0, 7); cx.fill() }
  }
  cx.fillStyle = 'rgba(0,0,0,.25)'; for (let c = 0; c < S.elev.cars; c++) cx.fillRect(shaft + 4 + c * 26, y + 6, 24, FH - 12);
  if (f.type === 'staffroom') sign(x + iw - 10, wy + 12, `${staffOf(f).length}/3 STAFF`, '#646d82');
  cx.fillStyle = '#fff'; rr(x - 16, y + FH / 2 - 12, 26, 22, 8); cx.fill(); cx.fillStyle = T.trim; cx.font = '700 13px Fredoka'; cx.textAlign = 'center'; cx.fillText(f.level, x - 3, y + FH / 2 + 4); cx.textAlign = 'left';
  if (f.cash >= 1 && (T.kind !== 'biz' || f.cash > 2) && !autoCollects(f)) bubble(x + w + 4, y + FH / 2, f);
  if (sel === f.id) { cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.setLineDash([6, 5]); cx.strokeRect(x - 2, y + 1, w + 4, FH - 2); cx.setLineDash([]) }
  cx.restore();
}
function drawRoof() {
  const x = TX(), w = TW(), y = floorY(S.floors.length - 1);
  if (S.crowned) {   // the landmark crown: a stepped golden spire with a beacon
    const c = x + w / 2;
    cx.fillStyle = '#4a4e66'; cx.fillRect(x - 6, y - 10, w + 12, 10);
    const steps = [[w * .7, 22], [w * .45, 22], [w * .25, 24]];
    let yy = y - 10;
    steps.forEach(([sw, sh], k) => { yy -= sh; cx.fillStyle = k % 2 ? '#e0a21a' : '#ffcf48'; cx.fillRect(c - sw / 2, yy, sw, sh);
      cx.fillStyle = 'rgba(255,255,255,.5)'; for (let j = 0; j < 5; j++) cx.fillRect(c - sw / 2 + 6 + j * (sw - 12) / 5, yy + 6, 5, sh - 12) });
    cx.fillStyle = '#ffcf48'; cx.beginPath(); cx.moveTo(c - 10, yy); cx.lineTo(c, yy - 60); cx.lineTo(c + 10, yy); cx.fill();
    const glow = .5 + .5 * Math.sin(now / 300); cx.fillStyle = `rgba(255,240,180,${.4 + .6 * glow})`; cx.shadowColor = '#ffe27a'; cx.shadowBlur = 25;
    cx.beginPath(); cx.arc(c, yy - 62, 6, 0, 7); cx.fill(); cx.shadowBlur = 0;
    return;
  }
  cx.fillStyle = '#4a4e66'; cx.fillRect(x - 6, y - 10, w + 12, 10); cx.fillStyle = '#6b7090'; cx.fillRect(x + w - 70, y - 34, 44, 24);
  cx.fillStyle = '#4a4e66'; cx.fillRect(x + 40, y - 70, 4, 60); cx.fillRect(x + 30, y - 40, 24, 3);
  cx.fillStyle = Math.sin(now / 400) > 0 ? '#ff3b3b' : '#7a1d1d'; cx.beginPath(); cx.arc(x + 42, y - 72, 5, 0, 7); cx.fill();
  cx.fillStyle = '#8a5a3a'; rr(x + w / 2 - 20, y - 40, 40, 28, 6); cx.fill();
}
function drawElevator() {
  const sx = TX() + TW() - shaftW();
  // people waiting, lined up beside the shafts
  const lines = {};
  for (const w of E.waiting) { const k = lines[w.from] = (lines[w.from] || 0) + 1; if (k > 6) continue;
    person(sx - 2 - k * 7, floorY(w.from) + FH - 16, w.look, 0, true) }
  for (const f in lines) if (lines[f] > 6) sign(sx - 52, floorY(+f) + 14, '+' + (lines[f] - 6), '#d93d3d');
  E.cars.forEach((c, k) => {
    const x = sx + 6 + k * 26, y = H - GROUND - (c.y + 1) * FH + camY + 9;
    cx.fillStyle = c.broken ? '#9a9a9a' : '#ffd34d'; rr(x, y, 20, FH - 18, 4); cx.fill();
    cx.fillStyle = c.broken ? '#666' : '#c8941a'; cx.fillRect(x + 9, y + 2, 2, FH - 22);
    for (let r = 0; r < c.riders.length; r++) { cx.fillStyle = c.riders[r].look[2]; cx.fillRect(x + 3 + (r % 3) * 5, y + FH - 30 - Math.floor(r / 3) * 6, 4, 5) }
    if (c.broken) sign(x + 10, y - 6, 'FIX', '#d93d3d');
  });
}
function drawFx(dt) {
  for (const p of parts) { p.t += dt; p.vy += (p.dust ? -10 : 380) * dt; p.x += p.vx * dt; p.y += p.vy * dt; cx.globalAlpha = Math.max(0, 1 - p.t / (p.dust ? 1.2 : .8));
    cx.fillStyle = p.dust ? '#d8d2c4' : '#ffc22e'; cx.beginPath(); cx.arc(p.x, p.y, p.dust ? 5 : 4, 0, 7); cx.fill() }
  parts = parts.filter(p => p.t < 1.2);
  cx.font = '700 20px Fredoka'; cx.textAlign = 'center';
  for (const p of pops) { p.t += dt; cx.globalAlpha = Math.max(0, 1 - p.t); cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillText(p.txt, p.x + 1, p.y - p.t * 50 + 2); cx.fillStyle = p.col; cx.fillText(p.txt, p.x, p.y - p.t * 50) }
  pops = pops.filter(p => p.t < 1); cx.globalAlpha = 1; cx.textAlign = 'left';
}
function draw(dt) {
  const L = light();
  drawSky(L); drawCity(L);
  S.floors.forEach((f, i) => drawFloor(f, i, L));
  drawRoof(); drawElevator(); drawGround(L, dt); if (site().snow) drawSnow(dt); drawFx(dt);
}
const flakes = [...Array(70)].map(() => [Math.random(), Math.random(), .5 + Math.random()]);
function drawSnow(dt) {
  cx.fillStyle = 'rgba(255,255,255,.85)';
  for (const f of flakes) { f[1] += dt * .04 * f[2]; if (f[1] > 1) f[1] = 0; const x = (f[0] + Math.sin(now / 1500 + f[2] * 9) * .02) * W;
    cx.beginPath(); cx.arc(x, f[1] * H, 1.5 * f[2], 0, 7); cx.fill() }
}
const confetti = () => { for (let k = 0; k < 60; k++) parts.push({ x: W / 2, y: H / 3, vx: (Math.random() - .5) * 500, vy: -100 - Math.random() * 300, t: 0 }) };
const pop = (x, y, txt, col) => pops.push({ x, y, txt, col: col || '#fff', t: 0 });
const burst = (x, y) => { for (let k = 0; k < 10; k++) parts.push({ x, y, vx: (Math.random() - .5) * 160, vy: -60 - Math.random() * 140, t: 0 }) };
const dust = i => { const x = TX(); for (let k = 0; k < 18; k++) parts.push({ x: x + Math.random() * TW(), y: floorY(i) + FH, vx: (Math.random() - .5) * 80, vy: -20 - Math.random() * 60, t: 0, dust: 1 }) };
let autoCollects = () => false;   // department heads (later phase) switch this on
