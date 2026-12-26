import * as THREE from 'three';
import { SLOTS, OPTIK, PARTS, START, GOALS, bySlot, fits, FARBEN, tintable, BIKES, forBike, loadSave, swapBike, ROLLER, FRESH, messlohn, serie } from './catalog.js';
import { setup, measured, toPS, summarize, de } from './engine.js';
import { Bike } from './bike.js';
import { Schwalbe } from './schwalbe.js';
import { Aerox } from './aerox.js';
import { Zip } from './zip.js';
import { Vespa } from './vespa.js';
import { Sfera } from './sfera.js';
import { Beta } from './beta.js';
import { Strecke } from './strecke.js';
import { STRASSEN, stelle, zurStrasse } from './wege.js';
import { Fahrer } from './fahrer.js';
import { start, schritt, stoss, balance, KIPP } from './fahrt.js';
import { Workshop, environment, LIFT_X, DYNO_X } from './workshop.js';
import { Netz, packe, pruefName, pruefCode, neuerCode } from './netz.js';
import { Mitfahrer } from './mitfahrer.js';
import * as snd from './audio.js';
import * as thumbs from './thumbs.js';

const $ = id => document.getElementById(id), panel = $('panel');
const euro = n => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Spielstand ----------
const KEY = 's51-save-v1';
let S = structuredClone(START);
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) S = loadSave(o); } catch { /* privater Modus: Spiel läuft ohne Speichern */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* s. o. */ } };
const slots = () => SLOTS.filter(s => forBike(s, S.bike));
const parts = s => { const st = ROLLER.includes(S.bike) && serie(s, S.bike), eigen = p => (p === st) * 2 + (p.nur === S.bike || p.nur === S.bike + ' sfera'); return bySlot(s).filter(p => forBike(p, S.bike)).sort((a, b) => eigen(b) - eigen(a)); }; // Serienteil und eigene Teile zuerst
const has = id => !PARTS[id].price || S.owned.includes(id);
const installed = id => Object.values(S.build).includes(id) || Object.values(S.optik).includes(id) || S.anbau.includes(id);

// ---------- 3D ----------
const R = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1d2b34);
const cam = new THREE.PerspectiveCamera(45, 1, .05, 30);
let env, shop3d, bike, pr = Math.min(devicePixelRatio || 1, 2);
const BX = { lift: LIFT_X - .6, dyno: DYNO_X };

const view = { t: new THREE.Vector3(0, .6, 0), yaw: .5, pitch: .16, dist: 3, px: 0, py: 0, k: .001 };
const goal = { t: new THREE.Vector3(0, .6, 0), yaw: .5, pitch: .16, dist: 3 };
function look(x, y, z, yaw, pitch, dist) {
  goal.t.set(x, y, z); goal.pitch = pitch; goal.dist = dist;
  goal.yaw = yaw + Math.round((view.yaw - yaw) / 6.2832) * 6.2832; // kürzester Weg
}
const bikeLook = (yaw = .45, pitch = .14, dist = 2.75) => (S.bike === 'beta' ? look(bike.root.position.x + .64, bike.root.position.y + .62, 0, yaw, pitch, dist * 1.17) : look(bike.root.position.x + .56, bike.root.position.y + .54, 0, yaw, pitch, dist)); // die Beta ist länger und höher
function partLook(slot) {
  const m = bike.mountOf(PARTS[job?.id || S.build[slot]]), [x, y, z] = m.at, [cx, cy, cz] = m.cam, p = bike.root.position;
  look(p.x + x, p.y + y, z * .5, Math.atan2(cx, cz), Math.atan2(cy, Math.hypot(cx, cz)) + .06, Math.hypot(cx, cy, cz) * 1.05);
}

let W = 1, H = 1, region = { cx: .5, cy: .5, w: 1, h: 1 };
function resize() {
  W = innerWidth; H = innerHeight;
  R.setPixelRatio(pr); R.setSize(W, H, false);
  let l = 0, t = 0, r = W, b = H;
  if (screen !== 'start') {
    const s = $('sheet').getBoundingClientRect(), down = $('sheet').classList.contains('down');
    b = H - $('nav').offsetHeight; t = 56;
    if (W >= H) r = down ? W - 26 : W - s.width; else b -= down ? 26 : $('sheet').offsetHeight;
    document.body.classList.toggle('wide', down);
  } else b = H * .82;
  region = { cx: (l + r) / 2, cy: (t + b) / 2, w: r - l, h: b - t };
}
addEventListener('resize', () => resize());

function camera(dt) {
  const f = 1 - Math.exp(-dt * 5);
  view.t.lerp(goal.t, f); for (const k of ['yaw', 'pitch', 'dist']) view[k] += (goal[k] - view[k]) * f;
  const kk = Math.max(.41 / (region.w / 2), .3 / (region.h / 2)); // Bildwinkel so, dass die S51 in den freien Bereich passt
  view.k += (kk - view.k) * (view.k === .001 ? 1 : f);
  view.px += (W / 2 - region.cx - view.px) * f; view.py += (H / 2 - region.cy - view.py) * f;
  cam.fov = 2 * Math.atan(view.k * H / 2) * 180 / Math.PI; cam.aspect = W / H;
  cam.setViewOffset(W, H, view.px, view.py, W, H);
  const c = Math.cos(view.pitch);
  cam.position.set(view.t.x + Math.sin(view.yaw) * c * view.dist, view.t.y + Math.sin(view.pitch) * view.dist, view.t.z + Math.cos(view.yaw) * c * view.dist);
  cam.position.set(THREE.MathUtils.clamp(cam.position.x, -5.2, 4), THREE.MathUtils.clamp(cam.position.y, .12, 2.9), THREE.MathUtils.clamp(cam.position.z, -2.7, 4.5));
  cam.lookAt(view.t); shop3d.frei(cam.position, view.t);
}

// Touch: ein Finger dreht, zwei Finger zoomen, kurzer Tipp auf den Motor wählt nichts versehentlich
const ptr = new Map(); let pinch = 0;
const gl = $('gl');
gl.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); gl.setPointerCapture(e.pointerId); pinch = 0; });
gl.addEventListener('pointermove', e => {
  const o = ptr.get(e.pointerId); if (!o) return;
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (F && ptr.size === 1) { blick.dreh -= dx * .0065; blick.hebe = THREE.MathUtils.clamp(blick.hebe + dy * .005, kam ? -1.1 : -.3, 1.3); }
  else if (ptr.size === 1) { goal.yaw -= dx * .0075; goal.pitch = THREE.MathUtils.clamp(goal.pitch + dy * .005, -.12, 1.2); }
  else { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; }
});
for (const t of ['pointerup', 'pointercancel']) gl.addEventListener(t, e => { ptr.delete(e.pointerId); pinch = 0; });
gl.addEventListener('wheel', e => { e.preventDefault(); zoom(1 + e.deltaY * .001); }, { passive: false });
const zoom = f => { if (F) blick.weit = THREE.MathUtils.clamp(blick.weit * f, .45, 4); else goal.dist = THREE.MathUtils.clamp(goal.dist * f, .6, 3.6); };

// ---------- Animationen ----------
const tweens = new Set();
const ease = t => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const tween = (dur, fn, e = ease) => new Promise(done => tweens.add({ t: 0, dur, fn, e, done }));
const wait = s => tween(s, () => {});

let place = 'lift', busy = false;
async function moveTo(to) {
  if (place === to) return;
  busy = true; if (to === 'dyno') shop3d.spann(bike);
  const ry = d => (d === 'dyno' ? shop3d.dynoY : shop3d.deckY);
  if (place === 'lift' && shop3d.liftH > 0) { const h = shop3d.liftH; await tween(.7, k => { shop3d.setLift(h * (1 - k)); bike.root.position.y = shop3d.deckY; }); }
  const x0 = BX[place], x1 = BX[to], y0 = ry(place), y1 = ry(to); bike.legs.visible = false;
  let last = x0;
  await tween(1.5, k => {
    const x = x0 + (x1 - x0) * k; bike.root.position.x = x; bike.root.position.y = y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * .03;
    bike.spin((x - last) / bike.R); bike.slots.vr.rotation.z -= (x - last) / bike.R; last = x; shop3d.aim(x + .5);
    goal.t.x = x + .56; goal.t.y = bike.root.position.y + .5;
  });
  place = to; bike.legs.visible = to === 'lift'; shop3d.straps.visible = to === 'dyno'; busy = false;
}
async function lift(h) { const a = shop3d.liftH; if (Math.abs(a - h) < .01) return; await tween(.8, k => { shop3d.setLift(a + (h - a) * k); bike.root.position.y = shop3d.deckY; }); }

// ---------- Rahmen: Kopfzeile, Meldungen, Seitenwechsel ----------
let screen = 'start', slot = null, cat = 'zylinder', brand = '', opt = 'lack', preview = null, toastT;
function toast(m) { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2600); }
function head() {
  $('money').textContent = euro(Math.round(S.money * 100) / 100);
  $('best').textContent = S.best ? `Bestwert ${de(S.best)} PS` : 'Noch nicht gemessen';
  $('goalN').textContent = `${S.goals.length}/${GOALS.length}`;
}
const chips = (list, cur, attr) => `<div class="chips">${list.map(c => `<button data-${attr}="${c.id}" aria-pressed="${c.id === cur}">${c.name}</button>`).join('')}</div>`;

async function go(to) {
  if (busy || run.on || job) return;
  snd.init(); if (to === 'fahren') return los();
  if (to === screen) { fold(false); return; }
  preview = null; bike.apply(S);
  screen = to; document.body.dataset.screen = to; slot = null;
  for (const b of $('nav').children) b.dataset.go === to ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  fold(false); render(true); resize();
  if (to === 'dyno') { snd.enginePrepare(klang()); look(DYNO_X + .56, .8, 0, .55, .2, 2.7); await moveTo('dyno'); bikeLook(.55, .17, 2.7); render(); }
  else if (to !== 'shop') { await moveTo('lift'); if (screen === to) { bikeLook(to === 'optik' ? .6 : .3); const d = goal.dist; lift(to === 'optik' ? 0 : .42).then(() => screen === to && !slot && goal.dist === d && bikeLook(to === 'optik' ? .6 : .3)); } }
  else bikeLook(.3);
}
$('nav').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
function fold(d) { $('sheet').classList.toggle('down', d); $('grip').setAttribute('aria-expanded', !d); resize(); }
$('grip').addEventListener('click', () => fold(!$('sheet').classList.contains('down')));

let vi = 0;
$('view').addEventListener('click', () => {
  if (job) return;
  if (F) { kam = 1 - kam; geradeaus(); toast(['Verfolger', 'Ego-Perspektive'][kam]); return; }
  const V = [['Rechte Seite', 0, .1], ['Schräg vorn', .95, .16], ['Vorn', 1.57, .12], ['Linke Seite', 3.1416, .1], ['Hinten', -1.45, .16], ['Von oben', .4, .95]];
  const [n, y, p] = V[vi++ % V.length]; bikeLook(y, p, 2.6); toast(n);
});
$('sound').addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); snd.init(); snd.setMuted(!on); });

function render(top) {
  head();
  const y = panel.scrollTop, cx = panel.querySelector('.chips')?.scrollLeft;
  panel.innerHTML = { werkstatt: pWerkstatt, shop: pShop, optik: pOptik, tune: pTune, dyno: pDyno }[screen]?.() ?? '';
  panel.scrollTop = top ? 0 : y;
  const c = panel.querySelector('.chips'); if (c && !top) c.scrollLeft = cx;
  thumbs.request(panel);
  if ($('tankText')) { $('tankText').value = S.text; $('tankText').scrollIntoView({ block: 'center' }); }
  if (screen === 'dyno') bindDyno();
  spots(); hood();
}

// ---------- Fahrzeugwahl ----------
const bikes = {};
const bau = id => new ({ schwalbe: Schwalbe, aerox: Aerox, zip: Zip, sfera: Sfera, vespa: Vespa, beta: Beta }[id] || Bike)();
function mount() {
  const old = bike; bike = bikes[S.bike] ||= bau(S.bike);
  if (old && old !== bike) { bike.root.position.copy(old.root.position); bike.legs.visible = old.legs.visible; scene.remove(old.root); }
  thumbs.fuer(S.bike); bike.text = S.text; scene.add(bike.root); bike.apply(S); snd.enginePrepare(klang());
}
function setBike(id) {
  if (busy || run.on || job || id === S.bike) return;
  S = swapBike(S, id); run.res = run.prev = null; run.pts = []; preview = null; slot = null; opt = 'lack'; tintId = '';
  save(); snd.sfx('clank'); mount(); render(true); bikeLook(.3); toast(`${BIKES.find(b => b.id === id).name} steht auf der Bühne`);
}
// Schwalbe: Motortunnel, Roller: Sitzbank mit Heck. Fährt hoch, solange am Motor geschraubt wird; bei der Vespa auch zum Zeigen des Dämpfers
function hood() {
  const b = bike, l = b?.lid, open = (screen === 'werkstatt' && !!(job || (slot && slot !== 'auspuff'))) || (screen === 'optik' && opt === 'xdaempfer' && S.bike === 'vespa'); if (!l || !!l.userData.open === open) return;
  l.userData.open = open; const y0 = l.position.y; if (open) b.cover(true); else l.visible = true;
  tween(.5, k => { if (l.userData.open === open) l.position.y = y0 + ((open ? .5 : 0) - y0) * k; }).then(() => { if (l.userData.open !== open) return; l.visible = !open; if (!open) b.cover(false); });
}

// ---------- Teile ----------
const SPEC = {
  zylinder: p => [`${p.ccm} ccm`, `Nenndrehzahl ${p.rpm.toLocaleString('de-DE')}`, p.sport < .3 ? 'breites Band' : p.sport > .6 ? 'spitzes Band' : 'sportlich'],
  kolben: p => [`${p.look.rings} Ring${p.look.rings > 1 ? 'e' : ''}`, p.rev > 1 && 'dreht höher', p.cool > .05 && 'klemmfest', p.cool < 0 && 'weniger Reserve'],
  kopf: p => [p.comp > 1 ? `+${Math.round((p.comp - 1) * 100)} % Verdichtungseffekt` : 'Serienverdichtung', p.cool >= .09 && 'kühlt stark'],
  vergaser: p => [`${p.d} mm Durchlass`, p.k > 1.03 && 'strömt gut'],
  auspuff: p => [`bis ${de(p.cap, 0)} PS`, p.gain ? `Reso-Schub ${Math.round(p.gain * 100)} %` : 'kein Reso', p.gain && (p.band > .26 ? 'breites Band' : p.band < .21 ? 'spitzes Band' : 'sportlich')],
  filter: p => [`Durchlass ${Math.round(p.flow * 100)} %`, p.jet > 1.03 && 'größere Düse nötig'],
  stutzen: p => [`${de(p.d, p.d % 1 ? 1 : 0)} mm`],
  zuendung: p => [`bis ${p.max.toLocaleString('de-DE')} U/min`, p.tol > .1 && 'Kennfeld'],
  kupplung: p => [`hält ${de(p.cap)} Nm`, p.look.n && `${p.look.n} Lamellen`],
  vario: p => [p.k > 1 ? `regelt ${Math.round((p.k - 1) * 100)} % höher` : 'Serienkennlinie', p.top < 1 ? `Riemenweg ${Math.round(82 / p.top)} %` : 'gedrosselt'],
  getriebe: p => { const i0 = PARTS[FRESH[S.bike].build.getriebe].i; return [`Übersetzung ${de(p.i)} : 1`, p.i < i0 && `${Math.round((i0 / p.i - 1) * 100)} % länger`]; },
};
const specs = p => `<div class="specs">${SPEC[p.slot](p).filter(Boolean).map(s => `<span>${s}</span>`).join('')}</div>`;
const price = p => `<span class="price">${p.price ? euro(p.price) : 'Serie'}${p.est ? ' <small>Richtpreis</small>' : ''}</span>`;
const fitNote = p => (fits(p, S.build) ? '' : `<p class="warn">Passt nur zu ${p.fit.join(', ')} ccm</p>`);

function pWerkstatt() {
  const list = slots();
  if (!slot) return chips(BIKES, S.bike, 'bike') + `<div class="stack"><h2>Was willst du umbauen?</h2><p class="mute">Tippe auf einen Punkt am Motor oder wähle hier ein Bauteil.</p></div>
    <div class="opts" style="margin-top:12px">${list.map(s => `<button class="opt" data-slot="${s.id}">${thumbs.img(S.build[s.id])}<span>${s.name}</span><small>${PARTS[S.build[s.id]].name}</small></button>`).join('')}</div>`;
  const cur = PARTS[S.build[slot]], rest = parts(slot).filter(p => has(p.id) && p.id !== cur.id);
  return chips(list, slot, 'slot') + `<div class="now">${thumbs.img(cur.id)}<div><span class="brand">Verbaut · ${cur.brand}</span><h3>${cur.name}</h3>${specs(cur)}</div></div>
    <div class="list">${rest.map(p => `<div class="part">${thumbs.img(p.id)}<div><span class="brand">${p.brand}</span><h3>${p.name}</h3>${specs(p)}${fitNote(p)}<div class="act"><button class="main" data-inst="${p.id}" ${fits(p, S.build) ? '' : 'disabled'}>Einbauen</button>${p.price ? `<button class="sec" data-sell="${p.id}">Für ${euro(Math.round(p.price * .6))} verkaufen</button>` : ''}</div></div></div>`).join('')}</div>
    <div class="act"><span class="mute">${rest.length ? '' : 'Keine weiteren Teile im Lager.'}</span>${slot === 'auspuff' && hatTopf() ? '<button class="sec" id="toTopf">Endschalldämpfer</button>' : ''}<button class="sec" data-toshop="${slot}">Im Shop ansehen</button></div>`;
}

function pShop() {
  const all = parts(cat).filter(p => p.price), brands = [...new Set(all.map(p => p.brand))];
  if (!brands.includes(brand)) brand = '';
  const list = all.filter(p => !brand || p.brand === brand).sort((a, b) => (a.ccm || 0) - (b.ccm || 0) || a.price - b.price);
  return chips(slots(), cat, 'cat') + (brands.length > 1 ? chips([{ id: '', name: 'Alle Hersteller' }, ...brands.map(b => ({ id: b, name: b }))], brand, 'brand') : '') +
    `<div class="list">${list.map(p => `<div class="part">${thumbs.img(p.id)}<div><span class="brand">${p.brand}</span><h3>${p.name}</h3><p>${p.info}</p>${specs(p)}${fitNote(p)}
      <div class="act">${has(p.id) ? (installed(p.id) ? '<span class="tag">Verbaut</span>' : `<span class="tag">Im Lager</span><button class="main" data-inst="${p.id}" ${fits(p, S.build) ? '' : 'disabled'}>Einbauen</button>`) : `${price(p)}<button class="main" data-buy="${p.id}" ${S.money < p.price ? 'disabled' : ''}>${S.money < p.price ? 'Zu teuer' : 'Kaufen'}</button>`}</div></div></div>`).join('')}</div>
    <p class="mute" style="margin-top:12px">${ROLLER.includes(S.bike) ? 'Alle Teile gibt es so bei Scooter Attack, Preise vom Dezember 2026.' : 'Preise aus einer Shop-Recherche im Dezember 2026. „Richtpreis“ ist geschätzt.'} Bilder zeigen die 3D-Modelle des Spiels.</p>`;
}

const textField = o => (opt === 'dekor' && o.dekor === 'd6' ? `<div class="dial"><label for="tankText"><b>Dein Schriftzug auf dem Tank</b></label><input id="tankText" type="text" maxlength="14" autocomplete="off" placeholder="SIMSON"></div>` : '');
let tintId = '';
const hex = n => '#' + n.toString(16).padStart(6, '0');
// Farbwahl für das montierte Teil; bei mehreren Anbauteilen per Auswahlliste
function tintRow(c, on) {
  const list = parts(opt).filter(p => on(p) && tintable(p)), p = list.find(p => p.id === tintId) || list[0]; if (!p) return '';
  tintId = p.id; const now = S.farbe[p.id], own = now != null && !FARBEN.some(f => f[1] === now);
  return `<div class="tint"><div class="row">${list.length > 1 ? `<label for="tintSel"><b>Farbe für</b></label><select id="tintSel">${list.map(x => `<option value="${x.id}"${x === p ? ' selected' : ''}>${x.name}</option>`).join('')}</select>` : `<b>Farbe: ${p.name}</b>`}</div>
    <div class="cols"><button class="txt" data-col="" aria-pressed="${now == null}">Original</button>${FARBEN.map(([n, v]) => `<button data-col="${v}" aria-label="${n}" title="${n}" aria-pressed="${now === v}" style="background:${hex(v)}"></button>`).join('')}<label class="mix" ${own ? `data-on style="background:${hex(now)}"` : ''}><input type="color" id="tintMix" aria-label="Eigene Farbe" value="${hex(now ?? 0x1450c8)}"></label></div></div>`;
}
function setTint(v) {
  if (v == null) delete S.farbe[tintId]; else S.farbe[tintId] = v;
  save(); snd.sfx('spray'); bike.style(preview?.o ?? S.optik, preview?.a ?? S.anbau); render();
}
// Offener Aerox-Lenker: Verkleidung, Uhren und Serienblinker entfallen
const hatTopf = () => PARTS[S.build.auspuff].look.type === 'reso', TOPF = '<p class="warn">Dein Auspuff hat keinen abnehmbaren Endschalldämpfer. Du brauchst einen Resonanzauspuff.</p>';
const tipp = (p, an) => { const offen = an.some(id => PARTS[id].bar);
  if (!ROLLER.includes(S.bike) || S.bike === 'beta') return '';
  if (p.bar) return 'Ersetzt Lenkerverkleidung, Tacho und vordere Blinker.';
  if (p.slot === 'xvorbau' && !offen) return 'Nur mit offenem Lenker zu sehen.';
  return offen && (p.slot === 'xverkl' || (p.slot === 'xblinker' && !['mini', 'none'].includes(p.look))) ? 'Passt nur an die Serienverkleidung.' : ''; };
function pOptik() {
  const c = OPTIK.find(o => o.id === opt), cur = preview?.o ?? S.optik, an = preview?.a ?? S.anbau, want = preview?.id;
  const on = p => (c.multi || c.ex ? an.includes(p.id) || (c.ex && p === parts(opt)[0] && !an.some(id => PARTS[id].slot === opt)) : cur[opt] === p.id);
  return chips(OPTIK.filter(c => forBike(c, S.bike)), opt, 'opt') + tintRow(c, on) + (opt.endsWith('esd') && !hatTopf() ? TOPF + '<div class="act" style="margin-bottom:12px"><button class="sec" data-toshop="auspuff">Auspuffe im Shop</button></div>' : '') + `<div class="opts">${parts(opt).map(p => `<button class="opt" data-pick="${p.id}" aria-pressed="${on(p)}">${p.swatch ? `<i class="sw" style="background:linear-gradient(160deg,#fff6,#fff0 40%,#0003),#${p.col.toString(16).padStart(6, '0')}"></i>` : thumbs.img(p.id)}<span>${p.brand ? p.brand + ' ' : ''}${p.name}</span><small>${has(p.id) ? (p.price ? 'Gekauft' : 'Serie') : euro(p.price) + (p.est ? ' ca.' : '')}</small></button>`).join('')}</div>` + textField(cur) +
    (want ? `<div class="buy row"><div><span class="brand">Vorschau</span><h3>${PARTS[want].name}</h3>${tipp(PARTS[want], an) && `<p class="mute">${tipp(PARTS[want], an)}</p>`}</div><button class="main" id="buyOpt" ${S.money < PARTS[want].price ? 'disabled' : ''}>${S.money < PARTS[want].price ? 'Zu teuer: ' : 'Kaufen für '}${euro(PARTS[want].price)}</button></div>` : '');
}

const DIAL = {
  jet: { name: 'Hauptdüse', min: 30, max: 240, step: 1, f: v => v, unit: '', help: () => `Faustregel für deinen ${PARTS[S.build.vergaser].d}er Vergaser: etwa ${Math.round(70 * (PARTS[S.build.vergaser].d / 16) ** 1.3)}. Offener Filter und Reso brauchen mehr.` },
  timing: { name: 'Zündzeitpunkt', min: 1, max: 2.6, step: .05, f: v => de(v, 2), unit: ' mm vor OT', help: () => 'Serie sind 1,80 mm. Mehr Verdichtung und Drehzahl wollen weniger. Zu früh macht heiß.' },
  gewicht: { nur: 'aerox zip sfera', name: 'Variogewichte', min: 2.5, max: 9, step: .25, f: v => de(v, 2), unit: ' g', help: () => { const e = setup(S.build, S.tune), n = x => (Math.round(x / 100) * 100).toLocaleString('de-DE'); return `Die Variomatik regelt bei ${n(e.regel)} U/min, seine beste Leistung hat der Motor bei etwa ${n(e.rp)}. Leichtere Gewichte heben die Drehzahl an.`; } },
  ritzel: { nur: 's51 schwalbe', name: 'Ritzel', min: 13, max: 20, step: 1, f: v => v, unit: ' Zähne', help: () => `Im 4. Gang ${Math.round(setup(S.build, S.tune).kmh(PARTS[S.build.zylinder].rpm))} km/h bei ${PARTS[S.build.zylinder].rpm.toLocaleString('de-DE')} U/min. Mehr Zähne geben mehr Endtempo, wenn die Leistung reicht.` },
};
function pTune() {
  const l = S.runs[0], same = l && l.key === key();
  const lam = l?.lambda, col = !l ? '#c9ced1' : lam > .97 ? '#efece4' : lam > .93 ? '#cdb494' : lam > .83 ? '#8a5530' : lam > .76 ? '#3f2a1d' : '#17130f';
  const word = !l ? 'Noch keine Messung' : lam > .93 ? 'Zu hell: mager' : lam < .83 ? 'Zu dunkel: fett' : 'Rehbraun: passt';
  return `<div class="row"><div><h2>Kerzenbild</h2><p><b>${word}</b></p><p class="mute">${!l ? 'Fahr zuerst auf den Prüfstand.' : same ? `Lambda ${de(lam, 2)} bei der letzten Messung` : 'Stand vor deiner letzten Änderung. Neu messen.'}</p></div>
    <svg class="plug" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#8b9094"/><circle cx="32" cy="32" r="23" fill="#30353a"/><circle cx="32" cy="32" r="16" fill="${col}"/><circle cx="32" cy="32" r="5" fill="#c9ced1"/><path d="M4 32h30" stroke="#b7bcc0" stroke-width="8" opacity=".8"/></svg></div>` +
    Object.entries(DIAL).filter(([, d]) => !d.nur || d.nur.includes(S.bike)).map(([k, d]) => `<div class="dial"><div class="row"><label for="d-${k}"><b>${d.name}</b></label><span class="num" id="o-${k}">${d.f(S.tune[k])}<small class="mute">${d.unit}</small></span></div>
      <div class="set"><button data-step="${k},-1" aria-label="${d.name} kleiner">−</button><input type="range" id="d-${k}" data-dial="${k}" min="${d.min}" max="${d.max}" step="${d.step}" value="${S.tune[k]}"><button data-step="${k},1" aria-label="${d.name} größer">+</button></div><p class="mute" id="h-${k}">${d.help()}</p></div>`).join('') +
    '<div class="act"><span></span><button class="main" data-to="dyno">Auf den Prüfstand</button></div>';
}
const key = () => JSON.stringify([S.build, S.tune.jet, S.tune.timing, S.tune.gewicht]);
function dial(k, v) {
  const d = DIAL[k]; S.tune[k] = Math.min(d.max, Math.max(d.min, Math.round(v / d.step) * d.step));
  $('d-' + k).value = S.tune[k]; $('o-' + k).innerHTML = `${d.f(S.tune[k])}<small class="mute">${d.unit}</small>`; $('h-' + k).textContent = d.help(); save();
}
panel.addEventListener('change', e => { if (e.target.id === 'tintSel') { tintId = e.target.value; render(); } if (e.target.id === 'tintMix') setTint(parseInt(e.target.value.slice(1), 16)); });
panel.addEventListener('input', e => { if (e.target.id === 'tankText') { S.text = bike.text = e.target.value; bike.style(preview?.o ?? S.optik, S.anbau); save(); return; } if (e.target.dataset.dial) dial(e.target.dataset.dial, +e.target.value); });

panel.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset; snd.init();
  if (d.slot && !busy) { slot = d.slot; render(true); partLook(slot); keepChip(); }
  if (d.bike) return setBike(d.bike);
  if (d.cat) { cat = d.cat; render(true); keepChip(); }
  if ('brand' in d) { brand = d.brand; render(true); keepChip(); }
  if (d.col !== undefined) return setTint(d.col === '' ? null : +d.col);
  if (d.opt) { opt = d.opt; preview = null; bike.apply(S); render(true); optLook(); keepChip(); }
  if (d.toshop) { cat = d.toshop; go('shop'); }
  if (d.to) go(d.to);
  if (d.buy) { const p = PARTS[d.buy]; if (S.money < p.price || has(p.id)) return; S.money -= p.price; S.owned.push(p.id); snd.sfx('cash'); save(); render(); toast(`${p.name} liegt im Teilelager`); }
  if (d.sell) { const p = PARTS[d.sell]; if (installed(p.id) || !S.owned.includes(p.id)) return; S.owned = S.owned.filter(x => x !== p.id); S.money += Math.round(p.price * .6); snd.sfx('cash'); save(); render(); }
  if (d.inst) install(d.inst);
  if (d.pick) pick(d.pick);
  if (d.step) { const [k, s] = d.step.split(','); dial(k, S.tune[k] + s * DIAL[k].step); }
  if (b.id === 'toTopf') { opt = ROLLER.includes(S.bike) ? 'xesd' : 'esd'; go('optik').then(optLook); }
  if (b.id === 'buyOpt') buyOpt();
  if (b.id === 'allBolts') document.querySelectorAll('.bolt:not(.done)').forEach(x => x.click());
  if (b.id === 'repair') { const c = Math.min(35, S.money); S.money -= c; S.damaged = false; save(); snd.sfx('clank'); render(); toast('Zylinder gehont, neuer Kolben drin'); }
});
const keepChip = () => panel.querySelectorAll('.chips [aria-pressed=true]').forEach(c => { const p = c.parentNode; p.scrollLeft = c.offsetLeft - p.offsetLeft - p.clientWidth / 2 + c.offsetWidth / 2; });

// ---------- Optik ----------
function optLook() {
  const [yaw, pitch, dist, x = .56, y = .54] = { esd: [-.5, .15, 1.5, -.12, S.bike === 'schwalbe' ? .2 : .4], xesd: [.45, .12, 1.3, .06, .4], lack: [.5, .16, 2.6], rahmen: [.2, .1, 2.4], dekor: [.15, .16, 1.7, .6, .72], felgen: [1, .08, 1.9, .9, .35], reifen: [.9, .1, 2, .8, .35], lenker: [-.9, .4, 1.7, .85, .85], sitz: [-.5, .4, 1.8, .12, .7], kmotor: [.45, .18, 1.6, .55, .48], kschild: [2.2, .2, 2, .85, .6], klenker: [-.9, .4, 1.7, .85, .88], kvorn: [.35, .05, 1.9, .95, .42], khinten: [-.3, .05, 1.9, .1, .42], ksitz: [-.5, .4, 1.8, .15, .78], kblinker: [.9, .25, 1.9, .85, .85], kheck: [-1.05, .15, 1.4, -.3, .5], ktraeger: [-.9, .35, 1.5, -.25, .65], blech: [.75, .16, 2.5], anbau: [.8, .2, 2.7],
    griffe: [-.9, .4, 1.5, .8, .9], hebel: [.7, .45, 1.5, .9, .92], spiegel: [-.9, .3, 1.9, .85, .95], bruecke: [.9, .4, 1.2, .95, .85], licht: [1.15, .1, 1.3, 1.02, .82], blinker: [.95, .15, 1.8, .9, .75], heck: [-1.05, .15, 1.4, -.22, .55], daempfer: [-.25, .1, 1.4, .1, .45], streben: [.35, .06, 1.6, .66, .5], deckel: [.35, .6, 1.1, .7, .8], xdekor: [.35, .16, 2.6], xplaste: [.45, .08, 2.6], xfelgen: [.35, .08, 2.4, .62, .32], xreifen: [.9, .1, 2, .8, .3], xlenker: [.8, .25, 1.2, .92, 1.0], xverkl: [.95, .2, 1.4, .95, 1.02], xring: [.35, .08, 2.4, .62, .32], xvorbau: [.8, .25, 1.2, .92, 1.0], xhoch: [2.7, .12, 1.1, -.05, .4], xluft: [.35, .1, 1.3, .3, .3], xkick: [2.9, .15, 1.4, .1, .32], xgriffe: [-.7, .4, 1.3, .8, 1.06], xspiegel: [-.9, .25, 1.9, .85, 1.1], xglas: [.95, .2, 1.6, .95, 1], xneon: [.4, .1, 2.6], xlicht: [1.2, .12, 1.2, 1.2, .72], xblinker: [.95, .2, 1.6, .95, 1], xheck: [-1.15, .2, 1.3, -.12, .8], xgabel: [.45, .06, 1.7, 1.2, .4], xfender: [.6, .16, 1.6, 1.25, .42], xbremse: [2.55, .05, 1.3, 1.22, .3], xdaempfer: [4.2, .15, 1.2, .04, .48], xsitz: [-.5, .4, 1.8, .4, .8], xvd: [3.3, .1, 1.3, .15, .36], xtritt: [.35, .55, 1.6, .62, .5], vkask: [1.05, .15, 1.5, 1.04, .7], vhebel: [.75, .4, 1.3, .85, .98], vtacho: [-1.1, .75, .9, .85, 1.0], vleist: [.5, .5, 1.6, .65, .32], vstand: [.35, .06, 1.6, .66, .15], vemb: [1.05, .15, 1.4, 1.0, .75],
    ...(['aerox', 'zip', 'sfera'].includes(S.bike) && { anbau: [-.95, .1, 1.7, -.1, .5] }), // dort sitzen die Anbauteile hinten
    ...(S.bike === 'beta' && { xesd: [-.35, .12, 1.4, .17, PARTS[S.build.auspuff].look.tief ? .44 : .74], lack: [.5, .16, 3, .66, .62], anbau: [-1, .15, 1.5, -.22, .85], xdekor: [.3, .14, 2.8, .58, .75], xfelgen: [.35, .08, 2.9, .7, .4], xlenker: [-.85, .4, 1.6, 1.0, 1.15], xgriffe: [-.8, .4, 1.3, .92, 1.17], xspiegel: [-.9, .3, 2, .95, 1.2], xlicht: [1.1, .1, 1.3, 1.18, 1.05], xblinker: [1, .15, 2.2, .9, .95],
      bsitz: [-.4, .35, 1.8, .5, .88], bhebel: [.8, .4, 1.4, 1.0, 1.17], bhand: [.95, .25, 1.6, 1.0, 1.15], bspeich: [.35, .08, 2.9, .7, .4], brast: [.35, .3, 1.2, .55, .36], bdeckel: [.1, .08, 1.1, .68, .42], bschlauch: [3, .1, 1.3, .84, .6], bkschutz: [3.2, .1, 1.5, .2, .4] }),
    ...(S.bike === 'vespa' && { xesd: [2.75, .1, 1.4, -.1, .25], xdaempfer: [-.45, .04, 1.2, -.05, .28], xluft: [.3, .08, 1.2, .08, .32], xgriffe: [-.7, .4, 1.3, .82, .97], xfender: [.6, .16, 1.6, 1.15, .42], xfelgen: [2.8, .08, 2.4, .62, .3], xsitz: [-.6, .35, 1.7, .25, .72] }) }[opt];
  look(bike.root.position.x + x, bike.root.position.y + y, 0, yaw, pitch, dist);
}
function pick(id) {
  const { multi, ex } = OPTIK.find(c => c.id === opt), o = { ...S.optik };
  const a = multi && S.anbau.includes(id) ? S.anbau.filter(x => x !== id) : multi || ex ? [...S.anbau.filter(x => !ex || PARTS[x].slot !== opt), id] : S.anbau;
  if (!multi && !ex) o[opt] = id;
  tintId = id;
  if (has(id)) { S.optik = o; S.anbau = a; preview = null; save(); snd.sfx(opt === 'lack' || opt === 'rahmen' ? 'spray' : 'clank'); } else preview = { o, a, id };
  bike.style(o, a); render();
}
function buyOpt() {
  const { o, a, id } = preview, p = PARTS[id]; if (S.money < p.price) return;
  S.money -= p.price; S.owned.push(id); S.optik = o; S.anbau = a; preview = null;
  snd.sfx('cash'); snd.sfx(opt === 'lack' || opt === 'rahmen' ? 'spray' : 'clank'); save(); render(); toast(`${p.name} montiert`);
}

// ---------- Einbauen: altes Teil raus, neues rein, Schrauben antippen ----------
let job = null;
async function install(id) {
  const p = PARTS[id]; if (busy || job || run.on || !has(id) || !fits(p, S.build)) return;
  const s = p.slot, m = bike.mountOf(p), off = new THREE.Vector3(...m.out);
  if (screen !== 'werkstatt') { await go('werkstatt'); }
  slot = s; job = { slot: s, id, bolts: 0 }; busy = true; fold(false);
  panel.innerHTML = `<div class="stack"><h2>${p.name} einbauen</h2><p>Zieh die Schrauben fest: Tippe auf die Sechskante am Motor.</p><p class="num" style="font-size:28px" id="boltN">0 von ${m.bolts.length}</p><button class="sec" id="allBolts" disabled>Alle festziehen</button></div>`;
  spots(); hood(); await lift(.42); partLook(s);
  const g = (m.ghost || []).map(k => bike.slots[k]).filter(Boolean), side = Math.sign(m.cam[2]);
  await tween(.35, k => g.forEach((x, i) => { x.position.z = x.userData.z0 ??= x.position.z; x.position.z = x.userData.z0 + side * k * (.22 + i * .04); }));
  g.forEach(x => (x.visible = false));
  const old = bike.slots[s], o0 = old.position.clone();
  snd.sfx('ratchet'); await tween(.55, k => old.position.copy(o0).addScaledVector(off, k));
  const neu = bike.setPart(s, id); neu.userData.id = id; const n0 = neu.position.clone(); neu.position.add(off);
  await tween(.6, k => neu.position.copy(n0).addScaledVector(off, 1 - k)); snd.sfx('clank');
  $('allBolts').disabled = false;
  await new Promise(done => { job.done = done; job.show = true; spots(); });
  g.forEach(x => (x.visible = true));
  await tween(.35, k => g.forEach((x, i) => (x.position.z = x.userData.z0 + side * (1 - k) * (.22 + i * .04))));
  S.build[s] = id; snd.enginePrepare(klang()); let note = `${p.name} verbaut`;
  if (s === 'zylinder') {
    S.damaged = false;
    for (const [k, std] of ROLLER.includes(S.bike) ? [['kopf', FRESH[S.bike].build.kopf]] : [['kolben', 'k0'], ['kopf', 'h0']]) if (!fits(PARTS[S.build[k]], S.build)) { S.build[k] = std; note += `. ${k === 'kolben' ? 'Kolben' : 'Kopf'} passt nicht mehr, Serienteil montiert`; }
    bike.apply(S);
  }
  save(); job = null; busy = false; toast(note); render(true); keepChip(); partLook(s);
}

// ---------- Tipp-Punkte über dem 3D-Bild ----------
let marks = [];
function spots() {
  const box = $('spots'); box.innerHTML = ''; marks = [];
  const add = (cls, at, label, text, fn) => { const b = document.createElement('button'); b.className = 'spot ' + cls; b.setAttribute('aria-label', label); if (text) b.innerHTML = `<em>${text}</em>`; b.addEventListener('click', () => fn(b)); box.append(b); marks.push([b, new THREE.Vector3(...at)]); };
  if (job?.show) bike.mountOf(PARTS[job.id]).bolts.forEach((p, i, all) => add('bolt', p, `Schraube ${i + 1} festziehen`, '', b => {
    if (b.dataset.on) return; b.dataset.on = 1; snd.sfx('ratchet');
    tween(.3, k => b.style.setProperty('--p', k * 100 + '%')).then(() => { b.classList.add('done'); $('boltN').textContent = `${++job.bolts} von ${all.length}`; if (job.bolts === all.length) job.done(); });
  }));
  else if (screen === 'werkstatt' && !job && !slot) for (const s of slots()) if (!['kolben', 'stutzen', 'kupplung', 'getriebe'].includes(s.id)) {
    const at = !ROLLER.includes(S.bike) && { zylinder: [.7, .4, .07], kopf: [.765, .475, .05], vergaser: [.6, .45, .05], filter: [.5, .55, .12] }[s.id] || (m => m.punkt || m.at)(bike.mountOf(PARTS[S.build[s.id]]));
    add('', at, s.name + ' auswählen', '', () => { if (busy) return; snd.init(); slot = s.id; render(true); partLook(slot); keepChip(); });
  }
}
const v3 = new THREE.Vector3();
function placeSpots() {
  const at = [];
  for (const [b, p] of marks) {
    bike.body.localToWorld(v3.copy(p)); const back = (cam.position.z - v3.z) * Math.sign(p.z || 1) < 0 && !job;
    v3.project(cam); b.style.visibility = back || v3.z > 1 ? 'hidden' : ''; at.push([b, (v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]);
  }
  // Überlappende Punkte auseinanderschieben, damit jeder antippbar bleibt
  const min = job ? 62 : 38;
  for (let n = 0; n < 6; n++) for (const a of at) for (const c of at) if (a !== c) {
    const dx = c[1] - a[1], dy = c[2] - a[2], d = Math.hypot(dx, dy) || 1;
    if (d < min) { const q = (min - d) / d / 2; c[1] += dx * q; c[2] += dy * q; a[1] -= dx * q; a[2] -= dy * q; }
  }
  for (const [b, x, y] of at) b.style.transform = `translate(${x}px,${y}px)`;
}

// ---------- Prüfstand ----------
const run = { on: false, gas: false, rpm: 0, pts: [], res: null, prev: null, phase: 'aus' };
const X0 = 2500;
let xMax = 9000;
function pDyno() {
  const r = run.res;
  const btn = S.damaged ? `<div class="earn"><p><b>Kolbenklemmer.</b> Der Motor war zu heiß. Fetter bedüsen oder die Zündung zurücknehmen, bevor du wieder misst.</p><div class="act"><span></span><button class="main" id="repair">Reparieren für ${euro(Math.min(35, S.money))}</button></div></div>`
    : `<button class="main" id="gas">${run.phase === 'aus' ? 'Ankicken' : 'Gas halten'}</button>`;
  return `<div class="meas"><div><b id="mP">${de(r?.ps ?? 0)}</b>PS</div><div><b id="mK">${de(r?.kw ?? 0)}</b>kW</div><div><b id="mN">${de(r?.nm ?? 0)}</b>Nm</div><div><b id="mR">${r ? r.psAt : 0}</b>U/min</div></div>
    ${btn}<div id="res">${r ? result(r) : '<p class="mute">Erst ankicken, dann Gas halten und den Motor bis zum Drehzahlende ausdrehen. Loslassen beendet die Messung.</p>'}</div><svg class="plot" id="cP" role="img" aria-label="Leistungskurve in PS über der Drehzahl"></svg><svg class="plot" id="cN" role="img" aria-label="Drehmomentkurve in Nm über der Drehzahl"></svg>
    ${S.runs.length ? `<details><summary>Letzte Messungen</summary><table><tr><th>ccm</th><th>PS</th><th>bei U/min</th><th>Nm</th><th>km/h</th></tr>${S.runs.map(x => `<tr><td>${x.ccm}</td><td>${de(x.ps)}</td><td>${x.psAt}</td><td>${de(x.nm)}</td><td>${x.vmax}</td></tr>`).join('')}</table></details>` : ''}`;
}
function result(r) {
  const d = run.prev ? r.ps - run.prev.ps : 0;
  return `<div class="row" style="margin:4px 0 8px"><h2>${de(r.ps)} PS bei ${r.psAt.toLocaleString('de-DE')} U/min</h2>${run.prev && Math.abs(d) >= .05 ? `<b style="white-space:nowrap;color:var(${d > 0 ? '--ok' : '--red'})">${d > 0 ? '+' : '−'}${de(Math.abs(d))} PS</b>` : ''}</div>
    <p>${de(r.nm)} Nm bei ${r.nmAt.toLocaleString('de-DE')} U/min. Rechnerisch ${r.vmax} km/h.</p><ul class="tips">${r.tips.slice(0, 4).map(([c, t]) => `<li class="${c}">${t}</li>`).join('')}</ul>
    ${r.pay ? `<div class="earn">${r.pay.map(([n, v]) => `<div><span>${n}</span><b>+${euro(v)}</b></div>`).join('')}</div>` : ''}<div class="act"><button class="sec" data-to="tune">Abstimmen</button><button class="sec" data-to="shop">Neue Teile</button></div>`;
}

function plot(id, f, unit, name, color, hover) {
  const s = $(id); if (!s) return;
  const w = s.clientWidth, h = s.clientHeight, L = 30, B = 20, T = 20, pts = run.pts, prev = run.prev?.pts;
  const top = Math.max(f(1, 1) ? 1 : 1, ...[...pts, ...(prev || [])].map(([r, n]) => f(n, r))) * 1.1, step = [1, 2, 5, 10].find(q => top / q <= 3.6) || 10, ym = Math.max(top, step * 2);
  const x = r => L + (r - X0) / (xMax - X0) * (w - L - 8), y = v => h - B - v / ym * (h - B - T);
  const path = p => p.map(([r, n], i) => `${i ? 'L' : 'M'}${x(r).toFixed(1)} ${y(f(n, r)).toFixed(1)}`).join('');
  let o = `<text class="t" x="0" y="12">${name}</text>`;
  for (let v = 0; v <= ym; v += step) o += `<path d="M${L} ${y(v)}H${w - 8}" stroke="#dfe2e4"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  for (let r = 4000; r <= xMax; r += 2000) o += `<text x="${x(r)}" y="${h - 4}" text-anchor="middle">${r / 1000}.000</text>`;
  if (prev && !run.on) { const e = prev.at(-1); o += `<path d="${path(prev)}" fill="none" stroke="#9aa2a7" stroke-width="2" stroke-dasharray="4 4"/><text x="${w - 8}" y="12" text-anchor="end">gestrichelt: vorher</text>`; }
  if (pts.length > 1) {
    o += `<path d="${path(pts)}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>`;
    const m = hover != null ? pts.reduce((a, b) => (Math.abs(b[0] - hover) < Math.abs(a[0] - hover) ? b : a)) : run.on ? pts.at(-1) : pts.reduce((a, b) => (f(b[1], b[0]) > f(a[1], a[0]) ? b : a));
    const mx = x(m[0]), my = y(f(m[1], m[0])), end = mx > w * .6;
    if (hover != null) o += `<path d="M${mx} ${T}V${h - B}" stroke="#121416" stroke-opacity=".35"/>`;
    o += `<circle cx="${mx}" cy="${my}" r="5" fill="${color}" stroke="#fff" stroke-width="2"/><text class="t" x="${end ? mx - 9 : mx + 9}" y="${hover != null ? T + 10 : Math.max(T + 4, my - 8)}" text-anchor="${end ? 'end' : 'start'}" stroke="#fff" stroke-width="4" paint-order="stroke">${de(f(m[1], m[0]))} ${unit}${hover != null ? ` bei ${m[0]}` : ''}</text>`;
  }
  s.innerHTML = o;
}
const plots = hover => { plot('cP', toPS, 'PS', 'Leistung (PS)', '#d8321c', hover); plot('cN', n => n, 'Nm', 'Drehmoment (Nm)', '#1f5fd0', hover); };

function bindDyno() {
  plots();
  for (const id of ['cP', 'cN']) {
    const s = $(id), mv = e => { if (run.on || run.pts.length < 2) return; const b = s.getBoundingClientRect(); plots(X0 + (e.clientX - b.left - 30) / (b.width - 38) * (xMax - X0)); };
    s.addEventListener('pointermove', mv); s.addEventListener('pointerdown', mv); s.addEventListener('pointerleave', () => plots());
  }
  const g = $('gas'); if (!g) return;
  g.addEventListener('pointerdown', e => { e.preventDefault(); try { g.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } press(); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) g.addEventListener(t, release);
  g.addEventListener('contextmenu', e => e.preventDefault());
  g.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press(); } });
  g.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release(); } });
}
const klang = () => { const z = PARTS[S.build.zylinder]; return { ccm: z.ccm, sport: z.sport, look: PARTS[S.build.auspuff].look }; };
async function press() {
  if (busy || S.damaged) return; snd.init();
  if (run.phase === 'aus') {
    busy = true; run.on = true; snd.sfx('kick');
    await tween(.28, k => (bike.kick.rotation.z = k * 1.35), t => t * t); tween(.35, k => (bike.kick.rotation.z = (1 - k) * 1.35));
    snd.engineStart(klang());
    run.phase = 'leerlauf'; run.rpm = 2300; run.idle = 0; run.e = setup(S.build, S.tune); busy = false;
    run.prev = run.res ?? null; run.res = null; run.pts = []; xMax = Math.max(9000, Math.ceil(Math.max(run.e.limit, run.prev?.pts.at(-1)?.[0] || 0) / 1000) * 1000);
    $('gas').textContent = 'Gas halten'; $('res').innerHTML = '<p class="mute">Motor läuft. Gas halten bis zum Drehzahlende.</p>'; plots();
    bikeLook(.35, .16, 2.3);
  } else if (run.phase === 'leerlauf') { run.gas = true; $('gas').classList.add('on'); }
}
function release() { run.gas = false; $('gas')?.classList.remove('on'); }

let sinceDraw = 0, spinV = 0;
function dynoTick(dt, time) {
  const e = run.e; let amp = 0;
  if (run.phase === 'leerlauf') {
    const load = run.gas ? 1 : 0;
    if (run.gas) {
      run.idle = 0;
      const t = measured(e, Math.max(run.rpm, 2300));
      run.rpm += dt * (run.rpm < X0 ? 1500 : 950 * (.22 + .95 * t / (e.k || 1)) * (.85 + e.z.ccm * .003));
      while ((run.pts.at(-1)?.[0] ?? X0 - 50) + 50 <= Math.min(run.rpm, e.limit)) { const r = (run.pts.at(-1)?.[0] ?? X0 - 50) + 50; run.pts.push([r, measured(e, r) * (1 + Math.sin(r * .013) * .002)]); }
      if (e.heat > 1 && run.rpm > e.rp * .86) return seize();
      if (run.rpm >= e.limit) finish();
    } else {
      if (run.rpm > 3600 && run.pts.length > 20) finish();
      else { run.rpm += (1500 + Math.sin(time * 9) * 45 - run.rpm) * Math.min(1, dt * 3); if (run.pts.length) { run.pts = []; plots(); } run.idle += dt; if (run.idle > 25) { stopEngine(); render(); } }
    }
    const reso = PARTS[S.build.auspuff].gain * 3 * Math.exp(-(((run.rpm / e.rp - .97) / .16) ** 2));
    snd.engineSet(run.rpm, load, load * reso); amp = .0006 + load * .0011;
    sinceDraw += dt; if (sinceDraw > .07 && $('mP')) { sinceDraw = 0; const l = run.gas && run.pts.at(-1), n = l ? l[1] : 0, p = l ? toPS(n, l[0]) : 0; $('mP').textContent = de(p); $('mK').textContent = de(p * .7355); $('mN').textContent = de(n); $('mR').textContent = Math.round(run.rpm); if (l) plots(); shop3d.screen(run.pts, p, run.rpm); }
  } else if (run.phase === 'auslauf') { run.rpm += (1400 - run.rpm) * dt * 1.6; snd.engineSet(run.rpm, 0); amp = .0006; }
  // Rad und Trommel
  const want = run.phase === 'leerlauf' && run.rpm > (e.p.vario ? 3000 : 1900) ? e.kmh(run.rpm) / 3.6 : 0;
  spinV += (want - spinV) * Math.min(1, dt * (want > spinV ? 8 : run.phase === 'leerlauf' ? 2 : .9)); if (spinV < .02) spinV = 0;
  if (spinV || place === 'dyno') { bike.spin(spinV * dt / bike.R); shop3d.drum.rotation.z += spinV * dt / shop3d.drumR; }
  bike.gauge(spinV * 3.6, run.phase === 'aus' ? 0 : run.rpm);
  shop3d.fan.rotation.x += (run.on ? 26 : 0) * dt;
  bike.shake(calm ? 0 : amp, time);
  smoke(dt, run.phase === 'aus' ? 0 : run.gas ? 1 : .35);
}
const neueZiele = r => GOALS.filter(g => !S.goals.includes(g.id) && g.t(r, S)).map(g => { S.goals.push(g.id); return [`Ziel: ${g.name}`, g.pay]; });
function stopEngine() { snd.engineStop(); run.phase = 'aus'; run.on = run.gas = false; }
async function finish() {
  run.gas = false; run.phase = 'auslauf';
  const r = summarize(run.e, run.pts, S.tune); r.pts = run.pts; run.res = r;
  const pay = [[`Messfahrt mit ${de(r.ps)} PS`, messlohn(r.ps)]];
  if (r.ps > S.best + .05) { pay.push(['Neuer Bestwert', Math.max(5, Math.round((r.ps - S.best) * 35))]); S.best = r.ps; }
  pay.push(...neueZiele(r));
  S.money += pay.reduce((a, p) => a + p[1], 0); r.pay = pay;
  S.runs = [{ ccm: r.ccm, ps: r.ps, psAt: r.psAt, nm: r.nm, vmax: r.vmax, lambda: r.lambda, key: key() }, ...S.runs].slice(0, 12); save();
  shop3d.screen(run.pts, r.ps, r.psAt);
  busy = true; await wait(1.1); stopEngine(); busy = false;
  snd.sfx(pay.length > 1 ? 'goal' : 'cash'); bikeLook(.55, .17, 2.7); render(true);
}
function seize() { snd.sfx('seize'); stopEngine(); spinV *= .2; S.damaged = true; run.pts = []; save(); toast('Kolbenklemmer!'); render(true); }

// Abgasfahne
const puffs = []; let puffT = 0;
function initSmoke() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(235,240,245,.8)'); g.addColorStop(1, 'rgba(235,240,245,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false })); s.userData.a = 9; s.visible = false; scene.add(s); puffs.push(s); }
}
function smoke(dt, rate) {
  puffT += dt * rate * 26;
  for (const s of puffs) {
    const u = s.userData; u.a += dt;
    if (u.a > 1.3) { s.visible = false; if (puffT < 1) continue; puffT = 0; u.a = 0; s.visible = true; (F ? welt.scene : scene).add(s); const l = PARTS[S.build.auspuff].look, [ex, ey] = S.bike === 'beta' ? l.tief ? [-.07, .495] : [.043, .857] : S.bike === 'vespa' ? l.type === 'reso' ? [.33, .238] : [-.07, .122] : S.bike === 'zip' || S.bike === 'sfera' ? l.type === 'reso' ? [-.232, .332] : l.topf === 'sfera' ? [.215, .275] : l.topf === 'sitobauch' ? [.29, .32] : l.topf === 'zip' || l.topf === 'sitoplus' ? [.2, .355] : [.11, .433] : S.bike === 'aerox' ? l.type === 'reso' ? [-.232, .374] : [.11, .475] : l.type === 'reso' && S.bike === 'schwalbe' ? [.36, .255] : l.high ? [.33, .555] : l.type === 'reso' ? [.37, .42] : [.29, .213]; bike.root.localToWorld(s.position.set(-ex, ey, l.high ? .207 : S.bike === 'vespa' ? -.158 : S.bike === 'beta' ? .148 : ROLLER.includes(S.bike) ? .22 : .17)); const w = F ? lage.rotation.y : 0, vx = -.7 - Math.random() * .5 - rate; u.v = [vx * Math.cos(w), .1 + Math.random() * .25, -vx * Math.sin(w) + (Math.random() - .5) * .25]; u.o = .1 + rate * .14; }
    s.position.x += u.v[0] * dt; s.position.y += u.v[1] * dt; s.position.z += u.v[2] * dt; s.scale.setScalar(.06 + u.a * .4); s.material.opacity = u.o * (1 - u.a / 1.3);
  }
  if (puffT > 1) puffT = 1;
}

// ---------- Fahren ----------
const lage = new THREE.Group(), neigung = new THREE.Group(), nick = new THREE.Group(); lage.add(neigung); neigung.add(nick); // Ort und Richtung > Schräglage > Wheelie um die Hinterachse
const ein = { gas: 0, bremse: 0, links: 0, rechts: 0, lenk: 0, zieh: 0 }, blick = { yaw: 0, seite: .24, fov: 60, dreh: 0, hebe: 0, weit: 1 }; // dreh, hebe, weit: mit dem Finger verstellt
const geradeaus = () => { blick.dreh = blick.hebe = 0; blick.weit = 1; };
let F = null, welt, fahrer, fE, kam = 0;
async function los() {
  if (S.damaged) return toast('Kolbenklemmer. Erst auf dem Prüfstand reparieren.');
  busy = true; preview = null; slot = null; bike.apply(S); hood();
  if (!welt) { toast('Es geht nach draußen …'); await wait(.1); welt = new Strecke(R); fahrer = new Fahrer(); welt.scene.add(lage); }
  if (bike.lid) await wait(.55); // Haube ist erst dann wieder unten
  const p = bike.root.position; bike.zuhause = p.clone(); bike.legs.visible = false;
  nick.add(bike.root); nick.position.y = bike.R; p.set(0, -bike.R, 0); bike.shake(0, 0); fahrer.setz(bike, S.bike);
  fE = setup(S.build, S.tune); F = { ...start(), ...stelle(STRASSEN.ring, netz.leute.size ? -3 - Math.random() * 20 : 0) }; schaltart(); F.lenk = F.top = F.y = 0; blick.yaw = F.w; geradeaus(); ptr.clear();
  screen = 'fahren'; document.body.dataset.screen = screen; render(true); resize();
  snd.setHalle(false); snd.enginePrepare(klang()); snd.sfx('kick'); await wait(.35); snd.engineStart(klang()); busy = false;
  if (F.hand && !S.wheelie) toast('Schalte mit „Gang +“, wenn die Taste leuchtet.');
  else if (!S.wheelie) toast('Bei etwa 15 km/h „Hochziehen“ drücken und Gas halten.');
}
// Von Hand oder Automatik; Roller mit Variomatik haben keine Gänge
function schaltart() {
  F.hand = S.hand && !fE.p.vario; F.wunsch = 0; $('ride').classList.toggle('hand-an', F.hand);
  $('schaltart').hidden = fE.p.vario; $('schaltart').textContent = F.hand ? 'Schaltung: von Hand' : 'Schaltung: Automatik';
}
$('schaltart').addEventListener('click', () => { if (!F) return; S.hand = !S.hand; save(); schaltart(); });
const schalte = d => { if (F?.hand && !F.sturz) F.wunsch = Math.max(-3, Math.min(3, F.wunsch + d)); };
for (const b of document.querySelectorAll('[data-gang]')) { b.addEventListener('pointerdown', e => { e.preventDefault(); snd.init(); schalte(+b.dataset.gang); }); b.addEventListener('contextmenu', e => e.preventDefault()); }
function heim() {
  if (busy || !F) return;
  snd.engineStop(); snd.setHalle(true); F = null; for (const k in ein) ein[k] = 0; for (const s of puffs) { s.visible = false; s.userData.a = 9; }
  bike.body.remove(fahrer.obj); scene.add(bike.root); bike.root.position.copy(bike.zuhause); bike.legs.visible = place === 'lift'; bike.shake(0, 0); bike.gauge(0, 0);
  netz.sende(true); screen = 'start'; go('werkstatt');
}
$('heim').addEventListener('click', heim);
for (const b of document.querySelectorAll('[data-ein]')) {
  const an = v => { ein[b.dataset.ein] = v; b.classList.toggle('on', !!v); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); snd.init(); try { b.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } an(1); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => an(0));
  b.addEventListener('contextmenu', e => e.preventDefault());
}
// Lenkfeld: je weiter der Daumen von der Mitte weg ist, desto stärker
{
  const el = $('lenk'); let finger = null; const an = v => { ein.lenk = v; el.classList.toggle('on', finger != null); el.style.setProperty('--l', v); el.setAttribute('aria-valuenow', Math.round(v * 100)); };
  const zieh = e => { if (e.pointerId !== finger) return; const r = el.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width * .4); an(Math.sign(x) * Math.min(1, Math.abs(x)) ** 1.3); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); if (finger != null) return; snd.init(); finger = e.pointerId; try { el.setPointerCapture(finger); } catch { /* Zeiger schon weg */ } zieh(e); });
  el.addEventListener('pointermove', zieh); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, e => { if (e.pointerId === finger) { finger = null; an(0); } });
  el.addEventListener('contextmenu', e => e.preventDefault());
}
const TASTEN = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'bremse', KeyS: 'bremse', ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', Space: 'zieh' };
for (const [t, v] of [['keydown', 1], ['keyup', 0]]) addEventListener(t, e => { if ($('netz').open) return; if (v && !e.repeat && (e.code === 'KeyE' || e.code === 'KeyQ')) schalte(e.code === 'KeyE' ? 1 : -1); const k = TASTEN[e.code]; if (!F || !k) return; e.preventDefault(); if (!e.repeat) ein[k] = v; });

function fahrZiele(r) {
  const neu = neueZiele(r); if (!neu.length) return false;
  S.money += neu.reduce((a, p) => a + p[1], 0); save(); snd.sfx('goal'); toast(neu.map(([n, v]) => `${n} +${euro(v)}`).join(', ')); return true;
}
function melde(ev) {
  if (ev === 'wheelie' || ev === 'hart') {
    if (ev === 'hart') snd.sfx('clank');
    const m = Math.floor(F.letzter), neu = m > S.wheelie; if (m < 2) return;
    if (neu) { S.wheelie = m; save(); }
    if (!fahrZiele({ wheelie: m, tempo: F.top })) toast(`${ev === 'hart' ? 'Harte Landung. ' : ''}Wheelie ${m} m${neu ? ', neuer Rekord' : ''}`);
  } else if (ev === 'aufprall') { snd.sfx('seize'); toast('Autsch! Das war zu schnell.'); }
  else if (ev === 'nass') { snd.sfx('seize'); toast('Abgesoffen! Weiter geht es auf der Straße.'); neuAuf(zurStrasse(F.x, F.z)); }
  else if (ev === 'sturz') { snd.sfx('seize'); toast('Überschlag! Früher vom Gas oder kurz bremsen.'); }
  else if (ev === 'zuviel') toast(`Zu schnell für den ${F.gang}. Gang, der Motor würde überdrehen.`);
  else if (ev === 'klemmer') { S.damaged = true; save(); snd.sfx('seize'); snd.engineStop(); toast('Kolbenklemmer! Zurück in die Werkstatt.'); }
}
const MITTE = [140, 180], ENDE = 1050; // die Wiese reicht weiter, damit man ihren Rand nie sieht
const neuAuf = ({ x, z, w }) => { F = { ...start(), x, z, w, y: F.y, lenk: 0, top: F.top, hand: F.hand }; };
const innen = (k, q) => { const x = q.x - k.x, z = q.z - k.z, C = Math.cos(k.a), S = Math.sin(k.a); return Math.abs(x * C + z * S) < k.l + .25 && Math.abs(z * C - x * S) < k.b + .25; };
const v4 = new THREE.Vector3(), weich = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
function fahrTick(dt, time) {
  const tasten = ein.rechts - ein.links; F.lenk += ((tasten || ein.lenk) - F.lenk) * Math.min(1, dt * (tasten ? 3 : 10)); // Tasten kennen nur ganz oder gar nicht, darum sanfter
  const n = Math.max(1, Math.ceil(dt * 120)), befehl = { gas: busy ? 0 : ein.gas, bremse: ein.bremse, lenk: F.lenk, zieh: ein.zieh };
  const boden = welt.belag(F.x, F.z), fest = welt.nah(F.x, F.z);
  for (let i = 0; i < n; i++) for (const ev of [schritt(fE, F, befehl, boden, dt / n), stoss(F, fest)]) if (ev) melde(ev);
  if (Math.abs(F.x - MITTE[0]) > ENDE || Math.abs(F.z - MITTE[1]) > ENDE) { F.x = THREE.MathUtils.clamp(F.x, MITTE[0] - ENDE, MITTE[0] + ENDE); F.z = THREE.MathUtils.clamp(F.z, MITTE[1] - ENDE, MITTE[1] + ENDE); if (F.v > 1) toast('Hier ist die Karte zu Ende.'); F.v = 0; }
  if (F.v * 3.6 > F.top) { F.top = F.v * 3.6; if (F.top >= 80) fahrZiele({ tempo: F.top }); }
  if (F.sturz > 1.9) neuAuf(F);
  // Fahrzeug: nach dem Überschlag kippt es auf die Seite
  const um = weich((F.sturz - .3) / .5), a = F.w, th = F.th * (1 - um * .95);
  F.y += (boden.y - F.y) * (1 - Math.exp(-dt * (boden.art === 'wasser' ? 3 : 14))); lage.position.set(F.x, F.y, F.z); lage.rotation.y = -a; neigung.rotation.x = F.lean + um * 1.32; nick.rotation.z = th;
  lage.position.y += (Math.sin(time * 31) + Math.sin(time * 19.3) * .8) * boden.rau * Math.min(1, F.v / 6);
  bike.spin((F.v - F.schub) * dt / bike.R); F.vorn = F.th > .02 ? (F.vorn ?? F.v) * Math.exp(-dt * .5) : F.v - F.schub; bike.slots.vr.rotation.z -= F.vorn * dt / bike.R;
  bike.gauge(F.v * 3.6, F.aus ? 0 : F.rpm); bike.shake(calm || F.aus ? 0 : .0006 + F.gas * .0008, time);
  fahrer.haltung(F.rueck, F.th, F.v); fahrer.kopf.visible = !kam;
  const gain = PARTS[S.build.auspuff].gain * 3 * Math.exp(-(((F.rpm / fE.rp - .97) / .16) ** 2)); const last = F.pause > 0 ? 0 : F.gas; snd.engineSet(F.rpm, last, last * gain); // beim Schalten kurz Gas weg
  smoke(dt, F.aus ? 0 : .2 + F.gas * .6);
  // Kamera
  const c = welt.cam, d = 1 - Math.exp(-dt * 6), hoch = H > W; blick.yaw += Math.atan2(Math.sin(a - blick.yaw), Math.cos(a - blick.yaw)) * d;
  blick.seite += (.24 + Math.min(F.th, .8) * .8 - blick.seite) * (1 - Math.exp(-dt * 3)); blick.fov += ((kam ? 72 : hoch ? 58 : 48) + Math.min(12, F.v * .5) - blick.fov) * d;
  c.fov = blick.fov; c.aspect = W / H; c.setViewOffset(W, H, 0, kam ? 0 : H * (hoch ? .07 : .04), W, H);
  const vor = v3.set(Math.cos(a), 0, Math.sin(a));
  if (kam) { // Augen des Fahrers: neigen sich halb mit, damit der Horizont ruhig bleibt
    fahrer.kopf.getWorldPosition(c.position); c.position.addScaledVector(vor, .1); const y = a + blick.dreh, p = THREE.MathUtils.clamp(-.46 + F.th * .5 + blick.hebe, -1.4, 1.3);
    c.lookAt(v4.set(c.position.x + Math.cos(y) * Math.cos(p), c.position.y + Math.sin(p), c.position.z + Math.sin(y) * Math.cos(p))); c.rotateZ(-F.lean * .5 * Math.cos(blick.dreh));
  } else {
    const y = blick.yaw + Math.PI + blick.seite - blick.dreh, p = THREE.MathUtils.clamp((hoch ? .08 : .16) + blick.hebe, -.2, 1.45); let r = ((hoch ? 4.3 : 3.5) + F.v * .02 + F.th * .7) * blick.weit;
    v4.copy(lage.position).addScaledVector(vor, .3 - F.th * .75).setY((hoch ? 1.15 : .95) + F.th * .35);
    const bei = t => c.position.set(v4.x + Math.cos(y) * Math.cos(p) * t, Math.max(.25, v4.y + Math.sin(p) * t), v4.z + Math.sin(y) * Math.cos(p) * t);
    for (let t = .8; t < r; t += .3) { const q = bei(t); if (welt.nah(q.x, q.z).some(k => k.h > q.y && innen(k, q))) { r = Math.max(.8, t - .3); break; } } // nicht durch Hauswände schauen
    blick.r = Math.min(r, (blick.r ?? r) + dt * 6); bei(blick.r); c.lookAt(v4);
  }
  welt.folge(lage.position, vor); welt.halme(F.x, F.z); mitfahren(dt); karte(time);
  // Anzeige
  $('kmh').textContent = Math.round(F.v * 3.6); $('gang').textContent = `${fE.p.vario ? 'Vario' : F.gang + 1 + '. Gang'}, ${(Math.round(F.aus ? 0 : F.rpm / 100) * 100).toLocaleString('de-DE')} U/min`;
  const w = F.th > .06 && !F.sturz; $('wheel').classList.toggle('an', w); if (w) { $('wm').textContent = `${Math.floor(F.weg)} m`; $('zeiger').style.left = Math.min(100, F.th / KIPP * 100) + '%'; }
  if (F.hand) { $('gz').textContent = F.gang + 1; for (const b of document.querySelectorAll('[data-gang]')) b.classList.toggle('jetzt', +b.dataset.gang === F.rat && F.v > 1); }
  $('rek').textContent = S.wheelie ? `Wheelie-Rekord ${S.wheelie} m` : 'Noch kein Wheelie';
}
$('zone').style.cssText = `left:${(balance() - .24) / KIPP * 100}%;width:${.44 / KIPP * 100}%`;

// Karte und Wenden
let karteT = 0, grund;
function karte(time) {
  $('wenden').hidden = F.v > 1 || !!F.sturz;
  if (time - karteT < .1) return; karteT = time;
  const c = $('karte').getContext('2d'), X = x => 8 + (x + 565) * .16, Z = z => 8 + (z + 370) * .16;
  if (!grund) { grund = document.createElement('canvas'); grund.width = 240; grund.height = 190; const g = grund.getContext('2d'); g.lineJoin = 'round'; for (const w of Object.values(STRASSEN)) { g.beginPath(); for (let i = 0; i < w.p.length; i += 4) g.lineTo(X(w.p[i].x), Z(w.p[i].z)); w.zu ? g.closePath() : g.lineTo(X(w.p.at(-1).x), Z(w.p.at(-1).z)); g.lineWidth = w.art === 'land' ? 4 : 2.5; g.strokeStyle = w.art === 'feld' ? '#cdb488' : '#fff'; g.stroke(); } }
  c.clearRect(0, 0, 240, 190); c.drawImage(grund, 0, 0);
  const rand = (x, w) => Math.min(w - 12, Math.max(12, x)), punkt = (p, f, r) => { c.beginPath(); c.arc(rand(X(p.x), 240), rand(Z(p.z), 190), r, 0, 7); c.fillStyle = f; c.fill(); c.lineWidth = 2; c.strokeStyle = '#0d1418'; c.stroke(); };
  for (const [id, m] of mit) { const s = netz.leute.get(id)?.stand; if (s) punkt(s, hex(m.farbe), 7); }
  c.save(); c.translate(rand(X(F.x), 240), rand(Z(F.z), 190)); c.rotate(F.w); c.beginPath(); for (const [x, y] of [[13, 0], [-9, 9], [-5, 0], [-9, -9]]) c.lineTo(x, y); c.closePath(); c.fillStyle = '#e0301c'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); c.restore();
}
$('wenden').addEventListener('click', () => { if (F && F.v <= 1 && !F.sturz) { F.w += Math.PI; F.dreh = F.v = 0; } });

// ---------- Mit Freunden fahren ----------
const mit = new Map(); let ich = ''; try { ich = localStorage.getItem('s51-name') || ''; } catch { /* privater Modus */ }
const netz = new Netz({
  ich: () => ({ name: pruefName(ich), kleid: { bike: S.bike, build: S.build, optik: S.optik, anbau: S.anbau, farbe: S.farbe, text: S.text }, stand: F ? packe(F) : null }),
  neu: (p, weg, grund) => { if (p && weg) { mit.get(p.id)?.weg(); mit.delete(p.id); toast(`${p.name} ist weg`); } else if (p && !p.gruss && p.kleid) { p.gruss = true; toast(`${p.name} fährt mit`); } leute(); if (grund) { stand(grund); toast('Verbindung zum Raum ist weg'); } },
});
addEventListener('pagehide', () => netz.trenne()); document.addEventListener('visibilitychange', () => { if (!document.hidden) netz.wach?.(); });
setInterval(() => { if (!F) netz.sende(); }, 1000); // auch aus der Werkstatt zeigen, dass man noch da ist
function mitfahren(dt) {
  netz.sende(); const t = performance.now();
  for (const [id, p] of netz.leute) {
    if (!p.kleid) continue; let m = mit.get(id); if (!m) { const f = new Set([...mit.values()].map(q => q.nr)); let nr = 0; while (f.has(nr)) nr++; mit.set(id, m = new Mitfahrer(nr)); m.nr = nr; welt.scene.add(m.lage); }
    if (p.stand && p.stoff !== m.stoff) { m.stoff = p.stoff; m.zieh(p.kleid, bau); } m.nenne(p.name); m.tick(p, dt, t, welt.cam.position);
  }
}
function leute() {
  const l = $('nleute'); l.textContent = '';
  for (const p of netz.leute.values()) {
    const li = document.createElement('li'), n = document.createElement('span'), i = document.createElement('i'); i.style.background = hex(mit.get(p.id)?.farbe ?? 0x9aa2a7); n.append(i, `${p.name}, ${p.kleid ? BIKES.find(b => b.id === p.kleid.bike).name : 'verbindet'}${p.stand ? '' : ' (nicht auf der Straße)'}`); li.append(n);
    if (F && p.stand) { const b = document.createElement('button'); b.className = 'sec'; b.textContent = 'Hinfahren'; b.onclick = () => { const s = p.stand; if (!F || !s) return; neuAuf({ x: s.x - Math.cos(s.w) * 5, z: s.z - Math.sin(s.w) * 5, w: s.w }); blick.yaw = F.w; $('netz').close(); }; li.append(b); }
    l.append(li);
  }
  $('nende').hidden = $('nraum').hidden = !netz.an; $('nwahl').hidden = netz.an || !kann; $('ncode').textContent = netz.code || ''; $('freunde').textContent = netz.leute.size ? `Freunde ${netz.leute.size}` : 'Freunde';
  if (netz.leute.size) stand(''); else if (netz.an) stand('Der Raum ist offen. Schick deinen Freunden den Code und lass das Spiel offen.');
}
const stand = t => { $('nstand').textContent = t; }, versuch = (id, f) => $(id).addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; try { await f(); } catch (x) { stand(x instanceof Error && x.message ? x.message : 'Das hat nicht geklappt.'); } b.disabled = false; });
const CLAUDE = !!window.claude || /(^|\.)claude(usercontent)?\.(ai|com)$/.test(location.hostname), ADRESSE = 'https://ztutut.github.io/s51-tuning/'; let kann = false;
async function netzAuf() {
  for (const k in ein) ein[k] = 0; $('nname').value = ich; $('nhinweis').hidden = CLAUDE; $('nteilen').hidden = !navigator.share; leute(); $('netz').showModal(); if (netz.an) return;
  if (CLAUDE) { stand('Verbindung wird geprüft …'); kann = !!await netz.raumDa(); stand(kann ? 'Hier klappt es nur mit Leuten, die angemeldet und zu diesem Spiel eingeladen sind.' : `Zusammen fahren geht hier nur angemeldet. Ohne Anmeldung klappt es auf ${ADRESSE}`); }
  else { kann = !!window.RTCPeerConnection; if (!kann) stand('Dieser Browser kann keine direkte Verbindung aufbauen. Bitte einen aktuellen nehmen.'); }
  leute();
}
for (const id of ['goNetz', 'freunde']) $(id).addEventListener('click', netzAuf);
$('nzu').addEventListener('click', () => $('netz').close());
$('nname').addEventListener('change', e => { ich = e.target.value.trim() && pruefName(e.target.value); e.target.value = ich; try { localStorage.setItem('s51-name', ich); } catch { /* privater Modus */ } netz.sende(true); });
versuch('nauf', async () => { stand('Raum wird erstellt …'); await (CLAUDE ? netz.betrete(neuerCode()) : netz.erstelle()); });
versuch('nrein', async () => { const c = pruefCode($('nein').value); $('nein').blur(); stand('Raum wird gesucht …'); await (CLAUDE ? netz.betrete(c) : netz.tritt(c)); });
$('nein').addEventListener('keydown', e => { if (e.key === 'Enter') $('nrein').click(); });
$('nkopie').addEventListener('click', async () => { try { await navigator.clipboard.writeText(netz.code); } catch { getSelection().selectAllChildren($('ncode')); document.execCommand('copy'); } toast('Code kopiert'); });
$('nteilen').addEventListener('click', () => navigator.share({ text: `Fahr mit mir Moped! Raum-Code: ${netz.code}${CLAUDE ? '' : `\n${ADRESSE}`}` }).catch(() => { /* abgebrochen */ }));
$('nende').addEventListener('click', () => { netz.trenne(); stand('Du hast den Raum verlassen.'); });

// ---------- Ziele ----------
$('goalsBtn').addEventListener('click', () => {
  $('goalList').innerHTML = `<div class="row"><h2 id="gh">Ziele</h2><button class="sec" id="closeG">Schließen</button></div>` + GOALS.map(g => `<div class="goal ${S.goals.includes(g.id) ? 'ok' : ''}"><h3>${g.name}</h3><span class="price">${S.goals.includes(g.id) ? 'Geschafft' : euro(g.pay)}</span><p>${g.text}</p></div>`).join('') +
    '<p class="mute" style="padding-top:10px">Je mehr PS, desto mehr Geld: Jede Messung bringt 10 € und dazu 5 € pro PS. Jedes PS über deinem Bestwert bringt einmalig weitere 35 €.</p><div class="act"><button class="sec" id="reset">Spielstand löschen</button></div>' +
    '<p class="mute" style="padding-top:14px;font-size:13px">Motorklang aus echten Aufnahmen, geschnitten und gefiltert: <a href="https://commons.wikimedia.org/wiki/File:WWS_MotorcycleTOMOSD7.ogg" target="_blank" rel="noopener">Tomos D7</a> und <a href="https://commons.wikimedia.org/wiki/File:WWS_MotorcycleTOMOSColibrispecialD-3.ogg" target="_blank" rel="noopener">Tomos Colibri D-3</a>, Work With Sounds / Technical Museum of Slovenia, <a href="https://creativecommons.org/licenses/by/4.0/deed.de" target="_blank" rel="noopener">CC BY 4.0</a>. <a href="https://commons.wikimedia.org/wiki/File:Jawa250_motorbike_exhaust_sound.ogg" target="_blank" rel="noopener">Jawa 250</a>, Viktor Khodyeyev, gemeinfrei.</p>';
  $('goals').showModal();
});
$('goals').addEventListener('click', e => {
  if (e.target === $('goals') || e.target.id === 'closeG') $('goals').close();
  if (e.target.id === 'reset') { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Wirklich alles löschen?'; return; } if (busy || run.on || job) return; S = structuredClone(START); save(); run.res = run.prev = null; run.pts = []; preview = null; slot = null; opt = 'lack'; mount(); $('goals').close(); render(true); }
});

// ---------- Schleife ----------
let last = 0, slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, .1);
  for (const t of tweens) { t.t = Math.min(1, t.t + dt / t.dur); t.fn(t.e(t.t)); if (t.t === 1) { tweens.delete(t); t.done(); } }
  if (screen === 'start' && !calm && !ptr.size) goal.yaw += dt * .09;
  if (F) { fahrTick(dt, now / 1000); R.render(welt.scene, welt.cam); }
  else { dynoTick(dt, now / 1000); thumbs.work(R, env); camera(dt); R.render(scene, cam); placeSpots(); }
  // Auflösung senken, wenn das Gerät nicht mitkommt
  if (++frames > 90 && raw < .5) { slow = raw > .026 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && pr > 1) { pr = Math.max(1, pr - .5); slow = 0; resize(); } }
}
document.addEventListener('visibilitychange', () => { if (F) { for (const k in ein) ein[k] = 0; document.hidden ? snd.ruhe() : snd.init(); return; } if (document.hidden && run.phase !== 'aus' && run.phase !== 'auslauf') { stopEngine(); if (screen === 'dyno') render(); } });

async function boot() {
  await Promise.all(['600 40px "Barlow Condensed"', '700 40px "Barlow Condensed"', '600 40px Barlow'].map(f => document.fonts.load(f))).catch(() => {});
  await new Promise(r => setTimeout(r, 30));
  env = environment(R); scene.environment = env; scene.environmentIntensity = .75;
  shop3d = new Workshop(scene); mount(); initSmoke();
  bike.root.position.set(BX.lift, shop3d.deckY, 0); shop3d.aim(BX.lift + .5); shop3d.straps.visible = false;
  bikeLook(.75, .12, 2.9); view.t.copy(goal.t); view.yaw = goal.yaw; resize(); head();
  requestAnimationFrame(frame);
  $('load').hidden = true; for (const b of document.querySelectorAll('[data-start],#goNetz')) b.hidden = false;
}
for (const b of document.querySelectorAll('[data-start]')) b.addEventListener('click', () => { setBike(b.dataset.start); go('werkstatt'); });
boot().catch(e => { $('load').textContent = 'Die 3D-Ansicht konnte nicht starten. Bitte einen aktuellen Browser mit WebGL verwenden.'; console.error(e); });
