// Vereinfachtes Zweitakt-Leistungsmodell. Reine Funktionen, ohne Darstellung.
import { PARTS } from './catalog.js';

const PS = 7023.5; // PS = Nm * U/min / 7023,5
const g = (x, w) => Math.exp(-((x / w) ** 2));
const softmin = (p, cap) => p / (1 + (p / cap) ** 5) ** .2;

export function setup(build, tune) {
  const p = Object.fromEntries(Object.entries(build).map(([s, id]) => [s, PARTS[id]]));
  const { zylinder: z, kopf: h, vergaser: v, auspuff: a, filter: f, stutzen: s, zuendung: i, kupplung: c, vario: m } = p, ko = p.kolben || { gain: 1, rev: 1, cool: 0 };
  const rp = z.rpm * a.shift * ko.rev;
  const d = v.d * Math.min(1, s.d / v.d) ** .8;
  const intake = .0405 * d * d * v.k * f.flow;
  const flowNeed = z.nm * z.rpm / PS;

  const jetOpt = 70 * (v.d / 16) ** 1.3 * f.jet * (1 + a.gain * .15);
  const lambda = .88 * jetOpt / tune.jet;
  const timOpt = 1.8 - z.sport * .25 + h.tmg;
  const jetF = Math.max(.35, 1 - ((lambda - .88) / .34) ** 2);
  const timF = Math.max(.6, 1 - (Math.max(0, Math.abs(tune.timing - timOpt) - i.tol) / 1.5) ** 2);

  // Hitze: mager, viel Frühzündung, hohe Literleistung. Ab 1 klemmt der Kolben.
  const heat = .42 + Math.max(0, lambda - .88) * 2.6 + Math.max(0, tune.timing - timOpt - i.tol) * .42
    + (h.comp - 1) * 1.2 + z.sport * .12 - h.cool - ko.cool;

  // Zu großer Vergaser verschluckt sich unten
  const lazy = Math.max(0, intake / Math.max(flowNeed, 3) - 2.45) * .35;
  // Variomatik: leichte Gewichte regeln bei hoher Drehzahl. Liegt die neben der Resonanz, geht Leistung verloren
  const vari = m ? Math.log(20100 * m.k / Math.sqrt(tune.gewicht) / rp) : 0;
  const varF = m ? m.eta * (1 - Math.min(.35, (Math.max(0, Math.abs(vari) - .03) / .4) ** 2 * 1.4)) : 1;
  const kmh = p.getriebe ? rpm => rpm / (p.getriebe.i * (m?.top || 1)) * (p.getriebe.u || 1.53) * .06 : rpm => speed(rpm, tune.ritzel);
  return { p, z, a, i, c, vari, kmh, stufen: p.zylinder.nur === 'beta' ? AM6 : STUFEN, regel: m && 20100 * m.k / Math.sqrt(tune.gewicht), rp, intake, jetOpt, lambda, timOpt, heat, lazy, sport: z.sport,
    k: z.nm * ko.gain * h.comp * i.gain * jetF * timF * varF, limit: Math.round(rp * 1.28 / 100) * 100 };
}

// Kurbelwellendrehmoment vor der Kupplung
export function torque(e, rpm) {
  const u = rpm / e.rp, x = u - .9;
  const wl = .95 - .42 * e.sport, wr = .42 - .1 * e.sport;
  let nm = e.k * (x < 0 ? g(x, wl) : g(x, wr));
  const reso = g(u - .95, e.a.band);
  nm *= (1 - e.a.gain * .75) + e.a.gain * 1.55 * reso;
  nm *= 1 - Math.min(.5, e.lazy) * Math.max(0, 1 - u);
  if (rpm > e.i.max) nm *= Math.max(0, 1 - (rpm - e.i.max) / 1400);
  const ps = nm * rpm / PS;
  return Math.max(0, softmin(softmin(ps, e.intake), e.a.cap)) * PS / rpm;
}

export const measured = (e, rpm) => {
  const t = torque(e, rpm);
  return t > e.c.cap ? e.c.cap - (t - e.c.cap) * .35 : t;
};

const GEAR = { circ: 1.7, kr: 34, prim: 3.25, g4: 1.3 };
// Übersetzung der Gänge relativ zum letzten. AM6: Zähnezahlen 12/36, 16/33, 19/29, 22/27, 24/25, 25/24
export const AM6 = [[12, 36], [16, 33], [19, 29], [22, 27], [24, 25], [25, 24]].map(([a, b]) => b / a / (24 / 25));
const STUFEN = [2.6, 1.7, 1.25, 1]; // shortcut: Gangstufen relativ zum 4. Gang sind genähert, bei Vorlage des Werkstatthandbuchs ersetzen
const speed = (rpm, ritzel) => rpm / (GEAR.prim * GEAR.g4 * GEAR.kr / ritzel) * GEAR.circ * .06;

export function vmax(e) {
  let best = 0;
  for (let rpm = 2000; rpm <= e.limit; rpm += 50) {
    const v = e.kmh(rpm), ms = v / 3.6;
    const drive = measured(e, rpm) * rpm * Math.PI / 30 * .86;
    if (drive >= .21 * ms ** 3 + 22 * ms) best = Math.max(best, v);
    else if (e.p.vario) { let u = ms; while (.21 * u ** 3 + 22 * u > drive) u -= .1; best = Math.max(best, u * 3.6); } // die Variomatik schaltet einfach zurück
  }
  return Math.round(best);
}

export const toPS = (nm, rpm) => nm * rpm / PS;

// Fasst gemessene Punkte [[rpm, nm], ...] zusammen
export function summarize(e, pts, tune) {
  let nm = 0, nmAt = 0, ps = 0, psAt = 0, slip = false;
  for (const [r, t] of pts) {
    if (t > nm) { nm = t; nmAt = r; }
    if (toPS(t, r) > ps) { ps = toPS(t, r); psAt = r; }
    if (torque(e, r) > e.c.cap) slip = true;
  }
  const tips = [];
  const jd = e.jetOpt - tune.jet;
  if (e.lambda > .93) tips.push(['bad', `Läuft zu mager (Lambda ${de(e.lambda, 2)}). Größere Hauptdüse einbauen.`]);
  else if (e.lambda < .83) tips.push(['bad', `Läuft zu fett (Lambda ${de(e.lambda, 2)}). Kleinere Hauptdüse einbauen.`]);
  else if (Math.abs(jd) > 2.5) tips.push(['info', `Gemisch fast richtig, etwas ${jd > 0 ? 'größer' : 'kleiner'} bedüsen.`]);
  if (tune.timing > e.timOpt + e.i.tol + .15) tips.push([e.heat > .8 ? 'bad' : 'info', 'Zündung steht zu früh. Der Motor wird heiß.']);
  if (tune.timing < e.timOpt - e.i.tol - .15) tips.push(['info', 'Zündung steht zu spät. Da liegt noch Leistung.']);
  if (e.vari < -.08) tips.push(['bad', 'Variogewichte zu schwer. Der Motor kommt nicht auf seine Drehzahl. Leichtere einbauen.']);
  if (e.vari > .08) tips.push(['bad', 'Variogewichte zu leicht. Der Motor dreht über und zieht nicht. Schwerere einbauen.']);
  if (slip) tips.push(['bad', `Kupplung rutscht ab ${de(e.c.cap, 1)} Nm. Eine stärkere einbauen.`]);
  const raw = e.z.nm * e.z.rpm / PS;
  if (e.p.stutzen.d < e.p.vergaser.d) tips.push(['info', 'Der Ansaugstutzen ist enger als der Vergaser.']);
  if (e.intake < raw * 1.12) tips.push(['info', 'Der Zylinder bekommt zu wenig Luft. Größerer Vergaser oder freierer Filter hilft.']);
  if (e.a.cap < raw * 1.12) tips.push(['info', 'Der Auspuff bremst den Zylinder ein.']);
  if (e.lazy > .12) tips.push(['info', 'Der Vergaser ist zu groß, unten herum fehlt Drehmoment.']);
  if (e.i.max < e.rp * 1.08) tips.push(['info', 'Die Zündung setzt bei hoher Drehzahl aus.']);
  if (!tips.length) tips.push(['good', 'Sauber abgestimmt. Mehr geht nur mit anderen Teilen.']);
  return { ps, psAt, kw: ps * .7355, nm, nmAt, lambda: e.lambda, ccm: e.z.ccm, vmax: vmax(e), tips };
}
export const de = (n, d = 1) => n.toFixed(d).replace('.', ',');

export function fullRun(build, tune) {
  const e = setup(build, tune), pts = [];
  for (let r = 2500; r <= e.limit; r += 50) pts.push([r, measured(e, r)]);
  return { e, pts, ...summarize(e, pts, tune) };
}
