// Yamaha Aerox 50 (YQ50) mit liegendem Minarelli-Motor, wassergekühlt.
// Maße aus fünf Fotos (Wikimedia Commons) per Bündelausgleich zurückgerechnet, Maßstab: Radstand 1256 mm (Fahrerhandbuch).
import * as THREE from 'three';
import { PARTS } from './catalog.js';
import { V, mesh, group, rod, tube, varTube, latheZ, shape, plate, rrect, box, loft, shell, haut, net, spring, inst, canvasTex, bake, curve } from './geo.js';
import { Bike, BUILD, M, esdTopf, std, ano, lac, own, script, plateMat, quilt, stepUV, grain, gaugeMat, cap } from './bike.js';

const VR = [1.256, .243], HR = [0, .249], LAGER = [.46, .35]; // Achsen, Drehpunkt der Triebsatzschwinge
const gabel = y => VR[0] + .006 - .45 * (y - VR[1]);
export const dop = m => { m.side = THREE.DoubleSide; return m; };
export const reihe = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// ---------- Verkleidung: Querschnitte [Lauf, x, y, z, ...] der rechten Seite ----------
// Front oben: von der Mitte über die Haubenkante, durch die Luftmulde zur Hinterkante; Lauf von oben nach unten
const HAUBE = [
  [0, .935, .985, 0, .932, .98, .07, .925, .97, .135, .908, .958, .172, .904, .9555, .178, .901, .954, .181, .899, .953, .183, .897, .952, .184],
  [.15, 1.03, .945, 0, 1.022, .94, .07, .99, .925, .14, .955, .9, .195, .948, .893, .197, .935, .892, .2, .915, .9, .199, .892, .91, .19],
  [.32, 1.127, .9, 0, 1.118, .89, .075, 1.075, .866, .145, 1.02, .845, .205, 1.002, .826, .15, .975, .85, .208, .955, .86, .207, .92, .87, .197],
  [.5, 1.196, .833, 0, 1.187, .826, .07, 1.145, .802, .143, 1.09, .79, .205, 1.066, .77, .14, 1.03, .785, .225, 1.02, .79, .226, 1, .805, .22],
  [.66, 1.247, .768, 0, 1.241, .762, .06, 1.208, .75, .128, 1.15, .749, .2, 1.135, .736, .172, 1.12, .735, .225, 1.09, .735, .24, 1.06, .755, .238],
  [.82, 1.288, .708, 0, 1.262, .706, .06, 1.232, .703, .122, 1.215, .702, .17, 1.205, .7, .178, 1.19, .69, .2, 1.17, .69, .215, 1.13, .714, .226],
  [.93, 1.308, .645, 0, 1.284, .655, .075, 1.25, .662, .14, 1.23, .672, .18, 1.215, .675, .19, 1.2, .678, .2, 1.18, .684, .21, 1.155, .695, .217],
  [1, 1.316, .615, 0, 1.298, .626, .08, 1.284, .638, .14, 1.25, .655, .18, 1.225, .662, .197, 1.2, .668, .208, 1.175, .678, .214, 1.151, .686, .217],
];
const schmal = st => { for (const q of st) for (let i = 3; i < q.length; i += 3) q[i] *= 1 - .045 * Math.min(1, q[i] / .15); return st; }; // Abgleich mit dem Frontfoto
// Seitenteil darunter: von der Radhauskante nach hinten; läuft unten in eine Spitze aus
const SEITE = [
  [0, 1.284, .638, .14, 1.25, .655, .18, 1.2, .668, .208, 1.151, .686, .217], [.12, 1.262, .616, .155, 1.225, .636, .19, 1.19, .652, .208, 1.153, .667, .212],
  [.28, 1.21, .577, .164, 1.18, .605, .2, 1.145, .625, .215, 1.105, .634, .216], [.45, 1.165, .537, .16, 1.12, .572, .207, 1.05, .6, .232, .98, .604, .235],
  [.58, 1.14, .505, .158, 1.08, .54, .208, .98, .572, .236, .878, .572, .238], [.68, 1.115, .475, .16, 1.05, .507, .207, .95, .535, .234, .85, .538, .231],
  [.82, 1.082, .432, .167, 1.03, .455, .2, .97, .478, .223, .908, .496, .236], [.94, 1.055, .398, .172, 1.03, .41, .184, 1.005, .422, .198, .975, .437, .212], [1, 1.042, .384, .174, 1.036, .387, .177, 1.03, .391, .181, 1.022, .397, .187],
];
// Heckschale: Oberkante, Bauch, Unterkante; Lauf von der Sitzecke zur Heckspitze
[HAUBE, SEITE].forEach(schmal);
const HECK = [
  [0, .41, .707, .189, .408, .705, .19, .406, .703, .189], [.15, .352, .757, .195, .335, .723, .209, .315, .689, .2], [.35, .256, .808, .164, .235, .745, .204, .21, .675, .207], [.5, .222, .852, .148, .175, .768, .2, .115, .655, .195],
  [.65, .15, .895, .148, .095, .818, .186, .03, .702, .172], [.8, .04, .92, .138, .0, .858, .162, -.042, .772, .155], [.92, -.08, .931, .108, -.098, .897, .124, -.105, .845, .132], [1, -.19, .93, .055, -.194, .925, .058, -.196, .918, .056],
];
// Innenschild: Kante der Verkleidung bis zur Mitte
const INNEN = [
  [0, .897, .952, .182, .885, .957, .1, .862, .957, 0], [.2, .93, .863, .192, .932, .868, .12, .915, .865, 0], [.4, 1, .805, .216, .985, .8, .12, .955, .79, 0], [.6, 1.151, .686, .213, 1.05, .69, .12, .975, .69, 0],
  [.72, 1.06, .622, .224, 1.02, .625, .12, .95, .62, 0], [.84, .9, .578, .233, .91, .565, .13, .88, .555, 0], [.93, .855, .54, .226, .89, .515, .13, .85, .5, 0], [1, .963, .44, .208, .955, .44, .12, .9, .44, 0],
];
// Trittbrett: innen am Tunnel, Mitte, Außenkante; Lauf von hinten nach vorn. Darunter die Schürze bis zur Unterkante
const TRITT = [
  [0, .29, .52, .25, .3, .516, .265, .308, .512, .277], [.15, .36, .5, .19, .37, .494, .24, .39, .487, .27], [.4, .53, .45, .15, .53, .447, .22, .54, .463, .272], [.6, .68, .428, .12, .68, .426, .2, .68, .447, .276],
  [.75, .78, .403, .11, .78, .399, .2, .768, .424, .266], [.88, .87, .39, .11, .87, .386, .19, .845, .386, .242], [1, .97, .44, .11, .97, .44, .18, .958, .448, .212],
];
const SCHUERZE = [
  [0, .308, .512, .277, .305, .505, .277, .3, .495, .272], [.12, .39, .487, .27, .385, .452, .271, .375, .415, .252], [.25, .47, .472, .271, .465, .43, .27, .463, .385, .243], [.36, .54, .463, .272, .54, .39, .262, .54, .307, .21],
  [.5, .65, .45, .276, .65, .37, .258, .65, .295, .188], [.65, .768, .424, .266, .77, .35, .243, .78, .277, .162], [.8, .845, .386, .242, .865, .32, .212, .89, .254, .138], [.9, .945, .438, .216, .96, .33, .19, .965, .242, .12], [1, 1.036, .388, .177, 1.047, .325, .16, 1.0, .243, .112],
];
const BUG = [[0, .985, .4, 0, .985, .32, 0, .965, .25, 0], [.6, .995, .395, .1, .999, .325, .095, .975, .247, .07], [1, 1.036, .388, .177, 1.047, .325, .16, 1.0, .243, .112]];
// Rahmenverkleidung unter der Sitzbank und die zwei Streben davor
const RAHMEN = [
  [0, .1, .665, .178, .125, .63, .184, .152, .59, .172], [.2, .235, .688, .19, .23, .62, .188, .225, .53, .176], [.45, .4, .722, .182, .38, .6, .17, .36, .5, .18], [.75, .53, .694, .158, .52, .57, .15, .51, .455, .15], [1, .645, .68, .1, .61, .58, .12, .6, .435, .135],
];
const STREBEN = [
  [[0, .095, .664, .186, .12, .628, .203, .155, .588, .184], [.5, .33, .577, .188, .345, .546, .212, .345, .512, .2], [1, .612, .448, .138, .605, .437, .158, .59, .427, .15]],
  [[0, .545, .66, .15, .6, .65, .152, .645, .64, .1], [1, .44, .55, .172, .48, .525, .186, .53, .485, .172]],
];
const TUNNEL = [[.56, .665, .56, .44, .27], [.61, .6, .6, .43, .265], [.66, .565, .65, .42, .26], [.73, .533, .72, .41, .255], [.8, .503, .79, .39, .25], [.88, .47, .87, .38, .25], [.96, .45, .95, .39, .25]];
// Öffnungen und Kanten der Maske als [Lauf, Querrichtung] auf der Haube, aus dem Nahfoto der Front auf die Fläche zurückgerechnet
const glatt = (p, n = 60) => new THREE.SplineCurve(p.map(q => new THREE.Vector2(...q))).getPoints(n).map(q => [q.x, q.y]), rund = p => glatt([...p, p[0]]);
const GITTER = rund([[.343, .193], [.358, .165], [.39, .131], [.425, .096], [.475, .065], [.525, .047], [.58, .036], [.64, .031], [.677, .036], [.69, .056], [.682, .087], [.655, .118], [.62, .143], [.57, .162], [.52, .175], [.46, .189], [.4, .199], [.362, .203]]);
const LICHT_O = [[.832, 0], [.82, .032], [.785, .08], [.75, .13], [.7, .192], [.672, .231]], LICHT_U = [[.968, 0], [.974, .05], [.968, .092], [.951, .13], [.92, .168], [.88, .206], [.825, .238], [.76, .257], [.7, .26], [.674, .245]];
const LICHT = [...glatt(LICHT_O), ...glatt(LICHT_U).reverse()];
const EINSATZ = glatt([[.324, 0], [.316, .022], [.28, .068], [.2, .134], [.11, .194], [.04, .244], [0, .272]], 40);
const MULDE = rund([[.19, .6], [.3, .455], [.42, .42], [.54, .425], [.655, .47], [.69, .535], [.6, .56], [.5, .6], [.4, .625], [.3, .64]]);
const FUGE = glatt([[.942, .151], [.917, .202], [.851, .309], [.791, .366], [.727, .386], [.67, .45]], 30), SCHLITZ = rund([[.958, .315], [.948, .287], [.954, .262], [.972, .25], [.982, .266], [.977, .295]]);
// Abstand in Metern zum Umriss, innen negativ
const abstand = (p, u, v) => {
  let d = 9, i = 0; const n = p.length;
  for (let a = 0, b = n - 1; a < n; b = a++) {
    const [au, av] = p[a], [bu, bv] = p[b], x = (bu - au) * .53, y = (bv - av) * .5, X = (u - au) * .53, Y = (v - av) * .5, t = Math.min(1, Math.max(0, (X * x + Y * y) / (x * x + y * y || 1)));
    d = Math.min(d, Math.hypot(X - x * t, Y - y * t)); if (av > v !== bv > v && u < (bu - au) * (v - av) / (bv - av) + au) i ^= 1;
  }
  return i ? -d : d;
};
// Prägung der Haube in Metern: eingezogene Ränder, Mittelgrat, Luftmulde, Rinne am Schlitz
const relief = (u, v) => {
  const lippe = (d, w, t) => (d < 0 ? -t : d < w ? -t * (1 - d / w) ** 2 : 0), t = (u - .38) / .47, m = Math.min(1, Math.max(0, -abstand(MULDE, u, v) / .03)), q = Math.min(1, Math.max(0, ((u - .962) * .028 + (v - .3) * -.135) / (.028 ** 2 + .135 ** 2)));
  return lippe(abstand(GITTER, u, v), .017, .008) + lippe(abstand(LICHT, u, v), .007, .004) + (t > 0 && t < 1 ? .006 * Math.sin(Math.PI * t) ** .7 * Math.exp(-((v * .5 / .011) ** 2)) : 0) - .017 * m * m * (3 - 2 * m) - .006 * Math.exp(-((Math.hypot((u - .962 - q * .028) * .53, (v - .3 + q * .135) * .5) / .009) ** 2));
};
// Heckschale: Falte von der Sitzecke zur Hinterkante, darunter eingezogen; oben die Griffmulde unter dem Bügel
const falte = v => { const p = [[0, .44], [.11, .5], [.26, .573], [.42, .64], [.58, .77], [.72, .95]]; let i = 1; while (i < p.length - 1 && p[i][0] < v) i++; const [a, b] = [p[i - 1], p[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, (v - a[0]) / (b[0] - a[0])); };
export const weich = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hrelief = (u, v) => {
  const d = (v - falte(u)) * .15, k = weich(0, .2, u) * (1 - weich(.62, .76, u));
  return k * (d > 0 ? -.009 * weich(0, .009, d) * Math.exp(-d / .02) : .003 * Math.exp(-d * d / 4e-4)) - .02 * weich(.75, .8, u) * (1 - weich(.93, .97, u)) * (1 - weich(.2, .32, v));
};
// Punkt einer geprägten Hülle; d verschiebt entlang der Flächennormalen, aus zeigt nach außen
const praegung = (st, s, rel, aus, mitte = () => 0) => {
  const h = haut(st, s), n = (u, v) => { const e = .004, a = V(...h(Math.max(0, u - e), v)), b = V(...h(Math.min(1, u + e), v)), c = V(...h(u, Math.max(0, v - e))), d = V(...h(u, Math.min(1, v + e))), k = b.sub(a).cross(d.sub(c)).normalize(); if (v < e && Math.abs(c.z) < 1e-6) k.setZ(0).normalize(); return k.x * aus[0] + k.y * aus[1] + k.z * s < 0 ? k.negate() : k; };
  const at = (u, v, d = 0, flach) => { const p = h(u, v), k = n(u, v), w = d + (flach ? 0 : rel(u, v)) + mitte(u, v); return [p[0] + k.x * w, p[1] + k.y * w, p[2] + k.z * w]; }; at.n = n; return at;
};
const front = s => praegung(HAUBE, s, relief, [1, 1], (u, v) => -(Math.max(0, 1 - v * .5 / .045) ** 2) * (.0022 + .003 * Math.max(0, u - .75) / .25)); // mitte rundet den Knick auf der Mittelebene
const heck = s => praegung(HECK, s, hrelief, [0, .2]);
const dicht = v => (v < .45 ? v / .45 * .32 : .32 + (v - .45) / .55 * .68); // feineres Netz dort, wo Gitter und Licht sitzen

// Hälfte einer Hülle mit Textur: rechte Seite links im Bild, linke Seite gespiegelt
const haelfte = (at, s, nu, nv, m, w = v => v) => {
  const o = net((u, v) => at(u, w(v)), nu, nv, m), uv = []; for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) uv.push(s > 0 ? j / nu / 2 : 1 - j / nu / 2, 1 - w(i / nv));
  o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return o;
};
export const paar = f => [1, -1].map(f), kante = (st, s, v, r, m, n = 40) => { const at = haut(st, s); return tube(reihe(n, i => at(i, v)), r, m, n * 2); };

// ---------- Motorteile: Zylinderachse = +Y, unten am Motorrad = +X ----------
const LAGE = -1.48; // Zylinder zeigt nach vorn, 5 Grad ansteigend
const zyl = (g, h) => { g.position.set(.382 - Math.sin(LAGE) * h, .325 + Math.cos(LAGE) * h, 0); g.rotation.z = LAGE; return g; };
const sechs = (n, r, f, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832 + a0; return f(Math.cos(a) * r, Math.sin(a) * r, a); });
export const XBUILD = {
  zylinder(p) {
    const g = group(), m = std(p.look.col, p.look.guss ? .3 : .75, .5, { roughnessMap: grain }), b = p.look.big ? .006 : 0, A = o => g.add(own(o, m));
    A(box(.092 + b, .008, .092 + b, m, [0, .003, 0])); A(rod([0, 0, 0], [0, .072, 0], .04 + b, m, .04 + b, 40)); A(box(.078 + b, .062, .086 + b, m, [0, .038, 0], null, .016)); // glatter Wassermantel
    for (const y of [.018, .06]) A(box(.084 + b, .004, .092 + b, m, [0, y, 0], null, .002));
    A(rod([.03, .036, 0], [.054, .036, 0], .021, m, .021, 28)); A(box(.008, .036, .062, m, [.053, .036, 0], null, .01)); g.add(...[-1, 1].map(s => rod([.05, .036, s * .025], [.066, .036, s * .025], .0032, M.steel))); // Auslass mit zwei Stehbolzen
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(rod([x * .034, .068, z * .034], [x * .034, .076, z * .034], .0055, M.steel, .0055, 6));
    A(rod([-.02, .03, -.04], [-.02, .03, -.06], .009, m, .009, 20)); g.add(tube([[-.02, .03, -.056], [-.022, .03, -.078], [-.05, .02, -.085], [-.07, -.01, -.08]], .0095, M.rubber, 24), rod([-.02, .03, -.06], [-.02, .03, -.065], .0112, M.steel)); // Kühlschlauch
    if (p.price) { const q = script(p.brand.toUpperCase(), .05, .0125, p.look.col < 0x808080 ? '#e8e8e4' : '#25282b'); q.position.set(0, .039, .0438 + b / 2); g.add(q); }
    return g;
  },
  kopf(p) {
    const g = group(), c = p.look.cnc, m = std(p.look.col, c ? .85 : .7, c ? .3 : .5, c ? {} : { roughnessMap: grain }), A = o => g.add(own(o, m));
    A(box(.09, .014, .098, m, [0, .007, 0], null, .012));
    if (c) { A(rod([0, .012, 0], [0, .026, 0], .042, m, .038, 48)); g.add(rod([0, .026, 0], [0, .031, 0], .024, M.alu, .021, 32)); } else { A(box(.076, .016, .082, m, [0, .02, 0], null, .014)); A(rod([0, .02, 0], [0, .031, 0], .018, m, .016, 28)); }
    g.add(...[-1, 1].flatMap(x => [-1, 1].flatMap(z => [rod([x * .034, .012, z * .037], [x * .034, .021, z * .037], .0055, M.steel, .0055, 6)])));
    A(rod([-.012, .02, .036], [-.012, .024, .06], .009, m, .009, 20)); g.add(tube([[-.012, .0235, .056], [-.013, .026, .075], [-.04, .034, .085], [-.075, .03, .07]], .0095, M.rubber, 24));
    g.add(rod([0, .03, 0], [0, .037, 0], .0104, M.steel, .0104, 6), rod([0, .036, 0], [0, .052, 0], .0062, M.white, .005), rod([0, .046, 0], [0, .07, 0], .009, M.black, .009), tube([[0, .066, 0], [-.012, .076, 0], [-.05, .072, -.01], [-.09, .05, -.02]], .0035, M.black, 20)); // Kerze mit Kabel
    return g;
  },
  vergaser(p) { const g = BUILD.vergaser(p); g.scale.multiplyScalar(.82 + (p.d - 12) * .012); return g; },
  auspuff(p, esd) {
    const { type, mat, belly = .05, end, logo, topf, seg } = p.look, g = group(), kopf = [[.436, .273, 0], [.446, .25, .006], [.44, .222, .035]];
    g.add(box(.05, .007, .06, M.steel, [.433, .27, 0], [0, 0, LAGE + Math.PI / 2], .003));
    if (type === 'serie') { // ovaler Topf quer über dem Hinterrad; je nach Hersteller mit eigener Blende
      const A = [.232, .333, .2], B = [-.06, .462, .205], w = Math.atan2(B[1] - A[1], B[0] - A[0]), L = .325, k = std(0x1d1e20, .1, .6), t = group();
      g.add(tube([...kopf, [.39, .213, .09], [.3, .228, .14], [.245, .262, .17], [.215, .315, .188]], .0135, M.blackHot, 50));
      if (topf === 'eco') { // glatte schwarze Dose mit Schild
        t.add(rod([-L / 2 + .012, 0, 0], [L / 2 - .012, 0, 0], .052, M.blackHot, .052, 48), ...[-1, 1].map(q => rod([q * (L / 2 - .012), 0, 0], [q * L / 2, 0, 0], .052, M.blackHot, .042, 48)), rod([-L / 2 + .05, 0, 0], [-L / 2 + .054, 0, 0], .0535, M.black, .0535, 48));
        const n = p.look.schrift ?? 'YASUNI'; if (n) { const q = script(n, .07, .0175); q.position.set(.02, .004, .0528); if (Math.cos(w) < 0) q.rotation.z = Math.PI; t.add(q); }
      } else {
        t.add(plate(rrect(L, .105, .05), .085, M.blackHot, .03, 8));
        const bm = topf === 'sito' ? std(0xb9bdc0, .85, .38) : topf === 'street' ? M.steel : k, sch = plate(topf === 'sito' ? rrect(L - .012, .1, .05) : rrect(L - .02, .098, .046), topf === 'sito' ? .03 : .02, bm, .012, 6); sch.position.z = .044; t.add(own(sch, bm));
        if (topf === 'street') for (let i = 0; i < 5; i++) t.add(box(.009, .052, .003, M.blackHot, [-.06 + i * .03, 0, .0652], [0, 0, -.45], .0015)); // schräge Schlitze
        if (topf === 'sito') { const q = script(p.look.schrift || 'SITO', .06, .015, '#33363a'); q.position.set(.03, 0, .0615); q.rotation.z = Math.PI; t.add(q); }
        for (const x of [-.09, .07]) t.add(rod([x, .004, .05], [x, .004, .0565], .0085, M.steel, .0085, 6), rod([x, .004, .05], [x, .004, .055], .0125, M.black, .0125, 24));
      }
      t.add(rod([L / 2 - .02, -.012, 0], [L / 2 + .018, -.018, .004], .0095, M.steel, .0095, 20)); t.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, .2); t.rotation.set(0, 0, w); g.add(t);
      g.add(box(.03, .05, .012, M.steel, [.12, .33, .15])); return g;
    }
    // Resonanzauspuff wie auf den Produktfotos: Bauch steigt nach hinten an, Rohrbogen nach oben, der Endtopf liegt darüber und zeigt nach vorn
    const heiss = [[0, 0xc79a4a], [.06, 0x9a6fae], [.12, 0x5f7fc0], [.2, 0xb9a77a], [.32, 0xd9d9d6]], far = t => { const i = Math.max(0, heiss.findLastIndex(q => t >= q[0])), a = heiss[i], b = heiss[i + 1]; const c = new THREE.Color(a[1]); return (b ? c.lerp(new THREE.Color(b[1]), (t - a[0]) / (b[0] - a[0])) : c).multiplyScalar(mat === 'raw' ? .62 : 1); };
    const m = { raw: M.heatRaw, steel: M.heat, black: M.blackHot }[mat], pfad = [...kopf, [.385, .2, .09], [.31, .208, .15], [.24, .236, .188], [.15, .274, .206], [.06, .31, .214], [-.03, .345, .216], [-.1, .372, .216], [-.152, .41, .216], [-.15, .462, .214], [-.105, .478, .212], [-.06, .462, .21]];
    const R = [[0, .0145], [.24, .0165], [.33, .024], [.42, belly * .84], [.48, belly], [.57, belly], [.69, .0145], [.73, .0122], [1, .0122]], naht = [.24, .33, .42, .48, .57, .62, .69, ...(seg ? [.28, .375, .525, .595, .655] : [])];
    const rad = t => { const i = Math.max(1, R.findIndex(q => q[0] >= t)), [a, b] = [R[i - 1], R[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); };
    g.add(varTube(pfad, R, m, 170, mat === 'black' ? null : far, 30)); const c = curve(pfad);
    for (const t of naht) { const q = mesh(new THREE.TorusGeometry(rad(t), .0013, 6, 40), mat === 'black' ? M.black : M.raw); q.position.copy(c.getPointAt(t)); q.quaternion.setFromUnitVectors(V(0, 0, 1), c.getTangentAt(t)); g.add(q); }
    const a = [-.075, .467, .211], b = [.175, .372, .204], q = t => a.map((v, i) => v + (b[i] - v) * t), em = end === 'alu' ? M.alu : end === 'carbon' ? carbon() : end === 0x1a1b1d ? M.black : ano(end);
    if (esd) { g.add(esdTopf(q(.03), b, esd), box(.02, .05, .012, M.steel, [.085, .372, .185], [0, 0, .3])); return g; }
    g.add(rod(q(.06), q(.94), .0335, em, .0335, 40), rod(q(.1), q(.02), .035, M.steel, .024, 36), rod(q(.9), q(.98), .035, M.steel, .026, 36), rod(q(.58), q(.64), .0352, M.black, .0352, 36), box(.02, .05, .012, M.steel, [.085, .372, .185], [0, 0, .3]), tube([q(.96), q(1.06), [.215, .365, .212], [.232, .372, .228]], .0118, M.steel, 24));
    if (logo) { const l = script(logo, .1, .025, end === 'alu' ? '#1a1b1d' : '#f0f0ec'), e = q(.36); l.position.set(e[0], e[1], e[2] + .0355); l.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); g.add(l); }
    return g;
  },
  filter(p) {
    const { type: t, col, kern, dicht, spitz, eck } = p.look;
    if (t === 'kapsel') { // Hülle mit Kegel darin; dicht = rote Kapsel mit offener Stirn
      const h = dicht ? lac(col) : new THREE.MeshPhysicalMaterial({ color: col, transparent: true, opacity: .42, roughness: .08, clearcoat: 1, side: THREE.DoubleSide }), g = group(rod([.045, 0, 0], [.012, 0, 0], .021, M.rubber, .023, 24));
      g.add(own(rod([.014, 0, 0], [-.03, .004, 0], .024, h, .037, 40), h), own(rod([-.03, .004, 0], [-.078, .01, 0], .037, h, .034, 40), h), own(rod([0, 0, 0], [-.066, .008, 0], .02, lac(kern), .013, 32), lac(kern)));
      g.add(dicht ? rod([-.078, .01, 0], [-.084, .011, 0], .03, M.glass, .024, 40) : rod([-.076, .01, 0], [-.084, .011, 0], .0345, M.chrome, .031, 40)); return g;
    }
    if (t === 'korb') { // roter Schaum mit Chromkorb und Kappe
      const m = std(col, 0, .95), r1 = spitz ? .024 : .034, l = eck ? .05 : .062, g = group(rod([.045, 0, 0], [.014, 0, 0], .021, M.rubber, .024, 24)), K = std(0xeef1f3, 1, .12);
      if (eck) g.add(own(box(l, .066, .07, m, [-.012, .003, 0], null, .012), m), own(box(.008, .06, .064, K, [-.04, .005, 0], null, .004), K));
      else { g.add(own(rod([.018, 0, 0], [.018 - l, .008, 0], .036, m, r1, 40), m), own(rod([.018 - l, .008, 0], [.012 - l, .009, 0], r1 + .001, K, r1 * .75, 40), K), own(rod([.02, 0, 0], [.014, 0, 0], .0375, K, .0375, 40), K));
        for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, c = Math.cos(a), s = Math.sin(a); g.add(own(rod([.016, c * .037, s * .037], [.018 - l, .008 + c * (r1 + .001), s * (r1 + .001)], .0011, K, .0011, 6), K)); } }
      return g;
    }
    const g = group(plate(shape([[-.13, -.03], [.07, -.05], [.1, -.01], [.09, .04], [-.02, .062], [-.12, .04]], true), .075, M.plastic, .016, 5), tube([[.07, .0, .01], [.12, .01, .05], [.17, .0, .1]], .019, M.rubber, 24), rod([-.09, .02, -.03], [-.12, .05, -.03], .014, M.black, .016, 20));
    for (const [x, y] of [[-.1, -.02], [.06, -.03], [.06, .03], [-.09, .03]]) g.add(rod([x, y, -.036], [x, y, -.04], .004, M.steel, .004, 12));
    return g;
  },
  stutzen(p) {
    const { r, carbon: cb, alu } = p.look, g = group(box(.05, .014, .062, M.aluDark, [0, .004, 0]), box(.036, .03, .046, cb ? carbon() : alu ? M.alu : M.steel, [0, -.016, 0], null, .003), rod([0, .01, 0], [0, .045, 0], r + .004, M.rubber, r + .0025, 24), rod([0, .034, 0], [0, .042, 0], r + .006, M.steel, r + .006, 24));
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(rod([x * .019, .01, z * .025], [x * .019, .016, z * .025], .004, M.steel, .004, 6)); return g;
  },
  zuendung(p) {
    const g = BUILD.zuendung(p), i = p.look.inner; g.scale.set(i ? .8 : 1, i ? .8 : 1, 1);
    if (!i) { const m = M.aluDark; g.add(rod([0, 0, .03], [0, 0, .036], .054, m, .054, 40), ...sechs(14, .044, (x, y, a) => box(.02, .003, .014, m, [x, y, .042], [0, 0, a + .5], .001))); } else g.add(...sechs(5, .023, (x, y) => rod([x, y, .033], [x, y, .0345], .004, M.black, .004, 16)));
    return g;
  },
  vario(p) { // Riemenscheibe mit Rollentaschen, davor die Festscheibe mit Lüfterflügeln
    const { col, big } = p.look, r = big ? .056 : .05, g = group(), m = std(col, .8, .35), z = -1;
    g.add(own(latheZ([[.012, 0], [r, z * .004], [r, z * .009], [.02, z * .022], [.012, z * .022]], dop(m), 56), m), ...sechs(6, r * .68, (x, y, a) => own(box(.024, .015, .012, m, [x, y, .002], [0, 0, a], .003), m)), ...sechs(6, r * .68, (x, y) => rod([x, y, .008], [x, y, -.004], .0066, M.white, .0066, 20)));
    g.add(rod([0, 0, .01], [0, 0, -.05], .0105, M.steel, .0105, 24), mesh(new THREE.TorusGeometry(r * .74, .006, 8, 40), M.rubber, [0, 0, -.026]), latheZ([[.012, -.05], [r, -.041], [r, -.036], [.02, -.03], [.012, -.03]], M.alu, 56), ...sechs(12, r * .8, (x, y, a) => box(.018, .0025, .011, M.alu, [x, y, -.0455], [0, 0, a + .35], .001)), rod([0, 0, -.05], [0, 0, -.06], .012, M.steel, .012, 6));
    return g;
  },
  kupplung(p) { // Wandler mit Gegendruckfeder, drei Backen und Glocke
    const { col, bell, holes } = p.look, g = group(), m = std(col, .5, .5), bm = std(bell, .75, .35);
    g.add(latheZ([[.012, .02], [.058, .012], [.058, .008], [.02, .002], [.012, .002]], M.alu, 56), latheZ([[.012, -.018], [.058, -.01], [.058, -.006], [.02, 0], [.012, 0]], M.alu, 56), rod([0, 0, .02], [0, 0, -.07], .01, M.steel, .01, 24));
    g.add(...sechs(3, .036, (x, y, a) => own(plate(shape([[-.012, -.03], [.013, -.026], [.017, 0], [.013, .026], [-.012, .03], [-.006, 0]], true), .014, m, .003), m)).map((o, i) => { const a = i / 3 * 6.2832; o.position.set(Math.cos(a) * .034, Math.sin(a) * .034, -.034); o.rotation.z = a; return o; }));
    g.add(own(latheZ([[.053, -.02], [.056, -.02], [.056, -.052], [.05, -.056], [.014, -.056], [.014, -.053], [.049, -.053], [.053, -.05]], dop(bm), 64), bm), rod([0, 0, -.056], [0, 0, -.064], .012, M.steel, .012, 6)); if (holes) g.add(...sechs(8, .036, (x, y) => rod([x, y, -.0555], [x, y, -.0568], .0062, M.black, .0062, 20)));
    return g;
  },
  getriebe(p) { // zwei Zahnradpaare der Endübersetzung
    const m = std(p.look.col, .95, .28), g = group(), n = 0, rad = (x, y, z, r, t) => { g.add(rod([x, y, z - .007], [x, y, z + .007], r, M.steel, r, 48), inst(new THREE.BoxGeometry(.005, .0032, .013), m, sechs(t, r + .001, (a, b, w) => new THREE.Matrix4().makeRotationZ(w).setPosition(x + a, y + b, z)))); g.add(own(rod([x, y, z - .0075], [x, y, z + .0075], r * .82, m, r * .82, 40), m)); };
    const k = (12.6 - p.i) * .0016; rad(0, .075, 0, .0135 + k, 13); rad(.022, .032, 0, .036 - k, 42); rad(.022, .032, -.018, .013 + k, 13); rad(0, -.016, -.018, .037 - k, 44); g.add(rod([0, -.016, -.03], [0, -.016, .02], .009, M.steel, .009, 20), rod([0, .075, -.02], [0, .075, .015], .008, M.steel)); return g;
  },
};
const _cf = {}; export const carbon = (n = 8) => _cf[n] ||= std(0xffffff, .3, .32, { map: canvasTex(64, 64, (c, w) => { for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { c.fillStyle = (x + y) % 4 < 2 ? '#2c2e31' : '#141517'; c.fillRect(x * 8, y * 8, 8, 8); } }, { repeat: [n, n] }) });
const an = (x, y, z, r = 0) => g => { g.position.set(x, y, z); g.rotation.z = r; return g; }, DL = ['deckelL'];
export const XMOUNT = {
  zylinder: { put: g => zyl(g, 0), out: [.18, -.06, .32], bolts: [[.39, .36, .05], [.39, .29, .05], [.4, .37, .03]], at: [.42, .33, .06], cam: [.1, .08, .95], ghost: ['unten'] },
  kopf: { put: g => zyl(g, .072), out: [.25, .0, .2], bolts: [[.475, .37, .04], [.475, .295, .04], [.48, .36, -.03]], at: [.48, .335, .05], cam: [.55, .1, .85], ghost: ['unten'] },
  stutzen: { put: an(.335, .405, 0, -.15), out: [-.02, .2, .25], bolts: [[.32, .42, .026], [.355, .415, .026]], at: [.335, .42, .03], cam: [-.1, .4, .9] },
  vergaser: { put: an(.318, .475, 0, .15), out: [-.05, .12, .32], bolts: [[.33, .455, .03], [.29, .45, .03]], at: [.32, .48, .05], cam: [-.1, .3, .9] },
  filter: { put: (g, p) => (p.look.type === 'box' ? an(.15, .478, -.128, .02)(g) : an(.262, .484, 0, .25)(g)), out: [-.08, .15, -.25], bolts: [[.21, .47, -.15]], at: [.15, .49, -.17], cam: [.1, .35, -.95] },
  auspuff: { put: g => g, out: [.02, -.08, .4], bolts: [[.436, .27, .03], [.12, .34, .18]], at: [.12, .4, .22], cam: [-.05, .02, 1.3] },
  zuendung: { put: an(.3, .315, .062), out: [0, 0, .3], bolts: [[.27, .345, .11], [.33, .29, .11]], at: [.3, .315, .13], cam: [.1, .08, .9], ghost: ['deckelR', 'auspuff'] },
  vario: { put: an(.3, .325, -.098), out: [0, 0, -.3], bolts: [[.3, .325, -.16]], at: [.3, .325, -.17], cam: [.12, .1, -.9], ghost: DL },
  kupplung: { put: an(.02, .355, -.098), out: [0, 0, -.3], bolts: [[.02, .355, -.165]], at: [.03, .355, -.17], cam: [-.1, .1, -.9], ghost: DL },
  getriebe: { put: an(.02, .28, -.088), out: [0, 0, -.3], bolts: [[.05, .33, -.12], [-.02, .24, -.12]], at: [.09, .275, -.16], cam: [-.1, .05, -.9], ghost: ['deckelL', 'kupplung'] },
};

// ---------- Räder: 13 Zoll, mit rim.zoll = 10 die kleinen der Zip ----------
export function rad(rim, tyre, vorn, scheibe) {
  const klein = rim.zoll === 10, q = klein ? .041 : 0, g = new THREE.Group(), w = klein ? .052 : vorn ? .064 : .069, R = klein ? .207 : vorn ? .243 : .249, r0 = .171 - q, m = std(rim.col, .55, .35), prof = [];
  for (let i = 0; i <= 24; i++) { const a = Math.PI * (i / 24 - .5), k = Math.cos(a), s = Math.sin(a); prof.push([r0 + (R - r0) * Math.max(0, k) ** (tyre.tread === 'slick' ? .42 : .5), Math.sign(s) * Math.abs(s) ** .8 * w]); }
  const tm = std(0x1a1b1c, 0, tyre.tread === 'slick' ? .7 : .88, tyre.tread === 'slick' ? {} : { bumpScale: 5, bumpMap: profil(tyre.tread) });
  g.add(own(latheZ(prof, tm, 96), tm));
  const A = o => own(o, m);
  g.add(A(latheZ([[.172, -.052], [.178, -.05], [.178, -.045], [.166, -.04], [.16, -.024], [.155, -.012], [.155, .012], [.16, .024], [.166, .04], [.178, .045], [.178, .05], [.172, .052], [.16, .045], [.15, .02], [.148, 0], [.15, -.02], [.16, -.045], [.172, -.052]].map(([x, z]) => [x - q, z]), m, 80)));
  if (rim.ring != null) for (const s of [-1, 1]) g.add(latheZ([[.1715 - q, s * .0529], [.163 - q, s * .048]], dop(std(rim.ring, 0, .4)), 90)); // Randaufkleber
  g.add(A(rod([0, 0, -.05], [0, 0, .05], .034, m, .034, 32)), rod([0, 0, .05], [0, 0, .056], .02, M.steel, .02, 24), rod([0, 0, -.075], [0, 0, .075], .008, M.steel));
  const sp = group(), n = rim.n, dick = klein ? [.034, .015] : [.031, .0125], f = shape([[.026, -dick[0] * .62], [.075 - q / 2, -dick[1]], [.12 - q, -dick[1]], [.154 - q, -dick[1] * 1.7], [.154 - q, dick[1] * 1.7], [.12 - q, dick[1]], [.075 - q / 2, dick[1]], [.026, dick[0] * .62]]);
  for (let i = 0; i < n; i++) { const a = A(plate(f, .03, m, .006, 3)); a.rotation.z = i / n * 6.2832 + .3; sp.add(a); }
  if (vorn) { // Bremsscheibe links
    const b = scheibe || {}, r = b.r || .095, wave = b.wave ? .004 : 0, s = new THREE.Shape(reihe(160, i => { const a = i * 6.2832, q = r + wave * Math.sin(a * 10); return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); })); s.holes.push(new THREE.Path().absarc(0, 0, r - .032, 0, 6.2832, true));
    for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, q = r - .009 - (i % 2) * .011; s.holes.push(new THREE.Path().absarc(Math.cos(a) * q, Math.sin(a) * q, .0033, 0, 6.2832, true)); }
    const d = plate(s, .004, M.steel, .0004); d.position.z = -.062; g.add(d);
    const st = M.black; for (let i = 0; i < 6; i++) { if (b.floating) { const a = i * 1.0472 + .5236, x = Math.cos(a) * (r - .032), y = Math.sin(a) * (r - .032); g.add(rod([x, y, -.0555], [x, y, -.064], .0062, M.alu, .0062, 20)); } const o = box(r - .05, .013, .005, st, [Math.cos(i * 1.0472) * (r / 2 - .002), Math.sin(i * 1.0472) * (r / 2 - .002), -.059], [0, 0, i * 1.0472], .003); g.add(o); } g.add(rod([0, 0, -.052], [0, 0, -.064], .03, st, .03, 28));
  } else g.add(rod([0, 0, .0], [0, 0, .062], .06, M.aluDark, .058, 40)); // Trommel
  const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(rim.col).multiplyScalar(.6), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), blur = own(mesh(new THREE.RingGeometry(.034, .152 - q, 48), bm), bm); blur.castShadow = blur.visible = false;
  g.add(sp, blur); g.userData = { blur, spokes: sp }; return g;
}
export const xrad = (rim, tyre) => rad(rim, tyre, false);
const _pro = {}; export const profil = t => _pro[t] ||= canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#000'; c.lineWidth = 6; c.lineCap = 'round'; const l = (a, b, d, e, f, k) => { c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(d, e, f, k); c.stroke(); }; for (let x = -64; x < w; x += t === 'sport' ? 43 : 64) { l(x, 60, x + 50, 46, x + 62, 18); l(x + 32, 68, x + 82, 82, x + 94, 110); if (t !== 'sport') { l(x + 40, 34, x + 60, 30, x + 70, 14); l(x + 72, 94, x + 92, 98, x + 102, 114); } } }, { srgb: false, repeat: [9, 1] });

// Rücklicht nach den Produktfotos: hochgewölbte Linse mit überstehender Oberlippe, darunter der Rückstrahler
const ruecklicht = (look, glas) => {
  const W = .12, H = .08, Y = .845, g = group(), bcd = look?.startsWith('bcd'), lm = look === 'bcdw' ? M.white : bcd ? M.black : look === 'dunkel' ? M.smoke : look === 'klar' ? M.clear : { schwarz: M.smoke, klar: M.clear, carbon: carbon() }[glas] || M.red, fuss = bcd ? M.black : lm, led = c => std(c, .3, .1, { emissive: c, emissiveIntensity: .55 });
  const rand = u => { const e = Math.sqrt(Math.max(0, 1 - u ** 12)), t = Math.max(0, Math.cos(Math.PI / 2 * u)) ** 1.15; return [Y + H * (.2 - e * .2 * (1 - .5 * u * u)), Y + H * (.2 + e * (.09 + .71 * t)), .25 * H * t * e]; };
  const at = (u, v, d = 0) => { const [y0, y1] = rand(u), y = y0 + (y1 - y0) * v; return [-.196 + .62 * (Y + H - y) + .042 * u * u + d, y, u * W]; };
  const L = u => { const [y0, y1, lip] = rand(u); return Math.min(.97, (y1 - lip - y0) / Math.max(1e-4, y1 - y0)); }; // Höhe der Oberlippe
  const u = x => -Math.sin((x - .5) * Math.PI);
  const innen = lm === M.red ? rippen() : lm;
  g.add(net((x, v) => at(u(x), v, .03), 48, 6, look && look !== 'klar' ? M.black : std(0xd9dadb, .35, .5))); // Gehäuse
  if (!bcd) { const o = net((x, v) => { const q = u(x); return at(q, v * L(q), .006 - .006 * Math.sin(Math.PI * v)); }, 60, 10, innen), uv = []; for (let i = 0; i <= 10; i++) for (let j = 0; j <= 60; j++) uv.push((u(j / 60) + 1) / 2, i / 10); o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.add(o); }
  g.add(net((x, v) => { const q = u(x), l = L(q); return at(q, l + (1 - l) * v, .006 - .012 * Math.sin(Math.PI * (.12 + .88 * v) ** .5) - .003); }, 60, 8, lm)); // Lippe
  g.add(tube(reihe(60, x => { const q = u(x); return at(q, 1, .006); }), .003, lm, 120), tube(reihe(60, x => at(u(x), 0, .008)), .0035, lm, 120));
  const punkt = (x, v, r, m) => { const p = at(x, v, .001); g.add(rod([p[0] + .006, p[1], p[2]], [p[0], p[1], p[2]], r, m, r * .8, 14)); };
  if (bcd) { const r = led(0xff2a12); for (const v of [.12, .34, .55]) g.add(tube(reihe(24, x => at((x * 2 - 1) * (.93 - v * .35), v, .004)), .0028, M.black, 40)); for (let i = -6; i <= 6; i++) punkt(i * .055, .69, .0028, r); for (let i = -3; i <= 3; i++) punkt(i * .055, .78, .0028, r); }
  if (look === 'dunkel') { const r = std(0x7d0b0b, .25, .2); for (let i = -5; i <= 5; i++) for (let j = 0; j < 3; j++) if (Math.abs(i) < 6 - j * 1.6) punkt(i * .14, .2 + j * .2 + Math.abs(i) * .012, .0062, r); }
  if (look === 'klar') for (let i = -6; i <= 6; i++) for (let j = 0; j < 3; j++) if (Math.abs(i) < 7 - j * 1.7) punkt(i * .125, .2 + j * .19 + Math.abs(i) * .01, .005, led(Math.abs(i) > 3 ? 0xff8a12 : 0xe01510));
  if (!bcd) for (const s of [-1, 1]) punkt(s * .8, .42, .0035, M.steel);
  g.add(box(.02, .012, .158, fuss, [-.127, Y - .006, 0], null, .002), box(.022, .036, .108, fuss, [-.114, Y - .028, 0], null, .003), box(.004, .029, .1, rueckstrahler(), [-.1255, Y - .028, 0], null, .001));
  return g;
};
const riss = (n, f) => { let t; return () => t ||= f(canvasTex(n, n, (c, w) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, w); c.fillStyle = '#555'; for (let i = 0; i < 48; i++) c.fillRect(i * w / 48, 0, w / 160, w); for (let i = 0; i < 9; i++) c.fillRect(0, i * w / 9, w, w / 220); })); };
const rippen = riss(512, map => std(0xd8101a, .16, .15, { map, emissive: 0x6a0206, emissiveIntensity: .5 }));
const rueckstrahler = riss(256, map => std(0xe0121a, .22, .25, { map, emissive: 0x500003, emissiveIntensity: .4 }));

// Das erste eigene Teil jeder Kategorie ist Serie
export const serie = (slot, art) => { const l = Object.values(PARTS).filter(p => p.slot === slot && p.nur?.includes(art)); return l.find(p => p.nur === art) || l[0]; };
export class Aerox extends Bike {
  mountOf(p) { return XMOUNT[p.slot]; }
  gauge(kmh, rpm) { super.gauge(kmh / 1.2, rpm); } // Tacho reicht bis 120
  cover() {}
  setPart(slot, id) { return this.put(slot, XMOUNT[slot].put(bake(XBUILD[slot](PARTS[id], this.topf)), PARTS[id]), this.trieb); }

  fixed() {
    const b = this.body, k = M.black, L = this.lid = group(), T = this.trieb = group(), add = (...x) => b.add(...x);
    [this.lackF, this.lackS, this.lackH] = [0, 0, 0].map(() => dop(this.paint.clone())); this.lackF.alphaTest = .5; this.plaste = dop(std(0x1c1d1f, 0, .58, { roughnessMap: grain })); [this.mv, this.brett] = [0, 0].map(() => dop(this.plaste.clone())); const p = this.plaste, u = dop(M.plastic.clone()), mv = this.mv;
    // Front, Seitenteile, Innenschild
    add(...paar(s => haelfte(front(s), s, 130, 120, this.lackF, dicht)), ...paar(s => haelfte(haut(SEITE, s), s, 60, 28, this.lackS)));
    add(...paar(s => net(haut(INNEN, s), 60, 24, u)), ...paar(s => net(haut(BUG, s), 16, 20, p)), shell(TUNNEL, u, { nx: 40 }));
    { // Abdeckung zwischen Haube und Innenschild, unter dem Lenker
      const V1 = [[0, .934, .984], [.07, .931, .979], [.135, .924, .969], [.176, .905, .956]], H1 = [[0, .863, .956], [.1, .886, .956], [.176, .8965, .952]], auf = (L, z) => { let i = 1; while (i < L.length - 1 && L[i][0] < z) i++; const [a, b] = [L[i - 1], L[i]], t = (z - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
      add(net((x, v) => { const z = (x * 2 - 1) * .176, a = auf(V1, Math.abs(z)), b = auf(H1, Math.abs(z)); return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v - .003, z]; }, 40, 6, u));
    }
    for (const s of [1, -1]) { // Lufteinlass mit Lamellen
      const h = front(s), n = GITTER.length - 1, ring = x => GITTER[Math.min(n, Math.round(x * n))], innen = (u, v) => abstand(GITTER, u, v) < -.0015;
      add(net((x, v) => h(...ring(x), -.008 - .014 * v, 1), n, 4, this.paintPlain), net((x, v) => { const [a, b] = ring(x); return h(.53 + (a - .53) * v, .115 + (b - .115) * v, -.024, 1); }, n, 5, u));
      for (let i = 0; i < 6; i++) { // Lamellen liegen waagerecht: gleiche Höhe über die ganze Breite
        const y = .876 - i * .0215, p = reihe(24, x => { const v = .018 + .2 * x; let a = .3, b = .75; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (h(m, v, -.01, 1)[1] > y) a = m; else b = m; } return [a, v]; }).filter(q => innen(...q));
        if (p.length > 2) { const q = p.length - 1, z = x => p[Math.round(x * q)]; add(net((x, v) => { const e = h(...z(x), -.008 - .014 * v, 1); return [e[0], e[1] + .009 * v, e[2]]; }, q, 2, u), tube(p.map(e => h(...e, -.008, 1)), .0015, u, 30)); }
      }
      // mattschwarzer Einsatz unter dem Lenker, eigene Platte in der Haube
      const kante = v => { let i = 1; while (i < EINSATZ.length - 1 && EINSATZ[i][1] < v) i++; const [a, b] = [EINSATZ[i - 1], EINSATZ[i]]; return b[0] + (a[0] - b[0]) * Math.min(1, Math.max(0, (b[1] - v) / (b[1] - a[1]))); };
      add(net((x, v) => h(kante(v * .272) * x, v * .272, -.003, 1), 24, 30, M.plastic), tube(EINSATZ.map(e => h(...e, -.001)), .0013, k, 60));
    }
    add(net((x, t) => { const q = x * 2 - 1, k = 1 - Math.abs(q) ** 4, e = front(Math.sign(q) || 1)(1, Math.abs(q) * .36), w = Math.PI * t; return [e[0] + .008 * Math.sin(w) * k - .012 * t * k, e[1] - .0075 * (1 - Math.cos(w)) * k, e[2]]; }, 48, 10, this.paintPlain)); // Kinn unter dem Licht
    for (const s of [1, -1]) { // Falze an den Kanten, Schrauben, Unterboden
      const h = front(s), q = haut(SEITE, s);
      add(tube([...reihe(40, i => h(i, 1)), ...reihe(40, i => q(i, 1)).slice(1), ...reihe(30, i => q(1 - i, 0)).slice(1)], .0032, this.paintPlain, 260), tube(reihe(24, i => h(1, i)), .003, this.paintPlain, 60));
      for (const [f, a, c] of [[q, .68, .93], [q, .9, .93], [q, .3, .1]]) { const e = f(a, c); add(rod([e[0], e[1], e[2] - s * .003], [e[0], e[1], e[2] + s * .004], .007, k, .0065, 16)); }
    }
    add(net((x, v) => { const e = haut(HAUBE, 1)(1, v), z = (x * 2 - 1); return [e[0] - .05, e[1] - .004, e[2] * z]; }, 20, 16, k)); // Unterseite der Nase
    add(rod([gabel(.52), .52, 0], [gabel(.95), .95, 0], .022, k), box(.12, .2, .2, k, [1.09, .71, 0], [0, 0, .4], .03), tube([[.96, .42, 0], [.7, .4, 0], [.5, .42, 0]], .024, k, 20), rod([LAGER[0], LAGER[1] + .03, -.11], [LAGER[0], LAGER[1] + .03, .11], .012, M.steel));
    add(rod([.712, .546, 0], [.712, .551, 0], .012, M.steel, .011, 24)); // Tunnelschraube

    // Heck, Rahmenverkleidung und Sitzbank heben beim Schrauben ab
    L.add(...paar(s => haelfte(heck(s), s, 110, 56, this.lackH)), ...paar(s => net(haut(RAHMEN, s), 40, 16, mv)), ...paar(s => kante(HECK, s, 1, .003, this.paintPlain, 50)), ...paar(s => kante(HECK, s, 0, .0025, k, 50)));
    for (const s of [1, -1]) for (const st of STREBEN) { const h = haut(st, s); L.add(net(h, 30, 14, mv), tube(reihe(20, i => h(i, 0)), .0025, mv, 40), tube(reihe(20, i => h(i, 1)), .0025, mv, 40)); }
    L.add(...paar(s => net((u0, v) => { const e = haut(RAHMEN, s)(1, v); return [e[0], e[1], e[2] * u0]; }, 6, 12, u))); // Stirnseite unter dem Sitz
    const hu = haut(HECK, 1), hr = haut(RAHMEN, 1); L.add(net((x, v) => { const e = hu(.48 + .52 * v, 1); return [e[0] + .012, e[1] - .004, e[2] * (x * 2 - 1) * .98]; }, 12, 30, u), net((x, v) => { const e = hr(0, v); return [e[0] + .004, e[1], e[2] * (x * 2 - 1)]; }, 8, 8, u));
    // Haltebügel
    const top = haut(HECK, 1), kr = [[.3, .29, .82], [.42, .222, .892], [.55, .152, .925], [.65, .088, .938], [.75, -.008, .947], [.86, -.088, .951], [.95, -.15, .95], [1, -.196, .938]];
    const cx = new THREE.CatmullRomCurve3(kr.map(q => V(q[1], q[2], 0))), bg = net((x, v) => { const e = top(.3 + .7 * v, 0), c = cx.getPoint(v), z = x * 2 - 1, a = Math.abs(z), q = Math.min(1, (1 - a) * 2.6), h = q * q * (3 - 2 * q); return [e[0] + (c.x - e[0]) * (1 - a), e[1] + .002 + (c.y - e[1]) * h, e[2] * z]; }, 48, 48, p); L.add(bg);
    { // Grifföffnung im Bügel: Flächen ausschneiden, Rand verrunden
      const q = bg.geometry, a = q.attributes.position, ix = q.index.array, X = .1, A = .062, B = .05, in_ = i => ((a.getX(i) - X) / A) ** 4 + (a.getZ(i) / B) ** 4 < 1, neu = []; for (let i = 0; i < ix.length; i += 3) if (![0, 1, 2].every(k => in_(ix[i + k]))) neu.push(ix[i], ix[i + 1], ix[i + 2]); q.setIndex(neu);
      const y = (x, z) => { let d = 9, y = 0; for (let i = 0; i < a.count; i++) { const e = Math.hypot(a.getX(i) - x, a.getZ(i) - z); if (e < d) { d = e; y = a.getY(i); } } return y - .002; }, rg = w => { const c = Math.cos(w), t = Math.sin(w), x = X + A * Math.sign(c) * Math.abs(c) ** .5, z = B * Math.sign(t) * Math.abs(t) ** .5; return [x, z]; };
      L.add(tube(reihe(60, i => { const [x, z] = rg(i * 2 * Math.PI); return [x, y(x, z), z]; }), .0062, p, 120), net((x, v) => { const [a, b] = rg(x * 2 * Math.PI); return [X + (a - X) * (1 - v * .12), y(a, b) - .045 * v, b * (1 - v * .12)]; }, 60, 4, u), net((x, v) => { const [a, b] = rg(x * 2 * Math.PI); return [X + (a - X) * (1 - v), y(a, b) - .045, b * (1 - v)]; }, 60, 4, dop(M.black.clone())));
    }
    for (const s of [1, -1]) { // Griffflügel über der Mulde, darunter bleibt ein Spalt
      const h = heck(s), f = d => (x, v) => { const l = .765 + .225 * x; return h(l, v * (.05 + .1 * Math.sin(Math.PI * Math.min(1, x * .9 + .05)) ** .8), d + .006 * v, 1); };
      L.add(net(f(.004), 30, 10, p), net(f(-.004), 30, 10, u), tube(reihe(30, i => f(0)(i, 1)), .0042, p, 60));
    }
    add(L);

    // Triebsatzschwinge: Kurbelgehäuse, Variogehäuse, Getriebe, Kühlschläuche
    const a = this.motorblock(T);
    T.add(tube([[.33, .39, -.05], [.42, .43, -.06], [.55, .45, -.05], [.7, .43, 0]], .011, M.rubber, 24), box(.05, .05, .045, k, [.27, .425, .02])); // Schlauch zum Kühler, Starter
    const R = group(latheZ([[.001, .128], [.03, .128], [.048, .121], [.066, .112], [.07, .1], [.07, .058]].reverse(), a, 56), rod([.0, .0, .126], [0, 0, .142], .024, M.aluDark, .02, 32), rod([.012, .0, .134], [.05, -.02, .136], .009, M.aluDark), tube([[.05, -.02, .136], [.08, -.035, .13], [.11, -.03, .09], [.13, .0, .05]], .0095, M.rubber, 24), rod([-.03, .035, .1], [-.05, .06, .1], .008, M.aluDark), tube([[-.045, .055, .1], [-.05, .09, .09], [.0, .12, .06]], .0095, M.rubber, 20), ...sechs(3, .058, (x, y) => rod([x, y, .115], [x, y, .121], .005, M.steel, .005, 6), .5)); // Zündungsdeckel mit Wasserpumpe
    R.position.set(.3, .315, 0); this.put('deckelR', R, T);
    add(T);
    bake(b, [L, T, this.legs]); bake(L); bake(T, [this.kick, this.slots.deckelR]); bake(this.kick); bake(this.legs);
  }

  // Kurbel-, Vario- und Getriebegehäuse mit Kickstarter und Hauptständer, für Aerox und Zip gleich
  motorblock(T) {
    const k = M.black, a = M.alu, G = plate(shape([[.372, .372], [.378, .29], [.34, .25], [.27, .245], [.235, .29], [.24, .36], [.29, .4], [.345, .402]], true), .118, a, .012, 4); T.add(G);
    { const o = plate(shape([[.4, .33], [.37, .395], [.29, .415], [.15, .42], [.0, .425], [-.06, .39], [-.07, .31], [-.045, .23], [.02, .195], [.08, .22], [.14, .265], [.24, .26], [.33, .25], [.385, .28]], true), .035, a, .008, 3); o.position.z = -.082; T.add(o); }
    T.add(rod([0, HR[1], -.1], [0, HR[1], -.045], .045, a, .04, 36), box(.09, .05, .05, a, [.405, .4, -.05]), rod([LAGER[0], LAGER[1] + .03, -.05], [.38, .375, -.05], .017, a), rod([LAGER[0], LAGER[1] + .03, .05], [.36, .38, .04], .017, a));
    for (const [x, y] of [[.37, .33], [.33, .385], [.26, .27], [.25, .37]]) T.add(rod([x, y, .058], [x, y, .0635], .005, M.steel, .005, 14));
    this.kick = group(rod([0, 0, .015], [0, 0, -.018], .012, M.steel, .012, 20), tube([[0, 0, -.012], [-.03, .004, -.02], [-.07, .024, -.024], [-.12, .03, -.022], [-.152, .034, -.022]], .0075, M.silver, 40), rod([-.142, .034, -.018], [-.172, .036, -.046], .0085, M.rubber, .0085, 14)); this.kick.position.set(.165, .328, -.175); T.add(this.kick);
    // Hauptständer
    this.legs = group(...[-1, 1].map(z => rod([.4, .215, z * .06], [.41, .012, z * .11], .0095, k, .0085)), rod([.4, .19, -.066], [.4, .19, .066], .009, k), ...[-1, 1].map(z => box(.05, .008, .018, k, [.42, .008, z * .112])), tube([[.405, .12, -.085], [.34, .1, -.12], [.27, .11, -.15]], .0065, k, 20)); this.body.add(this.legs);
    return a;
  }

  shake(amp, t) { super.shake(amp, t); const [v, h] = this.tief || [0, 0]; this.body.position.y -= h; this.body.rotation.z = -Math.atan((v - h) / VR[0]); }

  style(o, anbau) {
    const key = JSON.stringify([o, anbau, this.farbe]); if (key === this.styleKey) return; this.styleKey = key;
    const P = k => PARTS[anbau.find(id => PARTS[id]?.slot === k)] || PARTS[o[k]] || serie(k, 'aerox'), l = P('lack'), pl = P('xplaste'), tr = P('xtritt'), dl = P('xdekor').look, kit = typeof dl === 'object';
    for (const m of [this.paint, this.paintPlain, this.lackF, this.lackS, this.lackH]) { m.metalness = l.metal ? .5 : 0; m.roughness = l.matt ? .62 : .3; m.clearcoat = l.matt ? 0 : 1; } this.paintPlain.color.set(kit ? 0x0d0e0f : l.col); dop(this.paintPlain); // ein Dekor Kit deckt die ganze Verkleidung ab
    this.topfAn(P('xesd'));
    const dk = JSON.stringify([l.col, dl]); if (this.dekorKey !== dk) { this.dekorKey = dk; ['F', 'S', 'H'].forEach(q => { const m = this['lack' + q]; m.map?.dispose(); m.map = dekor(q, l.col, dl); m.needsUpdate = true; }); }
    const farbig = (m, c) => { m.color.set(c ?? 0x1c1d1f); m.roughness = c == null ? .58 : .28; }; farbig(this.mv, this.farbe?.[pl.id] ?? pl.look); farbig(this.brett, this.farbe?.[tr.id] ?? tr.look?.col);
    const reif = P('xreifen').look, rim = { ...this.felge(P), ring: P('xring').look };
    this.put('vr', rad(rim, reif.hinten ? { tread: 'road' } : reif, true, P('xbremse').look), this.root); this.put('hr', rad(rim, reif, false), this.root); this.slots.vr.position.set(...VR, 0); this.slots.hr.position.set(...HR, 0);
    this.chassis(P); this.bars(P, anbau); this.seat(P('xsitz')); this.licht(P('xlicht').look); this.rear(P, anbau);
  }
  felge(P) { const p = P('xfelgen'), c = this.farbe?.[p.id]; return c == null ? p.look : { ...p.look, col: c }; }

  // Gabel mit Bremssattel und Kotflügel vorn, Federbein hinten; Tieferlegung senkt den Aufbau
  chassis(P) {
    const gp = P('xgabel'), gl = gp.look || {}, dp = P('xdaempfer'), dl = dp.look || {}, bl = P('xbremse').look || {}, k = M.black, a = this.tief = [(gl.mm || 0) / 1000, (dl.mm || 0) / 1000], F = (y, z) => [gabel(y - a[0]), y, z];
    const y0 = VR[1] + a[0], g = group(rod([VR[0], y0, -.12], [VR[0], y0, .12], .008, M.steel)), fm = this.tint(gp.id, gl.col ? ano(gl.col) : M.silver, gl.col ? ano : lac), nk = this.tint(dp.id, dl.col ? lac(dl.col) : M.white);
    for (const s of [-1, 1]) {
      const z = s * .097;
      if (gl.usd) g.add(rod(F(y0 - .035, z), F(y0 + .06, z), .022, M.silver, .019, 28), rod(F(y0 + .05, z), F(y0 + .19, z), .0165, M.chrome, .0165, 28), rod(F(y0 + .17, z), F(.62, z), .0255, fm, .0255, 28), rod(F(y0 + .165, z), F(y0 + .185, z), .028, k, .0265, 28));
      else g.add(rod(F(y0 - .035, z), F(y0 + .055, z), .023, M.silver, .0235, 28), rod(F(y0 + .05, z), F(y0 + .225, z), .0195, fm, .0195, 28), rod(F(y0 + .05, z), F(y0 + .062, z), .0245, M.silver, .0245, 28), rod(F(y0 + .19, z), F(y0 + .225, z), .0225, fm, .0225, 28), rod(F(y0 + .225, z), F(y0 + .237, z), .021, k, .0175, 24), rod(F(y0 + .23, z), F(.6, z), .0145, M.steel, .0145, 24));
      g.add(rod([VR[0], y0, s * .115], [VR[0], y0, s * .127], .0105, M.steel, .0105, 6));
    }
    const bx = (bl.r || .095) - .02, sat = group(box(.046, .07, .03, ano(0x9a8048), null, null, .01), rod([0, .014, -.016], [0, .014, -.02], .013, M.steel, .013, 24), box(.02, .1, .008, M.silver, [.012, -.01, .016])); sat.position.set(VR[0] - bx, y0 + .045, -.07); sat.rotation.z = .5; g.add(sat);
    g.add(tube([[VR[0] - bx, y0 + .08, -.085], [1.12, .45, -.12], [1.08, .6, -.09]], .004, k, 24), tube([[VR[0], y0, .118], [1.21, y0 + .01, .135], [1.12, .4, .12], [1.08, .6, .06]], .0035, k, 30)); // Bremsleitung, Tachowelle
    // Kotflügel: Radius fällt zur Nase hin ab, Laschen bis zu den Tauchrohren
    const fp = P('xfender'), fl = fp.look; if (fl !== 'none') {
      const m = dop((this.farbe?.[fp.id] == null && fl == null && P('lack').kit ? this.paintPlain : this.tint(fp.id, fl == null ? M.plastic : lac(fl))).clone()); // das Verkleidungskit bringt seinen Kotflügel mit
      const an_ = [[172, .285, .062], [140, .3, .07], [103, .303, .078], [84, .287, .08], [68, .272, .075], [52, .258, .055], [44, .254, .02], [41, .252, .004]], cu = [1, 2].map(i => new THREE.CatmullRomCurve3(an_.map((q, j) => V(j, q[i], 0))));
      const A = t => { const x = t * (an_.length - 1), i = Math.min(an_.length - 2, Math.floor(x)); return an_[i][0] + (an_[i + 1][0] - an_[i][0]) * (x - i); };
      const at = (u, v) => { const r = cu[0].getPoint(v).y, w = cu[1].getPoint(v).y, q = u * 2 - 1, al = A(v) * Math.PI / 180, rr = r - .045 * Math.abs(q) ** 3 - .012 * (1 - Math.exp(-((q / .25) ** 2))); return [VR[0] + Math.cos(al) * rr, y0 + Math.sin(al) * rr, q * w]; };
      const f = group(own(net(at, 28, 60, m), m), own(tube([...reihe(40, i => at(0, i)), ...reihe(40, i => at(1, 1 - i)).slice(1)], .0025, m, 160), m));
      for (const s of [-1, 1]) { const o = own(plate(shape([[-.067, .272], [-.056, .2], [-.03, .15], [.002, .08], [.03, .03], [.045, .028], [.052, .04], [.05, .11], [.058, .17], [.08, .183], [.05, .24], [0, .262]], false), .004, m, .001), m); o.position.set(VR[0], y0, s * .074); f.add(o, rod([VR[0] + .04, y0 + .04, s * .074], [VR[0] + .04, y0 + .04, s * .081], .006, M.steel, .006, 6), rod([VR[0] - .045, y0 + .2, s * .074], [VR[0] - .045, y0 + .2, s * .081], .006, M.steel, .006, 6)); }
      g.add(f);
    }
    // Federbein links, Schwinge dreht mit
    this.trieb.rotation.z = -Math.asin(a[1] / LAGER[0]); this.trieb.position.set(LAGER[0], LAGER[1], 0).sub(V(...LAGER).applyAxisAngle(V(0, 0, 1), this.trieb.rotation.z));
    this.federbein(g, dl, nk, [-.004, .385 + a[1], -.125], [.098, .575, -.12]);
    this.put('fahrwerk', g); this.legs.position.y = a[1] + (a[0] - a[1]) * .32; this.shake(0, 0);
    this.variodeckel(P);
  }
  federbein(g, dl, nk, lo, hi) {
    const k = M.black, km = dl.kopf ? ano(dl.kopf) : k, D = t => lo.map((v, i) => v + (hi[i] - v) * t);
    g.add(rod(D(-.04), D(.5), .012, k, .012, 20), rod(D(.4), D(1), .0065, M.chrome), spring(D(.2), D(.93), .024, 7, .0058, nk), rod(D(.15), D(.2), .029, km, .029, 28), rod(D(.93), D(.98), .027, km, .024, 28), rod([lo[0], lo[1], -.105], [lo[0], lo[1], -.145], .009, M.steel, .009, 6));
    if (dl.gas) { const q = D(.9); g.add(rod([q[0] - .06, q[1] - .09, q[2]], [q[0] - .042, q[1] - .005, q[2]], .016, k, .016, 24), rod([q[0] - .042, q[1] - .005, q[2]], [q[0] - .04, q[1] + .004, q[2]], .016, nk, .013, 24), rod([q[0] - .042, q[1] - .01, q[2]], q, .008, M.silver)); }
  }
  variodeckel(P) {
    const k = M.black;
    const vd = P('xvd'), vl = vd.look || {}, vm = vl.mat === 'chrom' ? M.chrome : vl.mat === 'carbon' ? carbon(28) : this.tint(vd.id, vl.col == null ? M.alu : lac(vl.col)), h = group();
    const o = [[.4, .3], [.424, .332], [.418, .378], [.37, .405], [.27, .418], [.15, .422], [.066, .418], [-.02, .392], [-.058, .335], [-.03, .294], [.05, .28], [.153, .272], [.255, .266], [.35, .272]], c = plate(shape(o, true), .078, vm, .022, 8); c.position.z = -.136; h.add(c);
    const sicke = plate(shape([[.375, .33], [.34, .375], [.25, .385], [.16, .372], [.06, .388], [0, .36], [-.01, .33], [.05, .315], [.16, .33], [.24, .3], [.33, .295]], true), .012, vm, .006, 5); sicke.position.z = -.177; h.add(sicke);
    if (vl.cut) { // Ausschnitte: Fächer vor der Variomatik, Lamellen vor der Kupplung, Fenster dazwischen
      const loch = (p, m = M.blackHot) => { const q = plate(shape(p), .003, m, .001); q.position.z = -.1835; h.add(q); };
      for (let i = 0; i < 7; i++) { const a = -1.1 + i * .5, c = Math.cos(a), n = Math.sin(a), t = .009, b = .014, q = (R, w) => [.325 + c * R - n * w, .338 + n * R * .9 + c * w]; loch([q(.022, -t * .6), q(.047, -b * .75), q(.047, b * .75), q(.022, t * .6)], vl.rot && i > 1 && i < 5 ? M.red : M.blackHot); }
      for (let i = 0; i < 4; i++) { const x = -.03 + i * .02; loch([[x - .006, .318], [x + .003, .318], [x + .013, .374], [x + .004, .374]]); }
      for (let i = 0; i < 3; i++) { const x = .11 + i * .045; loch([[x, .332], [x + .026, .328], [x + .034, .35], [x + .008, .358]]); }
    } else h.add(box(.026, .017, .002, k, [.03, .352, -.1838]));
    if (vl.logo) { const q = script(vl.logo, .07, .0175, '#e6e7e8'); q.position.set(.17, vl.cut ? .3735 : .35, -.1846); q.rotation.set(0, Math.PI, 0); h.add(q); }
    { const q = plate(shape([[.09, .3], [.085, .24], [.05, .2], [0, .193], [-.045, .22], [-.055, .29]], true), .034, M.alu, .01, 5); q.position.z = -.112; h.add(q, rod([0, HR[1], -.128], [0, HR[1], -.137], .022, M.aluDark, .02, 28)); } // Getriebedeckel
    for (const [x, y] of [[.4, .355], [.33, .4], [.2, .412], [.07, .408], [-.04, .355], [.02, .295], [.16, .283], [.3, .277], [.395, .305]]) h.add(rod([x, y, -.168], [x, y, -.178], .0052, M.steel, .0052, 14));
    this.put('deckelL', h, this.trieb);
  }

  // Offener Lenker: Querstrebe mit Klemmschellen, dazu ein langer Vorbau auf dem Lenkrohr
  offen(g, bar, lp, bm, pts, hebel, va) {
    const k = M.black, sm = lp.bar.carbon ? k : bm, l = pts(1), q = curve(l), steg = [];
    for (const s of [-1, 1]) {
      let t = 0; while (q.getPointAt(t).z < bar.k) t += .004; const f = v => [v.x, v.y, s * v.z], e = q.getPointAt(t), n = q.getTangentAt(t), o = V(-.35, 1, 0).normalize(), a = e.clone().addScaledVector(o, .021); a.z -= .004;
      g.add(rod(f(e.clone().addScaledVector(n, -.0085)), f(e.clone().addScaledVector(n, .0085)), .0145, sm, .0145, 32), rod(f(e.clone().addScaledVector(o, .008)), f(e.clone().addScaledVector(o, .027)), .0085, sm, .0078, 20), rod(f(e.clone().addScaledVector(o, .027)), f(e.clone().addScaledVector(o, .0305)), .0046, M.steel, .0046, 6)); steg.push(f(a));
      const w = q.getPointAt(t * .74), h = q.getTangentAt(t * .74), logo = script(bar.logo, .034, .0085, '#e6e7e8'), r2 = V(-1, .15, 0).normalize(), x = V(h.x, h.y, s * h.z).multiplyScalar(s), y = r2.clone().cross(x).normalize(); // Schriftzug zum Fahrer hin
      if (s > 0 || lp.look === 'voca') { logo.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); logo.position.set(w.x, w.y, s * w.z).addScaledVector(x.clone().cross(y), .0114); g.add(logo); }
    }
    g.add(rod(...steg, .0056, sm, .0056, 20));
    const c = V(...l[0]), a = V(-.45, 1, 0).normalize(), v = group(), vb = va.look || { gerade: 1, col: 0x1a1b1d }, m = vb.carbon ? carbon(6) : this.tint(va.id, vb.col === 0xf2f4f5 ? M.chrome : ano(vb.col), ano);
    v.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 1).cross(a), V(0, 0, 1), a)); v.position.copy(c); // z entlang der Lenkachse, y quer
    v.add(rod([0, 0, -.32], [0, 0, -.14], .0165, k, .0165, 28), rod([0, 0, -.136], [0, 0, -.108], .034, M.rubber, .0265, 40)); // Lenkrohr, Gummimanschette
    if (vb.gerade) {
      const R = .0255, w = .75, bogen = (p, z) => Array.from({ length: 13 }, (_, i) => { const t = p + (i / 12 - .5) * 2 * (Math.PI / 2 - w); return [R * Math.cos(t), R * Math.sin(t)]; }), kopf = shape([...bogen(0), ...bogen(Math.PI)]);
      const teil = (z, d) => { const o = plate(kopf, d, m, .0018, 4); o.position.z = z; return own(o, m); };
      v.add(rod([0, 0, -.151], [0, 0, -.103], .0225, m, .0225, 40), rod([0, 0, -.103], [0, 0, -.092], .0225, m, .0155, 40), rod([0, 0, -.092], [0, 0, -.036], .0155, m, .0155, 36), rod([0, 0, -.036], [0, 0, -.03], .0155, m, .021, 36), teil(-.0155, .031), teil(.0125, .0235));
      for (const s of [-1, 1]) v.add(rod([s * .0165, 0, .024], [s * .0165, 0, .0262], .0042, M.steel, .0038, 20));
      if (va.look) { const t = script('STR8', .03, .0075, '#e6e7e8'); t.position.z = .0249; t.rotation.z = Math.PI / 2; v.add(t); }
    } else { // Doppler: unten geklemmt, tailliert, oben zwei Klauen mit je zwei Schrauben
      v.add(rod([0, 0, -.151], [0, 0, -.108], .023, m, .0225, 40), box(.018, .02, .036, m, [-.024, 0, -.13], null, .003), rod([0, 0, -.108], [0, 0, -.086], .0225, m, .0165, 40), rod([0, 0, -.086], [0, 0, -.04], .0165, m, .0165, 36), rod([0, 0, -.04], [0, 0, -.014], .0165, m, .021, 36));
      for (const s of [-1, 1]) { v.add(rod([0, s * .009, 0], [0, s * .03, 0], .0205, m, .0205, 36), box(.052, .021, .018, m, [0, s * .0195, -.006], null, .003), box(.05, .021, .01, m, [0, s * .0195, .011], null, .003)); for (const x of [-1, 1]) v.add(rod([x * .0205, s * .0195, .015], [x * .0205, s * .0195, .0195], .0048, M.blackHot, .0048, 20)); }
    }
    g.add(v);
  }

  bars(P, anbau) {
    const g = group(), lp = P('xlenker'), bar = lp.bar && LENKER[lp.look], k = M.black, c = [bar ? gabel(1.075) - .045 : .868, 1.075], bp = P('xblinker'), chrom = P('xverkl').look && !bar, p = dop((chrom ? M.chrome : this.tint(lp.id, M.plastic)).clone());
    const kurve = bar ? bar.p : [[0, 0, 0], [0, .004, .08], [-.012, .008, .16], [-.034, .01, .25], [-.05, .008, .338]], pts = s => kurve.map(([x, y, z]) => [c[0] + x, c[1] + y, s * z]);
    const bm = !bar ? k : lp.bar.carbon ? carbon(10) : this.tint(lp.id, ano(lp.bar.col), ano), hebel = s => { const q = curve(pts(s)); return q.getPointAt(1 - .165 / q.getLength()); }; // Klemme der Hebel
    this.grips(g, pts, anbau, bm);
    const naht = q => own(q, p), haube = haut(SCHALE); // Oberseite unter den Uhren abgeflacht
    if (bar) this.offen(g, bar, lp, bm, pts, hebel, P('xvorbau'));
    else g.add(rod([gabel(.9), .9, 0], [c[0] + .012, 1.05, 0], .02, k, .02, 20), naht(net((x, v) => { const e = haube(x, v), z = Math.abs(e[2]); return [e[0], Math.min(e[1], 1.129 + (e[0] - .908) * .714 + Math.max(0, z - .082) * 1.6), e[2]]; }, 80, 72, p)), naht(loft([[.93, .965, .13, .03, 3], [.925, 1.0, .13, .12, 3], [.88, 1.0, .125, .14, 3], [.85, 1.005, .09, .12, 3], [.842, 1.0, .05, .08, 3]], p, { nx: 20, nt: 32 })));
    const sp = P('xspiegel'); if (!sp.look) { // Serienspiegel: flache Tropfen an schwarzen Armen
      const sm = this.tint(sp.id, M.plastic); for (const s of [-1, 1]) {
        const b = bar ? hebel(s) : V(...pts(s)[2]), i = [b.x, b.y, Math.abs(b.z)], e = bar ? [b.x + .03, b.y + .15, s * .285] : [.905, 1.215, s * .335], scheibe = (m, x, b, h) => { const o = mesh(new THREE.CircleGeometry(1, 40), m, [x, 0, 0], [0, -Math.PI / 2, 0]); o.scale.set(b, h, 1); return o; }, h = mesh(new THREE.SphereGeometry(1, 32, 20, Math.PI / 2, Math.PI), sm), q = group(h, scheibe(sm, 0, .072, .04), scheibe(M.chrome, -.0012, .066, .035)); h.scale.set(.034, .04, .072);
        q.position.set(e[0], e[1] + .014, e[2] + s * .05); q.rotation.set(-s * .38, s * .12, 0); g.add(q, tube([[i[0], i[1], s * i[2]], [i[0] + .004, i[1] + .04, s * (i[2] + .004)], ...(bar ? [[b.x + .014, b.y + .1, s * (i[2] + .04)], [b.x + .024, b.y + .135, s * (i[2] + .095)]] : [[.87, 1.16, s * .22], [.895, 1.19, s * .275]]), e], .0068, sm, 40), rod([i[0], i[1], s * i[2]], [i[0] + .002, i[1] + .024, s * i[2]], .011, M.black, .009, 20)); } }
    this.spiegel(g, sp, pts, hebel, bar);
    // Doppelhöcker in Wagenfarbe
    const y0 = 1.045;
    if (!bar) {
      const vk = P('xverkl'), m = chrom ? M.chrome : this.farbe?.[vk.id] == null ? this.paintPlain : lac(this.farbe[vk.id]);
      const hh = q => Math.sqrt(Math.max(0, 1 - (2 * Math.abs(q) - 1) ** 2)), at = (x, v) => { const q = x * 2 - 1, e = Math.sign(q) * Math.abs(q) ** .85, lo = y0 + .062 * Math.abs(q) ** 1.5, hi = 1.118 + .042 * hh(q) ** .8, y = lo + (hi - lo) * v, b = .027 * hh(q) ** .6 * Math.sin(Math.PI * Math.min(1, .12 + v * .88)) ** .7 + .006; return [1.032 - (y - y0) * .92 + b * .75 - .012 * q * q, y + b * .5, e * .096 * (.72 + .28 * Math.sin(Math.PI * (.2 + v * .55)))]; };
      const mm = dop(m.clone()); g.add(own(net(at, 72, 28, mm), mm));
    }
    // Blinker: Tropfen an den Ecken der Lenkerverkleidung
    const bl = bp.look; if (bar ? bl === 'mini' : bl !== 'none') for (const s of [-1, 1]) { // offener Lenker: nur Miniblinker passen, am Vorbau
      const v = bar ? [c[0] + .027, 1.015, 0] : [.992, 1.018, s * .098], h = bar ? [c[0] + .035, 1.022, s * .13] : [.925, 1.092, s * .192], d = t => v.map((q, i) => q + (h[i] - q) * t);
      if (bl === 'mini') g.add(rod(d(bar ? 0 : .35), d(.8), .006, k), varTube([d(.7), d(.8), d(.9), d(1)], [[0, .006], [.4, .012], [.85, .014], [1, .008]], k, 20), box(.004, .018, .03, M.drl, [d(.85)[0] + .012, d(.85)[1] - .004, d(.85)[2]], [0, s * .8, .5], .002));
      else if (bl === 'wing') { const q = [.14, .5, .86].map(t => { const e = d(t); return [e[0] + .012, e[1] + .012, e[2]]; }); g.add(varTube([d(-.02), d(.3), d(.65), d(1.02)], reihe(24, i => [i, .001 + .031 * Math.sin(Math.PI * i ** 1.35) ** .62]), M.orange, 60, null, 28), varTube(q, [[0, .001], [.35, .016], [1, .001]], k, 30, null, 20)); }
      else { const m = bl ? M.smoke : this.glas(P), w = d(.5), o = varTube([d(-.02), d(.3), d(.65), d(1.02)], reihe(24, i => [i, .001 + .031 * Math.sin(Math.PI * i ** 1.35) ** .62]), m, 60, null, 28); g.add(o, varTube([d(.1), d(.4), d(.7), d(.94)].map(q => [q[0] - .012, q[1] + .004, q[2] - s * .006]), [[0, .002], [.3, .024], [.75, .029], [1, .004]], bl ? k : m === M.orange ? lac(0x8a3a08) : M.silver, 24, null, 20)); if (bl) for (let i = 0; i < 5; i++) { const e = d(.3 + i * .11); g.add(rod([e[0] + .024, e[1] + .012, e[2]], [e[0] + .029, e[1] + .014, e[2]], .0035, M.orange, .0025, 12)); } }
    }
    // Cockpit: zwei tiefe Becher (rechts km/h, links U/min), dahinter Platte mit drei Kontrollleuchten. Beim offenen Lenker entfallen die Uhren
    this.needles = []; const bk = dop(M.plastic.clone()), R = .039, tief = .017;
    if (!bar) for (const [s, txt, max] of [[1, 'km/h', 120], [-1, 'U/min', 12]]) {
      const nd = group(box(.026, .002, .0012, M.red, [.01, 0, 0], null, .0005), rod([0, -.001, 0], [0, .0015, 0], .004, k, .004, 16)); nd.position.y = .003 - tief; this.needles.push(nd);
      const d = group(mesh(new THREE.CylinderGeometry(R, R * .98, tief + .03, 44, 1, true), bk, [0, -(tief + .03) / 2, 0]), rod([0, -.045, 0], [0, -.001 - tief, 0], R * .97, k, R * .97, 40), mesh(new THREE.CircleGeometry(R * .93, 44), gaugeMat(txt, max, '#f0a63c'), [0, .0002 - tief, 0], [-Math.PI / 2, 0, -Math.PI / 2]), mesh(new THREE.TorusGeometry(R, .0028, 10, 48), M.plastic, null, [Math.PI / 2, 0, 0]), nd);
      d.position.set(.912, 1.142, s * (R + .003)); d.rotation.z = .62; g.add(d);
    }
    if (!bar) { const q = group(...[-1, 0, 1].map(s => rod([.016, -.002, s * .017], [.016, .0012, s * .017], .0062, M.blackHot, .0062, 24)), ...[-1, 1].map(s => rod([-.012, -.002, s * .06], [-.012, .0022, s * .06], .0055, M.steel, .0045, 20))); q.position.set(.862, 1.0961, 0); q.rotation.z = .62; g.add(q); }
    for (const s of [-1, 1]) { const b = hebel(s); g.add(bar ? tube([[b.x + .018, b.y - .004, b.z - s * .018], [b.x + .05, b.y - .012, b.z - s * .05], [.905, 1.05, s * .066], [.908, .985, s * .048], [.91, .88, s * .04]], .0036, k, 40) : tube([[pts(s)[2][0] - .004, pts(s)[2][1] - .008, pts(s)[2][2]], [.93, 1.0, s * .12], [.92, .95, s * .05], [.93, .9, s * .03]], .004, k, 24)); }
    this.put('lenker', g); this.gauge(0, 0);
  }

  spiegel(g, sp, pts, hebel, bar) { // F1- und Lenkerendenspiegel
    if (sp.look === 'f1' || sp.look === 'ende') { const m = sp.look === 'ende' ? this.tint(sp.id, ano(0x1a1b1d), ano) : sp.fix ? carbon(40) : this.tint(sp.id, lac(0xc4140e)), glas = [[-.052, -.022], [.052, -.028], [.056, .02], [-.048, .028]];
      for (const s of [-1, 1]) { const q = pts(s), e = V(...q[q.length - 1]), i = bar ? hebel(s) : V(...q[2]), o = group(), kopf = group();
        if (sp.look === 'ende') { const n = V(e.x - .02, e.y + .075, e.z + s * .035); o.add(rod([e.x, e.y, e.z - s * .004], [e.x - .002, e.y, e.z + s * .02], .015, m, .015, 24), rod([e.x - .002, e.y, e.z + s * .012], [n.x, n.y - .03, n.z], .0055, m)); kopf.add(own(plate(shape([[-.045, -.02], [-.02, -.036], [.03, -.032], [.048, 0], [.03, .032], [-.03, .03]], true), .012, m, .004), m)); const g2 = mesh(new THREE.CircleGeometry(1, 36), M.chrome, [0, 0, .0105]); g2.scale.set(.04, .026, 1); kopf.add(g2); kopf.position.copy(n); }
        else { const n = V(i.x + .045, i.y + .165, i.z + s * .1); o.add(tube([[i.x, i.y, i.z], [i.x + .006, i.y + .08, i.z + s * .008], [i.x + .02, i.y + .15, i.z + s * .03], [n.x + .008, n.y, n.z - s * .04]], .0058, m, 40)); kopf.add(own(plate(rrect(.118, .062, .012), .018, m, .004, 5), m)); const f = mesh(new THREE.PlaneGeometry(.106, .05), M.chrome, [0, 0, .0135]); kopf.add(f); kopf.position.copy(n); }
        kopf.rotation.set(0, -Math.PI / 2 + s * .22, 0); o.add(kopf); g.add(o); } }
  }

  seat(p) {
    const o = { ...p.look }, f = this.farbe?.[p.id]; if (f != null) { if (o.stitch) o.stitch = '#' + f.toString(16).padStart(6, '0'); else if (o.top) o.top = f; else o.col = f; }
    const m = o.step ? std(0xffffff, 0, .5, quilt(o.step, o.col, parseInt(o.stitch.slice(1), 16))) : std(o.col, 0, .62, { roughnessMap: grain }), t = o.top ? std(o.top, 0, .6, { roughnessMap: grain }) : m;
    // [x, oben, unten, Breite]
    const S = [[.707, .716, .692, .1], [.698, .748, .674, .165], [.674, .788, .664, .222], [.63, .83, .664, .278], [.572, .855, .668, .32], [.5, .857, .678, .345], [.43, .853, .695, .355], [.36, .855, .737, .345], [.3, .864, .776, .325], [.24, .877, .812, .29], [.19, .883, .842, .25], [.15, .878, .856, .19], [.135, .871, .862, .1]];
    const L = (a, w, mt, n) => loft(a.map(([x, h, u, b]) => [x, (h + u) / 2, b + w, h - u + w, 3.1]), mt, n), g = group(own(o.step ? stepUV(L(S, 0, m, { nx: 70, nt: 64 }), 70, 64) : L(S, 0, m, { nx: 70, nt: 52 }), m));
    g.add(L(S.slice(1).map(([x, h, u, b]) => [x - .004, u + .02, u - .02, b * .86]), 0, M.black, { nx: 40, nt: 24 })); // Sitzwanne
    if (o.top) g.add(own(L(S.slice(4, -1).map(([x, h, u, b]) => [x, h, h - (h - u) * .45, b * .72]), .004, t, { nx: 50, nt: 40 }), t));
    const n = lac(o.stitch ? parseInt(o.stitch.slice(1), 16) : 0x55585b); g.add(tube(reihe(30, i => { const a = Math.PI * (i - .5), q = Math.max(0, Math.cos(a)) ** .65, z = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .65; return [.575 + .055 * (1 - q), .7 + .147 * q, z * (.158 - .012 * (1 - q)) ]; }), .0016, n, 80)); // Naht am Tankstück
    this.put('sitz', g, this.lid);
  }

  // Serie: ein Klarglas über zwei Reflektoren. Zubehör: Maske (schwarz, weiß, Carbon-Look) mit eigenen Leuchten
  licht(look) {
    const O = new THREE.SplineCurve(LICHT_O.map(q => new THREE.Vector2(...q))), U = new THREE.SplineCurve(LICHT_U.map(q => new THREE.Vector2(...q))), H = { 1: front(1), [-1]: front(-1) }, g = group(), maske = look && look !== 'black', B = [.838, .108]; // B: Mitte der Reflektorschale
    const uv = (x, t) => { const q = Math.min(1, Math.abs(x * 2 - 1)), a = O.getPointAt(q), b = U.getPointAt(q); return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]; }, at = d => (x, t) => { const q = uv(x, t); return H[x < .5 ? -1 : 1](...q, d(...q, t), 1); };
    const r = (u, v) => Math.hypot((u - B[0]) * .53, (v - B[1]) * .5) / .0455, schale = (u, v) => (r(u, v) > 1 ? -.009 : -.009 - .032 * (1 - r(u, v) ** 2)), sp = dop(look === 'black' ? std(0x3a3d41, .9, .16) : std(0xdfe3e7, .96, .12)), gl = dop(M.glass.clone()); gl.opacity = .16;
    const rand = d => [...reihe(50, i => at(() => d)(i, 0)), ...reihe(50, i => at(() => d)(1 - i, 1)).slice(1, -1)]; g.add(tube(rand(-.001), .0023, M.black, 240, true), net((x, t) => at(() => -.002 - .009 * t)(x, 0), 80, 2, M.black), net((x, t) => at(() => -.002 - .009 * t)(x, 1), 80, 2, M.black));
    const leuchte = (u, v, R, f) => { for (const s of [-1, 1]) { const h = f(R, s), n = H[s].n(u, v); h.position.set(...H[s](u, v, 0, 1)); h.quaternion.setFromUnitVectors(V(1, 0, 0), n); g.add(h); } };
    if (maske) {
      const mm = dop((look === 'carbon' ? carbon() : look === 'led' ? lac(0xf0f0ea) : lac(0x0e0f10)).clone()), o = net(at((u, v, t) => .001 + .006 * Math.sin(Math.PI * t) ** .6), 120, 40, mm), q = []; for (let i = 0; i <= 40; i++) for (let j = 0; j <= 120; j++) q.push(j / 40, i / 40); o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(q, 2)); g.add(own(o, mm));
      const oval = 1.22, loch = (u, v, R) => { // Öffnung in der Maske: alles innerhalb der Leuchte weglassen
        const a = o.geometry.attributes.position, ix = o.geometry.index.array, neu = [], C = [1, -1].map(s => V(...H[s](u, v, 0, 1))), p = V(0, 0), drin = i => C.some(c => p.fromBufferAttribute(a, i).distanceTo(c) < R * .97 + .003);
        for (let i = 0; i < ix.length; i += 3) if (![0, 1, 2].every(k => drin(ix[i + k]))) neu.push(ix[i], ix[i + 1], ix[i + 2]); o.geometry.setIndex(neu);
      };
      const D = .0065, rund = (R, s) => { // Reflektor mit Riffelglas, leicht oval und schräg
        const h = group(latheZ([[R * .98, -.01], [R * 1.1, D - .003], [R * 1.07, D + .003], [R, D + .002], [R * .99, -.01]], look === 'led' ? M.white : M.black, 56), latheZ([[R, D], [R * .85, -.006], [R * .5, -.014], [.001, -.017]].reverse(), dop(M.chrome.clone()), 56), latheZ([[R * .99, D + .001], [R * .6, D + .005], [.001, D + .007]], M.glass, 48), rod([0, 0, -.016], [0, 0, -.004], R * .24, M.lamp, R * .17, 24), rod([0, 0, -.004], [0, 0, -.002], R * .19, M.steel, R * .15, 24));
        for (let i = -4; i <= 4; i++) { const y = i * R * .2, w = Math.sqrt(R * R * .92 - y * y); h.add(rod([y, -w, D + .003], [y, w, D + .003], .0004, M.glass, .0004, 6)); }
        h.scale.y = look === 'led' ? 1 : oval; h.rotation.y = Math.PI / 2; const w = group(h); const t = group(w); if (look !== 'led') w.rotation.x = s * .75; return t; };
      if (look === 'doppel' || look === 'carbon') { loch(.835, .125, .026); leuchte(.835, .125, .0245, rund); if (look === 'doppel') { loch(.918, .07, .017); leuchte(.918, .07, .0158, rund); } }
      if (look === 'led') { loch(.872, .085, .0225); leuchte(.872, .085, .0225, rund); for (let i = 0; i < 4; i++) for (let j = 0; j < 2 + i % 2; j++) leuchte(.735 + j * .026 + i * .004, .155 + i * .018, .0032, R => group(rod([.002, 0, 0], [.0085, 0, 0], R, M.drl, R, 14))); }
      if (look === 'evo2') { leuchte(.845, .078, .0165, R => group(rod([0, 0, 0], [.012, 0, 0], R * 1.15, M.chrome, R * 1.15, 36), cap(.012, 0, 0, R, 1, M.glass), cap(.008, 0, 0, R * .8, 1, M.lamp)));
        const bl = std(0xdfe8ff, 0, .3, { emissive: 0x7fa6ff, emissiveIntensity: 1.3 }); for (const s of [-1, 1]) for (const [d, w] of [[.0085, .0052], [.0105, .0024]]) { const L = [[.79, .19], [.835, .178], [.878, .152], [.91, .118], [.925, .09]]; g.add(own(varTube(L.map(q => H[s](...q, d - .003, 1)), [[0, .001], [.3, w], [.7, w], [1, .001]], w < .003 ? bl : M.glass, 40, null, 14), w < .003 ? bl : M.glass)); } }
    } else {
      g.add(own(net(at(schale), 120, 40, sp), sp), own(net(at((u, v, t) => .001 + .004 * Math.sin(Math.PI * t)), 96, 24, gl), gl));
      const linie = std(0xffffff, 0, .3, { transparent: true, opacity: .35 }); // Riffelung des Streuglases
      for (const s of [0, 1]) { for (const t of [.22, .42, .62, .8]) g.add(own(tube(reihe(24, i => at(() => .003)(s ? .52 + .4 * i : .48 - .4 * i, t)), .0005, linie, 24), linie)); for (const x of [.1, .18, .26, .34, .42]) g.add(own(tube(reihe(8, i => at(() => .003)(s ? .5 + x : .5 - x, .2 + .7 * i)), .0004, linie, 8), linie)); }
      leuchte(...B, 1, () => group(rod([-.04, 0, 0], [-.024, 0, 0], .0068, M.steel, .0068, 28), cap(-.024, 0, 0, .0066, 1, M.steel), rod([-.042, 0, 0], [-.032, 0, 0], .0095, M.lamp, .0085, 28)));
      if (look === 'black') for (const s of [-1, 1]) g.add(own(net((x, t) => { const q = uv(.5 + s * (.62 + .36 * x) / 2, .06 + .88 * t); return H[s](...q, -.0015, 1); }, 20, 16, dop(M.greyLens ||= std(0x9fa4a8, .1, .3))), M.greyLens)); // graue Seitenfelder der Black Line
    }
    this.put('licht', g);
  }

  // Blinkergläser: orange ab Werk, Lampengläser-Set tönt alle
  glas(P) { return { schwarz: M.smoke, klar: M.clear, vorn: M.clear, carbon: carbon() }[P('xglas').look] || M.orange; }

  rear(P, anbau) {
    const g = group(ruecklicht(P('xheck').look, P('xglas').look)), k = M.black;
    // Kennzeichenträger: dünnes Blatt mit Kopfstück, Maße aus dem Seitenfoto
    if (anbau.includes('xkz')) {
      g.add(plate(shape([[-.122, .788], [-.05, .775], [-.045, .745], [-.088, .71], [-.292, .46], [-.308, .463], [-.302, .486], [-.13, .722]]), .118, k, .006));
      const h = group(box(.004, .134, .109, k, null, null, .001), mesh(new THREE.PlaneGeometry(.105, .13), plateMat('YQ5'), [-.0032, 0, 0], [0, -Math.PI / 2, 0])); h.position.set(-.243, .58, 0); h.rotation.z = -.6; g.add(h);
      for (const s of [-1, 1]) g.add(rod([-.13, .708, s * .062], [-.29, .478, s * .058], .0045, k));
    }
    const bp = P('xblinker'), bl = bp.look; if (bl !== 'none') for (const s of [-1, 1]) { const y = .782, o = bl ? M.smoke : this.glas(P); g.add(rod([-.085, y - .004, s * .05], [-.1, y, s * .15], .0085, k, .007), rod([-.085, y, s * .178], [-.112, y, s * .178], .019, k, .027, 28), cap(-.11, y, s * .178, .027, -1, o)); }
    this.put('heck', g, this.lid);
    const w = group(), alu = P('xtritt').look?.alu;
    if (alu) for (const s of [1, -1]) { const m2 = dop(M.alu.clone()); m2.bumpMap = riffel(); m2.bumpScale = 6; const t = haut(TRITT, s), o = net((x, v) => { const q = t(.17 + .7 * x, .06 + .84 * v); return [q[0], q[1] + .004, q[2]]; }, 40, 12, m2), uv = []; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 40; j++) uv.push(j / 40 * 9, i / 12 * 2.4); o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); w.add(own(o, m2)); }
    // Schürze und Trittbretter gehören zusammen: fahren beim Zylindertausch zur Seite
    w.add(...paar(s => net(haut(SCHUERZE, s), 70, 16, this.plaste)));
    for (const s of [1, -1]) { const t = haut(SCHUERZE, s); w.add(tube(reihe(50, i => t(i, 0)), .0035, this.plaste, 100), tube(reihe(50, i => t(i, 1)), .003, this.plaste, 100), net((x, v) => { const e = t(.12 + x * .88, 1); return [e[0], e[1] + .004, e[2] * (1 - v)]; }, 30, 4, k)); }
    w.add(...paar(s => net(haut(TRITT, s), 60, 20, this.brett))); if (!alu) for (const s of [1, -1]) { const t = haut(TRITT, s); for (let i = 0; i < 7; i++) w.add(tube(reihe(14, x => { const q = t(.36 + .44 * x, .22 + i * .1); return [q[0], q[1] + .001, q[2]]; }), .0016, M.rubber, 20)); }
    if (P('xdekor').look === 'wgp') for (const s of [1, -1]) { const t = haut(SCHUERZE, s), q = script('YAMAHA', 1, 1, '#e8e8e4'), o = net((x, v) => { const u = s > 0 ? .5 + .3 * x : .8 - .3 * x, e = t(u, .32 + .36 * v); return [e[0], e[1], e[2] + s * .0015]; }, 24, 4, q.material), uv = []; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 24; j++) uv.push(j / 24, 1 - i / 4); o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.material.side = THREE.DoubleSide; o.castShadow = false; w.add(own(o, q.material)); }
    this.neon(P, w);
    this.put('unten', w);
  }
  neon(P, w) {
    const c = P('xneon').look; if (c != null) { const n = std(c, 0, .4, { emissive: c, emissiveIntensity: 2.4 }), gm = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, alphaMap: schein() });
      for (const s of [-1, 1]) w.add(own(rod([.55, .297, s * .16], [.88, .262, s * .11], .005, n), n)); const q = own(mesh(new THREE.PlaneGeometry(1.5, .95), gm, [.66, .012, 0], [-Math.PI / 2, 0, 0]), gm); q.castShadow = q.receiveShadow = false; w.add(q); }
  }
}
let _ri, _sn, _lp; const riffel = () => _ri ||= canvasTex(64, 64, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#fff'; c.lineWidth = 7; c.lineCap = 'round'; for (const [x, y, d] of [[16, 16, 1], [48, 48, 1], [48, 16, -1], [16, 48, -1]]) { c.beginPath(); c.moveTo(x - 9, y - 9 * d); c.lineTo(x + 9, y + 9 * d); c.stroke(); } }, { srgb: false, repeat: [1, 1] });
const schein = () => _sn ||= canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#666'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, w, w); }, { srgb: false }), lampe = () => _lp ||= std(0xf3f6f8, 1, .12);
// Lenkerschale: [Lauf von der Mitte nach außen, dann rundherum: Hals hinten, unten, Nase, Front, Oberkante vorn, oben, hinten]
// Offene Lenker nach Produktfoto und Maßangabe (Breite, Höhe): p Biegung einer Hälfte, k Sitz der Querstrebe
export const LENKER = {
  dh: { p: [[0, 0, 0], [0, 0, .036], [-.001, .007, .054], [-.004, .031, .078], [-.007, .045, .098], [-.012, .049, .122], [-.027, .05, .2], [-.047, .05, .305]], k: .1, logo: 'STR8' },
  voca: { p: [[0, 0, 0], [0, 0, .04], [-.001, .007, .06], [-.003, .03, .084], [-.007, .043, .104], [-.014, .0475, .13], [-.036, .0485, .21], [-.064, .0485, .32]], k: .106, logo: 'VOCA' },
};
const SCHALE = [
  [0, .868, .985, .96, .982, 1.045, 1.008, 1.034, 1.04, .985, 1.108, .93, 1.137, .868, 1.115, .846, 1.05], [.45, .872, 1, .95, .998, 1.012, 1.023, 1.004, 1.052, .966, 1.11, .925, 1.132, .87, 1.115, .85, 1.055], [.8, .874, 1.045, .9, 1.045, .94, 1.056, .943, 1.075, .93, 1.104, .912, 1.115, .872, 1.108, .858, 1.075], [1, .872, 1.066, .885, 1.064, .902, 1.07, .906, 1.08, .902, 1.092, .894, 1.098, .872, 1.094, .864, 1.08],
].map(([t, ...r]) => [t, ...[...r, r[0], r[1]].flatMap((x, i, a) => (i % 2 ? [] : [x, a[i + 1], t * .155]))]);

// Lack mit Aufklebern je Verkleidungsteil: F Front, S Seitenteil, H Heck. Punkte in (Lauf, Querrichtung), rechte Fahrzeugseite links im Bild
const zufall = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
function dekor(teil, col, look) {
  const base = '#' + new THREE.Color(col).getHexString(), hell = new THREE.Color(col).getHSL({}).l > .4, ink = '#101113', weiss = '#f4f4f0', kon = hell ? ink : weiss;
  return canvasTex(2048, 1024, (c, W, H) => {
    const kit = typeof look === 'object' && look; c.fillStyle = kit ? '#0c0d0e' : base; c.fillRect(0, 0, W, H);
    for (const links of [0, 1]) {
      const P = ([u, v]) => [links ? W - u * W / 2 : u * W / 2, v * H], weg = p => { c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...P(q))); }, poly = (p, f) => { weg(p); c.closePath(); c.fillStyle = f; c.fill(); }, linie = (p, f, w) => { weg(p); c.strokeStyle = f; c.lineWidth = w; c.stroke(); };
      // Schrift in das Parallelogramm unten links a, unten rechts b, oben links d (von der rechten Seite gesehen)
      const text = (t, a, b, d, f, st = 'italic 700') => { const e = [b[0] + d[0] - a[0], b[1] + d[1] - a[1]]; if (links) [a, b, d] = [b, a, e]; const [A, B, D] = [a, b, d].map(P); c.save(); c.beginPath(); c.rect(links ? W / 2 : 0, 0, W / 2, H); c.clip(); c.font = st + ' 100px "Barlow Condensed", sans-serif'; const w = c.measureText(t).width; c.setTransform((B[0] - A[0]) / w, (B[1] - A[1]) / w, (A[0] - D[0]) / 72, (A[1] - D[1]) / 72, A[0], A[1]); c.fillStyle = f; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(t, 0, 0); c.restore(); };
      const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], an = (p, t) => { const x = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(x)); return mix(p[i], p[i + 1], x - i); };
      // Speedblock: schwarzes Band zwischen zwei Kanten mit weißen Schrägstrichen
      const block = (o, u, n, w) => { o = glatt(o); u = glatt(u); poly([...o, ...[...u].reverse()], ink); const q = (t, k) => mix(an(o, t), an(u, t), k); linie(o.map((_, i) => q(i / 60, .13)), weiss, w); linie(o.map((_, i) => q(i / 60, .87)), weiss, w); for (let i = 1; i < n; i++) linie([q(i / n + .06, .13), q(i / n - .1, .87)], weiss, w); };
      if (kit) { // Stage6 Dekor Kit: Schrägstreifen oder Farbkleckse, dazu Stage6-Schriftzug, 6 und Sterne
        c.save(); c.beginPath(); c.rect(links ? W / 2 : 0, 0, W / 2, H); c.clip();
        const f = kit.fleck || kit.streifen, z = zufall(teil === 'F' ? 5 : teil === 'S' ? 11 : 23), stern = (u, v, r, w) => { const e = teil === 'H' ? .55 : .5; poly(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + .3, q = i % 2 ? r * .42 : r; return [u + Math.cos(a) * q, v + Math.sin(a) * q / e]; }), w); };
        if (kit.streifen) { for (let i = -3; i < 26; i++) { const u = i * .055; poly([[u, 0], [u + .02, 0], [u + .15, 1], [u + .13, 1]], '#3d4043'); }
          if (teil === 'F') { poly([[0, .42], [.3, .34], [.58, .27], [.8, .33], [1, .3], [1, .37], [.8, .42], [.57, .33], [.3, .4], [0, .5]], f); linie([[0, .56], [.3, .46], [.56, .38], [.8, .5]], '#f4f4f0', 9); }
          if (teil === 'S') { poly([[0, .1], [.34, .02], [.36, .12], [0, .26]], f); poly([[.5, 1], [.62, .62], [.7, .62], [.62, 1]], f); }
          if (teil === 'H') { poly([[.96, .5], [.6, .44], [.2, .62], [.05, .66], [.3, .7], [.62, .62], [.96, .66]], f); linie([[.98, .72], [.6, .74], [.3, .78]], f, 8); } }
        else for (const [n, col, g] of [[teil === 'S' ? 7 : 10, '#33363a', .05], [teil === 'S' ? 4 : 6, f, .05]]) for (let i = 0; i < n; i++) { const u = .1 + z() * .8, v = .12 + z() * .72; for (let k = 0; k < 26; k++) { const a = z() * 6.28, d = z() ** 1.6 * g * 1.7, q = g * (.12 + .75 * z() ** 3) * (1 - d / g / 2.4); poly(Array.from({ length: 9 }, (_, j) => { const w = j / 9 * 6.28, e = q * (.6 + .6 * z()); return [u + Math.cos(a) * d * 1.8 + Math.cos(w) * e * 1.5, v + Math.sin(a) * d * 1.3 + Math.sin(w) * e]; }), col); } }
        if (teil === 'S') { text('Stage', [.6, .86], [.63, .36], [.51, .84], '#f4f4f0', 'italic 700'); text('6', [.615, .34], [.63, .1], [.44, .3], '#f4f4f0', '700'); stern(.41, .3, .032, f === '#6f7276' ? '#f4f4f0' : f); stern(.41, .16, .032, '#f4f4f0'); text('S6 R/T', [.78, .8], [.8, .34], [.73, .78], '#f4f4f0', '700'); }
        if (teil === 'H') { text('STAGE6 RACING', [.9, .34], [.6, .32], [.9, .27], '#f4f4f0', 'italic 700'); if (kit.fleck) { stern(.45, .5, .05, '#0c0d0e'); stern(.62, .6, .025, '#f4f4f0'); } }
        if (teil === 'F') { for (let i = 0; i < 4; i++) { const q = P([.16 + i * .055, .2]); c.beginPath(); c.arc(...q, 17, 0, 7); c.fillStyle = '#f4f4f0'; c.fill(); c.beginPath(); c.arc(...q, 12, 0, 7); c.fillStyle = '#0c0d0e'; c.fill(); } text('AEROX', [.62, .775], [.86, .745], [.64, .69], '#f4f4f0'); }
        c.restore();
      }
      if (teil === 'F') {
        if (look === 'wgp') { const o = glatt([[.0, .335], [.1, .272], [.22, .26], [.31, .24], [.42, .243], [.51, .223], [.59, .19]]), u = glatt([[.0, .43], [.12, .372], [.24, .325], [.36, .28], [.45, .255], [.52, .232], [.59, .19]]); poly([...o, ...[...u].reverse()], col === 0xffffff ? '#d9dadb' : weiss); linie(u, ink, 13); linie(o, ink, 4); text('AEROX', [.62, .775], [.86, .745], [.64, .69], kon); text('R', ...(links ? [[.615, .775], [.55, .782], [.595, .69]] : [[.865, .745], [.92, .735], [.885, .66]]), hell ? '#c4140e' : '#f0b400'); }
        poly(MULDE, 'rgba(0,0,0,.3)'); linie(FUGE, 'rgba(0,0,0,.8)', 6); poly(SCHLITZ, '#08090a');
        c.globalCompositeOperation = 'destination-out'; for (const p of [GITTER, LICHT, [[0, 0], ...EINSATZ]]) poly(p, '#000'); c.globalCompositeOperation = 'source-over'; // echte Öffnungen
      }
      if (teil === 'S') {
        if (look === 'wgp') {
          const k = [[.49, -.02], [.475, .5], [.46, 1.02]], m = [[.691, -.02], [.625, .5], [.575, 1.02]], y = [[.76, -.02], [.705, .5], [.655, 1.02]];
          poly([...y, [1.02, 1.02], [1.02, -.02]], weiss); linie(y, ink, 16); block(k, m, 5, 11); text('YAMAHA', [.445, .5], [.445, .06], [.37, .5], kon, '700');
        }
      }
      if (teil === 'H') {
        if (look === 'wgp') { block([[.215, .4], [.36, .36], [.51, .37], [.67, .4], [.83, .36], [1, .26]], [[.215, .42], [.42, .52], [.64, .59], [.8, .62], [.9, .57], [1, .42]], 8, 9); poly([[.775, .175], [.76, .3], [.6, .285], [.575, .205]], '#4b4e52'); text('AEROX', [.755, .275], [.6, .262], [.755, .195], weiss); }
      }
    }
  });
}
