// Straßennetz: Hauptring, Landstraßen, Dorfwege und Kreuzungen. Ohne Darstellung, damit es sich ohne Browser prüfen lässt.
import * as THREE from '../vendor/three.module.js';
import { RAND, BREITE, ASPHALT } from './fahrt.js';

const BORD = 2.95, R = 13; // Bordstein im Dorf; Abbieger beginnen und enden 13 m vor und hinter der Kreuzung
const P = (x, z) => new THREE.Vector3(x, 0, z), dreh = d => Math.atan2(Math.sin(d), Math.cos(d));

export const WEGE = []; // jede Fahrtrichtung und jeder Abbieger hat hier eine feste Nummer
export class Weg {
  constructor(punkte, zu = false) { // Punkte im gleichen Abstand von rund 1 m
    this.id = WEGE.push(this) - 1; this.p = punkte; this.zu = zu; const n = this.n = zu ? punkte.length : punkte.length - 1, at = i => punkte[zu ? (i % n + n) % n : Math.min(n, Math.max(0, i))];
    this.a = punkte.map((_, i) => Math.atan2(at(i + 1).z - at(i - 1).z, at(i + 1).x - at(i - 1).x));
    const m = this.a.length, w = i => this.a[zu ? (i % m + m) % m : Math.min(m - 1, Math.max(0, i))], roh = this.a.map((a, i) => dreh(w(i + 1) - a));
    this.k = roh.map((_, i) => { let q = 0, c = 0; for (let j = -7; j <= 7; j++) { const x = zu ? (i + j + m) % m : i + j; if (roh[x] != null) { q += roh[x]; c++; } } return q / c; }); // Krümmung, rechts positiv
    this.kreuz = []; this.orte = []; this.wald = []; this.kahl = []; this.garten = []; this.luecken = []; // Orte und Wald [von, bis], befestigte Flächen [s0, s1, q0, q1], Gartenbäume [s, q], Einmündungen [s, Seite]
  }
  u(s) { return this.zu ? (s % this.n + this.n) % this.n : Math.min(this.n, Math.max(0, s)); }
  // Ort: s Meter entlang, q Meter rechts der Mitte
  ort(s, q = 0, y = 0) { const u = this.u(s), i = Math.min(this.a.length - 1, Math.floor(u)), j = this.zu ? (i + 1) % this.n : Math.min(this.n, i + 1), t = u - i, a = this.winkel(s), A = this.p[i], B = this.p[j]; return new THREE.Vector3(A.x + (B.x - A.x) * t - Math.sin(a) * q, y, A.z + (B.z - A.z) * t + Math.cos(a) * q); }
  winkel(s) { const u = this.u(s), i = Math.min(this.a.length - 1, Math.floor(u)), j = this.zu ? (i + 1) % this.n : Math.min(this.n, i + 1); return this.a[i] + dreh(this.a[j] - this.a[i]) * (u - i); }
  kr(s) { return this.k[Math.min(this.k.length - 1, Math.floor(this.u(s)))]; }
  // Seitliche Grenze: im Dorf der Bordstein, davor läuft der Grünstreifen auf 30 m aus; Dorfwege sind enger
  rand(s) { if (this.art === 'eng') return 4.4; if (this.vor) return this.vor.rand(this.n - this.u(s)); s = this.u(s); const d = Math.min(30, ...this.orte.map(([a, b]) => Math.max(0, a - s, s - b))); return BORD + (RAND - BORD) * d / 30; }
  holpert(s) { return !!this.pflaster && s > this.pflaster[0] && s < this.pflaster[1]; }
  // Einmündung in der Nähe? Dort fehlen Bordstein, Zäune, Bäume und Pfosten
  offen(s, q = 0, d = 15) { s = this.u(s); return this.luecken.some(([j, seite]) => Math.abs(s - j) < d && (!q || Math.sign(q) === seite)); }
  naechste(x, z) { let m = 1e9, i = 0; this.p.forEach((p, j) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; i = j; } }); return i; }
}
const teile = c => { c.arcLengthDivisions = 4000; const n = Math.max(2, Math.round(c.getLength())); return Array.from({ length: n + 1 }, (_, i) => c.getPointAt(i / n)); };

export const STRASSEN = {};
function strasse(id, punkte, { zu, ...rest }) {
  const l = teile(new THREE.CatmullRomCurve3(punkte, !!zu, 'centripetal')); if (zu) l.pop();
  const hin = STRASSEN[id] = new Weg(l, zu), her = new Weg(zu ? [l[0], ...l.slice(1).reverse()] : [...l].reverse(), zu); her.vor = hin; hin.her = her;
  Object.assign(hin, { marken: [], enden: [], ...rest }); return hin;
}
// Straße von einer Einmündung zur nächsten: [Straße, Seite, Meter oder x, z]; die ersten 24 m stehen senkrecht darauf
const knoten = [];
function quer(id, von, bis, punkte, rest) {
  const anschluss = ([auf, seite, x, z]) => { const w = STRASSEN[auf], s = z == null ? x : w.naechste(x, z); return { w, s, seite, l: [0, 24].map(q => w.ort(s, seite * q)) }; }, A = anschluss(von), B = anschluss(bis);
  const st = strasse(id, [...A.l, ...punkte.map(q => P(...q)), ...B.l.reverse()], rest);
  for (const [k, ende] of [[A, 0], [B, 1]]) { k.w.luecken.push([k.s, k.seite]); let n = knoten.find(q => q.w === k.w && q.s === k.s); if (!n) knoten.push(n = { w: k.w, s: k.s, arme: [] }); n.arme.push({ st, ende, seite: k.seite }); }
}

// x nach rechts, z nach unten; rechts der Fahrtrichtung liegt innen. art: land = Landstraße, eng = Dorfweg, feld = unbefestigt
strasse('ring', [[0, 0], [150, 0], [300, 0], [440, 6], [530, 50], [560, 130], [525, 215], [440, 250], [385, 310], [392, 395], [335, 460], [230, 462], [130, 415], [30, 400], [-70, 425], [-160, 385], [-185, 300], [-140, 225], [-160, 135], [-140, 45], [-75, 5]].map(q => P(...q)), { zu: true, art: 'land', orte: [[690, 960], [1230, 1480]], wald: [[1505, 1745]], marken: [[825, 'Zweitakthausen'], [1355, 'Kolbenrode'], [1660, 'Kiefernwald']] });
quer('nord', ['ring', -1, 350], ['ring', -1, 1963], [[345, -140], [290, -230], [170, -280], [20, -272], [-120, -300], [-240, -250], [-300, -140], [-300, -40], [-235, 28]], { art: 'land', orte: [[380, 700]], enden: ['Zweitakthausen', 'Landstraße'], marken: [[540, 'Auspuffingen']] });
quer('ost', ['ring', -1, 560, 130], ['nord', 1, 290, -230], [[640, 125], [740, 90], [820, 0], [830, -130], [760, -260], [640, -350], [480, -360], [370, -322]], { art: 'land', enden: ['Zweitakthausen', 'Auspuffingen'], marken: [[340, 'Windpark']] });
quer('sued', ['ring', -1, 1148], ['ost', 1, 742, 89], [[290, 610], [390, 690], [540, 690], [680, 620], [770, 500], [800, 360], [790, 220]], { art: 'land', enden: ['Kolbenrode', 'Windpark'], marken: [[560, 'Südfeld']] });
quer('west', ['nord', 1, -300, -85], ['ring', -1, 1662], [[-450, -30], [-520, 90], [-520, 220], [-450, 310], [-320, 345]], { art: 'land', wald: [[60, 330]], enden: ['Auspuffingen', 'Kiefernwald'], marken: [[400, 'Heide']] });
quer('tal', ['sued', 1, 290, 610], ['west', 1, -490, 262], [[230, 655], [110, 700], [-60, 715], [-230, 670], [-390, 570], [-500, 450], [-548, 345]], { art: 'land', wald: [[620, 960]], enden: ['Kolbenrode', 'Heide'], marken: [[380, 'Stausee']] });
quer('muehle', ['ring', 1, 833], ['ring', 1, 1352], [[362, 205], [300, 205], [240, 222], [188, 244], [130, 262], [92, 305]], { art: 'eng', enden: ['Zweitakthausen', 'Kolbenrode'], marken: [[270, 'Waldsee']] });
quer('see1', ['ring', 1, 215], ['muehle', 1, 188, 244], [[212, 110], [204, 180]], { art: 'eng', enden: ['Landstraße', 'Waldsee'] });
quer('see2', ['muehle', -1, 188, 244], ['ring', 1, 1252], [[168, 310], [158, 375]], { art: 'eng', enden: ['Waldsee', 'Kolbenrode'] });
quer('hinter', ['ring', -1, 833], ['ring', -1, 712], [[486, 318], [534, 300], [572, 262]], { art: 'eng', enden: ['Zweitakthausen', 'Zweitakthausen'], marken: [[95, 'Kirchweg']] });
quer('platte', ['ring', -1, 1352], ['ring', -1, 1472], [[52, 486], [10, 505], [-20, 490]], { art: 'eng', enden: ['Kolbenrode', 'Kolbenrode'], marken: [[95, 'Siedlung']] });
quer('gasse', ['nord', -1, 430], ['nord', -1, 650], [[116, -222], [60, -195], [0, -195], [-60, -207], [-96, -245]], { art: 'eng', pflaster: [0, 1e4], enden: ['Auspuffingen', 'Auspuffingen'], marken: [[150, 'Altstadt']] });
quer('feld', ['see1', 1, 208, 120], ['ring', 1, 1869], [[120, 112], [20, 145], [-70, 128]], { art: 'feld', feld: true, enden: ['Waldsee', 'Landstraße'], marken: [[190, 'Feldweg']] });
quer('heu', ['gasse', -1, 0, -195], ['ring', -1, 28], [[10, -120], [40, -60]], { art: 'feld', feld: true, enden: ['Auspuffingen', 'Landstraße'], marken: [[95, 'Heuweg']] });
quer('forst', ['west', -1, -520, 150], ['ring', -1, -140, 225], [[-430, 170], [-340, 212], [-240, 212]], { art: 'feld', feld: true, wald: [[90, 330]], enden: ['Heide', 'Kiefernwald'], marken: [[190, 'Forstweg']] });
// Felder: Straße, Abstand innen und außen, von, bis, Frucht
export const FELDER = [
  ['ring', -9, -120, 62, 328, 'raps'], ['ring', 9, 75, 40, 200, 'korn'], ['ring', 9, 66, 232, 330, 'mais'], ['ring', -9, -90, 1010, 1130, 'korn'],
  ['ost', 9, 120, 210, 420, 'raps'], ['ost', -9, -110, 300, 560, 'korn'], ['ost', 9, 130, 640, 900, 'mais'], ['sued', 9, 100, 330, 520, 'raps'], ['sued', -9, -100, 600, 800, 'korn'], ['sued', 9, 90, 880, 1060, 'mais'],
  ['nord', -9, -75, 135, 230, 'korn'], ['nord', 9, 90, 720, 830, 'raps'], ['tal', 9, 70, 110, 205, 'korn'], ['tal', -9, -100, 340, 560, 'raps'], ['west', -9, -70, 520, 610, 'korn'], ['feld', -9, -70, 60, 170, 'mais'], ['heu', 9, 60, 40, 130, 'korn'],
];
export const SEEN = [[268, 396, 72, 46, .7], [-60, 600, 112, 50, .5]]; // x, z, Halbachsen, Schilf

// ---------- Kreuzungen ----------
// Was als Nächstes kommt, wenn man auf w bei s losfährt
function ziel(w, s) {
  const b = w.vor || w, l = b.marken.map(([m, name]) => [w.vor ? w.n - m : m, name]).map(([m, name]) => [m < s && w.zu ? m + w.n : m, name]).filter(([m]) => m > s).sort((a, c) => a[0] - c[0]);
  return l[0]?.[1] ?? b.enden[w.vor ? 0 : 1];
}
function abbieger(von, s0, nach, s1) { // weicher Bogen, von Mittellinie zu Mittellinie
  const A = von.ort(s0), B = nach.ort(s1), a = von.winkel(s0), b = nach.winkel(s1), h = A.distanceTo(B) * .39, w = new Weg(teile(new THREE.CubicBezierCurve3(A, P(A.x + Math.cos(a) * h, A.z + Math.sin(a) * h), P(B.x - Math.cos(b) * h, B.z - Math.sin(b) * h), B)));
  w.nach = nach; w.ab = s1; w.name = ziel(nach, s1); return w;
}
for (const { w, s, arme } of knoten) {
  const auf = [[w, s], [w.her, (w.n - s) % w.n]], raus = a => (a.ende ? a.st.her : a.st), rein = a => (a.ende ? a.st : a.st.her);
  auf.forEach(([v, j], r) => { const k = { s: j, vorn: ziel(v, j + R) }; for (const a of arme) k[(a.seite > 0) !== !!r ? 'rechts' : 'links'] = abbieger(v, j - R, raus(a), R); v.kreuz.push(k); });
  for (const a of arme) { // von der Seitenstraße: rechts und links auf die durchgehende, geradeaus in die gegenüber
    const v = rein(a), k = { s: v.n, ende: true }, [mit, gegen] = a.seite > 0 ? auf : [auf[1], auf[0]]; k.rechts = abbieger(v, v.n - R, mit[0], mit[1] + R); k.links = abbieger(v, v.n - R, gegen[0], gegen[1] + R);
    const g = arme.find(b => b !== a); if (g) k.gerade = abbieger(v, v.n - R, raus(g), R); v.kreuz.push(k);
  }
}
export const KNOTEN = knoten;

// ---------- Untergrund ----------
export const TEICH = (p => [p.x, p.z, 10, 7.5, .3])(STRASSEN.ring.ort(768, 19));
export const uferlinie = w => 1 + Math.sin(w * 3 + 1) * .06 + Math.sin(w * 5) * .035; // Form aller Seen, w gegen den Uhrzeigersinn
const FACH = 8, netz = new Map(), fach = (x, z) => Math.floor(x / FACH) * 4096 + Math.floor(z / FACH);
for (const w of WEGE) if (!w.vor) w.p.forEach((p, i) => { const k = fach(p.x, p.z); netz.has(k) ? netz.get(k).push([w, i]) : netz.set(k, [[w, i]]); });
// Nächste Straßenmitte im Umkreis von 8 m: { w, s, q (rechts positiv), d }
export function naheStrasse(x, z) {
  let m = 64, best = null; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const e of netz.get(fach(x + i * FACH, z + j * FACH)) || []) { const p = e[0].p[e[1]], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; best = e; } }
  if (!best) return null; const [w, s] = best, p = w.p[s], a = w.a[s], q = (z - p.z) * Math.cos(a) - (x - p.x) * Math.sin(a); return { w, s, q, d: Math.abs(q) };
}
const PFLASTER = { ...ASPHALT, haft: .66, rau: .003 }, FELDWEG = { art: 'feldweg', haft: .6, roll: 14, rau: .004, y: 0 }, GEHWEG = { ...ASPHALT, art: 'gehweg', rau: .001, y: .1 }, WIESE = { art: 'wiese', haft: .5, roll: 45, rau: .008, y: -.04 }, WASSER = { art: 'wasser', haft: .3, roll: 1300, rau: 0, y: -.42 };
export const ACKER = { art: 'acker', haft: .42, roll: 85, rau: .014, y: -.02 };
export function belag(x, z) {
  for (const [sx, sz, a, b] of [...SEEN, TEICH]) { const u = (x - sx) / a, v = (sz - z) / b; if (Math.hypot(u, v) < uferlinie(Math.atan2(v, u))) return WASSER; }
  const n = naheStrasse(x, z); if (!n || n.d > 4.75) return WIESE; const { w, s, q, d } = n;
  if (d <= BREITE + .05) return w.feld ? FELDWEG : w.holpert(s) ? PFLASTER : ASPHALT;
  return w.orte.some(([a, b]) => s >= a && s <= b) && !w.offen(s, q, 11) ? GEHWEG : WIESE;
}
export const stelle = (w, s, q = 1.5) => { const p = w.ort(s, q); return { x: p.x, z: p.z, w: w.winkel(s) }; };
// Auf die nächste Straße, wenn man im Wasser gelandet ist
export function zurStrasse(x, z) { let m = 1e9, b; for (const w of Object.values(STRASSEN)) { const i = w.naechste(x, z), d = (w.p[i].x - x) ** 2 + (w.p[i].z - z) ** 2; if (d < m) { m = d; b = [w, i]; } } return stelle(...b); }
