// Vespa 50 Special: selbsttragende Blechkarosserie, Motor als Triebsatz rechts am Hinterrad, einseitige Schwinge vorn rechts.
// Linien aus vier Museumsfotos (Wikimedia Commons, „Vespa 50 Special prima serie“ von rechts, links, vorn und hinten) abgenommen, Maßstab: Radstand 1180 mm. Räder mit 10 Zoll wie ab 1972.
import * as THREE from 'three';
import { PARTS } from './catalog.js';
import { V, mesh, group, rod, tube, varTube, shape, plate, rrect, box, loft, haut, net, latheZ, canvasTex, bake, curve } from './geo.js';
import { BUILD, M, std, ano, lac, own, script, plateMat, grain, esdTopf } from './bike.js';
import { Aerox, XBUILD, serie, carbon, dop, reihe, weich, paar, profil } from './aerox.js';

const VR = [1.18, .207], HR = [0, .207], KW = [.045, .305], Zm = .092; // Achsen, Kurbelwelle, Zylindermitte liegt rechts neben dem Rad
const mix = (a, b, t) => a + (b - a) * t;
const tafel = (l, i = 1) => y => { let k = 1; while (k < l.length - 1 && l[k][0] < y) k++; const [a, b] = [l[k - 1], l[k]], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return a[i] + (b[i] - a[i]) * t; };
const glatt = (l, n = 80) => new THREE.CatmullRomCurve3(l.map(q => V(...q))).getPoints(n).map(q => [q.x, q.y, q.z]);

// ---------- Heck: waagerechte Schnitte, y -> hinterster und vorderster Punkt ----------
const hinten = tafel(glatt([[.278, -.276], [.31, -.264], [.35, -.248], [.39, -.231], [.445, -.202], [.52, -.15], [.565, -.1], [.6, -.056], [.625, -.044], [.645, -.04]]));
const vorn = tafel(glatt([[.278, .6], [.306, .6], [.315, .535], [.33, .487], [.35, .453], [.375, .431], [.4, .418], [.43, .412], [.46, .413], [.5, .423], [.55, .444], [.6, .472], [.63, .493], [.645, .504]]));
const RUECKEN = [[-.268, .285], [-.247, .31], [-.225, .36], [-.197, .42], [-.152, .475], [-.095, .52], [-.045, .55], [.02, .567], [.09, .574], [.16, .572], [.22, .56], [.27, .535], [.31, .49], [.33, .445], [.333, .4], [.322, .35], [.298, .305], [.262, .262]]; // Umriss der Backe
const KLAPPE = [[-.145, .292], [-.125, .345], [-.1, .41], [-.066, .465], [-.03, .5], [.02, .52], [.1, .531], [.175, .526], [.225, .51], [.253, .482], [.256, .45], [.24, .4], [.215, .35], [.19, .296]]; // Motorklappe rechts
const backe = glatt(RUECKEN.map(q => [...q, 0]), 70), innen = (x, y) => { let c = false; const l = [...backe, [.262, .2], [-.268, .2]]; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
// Halbe Breite der Karosserie an der Stelle (x, y): Rücken, darauf die Backe
const breite = (x, y) => {
  const r = .086 + .03 * weich(.3, .58, y), f = .108 + .017 * weich(.62, .45, y) + .066 * weich(.47, .3, y), w = mix(r, f, weich(-.05, .3, x));
  const a = Math.min(1, Math.max(0, (x - hinten(y)) / .062)), b = Math.min(1, Math.max(0, (vorn(y) - x) / .1));
  let z = w * (1 - (1 - a) ** 3) ** (1 / 3) * (1 - (1 - b) ** 2.2) ** (1 / 2.2);
  if (innen(x, y)) { let d = 1; for (let i = 1; i < backe.length; i++) { const [px, py] = backe[i - 1], [qx, qy] = backe[i], ux = qx - px, uy = qy - py, t = Math.min(1, Math.max(0, ((x - px) * ux + (y - py) * uy) / (ux * ux + uy * uy + 1e-9))); d = Math.min(d, Math.hypot(x - px - ux * t, y - py - uy * t)); } z += Math.max(0, .2 - .024 * weich(.36, .28, y) - .012 * weich(.47, .56, y) - z) * (1 - (1 - Math.min(1, d / .105)) ** 2.5) * weich(0, .018, d); }
  return z;
};
const kante = x => tafel([[-.05, .636], [.1, .641], [.3, .65], [.5, .662]])(x); // Oberkante unter der Sitzbank
const gipfel = backe.reduce((m, q, i) => (q[1] > backe[m][1] ? i : m), 0), backeH = tafel(backe.slice(0, gipfel + 1).map(q => [q[1], q[0]])), backeV = tafel(backe.slice(gipfel).reverse().map(q => [q[1], q[0]])), sanft = t => (1 - Math.cos(Math.PI * t)) / 2;
const laengs = (u, y) => { const a = hinten(y), b = vorn(y), l = backeH(y), r = Math.max(l + .02, backeV(y)); return u < .28 ? mix(a, l, 1 - Math.cos(Math.PI / 2 * u / .28)) : u < .74 ? mix(l, r, sanft((u - .28) / .46)) : mix(r, b, Math.sin(Math.PI / 2 * (u - .74) / .26)); }; // Netzlinien folgen dem Umriss der Backe
const heck = s => (u, v) => { const n = mix(.281, .643, v), x = laengs(u, n); return [x, n + (kante(x) - .643) * weich(.75, 1, v) + .014 * weich(-.2, .2, x) * (1 - weich(0, .12, v)), s * (u && u < 1 ? breite(x, n) : 0)]; };
const lage = (x, y, s, d = 0) => [x, y, s * (breite(x, y) + d)]; // Punkt auf dem Blech

// ---------- Beinschild: Kante (Zierrand) und Mitte, von oben nach unten ----------
const RAND = [[.908, .886, .095], [.909, .882, .128], [.912, .868, .162], [.918, .843, .186], [.927, .806, .199], [.944, .75, .205], [.966, .69, .207], [.98, .635, .207], [.985, .58, .206], [.979, .525, .204], [.965, .47, .202], [.948, .42, .2], [.928, .365, .198], [.903, .315, .196], [.87, .27, .195], [.83, .244, .195], [.77, .229, .196]];
const MITTE = [[.912, .888, 0], [.916, .882, 0], [.924, .866, 0], [.936, .84, 0], [.953, .804, 0], [.978, .75, 0], [1.003, .688, 0], [1.018, .632, 0], [1.022, .578, 0], [1.017, .522, 0], [1.003, .468, 0], [.985, .418, 0], [.962, .364, 0], [.934, .31, 0], [.897, .264, 0], [.846, .238, 0], [.77, .228, 0]];
const kRand = new THREE.CatmullRomCurve3(RAND.map(q => V(...q))), kMitte = new THREE.CatmullRomCurve3(MITTE.map(q => V(...q)));
const schild = (s, d = 0) => (u, v) => { const e = kRand.getPoint(v), m = kMitte.getPoint(v), q = u ** 2.3; return [mix(m.x, e.x, q) + d, mix(m.y, e.y, q), s * u * e.z]; };
const auf = (z, y, d = 0) => { let a = 0, b = .85, u = 0, p; const h = schild(1); for (let i = 0; i < 22; i++) { const v = (a + b) / 2; u = Math.min(1, Math.abs(z) / kRand.getPoint(v).z); p = h(u, v); if (p[1] > y) a = v; else b = v; } return [p[0] + d, p[1], z]; }; // Punkt vorn auf dem Schild

// Trittbrett: Mitte, Fläche, Rundung, Seite, Unterkante; Lauf von hinten nach vorn
const BODEN = [[0, .205, .262], [.08, .25, .24], [.25, .4, .229], [.5, .6, .226], [.75, .75, .229], [.88, .83, .246], [1, .895, .3]].map(([t, x, u]) => { const o = .311 + .012 * weich(.7, .9, x) ; return [t, x, o, 0, x, o - .001, .1, x, o - .005, .165, x + .002, mix(o, u, .3), .189, x + .003, mix(o, u, .65), .196, x + .003, u, .195]; });
// Mittelholm hinter dem Schild: innere Silhouette und die Fläche dahinter
const HOLM = [[.858, .838], [.872, .805], [.895, .75], [.918, .7], [.934, .65], [.94, .6], [.935, .55], [.921, .5], [.9, .45], [.872, .4], [.838, .36], [.8, .332], [.74, .315], [.66, .311]], GRUND = [[.915, .872], [.935, .83], [.975, .75], [1.0, .69], [1.012, .64], [1.016, .58], [1.01, .52], [.995, .465], [.972, .41], [.94, .36], [.9, .322], [.85, .312], [.76, .308], [.66, .306]];
const NASE = [ // Kotflügel: Grat, Schulter, Flanke, Kante; Lauf von der Spitze nach hinten
  [0, 1.373, .409, 0, 1.372, .409, .03, 1.366, .408, .058, 1.35, .406, .076, 1.336, .405, .083], [.14, 1.352, .452, 0, 1.349, .45, .036, 1.338, .443, .068, 1.322, .425, .086, 1.31, .404, .092],
  [.3, 1.298, .505, 0, 1.294, .502, .042, 1.284, .489, .076, 1.268, .455, .094, 1.256, .402, .098], [.47, 1.212, .537, 0, 1.208, .533, .045, 1.198, .515, .08, 1.186, .465, .097, 1.176, .386, .1],
  [.63, 1.11, .533, 0, 1.108, .528, .045, 1.103, .506, .08, 1.094, .45, .097, 1.082, .336, .1], [.78, 1.025, .488, 0, 1.024, .482, .045, 1.023, .458, .079, 1.02, .4, .096, 1.01, .292, .1],
  [.9, .962, .41, 0, .962, .404, .045, .964, .384, .078, .966, .345, .094, .955, .268, .099], [1, .912, .3, 0, .912, .297, .045, .915, .29, .076, .918, .281, .09, .92, .268, .095],
];
// Lenkerkopf: Ringe quer zum Fahrzeug [halbe Breite, x, y, …] von hinten unten über oben nach vorn
const KOPF = [
  [0, .817, .94, .806, .967, .826, .989, .872, 1.01, .922, 1.016, .934, .972, .916, .928, .862, .921], [.045, .817, .94, .806, .967, .826, .988, .872, 1.008, .92, 1.012, .932, .972, .914, .93, .862, .922], [.07, .818, .946, .807, .967, .826, .985, .865, 1.0, .9, 1.0, .91, .971, .89, .94, .855, .935],
  [.1, .813, .95, .804, .967, .82, .984, .848, .992, .87, .988, .877, .97, .866, .951, .84, .945], [.187, .797, .948, .788, .965, .798, .981, .816, .987, .834, .982, .84, .966, .832, .95, .813, .944],
].map(([w, ...r], i, a) => [w / .187, ...[...r, r[0], r[1]].flatMap((x, j, q) => (j % 2 ? [] : [x, q[j + 1], w]))]);

// ---------- Motorteile ----------
const LG = -.96, zyl = (g, h) => { const l = .056 + h; g.position.set(KW[0] - Math.sin(LG) * l, KW[1] + Math.cos(LG) * l, Zm); g.rotation.z = LG; return g; }; // Zylinder zeigt 35 Grad ansteigend nach vorn
const klein = g => { g.scale.set(.72, .87, .72); return g; };
const KRUEMMER = [[.15, .318, Zm], [.166, .295, Zm], [.19, .255, .086]];
// Endtopf liegt links, der Schriftzug soll von dort lesbar sein: außen herum gedreht bauen
const links = (a, b, look) => { const g = group(esdTopf([-a[0], a[1], -a[2]], [-b[0], b[1], -b[2]], look)); g.rotation.y = Math.PI; return g; };
export const VBUILD = {
  ...XBUILD, zylinder: p => klein(BUILD.zylinder(p)), kopf: p => klein(BUILD.kopf(p)), kupplung: p => { const g = BUILD.kupplung(p); g.scale.setScalar(.9); return g; },
  filter(p) { // Blechkasten mit Deckelschraube
    const m = std(p.look.col, .4, .45), w = p.look.big ? 1.2 : 1, g = group(own(box(.085 * w, .05 * w, .07 * w, m, [-.02, .01, 0], null, .012), m), own(box(.09 * w, .006, .075 * w, m, [-.02, .01 + .02 * w, 0], null, .003), m), rod([.02, .004, 0], [.045, 0, 0], .018, M.rubber, .019, 24), rod([-.02, .03 * w, 0], [-.02, .03 * w + .012, 0], .006, M.steel, .006, 6));
    for (let i = 0; i < 5; i++) g.add(box(.03, .003, .001, M.black, [-.035, -.002 + i * .006, .0352 * w], null, .0004)); return g;
  },
  auspuff(p, esd) {
    const { type, mat, belly = .05, seg } = p.look, g = group(box(.052, .008, .046, M.steel, [.147, .323, Zm], [0, 0, .62], .003));
    if (type === 'serie') { // flacher Topf quer unter dem Boden, Endrohr links nach hinten
      const k = M.blackHot; g.add(tube([...KRUEMMER, [.215, .222, .07]], .0125, k, 40), own(loft([[-.105, 0, .1, .045, 3], [-.095, .002, .134, .066, 3], [-.03, .006, .15, .078, 3], [.05, .006, .15, .078, 3], [.075, .003, .134, .064, 3], [.085, 0, .1, .045, 3]], k, { nx: 24, nt: 44 }), k));
      g.children[2].rotation.y = -Math.PI / 2; g.children[2].position.set(.27, .186, 0);
      g.add(tube([[.235, .176, -.1], [.2, .166, -.122], [.14, .146, -.132], [.07, .122, -.135]], .0105, k, 24), tube([[.2, .214, -.1], [.27, .222, -.104], [.338, .204, -.1]], .003, k, 20), box(.05, .02, .006, M.black, [.31, .22, .04])); return g;
    }
    const weiss = std(0xf0f0ea, .1, .4), m = { raw: M.heatRaw, steel: M.heat, black: M.blackHot, weiss }[mat], heiss = [[0, 0xc79a4a], [.06, 0x9a6fae], [.12, 0x5f7fc0], [.2, 0xb9a77a], [.32, 0xd9d9d6]], far = t => { const i = Math.max(0, heiss.findLastIndex(q => t >= q[0])), a = heiss[i], b = heiss[i + 1], c = new THREE.Color(a[1]); return (b ? c.lerp(new THREE.Color(b[1]), (t - a[0]) / (b[0] - a[0])) : c).multiplyScalar(mat === 'raw' ? .62 : 1); }, bunt = mat === 'raw' || mat === 'steel';
    const pfad = [...KRUEMMER, [.236, .206, .062], [.276, .178, .012], [.272, .168, -.055], [.225, .168, -.112], [.15, .172, -.14], [.06, .178, -.15], [-.03, .19, -.153], [-.09, .2, -.153]];
    const R = [[0, .0135], [.2, .0155], [.36, .023], [.56, belly * .88], [.64, belly], [.75, belly], [.92, .014], [1, .012]], rad = t => { const i = Math.max(1, R.findIndex(q => q[0] >= t)), [a, b] = [R[i - 1], R[i]]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); }, c = curve(pfad);
    const b = varTube(pfad, R, m, 170, bunt ? far : null, 30); g.add(mat === 'weiss' ? own(b, m) : b);
    for (const t of [.2, .36, .56, .64, .75, .92, ...(seg ? [.28, .46, .82, .87] : [])]) { const q = mesh(new THREE.TorusGeometry(rad(t), .0013, 6, 40), bunt ? M.raw : M.black); q.position.copy(c.getPointAt(t)); q.quaternion.setFromUnitVectors(V(0, 0, 1), c.getTangentAt(t)); g.add(q); }
    const topf = esd || p.look.esd; // ohne Endtopf bleibt es wie in echt beim schlichten Endrohr
    g.add(topf ? links([-.075, .197, -.153], [-.3, .232, -.158], topf) : tube([[-.07, .197, -.153], [-.13, .2, -.155], [-.21, .19, -.156]], .012, mat === 'weiss' ? M.black : m, 24), box(.012, .07, .02, M.steel, [-.03, .235, -.12], [.5, 0, 0], .002)); return g;
  },
};
const setz = (x, y, z, r = 0) => g => { g.position.set(x, y, z); g.rotation.z = r; return g; }, B = ['haube'];
const VMOUNT = {
  zylinder: { put: g => zyl(g, 0), out: [.16, .1, .25], bolts: [[.12, .41, .14], [.17, .345, .14], [.13, .36, .15]], at: [.15, .385, .14], cam: [.25, .12, .95], ghost: B },
  kopf: { put: g => zyl(g, .072), out: [.2, .14, .16], bolts: [[.17, .44, .13], [.225, .375, .13], [.21, .42, .14]], at: [.2, .41, .13], cam: [.5, .15, .85], ghost: B },
  stutzen: { put: setz(.028, .392, .085, .1), out: [-.05, .16, .22], bolts: [[.008, .405, .115], [.05, .405, .115]], at: [.03, .41, .12], cam: [-.1, .35, .9], ghost: B },
  vergaser: { put: setz(.018, .458, .085, .1), out: [-.06, .14, .28], bolts: [[.04, .44, .11], [-.01, .44, .11]], at: [.018, .46, .13], cam: [-.15, .3, .9], ghost: B },
  filter: { put: setz(-.045, .463, .085, 0), out: [-.16, .12, .2], bolts: [[-.065, .5, .09]], at: [-.07, .485, .12], cam: [-.35, .4, .85] },
  auspuff: { put: g => g, out: [.04, -.08, -.35], bolts: [[.15, .32, .12], [.3, .21, -.11]], at: [.24, .19, -.14], cam: [.15, .06, -1.35] },
  zuendung: { put: g => { g.scale.x *= 1.42; g.scale.y *= 1.42; return setz(...KW, .128)(g); }, out: [0, 0, .3], bolts: [[.0, .345, .175], [.09, .265, .175]], at: [...KW, .19], cam: [.1, .08, .95], ghost: ['deckelR'] },
  kupplung: { put: setz(.15, .262, -.04), out: [0, 0, -.3], bolts: [[.12, .3, -.085], [.18, .23, -.085]], at: [.15, .262, -.09], cam: [.25, .1, -.95], ghost: ['deckelL'] },
  getriebe: { put: g => { g.scale.setScalar(1.1); return setz(.09, .245, .03)(g); }, out: [.02, 0, .34], bolts: [[.12, .31, .06], [.06, .21, .06]], at: [.1, .262, .06], cam: [.2, .05, .95], ghost: ['deckelR', 'zuendung'] },
};

// ---------- Rad: geteilte Stahlfelge mit fünf Armen, Trommel mit Rippen ----------
export function vrad(rim, tyre, vorn) {
  const g = new THREE.Group(), w = tyre.w || .041, R = .207, m = rim.chrom ? M.chrome : std(rim.col, .55, .34), A = o => (rim.chrom ? o : own(o, m)), prof = [];
  for (let i = 0; i <= 24; i++) { const a = Math.PI * (i / 24 - .5), k = Math.cos(a), s = Math.sin(a); prof.push([.13 + (R - .13) * Math.max(0, k) ** .5, Math.sign(s) * Math.abs(s) ** .8 * w]); }
  const tm = std(0x1a1b1c, 0, .88, { bumpScale: 5, bumpMap: profil(tyre.tread) }); g.add(own(latheZ(prof, tm, 96), tm));
  const f = w * .86; dop(m); g.add(A(latheZ([[.131, -f], [.138, -f + .003], [.136, -f + .007], [.127, -f + .008], [.122, -f + .02], [.112, -.012], [.1, -.008], [.1, .004], [.112, .0], [.122, f - .02], [.127, f - .008], [.136, f - .007], [.138, f - .003], [.131, f], [.12, f - .012], [.112, .006], [.112, -.008], [.12, -f + .012], [.131, -f]], m, 90)));
  const sp = group(), arm = shape([[.066, -.021], [.1, -.017], [.116, -.02], [.116, .02], [.1, .017], [.066, .021]]);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + .3, q = A(plate(arm, .007, m, .003, 3)); q.rotation.z = a; q.position.z = -.004; sp.add(q); for (const s of [-1, 1]) sp.add(rod([Math.cos(a) * .106, Math.sin(a) * .106, 0], [Math.cos(a) * .106, Math.sin(a) * .106, s * .014], .0058, M.steel, .0058, 6)); }
  for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * 6.2832 + .3; for (const s of [-1, 1]) sp.add(rod([Math.cos(a) * .116, Math.sin(a) * .116, s * .006], [Math.cos(a) * .116, Math.sin(a) * .116, s * .016], .005, M.steel, .005, 6)); }
  // Bremstrommel: links Stirn mit zwölf Rippen und schwarzer Kappe, rechts offen zur Schwinge
  g.add(latheZ([[.001, -.046], [.022, -.046], [.03, -.041], [.064, -.036], [.071, -.03], [.0735, -.02], [.0735, .024], [.066, .03], [.001, .03]], M.silver, 60)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; g.add(box(.036, .0036, .009, M.silver, [Math.cos(a) * .047, Math.sin(a) * .047, -.0385], [0, 0, a], .0012)); }
  g.add(rod([0, 0, -.045], [0, 0, -.05], .0125, M.black, .011, 24), rod([0, 0, -.05], [0, 0, -.052], .006, M.steel, .006, 6)); if (vorn) g.add(rod([0, 0, .03], [0, 0, .036], .062, M.aluDark, .05, 40));
  const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(rim.col).multiplyScalar(.6), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), blur = own(mesh(new THREE.RingGeometry(.074, .112, 48), bm), bm); blur.castShadow = blur.visible = false;
  g.add(sp, blur); g.userData = { blur, spokes: sp }; return g;
}

const bild = (at, t, extra) => { const m = std(0xffffff, .5, .35, { map: t, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, ...extra }), o = net(at, 24, 8, m), uv = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 24; j++) uv.push(j / 24, 1 - i / 8); o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.castShadow = false; return own(o, m); };

export class Vespa extends Aerox {
  mountOf(p) { return VMOUNT[p.slot]; }
  gauge(kmh) { if (this.needles[0]) this.needles[0].rotation.y = 2.3 - Math.min(kmh, 84) / 80 * 4.6; }
  setPart(slot, id) { return this.put(slot, VMOUNT[slot].put(bake(VBUILD[slot](PARTS[id], this.topf)), PARTS[id]), this.trieb); }
  shake(amp, t) { super.shake(amp, t); const h = this.hoch || 0; this.body.position.y += h * .5; this.body.rotation.z = -Math.atan(h / VR[0]); }

  fixed() {
    const b = this.body, k = M.black, L = this.lid = group(), T = this.trieb = group(), p = dop(this.paintPlain), add = (...x) => b.add(...x);
    // Beinschild, Rückseite und Mittelholm
    add(...paar(s => net(schild(s), 34, 76, p)), ...paar(s => net(schild(s, -.006), 34, 76, p)));
    const hx = tafel(HOLM.map((q, i) => [i / (HOLM.length - 1), ...q])), hy = tafel(HOLM.map((q, i) => [i / (HOLM.length - 1), ...q]), 2), gx = tafel(GRUND.map((q, i) => [i / (GRUND.length - 1), ...q])), gy = tafel(GRUND.map((q, i) => [i / (GRUND.length - 1), ...q]), 2);
    add(net((x, v) => { const q = Math.abs(x * 2 - 1), f = (1 - q ** 2.4) ** .8 * (1 - weich(.86, 1, v)), w = .032 + .05 * weich(.3, 1, v); return [mix(gx(v), hx(v), f), mix(gy(v), hy(v), f), (x * 2 - 1) * w]; }, 40, 90, p));
    // Trittbrett
    this.boden = group(...paar(s => net(haut(BODEN, s), 70, 40, p)), net((x, v) => { const q = haut(BODEN, x < .5 ? -1 : 1)(v, 1); return [q[0], q[1] + .004, q[2] * Math.abs(x * 2 - 1)]; }, 10, 20, k)); add(this.boden);
    // Lenkrohr und Hals
    add(rod([1.02, .6, 0], [.89, .845, 0], .024, k), rod([.893, .84, 0], [.882, .862, 0], .034, p, .034, 40));

    // Heck: Rücken mit Backen, hebt beim Schrauben ab
    L.add(...paar(s => net(heck(s), 130, 84, p)), ...paar(s => tube(reihe(60, i => { const q = heck(s)(i * .7, 0); return [q[0], q[1], q[2]]; }), .003, p, 110)));
    // Motorklappe rechts: Fuge, Riegel, fünf Luftschlitze
    const fuge = lac(0x15150f), F = glatt(KLAPPE.map(q => [...q, 0]), 90).map(q => lage(q[0], q[1], 1, .0004)); L.add(tube(F, .0014, fuge, 160));
    L.add(rod(lage(.075, .505, 1, .003), lage(.105, .507, 1, .003), .0055, M.chrome, .0055, 16));
    for (let i = 0; i < 5; i++) { const y = .402 - i * .0193, a = -.004 - i * .0092, e = .172 - i * .0095, n = 24; L.add(net((x, v) => lage(mix(a, e, x), y - .0045 + .009 * v, 1, .0007), n, 2, dop(fuge)), tube(reihe(n, x => lage(mix(a - .003, e + .003, x), y - .0066, 1, .0035)), .0032, p, 30)); }
    L.add(net((x, v) => { const q = heck(x < .5 ? -1 : 1)(mix(.02, .98, v), 1), t = Math.abs(x * 2 - 1); return [q[0], q[1] - .004, q[2] * t]; }, 10, 40, k)); for (const y of [.47, .43]) L.add(rod([.405, y, y > .45 ? .03 : -.03], [.432, y + .002, y > .45 ? .03 : -.03], .007, k, .006, 16)); add(L); // Benzinhahn und Choke

    // Triebsatz: Gehäuse, Radnabe, Schwinge zum Rahmen
    const a = M.alu; T.add(plate(shape([[.02, .37], [-.03, .33], [-.075, .25], [-.07, .18], [-.02, .15], [.05, .16], [.12, .18], [.2, .2], [.215, .26], [.17, .33], [.1, .375]], true), .05, a, .012, 4)); T.children[0].position.z = .092;
    T.add(rod([0, HR[1], .035], [0, HR[1], .1], .05, a, .056, 40), rod([.045, .305, .05], [.045, .305, .125], .062, a, .062, 40), rod([.14, .24, .06], [.31, .262, .02], .024, a, .02), rod([.31, .262, -.09], [.31, .262, .09], .015, a, .015, 24), plate(shape([[.31, .23], [.31, .3], [.2, .335], [.1, .33], [.09, .22], [.18, .2]], true), .05, a, .01, 4)); T.children.at(-1).position.z = -.012;
    for (const [x, y] of [[-.055, .2], [-.05, .3], [.11, .175], [.19, .23], [.0, .16]]) T.add(rod([x, y, .125], [x, y, .131], .0055, M.steel, .0055, 6));
    { const q = group(rod([.15, .262, -.035], [.15, .262, -.075], .066, a, .06, 48), rod([.15, .262, -.075], [.15, .262, -.081], .03, M.aluDark, .028, 32)); for (let i = 0; i < 6; i++) { const w = i * 1.047; q.add(rod([.15 + Math.cos(w) * .056, .262 + Math.sin(w) * .056, -.072], [.15 + Math.cos(w) * .056, .262 + Math.sin(w) * .056, -.08], .0045, M.steel, .0045, 6)); } this.put('deckelL', q, T); }
    { // Lüfterhaube über dem Zylinder
      const m = M.plastic, q = plate(shape([[-.05, .05], [.06, .054], [.1, .04], [.104, -.04], [.07, -.062], [-.05, -.06]], true), .1, m, .014, 5); q.position.set(.158, .385, Zm); q.rotation.z = .61; this.put('haube', group(q, rod([.2, .42, .14], [.212, .44, .165], .011, k, .009, 20), tube([[.21, .437, .163], [.19, .46, .16], [.12, .455, .14], [.06, .42, .12]], .0032, k, 30)), T); }
    add(T);
    this.kick = group(rod([0, 0, .0], [0, 0, .04], .012, M.steel, .012, 20), tube([[0, 0, .034], [.03, -.004, .04], [.08, -.004, .046], [.112, .014, .048], [.13, .05, .05]], .0092, M.chrome, 40), rod([.126, .046, .04], [.134, .058, .076], .0115, M.chrome, .0115, 16)); this.kick.position.set(.13, .205, .125); T.add(this.kick);
    // Bremspedal
    add(tube([[.822, .235, .1], [.818, .262, .1], [.8, .288, .1], [.775, .3, .1]], .0065, M.silver, 20), box(.034, .03, .04, M.rubber, [.768, .305, .1], [0, 0, -.5], .008));
    this.legs = group(); b.add(this.legs);
    bake(b, [L, T, this.legs, this.boden]); bake(L); bake(T, [this.kick, this.slots.deckelL, this.slots.haube]); bake(this.kick);
  }

  style(o, anbau) {
    const key = JSON.stringify([o, anbau, this.farbe]); if (key === this.styleKey) return; this.styleKey = key;
    const P = k => PARTS[anbau.find(id => PARTS[id]?.slot === k)] || PARTS[o[k]] || serie(k, 'vespa'), l = P('lack'), pl = this.paintPlain;
    pl.metalness = l.metal ? .5 : 0; pl.roughness = l.matt ? .62 : .3; pl.clearcoat = l.matt ? 0 : 1; pl.color.set(l.col);
    this.topfAn(P('xesd').look ? P('xesd') : null);
    const reif = P('xreifen').look, fp = P('xfelgen'), c = this.farbe?.[fp.id], rim = c == null ? fp.look : { col: c };
    this.put('vr', vrad(rim, reif, true), this.root).position.set(...VR, 0); this.put('hr', vrad(rim, reif), this.root).position.set(...HR, 0);
    this.chassis(P); this.bars(P, anbau); this.seat(P('xsitz')); this.rear(P, anbau);
  }

  // Schwinge vorn, Kotflügel, Stoßdämpfer hinten, Lüfterdeckel, Ständer
  chassis(P) {
    const g = group(), k = M.black, S = M.silver, [ax, ay] = VR;
    // Gabelrohr rechts, Dämpfer davor, Schwinge als geschlossene Kappe
    g.add(rod([1.075, .46, 0], [1.13, .39, .035], .02, S), tube([[1.12, .43, .045], [1.185, .4, .078], [1.215, .335, .086], [1.24, .262, .088]], .0125, S, 40), rod([1.236, .268, .06], [1.236, .268, .1], .02, S, .02, 28));
    g.add(rod([1.118, .4, .07], [1.172, .305, .084], .0235, S, .0235, 30), rod([1.172, .305, .084], [1.183, .285, .087], .02, k, .018, 24), rod([1.18, .292, .087], [1.198, .245, .09], .0145, std(0xb8a572, .5, .45), .011, 24), rod([1.198, .25, .07], [1.198, .25, .104], .008, M.steel, .008, 6));
    { const q = plate(shape([[1.217, .262], [1.226, .28], [1.244, .282], [1.256, .268], [1.255, .235], [1.24, .206], [1.226, .2], [1.216, .212]], true), .014, std(0x9c948a, .8, .3), .006, 5); q.position.z = .108; g.add(q); }
    g.add(plate(shape([[1.23, .235], [1.236, .205], [1.19, .183], [1.16, .19], [1.158, .222], [1.185, .238]], true), .024, M.aluDark, .008, 4)); g.children.at(-1).position.z = .078; g.add(rod([ax, ay, .03], [ax, ay, .1], .014, M.steel, .014, 6));
    g.add(tube([[1.24, .4, .06], [1.29, .385, .062], [1.302, .35, .06], [1.28, .32, .055], [1.23, .3, .05]], .0032, M.plastic, 30)); // Tachowelle
    // Kotflügel mit Zierleiste und Schraube
    const f = P('xfender'), fl = f.look, fc = this.farbe?.[f.id] ?? fl.col, m = dop((fc == null ? this.paintPlain : lac(fc)).clone()), o = group(...paar(s => net(haut(NASE, s), 60, 40, m)), ...paar(s => tube(reihe(60, i => haut(NASE, s)(i, 1)), .003, m, 90)));
    g.add(own(o, m)); for (const s of [1, -1]) { const q = haut(NASE, s)(.52, .62); g.add(rod(q, [q[0], q[1], q[2] + s * .004], .008, M.chrome, .006, 20)); }
    if (fl.zier) { const h = haut(NASE, 1); g.add(net((x, v) => { const t = mix(.3, .635, v), c = h(t, 0), w = mix(.0175, .011, v), z = x * 2 - 1; return [c[0] + .004 * (1 - v), c[1] + .009 * (1 - z ** 4), z * w]; }, 12, 40, dop(M.chrome.clone())), box(.006, .012, .034, M.chrome, [1.301, .508, 0], [0, 0, -.5], .002)); }
    this.put('fahrwerk', g);
    // hinten
    const d = P('xdaempfer'), dl = d.look || {}, h = this.hoch = (dl.mm || 0) / 1000, q = group(); this.federbein(q, dl, this.tint(d.id, dl.col ? lac(dl.col) : k), [-.085, .22, .06], [-.055, .5, .055]); this.put('daempfer', q); this.shake(0, 0);
    // Lüfterdeckel: Scheibe mit Schlitzen, oben zum Zylinder hin offen
    const lu = P('xluft').look, lm = lu === 'schwarz' ? k : lu === 'chrom' ? M.chrome : M.silver, D = group(latheZ([[.05, .182], [.088, .18], [.106, .172], [.115, .158], [.118, .13], [.114, .13], [.11, .155]].reverse(), dop(lm.clone()), 64), rod([0, 0, .178], [0, 0, .183], .06, lm, .056, 56), box(.11, .13, .045, lm, [.075, .055, .148], [0, 0, .61], .02)), dunkel = M.blackHot;
    for (const [y, a, e] of [[-.014, .034, .076], [-.031, .028, .071], [-.048, .02, .062], [-.064, .008, .05], [-.08, .002, .03]]) for (const s of [-1, 1]) if (a >= 0) D.add(box(e - a, .0075, .003, dunkel, [s * (a + e) / 2, y - .004 * (e - a) / .04, .1826 - Math.max(0, -y - .05) * .1], [0, 0, s * .05], .001));
    for (const i of [0, 1, 2, 3]) D.add(box(.012, .036, .003, dunkel, [Math.cos(i * 1.047) * .038, Math.sin(i * 1.047) * .038 + .0, .1835], [0, 0, i * 1.047 + 1.57], .001)); D.add(rod([0, 0, .182], [0, 0, .186], .012, M.steel, .012, 6)); D.position.set(...KW, 0); this.put('deckelR', D, this.trieb);
    // Hauptständer mit Gummifüßen
    const st = P('vstand').look, sm = st === 'schwarz' ? k : st === 'chrom' ? M.chrome : S, L = group(rod([.635, .205, -.105], [.635, .205, .105], .0105, sm, .0105, 20)); for (const s of [-1, 1]) L.add(tube([[.635, .205, s * .1], [.645, .175, s * .115], [.672, .1, s * .135], [.692, .045, s * .147]], .0105, sm, 30, .4), rod([.684, .064, s * .143], [.703, .012, s * .155], .0155, M.rubber, .019, 24)); this.put('ständer', L, this.legs);
    const le = P('vleist').look.n, t = group(), bo = haut(BODEN, 1), leiste = (pts, r) => { t.add(tube(pts, r, M.chrome, 60), tube(pts.map(([x, y, z]) => [x, y + r * .8, z]), r * .45, k, 60)); }; // Alu mit schwarzer Gummieinlage
    if (le) for (const s of [1, -1]) {
      for (let i = 0; i < le; i++) { const z = .118 + i * .028; leiste(reihe(24, x => { const X = mix(.575, .8 - i * .012, x); return [X, .315 + .022 * weich(.7, .82, X) - .04 * Math.max(0, z - .12), s * z]; }), .0055); }
      for (const [y, z, e] of [[.238, .2, .37], [.226, .198, .42]]) t.add(tube(reihe(40, x => { const X = mix(e, .845, x); return [X, y + .024 * weich(.72, .85, X), s * z]; }), .0048, M.silver, 70));
    }
    for (const s of [1, -1]) t.add(tube(reihe(90, i => { const q = kRand.getPoint(i * .955); return [q.x, q.y, s * q.z]; }), .0052, M.silver, 150)); t.add(tube(reihe(20, x => { const z = (x * 2 - 1) * .096; return [.908, .8865 + .001 * (1 - (z / .096) ** 2), z]; }), .0052, M.silver, 24)); // Zierrand am Schild
    this.put('leisten', t);
  }

  bars(P, anbau) {
    const g = group(), p = this.paintPlain, k = M.black, gp = P('xgriffe'), gm = this.tint(gp.id, M.rubber), hp = P('vhebel'), hl = hp.look, hm = hl?.chrom || !hl ? M.chrome : this.tint(hp.id, ano(hl.col), ano), ta = P('vtacho').look;
    for (const s of [1, -1]) { // Lenkerkopf aus zwei Hälften, Griffe, Hebel
      const h = haut(KOPF, s); g.add(net((x, v) => h(x, v), 60, 56, p), net((x, v) => { const q = h(1, v), m = [.814, .966]; return [mix(m[0], q[0], x), mix(m[1], q[1], x), q[2]]; }, 4, 40, p));
      const q = t => [mix(.814, .804, t), .966, s * mix(.184, .302, t)], w = curve([q(0), q(.5), q(1)]); (this.griff ??= {})[s] = w.getPointAt(.5);
      g.add(rod(q(0), q(.09), .0225, gm, .0215, 28), rod(q(.05), q(1), .0172, gm, .0178, 28), rod(q(.95), q(1.015), .0188, gm, .016, 28)); for (let i = 0; i < (gp.look?.glatt ? 5 : 18); i++) { const a = i / (gp.look?.glatt ? 5 : 18), y = Math.cos(a * 6.283) * .0178, x = Math.sin(a * 6.283) * .0178, A = q(.12), E = q(.92); g.add(rod([A[0] + x, A[1] + y, A[2]], [E[0] + x, E[1] + y, E[2]], .0016, gm, .0016, 6)); }
      g.add(varTube([[.838, .963, s * .15], [.866, .962, s * .178], [.874, .964, s * .22], [.868, .966, s * .27], [.86, .966, s * .322]], [[0, .0062], [.4, .0068], [.8, .005], [1, .0042]], hm, 40, null, 14), mesh(new THREE.SphereGeometry(.0068, 16, 12), hm, [.86, .966, s * .324]), box(.03, .014, .024, k, [.846, .957, s * .148], null, .004));
    }
    g.add(box(.014, .03, .046, k, [.797, .964, .138], [0, -.1, .15], .004), box(.004, .01, .012, M.silver, [.789, .966, .13], [0, -.1, .15], .001), box(.004, .007, .01, M.red, [.789, .967, .15], [0, -.1, .15], .001)); // Lichtschalter
    g.add(rod([.892, .846, 0], [.858, .925, 0], .0335, p, .0365, 48), rod([.8925, .8445, 0], [.89, .8475, 0], .0345, k, .0345, 48), rod([.843, .888, 0], [.8325, .8835, 0], .0085, k, .0085, 24)); // Hals mit Lenkschloss
    // Lampengehäuse, Rahmen und Glas
    const W = (x, dz) => rrect(.142 + dz, .094 + dz, .024); g.add(loft([[.858, .974, .1, .05, 4], [.9, .973, .13, .08, 5], [.936, .973, .142, .094, 6]], p, { nx: 30, nt: 64 }));
    const loch = f => { f.holes.push(new THREE.Path(rrect(.13, .082, .02).getPoints(20))); return f; }, lampe = group(own(plate(loch(W(0, .004)), .04, p, .001), p)), ring = W(0, .008); lampe.children[0].position.z = -.018; const r = plate(loch(ring), .013, M.chrome, .004, 4); lampe.add(r);
    const re = dop(std(0xe3e7ea, .96, .14)), gl = dop(M.glass.clone()); gl.opacity = .22; lampe.add(own(net((x, v) => { const a = x * 2 - 1, c = v * 2 - 1; return [a * .066, c * .042, -.03 * Math.max(0, 1 - a ** 4) * Math.max(0, 1 - c ** 4)]; }, 30, 20, re), re), own(net((x, v) => { const a = x * 2 - 1, c = v * 2 - 1; return [a * .066, c * .042, .004 + .003 * (1 - a * a) * (1 - c * c)]; }, 20, 12, gl), gl), rod([0, .004, -.026], [0, .004, -.008], .009, M.lamp, .01, 24));
    const rl = std(0xffffff, 0, .3, { transparent: true, opacity: .4 }); for (let i = -12; i <= 12; i++) lampe.add(own(rod([i * .0052, -.018, .0065], [i * .0052, .038 - .0001 * i * i, .0065], .0005, rl, .0005, 6), rl)); for (let i = -16; i <= 16; i++) lampe.add(own(rod([i * .0039, -.038, .006], [i * .0039, -.02, .0065], .0004, rl, .0004, 6), rl));
    for (const s of [-1, 1]) lampe.add(rod([s * .0655, 0, .006], [s * .0655, 0, .01], .0035, M.steel, .0035, 14)); lampe.rotation.y = Math.PI / 2; lampe.position.set(.976, .973, 0); g.add(lampe);
    // Rautenfeld oben: Blinddeckel oder Tacho
    this.needles = []; const U = group(), ra = plate(shape([[-.04, .004], [-.004, .03], [.004, .03], [.04, .004], [.04, -.004], [.006, -.03], [-.006, -.03], [-.04, -.004]]), .004, k, .003, 3); ra.rotation.x = -Math.PI / 2; U.add(ra);
    if (ta) { const uhr = std(0xffffff, .1, .5, { map: tacho() }), n = group(box(.0016, .0012, .017, M.red, [0, 0, -.0075], null, .0004)), rund = rod([0, .002, 0], [0, .009, 0], .0285, M.chrome, .0275, 48), z = mesh(new THREE.CircleGeometry(.0255, 48), uhr, [0, .0095, 0], [-Math.PI / 2, 0, 0]); n.position.y = .0108; this.needles.push(n); U.add(rund, own(z, uhr), n, rod([0, .0098, 0], [0, .0122, 0], .003, k, .003, 14)); }
    U.rotation.set(0, -Math.PI / 2, 0); const Uh = group(U); Uh.position.set(.846, 1.0015, 0); Uh.rotation.z = .42; g.add(Uh);
    this.put('lenker', g); this.gauge(0);
  }

  seat(p) {
    const o = p.look, m = dop(std(this.farbe?.[p.id] ?? o.col, 0, .58, { roughnessMap: grain })), naht = lac(o.col === 0x141517 ? 0xd8d8d0 : 0xe6d9b8), g = group();
    // [x, oben Mitte, Keder, unten, halbe Breite]
    const S = o.sport ? [[.545, .72, .712, .69, .06], [.538, .752, .742, .68, .082], [.51, .772, .762, .672, .096], [.45, .774, .764, .665, .108], [.35, .768, .757, .66, .118], [.25, .766, .755, .655, .122], [.15, .782, .772, .65, .122], [.08, .806, .797, .647, .118], [.02, .815, .806, .645, .112], [-.02, .805, .796, .645, .104], [-.045, .77, .762, .647, .09], [-.052, .72, .712, .66, .07]]
      : [[.541, .74, .735, .693, .062], [.535, .772, .768, .685, .08], [.522, .787, .782, .677, .089], [.47, .79, .768, .668, .101], [.4, .789, .745, .664, .109], [.3, .786, .724, .658, .115], [.22, .788, .726, .653, .118], [.17, .797, .742, .65, .119], [.13, .814, .772, .648, .118], [.105, .823, .806, .647, .116], [.085, .815, .81, .647, .115], [.05, .777, .772, .646, .115], [0, .732, .727, .645, .114], [-.028, .703, .698, .645, .11], [-.04, .672, .668, .645, .1]];
    const R = new THREE.CatmullRomCurve3(S.map(([x, h, n]) => V(x, h, n)), false, 'centripetal'), Q = new THREE.CatmullRomCurve3(S.map(([x, , , u, w]) => V(x, u - .01, w)), false, 'centripetal'), at = s => (i, v) => { const a = R.getPoint(i), b = Q.getPoint(i), w = b.z, r = [[a.y, 0], [a.y - (a.y - a.z) * .16, w * .5], [a.z + .004, w * .88], [a.z - .008, w * .985], [mix(a.z, b.y, .5), w * 1.02], [b.y, w * 1.02]], j = Math.min(4, Math.floor(v * 5)), f = v * 5 - j, q = [Math.max(0, j - 1), j, j + 1, Math.min(5, j + 2)].map(n => r[n]), C = n => .5 * (2 * q[1][n] + (q[2][n] - q[0][n]) * f + (2 * q[0][n] - 5 * q[1][n] + 4 * q[2][n] - q[3][n]) * f * f + (3 * q[1][n] - q[0][n] - 3 * q[2][n] + q[3][n]) * f ** 3); return [a.x, C(0), s * Math.max(0, C(1))]; };
    g.add(own(group(...paar(s => net(at(s), 90, 40, m)), ...[0, 1].map(e => net((x, v) => { const s = x < .5 ? -1 : 1, q = at(s)(e, v); return [q[0], q[1], q[2] * Math.abs(x * 2 - 1)]; }, 20, 24, m)), net((x, v) => { const q = at(x < .5 ? -1 : 1)(v, 1); return [q[0], q[1], q[2] * Math.abs(x * 2 - 1)]; }, 10, 40, m)), m));
    const n = S.length - 1, hoch = o.sport ? 8 / n : 9.35 / n; for (const s of [1, -1]) { g.add(own(tube(reihe(60, i => { const q = at(s)(mix(1.6 / n, hoch, i), .585); return [q[0], q[1] + .001, q[2] + s * .0012]; }), .0024, naht, 120), naht)); }
    if (!o.sport) { // Bogen über dem Höcker, Nähte und Schild hinten
      g.add(tube(reihe(40, x => { const s = x < .5 ? -1 : 1, q = at(s)(hoch, .585 * Math.abs(x * 2 - 1)); return [q[0], q[1] + .001, q[2] * 1.01]; }), .0024, naht, 70)); const dn = lac(0x050506); for (const v of [-.33, -.12, .12, .33]) g.add(tube(reihe(12, i => { const q = at(Math.sign(v))(mix(10.2 / n, 12.7 / n, i), Math.abs(v)); return [q[0] - .0006, q[1] + .0002, q[2]]; }), .001, dn, 16));
      g.add(bild((x, v) => { const z = mix(-.058, .058, x), i = mix(12.55 / n, 13.35 / n, v), q = at(1)(i, Math.min(.38, Math.abs(z) / .115 * .4)); return [q[0] - .002, q[1] + .0012, z]; }, marke(), { metalness: 0 }));
    } else for (let i = 0; i < 7; i++) g.add(tube(reihe(24, x => { const s = x < .5 ? -1 : 1, q = at(s)((3 + i * .75) / n, .56 * Math.abs(x * 2 - 1)); return [q[0], q[1] + .0002, q[2]]; }), .0013, lac(0x3a3d40), 30));
    const vo = o.sport ? .543 : .539; if (!o.sport) g.add(mesh(new THREE.TorusGeometry(.019, .0024, 8, 32), M.chrome, [vo + .018, .732, 0], [0, 0, 0]), box(.008, .034, .014, k0, [vo, .748, 0], null, .003)); // Taschenhaken
    g.add(box(.02, .012, .03, M.black, [-.046, .641, 0], null, .003)); this.put('sitz', g, this.lid);
  }
  licht() {}

  rear(P, anbau) {
    const g = group(), k = M.black, F = group();
    // Rücklicht: schwarzer Rahmen mit Dach, rotes Glas, unten der Rückstrahler
    const rot = dop(std(0xc01018, .1, .2, { emissive: 0x500004, emissiveIntensity: .5 })), y0 = .455, y1 = .527;
    const R = (t, d, v) => { const w = .074 - .003 * v, y = mix(y1, y0, v); return [mix(hinten(y) + .012, mix(-.219, -.212, v), t) - d, y, w]; };
    for (const s of [1, -1]) g.add(own(net((x, v) => { const q = R(x, 0, v); return [q[0], q[1], s * q[2]]; }, 6, 10, rot), rot), tube([...reihe(8, v => R(1, 0, v)).map(q => [q[0], q[1], s * q[2]])], .0032, k, 20), tube(reihe(20, v => { const y = mix(y1 + .004, y0 - .004, v); return [hinten(y) - .002, y, s * .076]; }), .005, k, 30));
    g.add(own(net((x, v) => { const q = R(1, .004 * Math.sin(Math.PI * x), v); return [q[0], q[1], (1 - x * 2) * q[2]]; }, 20, 10, rot), rot)); for (let i = 1; i < 8; i++) { const q = R(1, .004, .5 + i * .06); g.add(own(rod([q[0], q[1], -.068], [q[0], q[1], .068], .0008, rot, .0008, 6), rot)); }
    for (const v of [.48, 1]) { const q = R(1, .003, v); g.add(rod([q[0], q[1], -.072], [q[0], q[1], .072], v < 1 ? .0016 : .0035, k, v < 1 ? .0016 : .0035, 12)); } for (const s of [-1, 1]) { const q = R(1, .002, .3); g.add(rod([q[0], q[1], s * .066], [q[0] - .003, q[1], s * .066], .0042, M.steel, .0042, 14)); }
    g.add(net((x, v) => { const a = [hinten(y1 + .012) + .014, y1 + .014], z = (1 - x * 2) * .079; return [mix(a[0], -.226, v), mix(a[1], y1 + .003 + .005 * (1 - (x * 2 - 1) ** 2), v), z]; }, 20, 6, dop(k.clone())), tube(reihe(20, x => [-.226, y1 + .003 + .005 * (1 - (x * 2 - 1) ** 2), (x * 2 - 1) * .079]), .0032, k, 30), tube(reihe(20, x => { const z = (x * 2 - 1) * .076; return [hinten(y0 - .005) - .003, y0 - .005, z]; }), .005, k, 24));
    if (anbau.includes('vskz')) { const y = .362, a = .42, h = group(box(.004, .136, .111, k, null, null, .001), mesh(new THREE.PlaneGeometry(.105, .13), plateMat('PKF'), [-.0032, 0, 0], [0, -Math.PI / 2, 0]), rod([.003, .05, 0], [.03, .045, 0], .005, k), rod([.003, -.04, 0], [.012, -.045, 0], .005, k)); h.position.set(hinten(y) - .02, y, 0); h.rotation.z = -a; g.add(h); }
    // Schriftzug hinten, schräg auf dem Rücken
    const em = P('vemb').look; if (em !== 'none') g.add(bild((x, v) => { const z = mix(-.066, .066, x), y = mix(.6, .555, v) + mix(-.012, .012, x), n = Math.min(1, Math.abs(z) / .1); return [hinten(y) - .0022 + .006 * n ** 3, y, z]; }, zug(em === 'alt' ? 'Special' : '50 Special', em !== 'alt')));
    this.put('heck', g, this.lid);
    // Front: Kaskade, Hupengitter, Emblem, Schriftzug
    const ka = P('vkask'), kl = ka.look, km = kl?.lack ? this.paintPlain : this.tint(ka.id, kl ? std(kl.col, .55, .38) : std(0x131416, .1, .38)), T = [[.863, .0165], [.8, .0215], [.73, .0275], [.66, .034]], tw = tafel(T.map(([y, w]) => [-y, w])), D = (z, y, d) => { const q = auf(z, y); return [q[0] + d, q[1], z]; };
    const kd = dop(km.clone()), band = (w, d, m) => net((x, v) => { const y = mix(.863, .652, v), W = tw(-y) * w, z = (1 - x * 2) * W, e = Math.max(0, 1 - Math.abs(x * 2 - 1) ** 6); return D(z, y, d * e + .001); }, 20, 40, m);
    F.add(own(band(1, .013, kd), kd), band(.55, .0155, dop(M.steel.clone())));
    F.add(bild((x, v) => { const y = mix(.695, .663, v), z = (.5 - x) * .03; return D(z, y, .0172); }, sechseck()));
    { // Hupenkasten: von oben nach unten breiter, vorn das Gitter
      const Q = [[0, 1.024, .655, .034], [.12, 1.05, .652, .036], [.25, 1.065, .636, .038], [.6, 1.084, .592, .041], [1, 1.1, .538, .044]], qx = tafel(Q), qy = tafel(Q, 2), qw = tafel(Q, 3), at = (x, v) => { const a = (x - .5) * Math.PI, e = 2 / 4.5, w = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e, f = Math.abs(Math.cos(a)) ** e, X = qx(v), y = qy(v), z = w * qw(v), b = auf(z, Math.min(.66, y - .02))[0] - .004; return [mix(b, X, f), y - .02 * (1 - f), z]; };
      F.add(own(net(at, 48, 40, kd), kd)); const vorne = (z, v, d) => [qx(v) + d * .93, qy(v) + d * .36, z]; F.add(net((x, v) => vorne((x - .5) * .056, mix(.3, .8, v), .0012), 8, 8, dop(M.blackHot.clone())));
      for (let i = 0; i < 7; i++) F.add(tube(reihe(6, x => vorne((x - .5) * .056, .3 + i * .5 / 6, .003)), .0021, i % 6 ? M.steel : kd, 8)); for (const z of [-.028, 0, .028]) F.add(tube(reihe(6, v => vorne(z, mix(.3, .8, v), .0034)), z ? .0024 : .0018, kd, 8)); }
    if (em !== 'none') { const alt = em === 'alt'; F.add(bild((x, v) => { const z = mix(alt ? .158 : .165, alt ? .052 : .06, x), y = mix(alt ? .816 : .8, alt ? .762 : .772, v) + (alt ? mix(-.014, .014, x) : 0); return D(z, y, .0022); }, zug(em === 'block' ? 'Vespa' : 'Vespa 50', !alt))); }
    this.put('front', F);
    const ex = group(), tr = anbau.includes('sa78780'), mt = anbau.includes('sa59610');
    if (tr) { const m = this.tint('sa78780', k), y = .69, x0 = 1.03; ex.add(...[-1, 1].flatMap(s => [tube([[.9, .895, s * .06], [.935, .875, s * .062], [1.0, .76, s * .07], [x0, y, s * .075], [1.2, y - .02, s * .085]], .0055, m, 50, .3), tube([[1.045, .56, s * .075], [1.1, .6, s * .08], [1.19, y - .02, s * .084]], .005, m, 30)]), ...reihe(5, i => rod([mix(x0 + .01, 1.2, i), mix(y, y - .02, i), -.084], [mix(x0 + .01, 1.2, i), mix(y, y - .02, i), .084], .0042, m)), tube([[1.2, y - .02, -.085], [1.212, y + .012, -.08], [1.212, y + .012, .08], [1.2, y - .02, .085]], .0055, m, 40, .2)); }
    if (mt) { const m = this.tint('sa59610', M.rubber); for (const s of [1, -1]) { ex.add(own(net((x, v) => { const X = mix(.565, .8, v), z = mix(.012, .108, x); return [X, .3165 + .022 * weich(.7, .82, X), s * z]; }, 8, 12, dop(m.clone())), m)); for (let i = 0; i < 7; i++) ex.add(tube(reihe(10, v => { const X = mix(.57, .795, v); return [X, .3175 + .022 * weich(.7, .82, X), s * (.02 + i * .0135)]; }), .0022, m, 14)); } }
    this.put('zubehoer', ex);
  }
}
const k0 = M.black;

let _t, _s, _m; const _z = {};
const tacho = () => _t ||= canvasTex(256, 256, (c, w) => { c.fillStyle = '#eceadf'; c.fillRect(0, 0, w, w); c.strokeStyle = c.fillStyle = '#17181a'; c.lineWidth = 4; c.font = '600 32px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const P = (a, r) => [w / 2 - Math.sin(a) * r, w / 2 - Math.cos(a) * r]; for (let i = 0; i <= 16; i++) { const a = 2.3 - i / 16 * 4.6; c.beginPath(); c.moveTo(...P(a, i % 2 ? 108 : 98)); c.lineTo(...P(a, 118)); c.stroke(); if (!(i % 2)) c.fillText(i * 5, ...P(a, 78)); } c.font = '600 22px "Barlow Condensed", sans-serif'; c.fillText('km/h', w / 2, 182); });
const marke = () => _m ||= canvasTex(512, 96, (c, w, h) => { c.strokeStyle = c.fillStyle = '#e9e9e4'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10); c.font = '700 74px "Barlow Condensed", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(w / 2, h / 2 + 5); c.scale(1.75, 1); c.fillText('PIAGGIO', 0, 0); c.restore(); });
const sechseck = () => _s ||= canvasTex(128, 128, (c, w) => { const p = r => { c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } c.closePath(); }; p(62); c.fillStyle = '#1f4f92'; c.fill(); p(52); c.strokeStyle = '#eef0f2'; c.lineWidth = 5; c.stroke(); c.lineWidth = 8; c.lineCap = 'round'; c.stroke(new Path2D('M50 86V48C50 36 76 36 76 52S58 70 50 65M50 86C38 82 36 66 50 60')); });
// Schreibschrift der ersten Serie als Federstrich, später Druckbuchstaben auf schwarzem Grund
const FEDER = { Vespa: 'M10 20C22 4 34 10 36 26L42 74C54 50 66 28 74 8M74 56C92 54 98 34 84 34C70 34 68 66 86 66C98 66 106 58 112 48L126 32C122 48 142 54 130 64C124 70 116 68 112 62M150 36L136 92M150 42C164 28 180 38 172 54C166 70 150 70 144 62M212 40C196 30 182 44 184 58C186 72 204 68 210 48L214 36C208 54 208 68 222 64M60 82L226 82', 50: 'M42 14H22L18 36C36 30 42 56 20 58M66 14C50 14 48 58 64 58C82 58 84 14 66 14M12 74H88', Special: 'M46 22C36 6 10 14 14 28C18 42 42 40 38 56C34 72 8 70 4 56M64 36L50 92M64 42C78 28 94 38 86 54C80 70 64 70 58 62M98 54C116 52 122 34 108 34C94 34 92 66 110 66C120 66 126 60 130 54M158 40C146 28 130 42 134 56C138 70 154 68 162 58M172 36L166 60C166 68 176 66 182 58M178 20V22M214 40C198 30 184 44 186 58C188 72 206 68 212 48L216 36C210 54 210 68 224 60M246 8L234 58C234 68 244 66 250 60M6 82L228 82' };
const zug = (t, block) => _z[t + block] ||= canvasTex(768, 256, (c, w, h) => {
  if (block) { c.save(); c.fillStyle = '#121315'; c.strokeStyle = '#d5d8da'; c.lineWidth = 9; c.beginPath(); c.roundRect(10, 62, w - 20, 132, 22); c.fill(); c.stroke(); c.fillStyle = '#eef0f1'; c.font = '700 118px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.translate(w / 2, h / 2 + 8); c.transform(1.15, 0, -.18, 1, 0, 0); c.fillText(t, 0, 0, 560); return c.restore(); }
  c.lineCap = c.lineJoin = 'round'; const [a, b] = t.split(' '), strich = (p, x, y, s) => { c.save(); c.translate(x, y); c.transform(s, 0, -.22 * s, s, 0, 0); for (const [f, n, d] of [['#5a6066', 11, 1.5], ['#e9edf0', 8, 0]]) { c.save(); c.translate(d, d); c.strokeStyle = f; c.lineWidth = n; c.stroke(new Path2D(p)); c.restore(); } c.restore(); };
  strich(FEDER[a], b ? 60 : 70, 16, b ? 1.95 : 2.4); if (b) strich(FEDER[b], 560, 118, 1.45);
});
