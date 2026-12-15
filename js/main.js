// Highrise Hustle: start-up, input and the main loop
resize();
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 300)); addEventListener('pageshow', resize);
if (window.visualViewport) visualViewport.addEventListener('resize', resize);

const { migrated } = loadState();
reindex();
if (!S.board.length) refreshBoard();
if (!S.offers.length) makeOffers();
$('mute').textContent = S.mute ? '🔇' : '🔊';

// Catch up on the time the app was closed (up to 8 hours), quietly.
{
  const away = Math.min(8 * 3600, (Date.now() - S.last) / 1000);
  if (away > 20) {
    const f0 = flow; let left = away;
    while (left > 0) { const d = Math.min(5, left); tick(d, true); left -= d }
    const got = flow - f0, hrs = Math.floor(away / 3600), min = Math.floor(away % 3600 / 60);
    setTimeout(() => toast(`Welcome back! In ${hrs ? hrs + 'h ' : ''}${min}m away your tower ${got >= 0 ? 'made' : 'lost'} ${fmt(Math.abs(got))} coins. Tap floors to collect.`), 500);
  }
}
notify = (m, quiet) => toast(m, quiet);
if (migrated) setTimeout(() => toast('Big update! Your tower now has residents, staff, stock and opening hours. Tap a floor to manage it.'), 900);
if (S.floors.length > 2) $('hint').style.opacity = 0;

// ---- input: drag to scroll, tap to collect or open a floor ----
let drag = null;
cv.addEventListener('pointerdown', e => { drag = { y: e.clientY, start: e.clientY, cam: camTarget, moved: false }; cv.setPointerCapture(e.pointerId) });
cv.addEventListener('pointermove', e => { if (!drag) return; const d = e.clientY - drag.start; if (Math.abs(d) > 8) drag.moved = true;
  if (drag.moved) { camTarget = clamp(drag.cam + d, 0, maxCam()); camY = camTarget } });
cv.addEventListener('pointerup', e => { if (!drag) return; const moved = drag.moved; drag = null; if (!moved) tap(e.clientX, e.clientY) });
cv.addEventListener('wheel', e => { camTarget = clamp(camTarget - e.deltaY, 0, maxCam()); e.preventDefault() }, { passive: false });

function collect(f, i) {
  const v = Math.floor(f.cash); if (v < 1) return false;
  S.coins += v; f.cash -= v;
  const x = TX(), w = TW(), y = floorY(i);
  pop(x + w - 10, y + FH / 2, '+' + fmt(v)); burst(x + w + 18, y + FH / 2); blip(660 + Math.min(400, i * 20));
  $('hint').style.opacity = 0; return true;
}
function tap(px, py) {
  const x = TX(), w = TW();
  for (let i = 0; i < S.floors.length; i++) {
    const y = floorY(i);
    if (py >= y && py < y + FH && px >= x - 20 && px <= x + w + 90) {
      const f = S.floors[i];
      if (!(px > x + w - 10 && collect(f, i)) && !(view?.id !== f.id && collect(f, i))) openView({ k: 'floor', id: f.id });
      hud(); return;
    }
  }
  closeSheet();
}

// ---- loop ----
let lastT = performance.now(), hudT = 0, viewT = 0, saveT = 0, flowT = 0, flowPrev = flow;
function frame(ts) {
  const dt = Math.min(.1, (ts - lastT) / 1000); lastT = ts; now += dt * 1000;
  tick(dt);
  if (!drag) camY += (camTarget - camY) * Math.min(1, dt * 8);
  draw(dt);
  flowT += dt; if (flowT >= 1) { netRate = netRate * .7 + ((flow - flowPrev) / flowT) * .3; flowPrev = flow; flowT = 0 }
  hudT += dt; if (hudT > .25) { hudT = 0; hud(); if (view) refreshCosts() }
  viewT += dt; if (viewT > .8) { viewT = 0; if (view && !sheetBusy) render() }
  saveT += dt; if (saveT > 5) { saveT = 0; save() }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save() });
hud(); requestAnimationFrame(t => { lastT = t; frame(t) });
