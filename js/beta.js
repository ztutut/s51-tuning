// Beta RR 50 (ab 2021) nach Fotos: Maße in Metern, Hinterachse x = 0, +x nach vorn, +z = rechte Seite
import * as THREE from 'three';
import { V, mesh, group, rod, curve, tube, varTube, latheZ, shape, plate, box, loft, shell, net, spring, inst, canvasTex, bake, rrect } from './geo.js';
import { Bike, BUILD, M, esdTopf, std, ano, lac, own, script, plateMat, grain } from './bike.js';
import { XBUILD, dop, reihe, carbon, profil } from './aerox.js';
import { PARTS, serie } from './catalog.js';

const KW = [.6, .345], LAGE = -.33, RV = .338, RH = .316, NEIG = .4986; // Kurbelwelle, Zylinderneigung, Radhalbmesser, Lenkkopfwinkel
const gabel = y => 1.405 - NEIG * (y - .338);
// Rahmen, Motor, Tank und Verkleidung sind in der flachen Fotoansicht gezeichnet. Dieser Versatz setzt sie an ihren wahren Platz zwischen den Rädern:
// aus der zurückgerechneten Fotokamera, passend zu Radstand 1428 mm und Sitzhöhe 908 mm vom Datenblatt
const MITTE = [.935, .143, .078], platz = ([x, y, z]) => [x * MITTE[0] + MITTE[1], y * MITTE[0] + MITTE[2], z], WELT = ['maske', 'lenker', 'achse', 'getriebe', 'vorn'], KLEID = ['seiten', 'sitz'];
const RITZEL = platz([.487, .345, -.088]), SCHWINGE = platz([.447, .395, 0]);
const zyl = (g, h) => { const l = .08 + h; g.position.set(KW[0] + .02 - Math.sin(LAGE) * l, KW[1] + Math.cos(LAGE) * l, 0); g.rotation.z = LAGE; g.scale.setScalar(1.3); return g; };
const an = (x, y, z, r = 0) => g => { g.position.set(x, y, z); g.rotation.z = r; return g; };
const HEISS = [[0, 0xc79a4a], [.06, 0x9a6fae], [.12, 0x5f7fc0], [.2, 0xb9a77a], [.32, 0xd9d9d6]], NICKEL = [[0, 0xb9b3a9], [1, 0xc4bfb6]];
const FELD = { x: -.45, y: .5, w: 1.5, h: .46 }; // Seitenansicht in Metern, darauf liegen die UV der Verkleidung

// Kantiges Teil aus ebenen Flächen: e = Ecken, f = Flächen als Eckennummern, s = Seite. Knicke und Ränder sind auf d Metern gerundet, der Rand geht um „um“ nach innen.
// aus = Außenrichtung, null = geschlossener Körper
const kantig = (e, f, s, mat, { d = .0035, um = .014, aus = [0, 0, 1] } = {}) => {
  const P = e.map(([x, y, z]) => V(x, y, z * s)), A = aus && V(aus[0], aus[1], aus[2] * s).normalize(), m0 = P.reduce((o, p) => o.add(p), V(0, 0)).divideScalar(P.length), pos = [], nrm = [], uv = [], idx = [], K = new Map(), key = (a, b) => Math.min(a, b) * 999 + Math.max(a, b);
  const F = f.map(l => {
    const n = V(0, 0); l.forEach((a, i) => n.add(P[a].clone().cross(P[l[(i + 1) % l.length]])));
    if (n.dot(A || P[l[0]].clone().sub(m0)) < 0) { l = [...l].reverse(); n.negate(); } n.normalize();
    l.forEach((a, i) => { const k = key(a, l[(i + 1) % l.length]); K.set(k, [...(K.get(k) || []), n]); }); return [l, n];
  });
  const pt = (p, n) => { pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); const u = (p.x - FELD.x) / FELD.w; uv.push(s > 0 ? u : 1 - u, (p.y - FELD.y) / FELD.h); return pos.length / 3 - 1; };
  for (const [l, n] of F) {
    const m = l.length, hin = l.map((a, i) => n.clone().cross(P[l[(i + 1) % m]].clone().sub(P[a]).normalize())); // je Kante die Richtung zur Flächenmitte
    const q = l.map((a, i) => { const v = hin[(i + m - 1) % m], w = hin[i]; return P[a].clone().addScaledVector(v.clone().add(w), d / Math.max(.35, 1 + v.dot(w))); }), c = pt(q.reduce((o, p) => o.add(p), V(0, 0)).divideScalar(m), n), I = q.map(p => pt(p, n));
    l.forEach((a, i) => {
      const j = (i + 1) % m, b = l[j], k = K.get(key(a, b)), mitte = !P[a].z && !P[b].z, r = k.length > 1 ? k[0].clone().add(k[1]).normalize() : mitte ? V(n.x, n.y).normalize() : n.clone().multiplyScalar(.55).addScaledVector(hin[i], -.85).normalize();
      const x = pt(P[a], r), y = pt(P[b], r); idx.push(c, I[i], I[j], x, y, I[j], x, I[j], I[i]);
      if (k.length < 2 && !mitte && um) { const w = hin[i].clone().negate(), z = [P[b], P[a], P[a].clone().addScaledVector(A, -um), P[b].clone().addScaledVector(A, -um)].map(p => pt(p, w)); idx.push(z[0], z[1], z[2], z[0], z[2], z[3]); }
    });
  }
  const g = new THREE.BufferGeometry(); for (const [k, v, i] of [['position', pos, 3], ['normal', nrm, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, i)); g.setIndex(idx); return mesh(g, mat);
};
// Geschlossener Körper über Ringen gleicher Eckenzahl
const fass = (r, mat, d) => { const n = r[0].length, l = r.length - 1, f = [r[0].map((_, i) => i), r[0].map((_, i) => l * n + i)]; for (let k = 0; k < l; k++) for (let i = 0; i < n; i++) f.push([k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i]); return kantig(r.flat(), f, 1, mat, { aus: null, um: 0, d }); };
// Gewölbtes Blech mit scharfen Längskanten: l = Linien [[x, y, z], ...] mit gleich vielen Stützpunkten, längs glatt, quer gerade
const strak = (l, s, mat, nu = 44) => {
  const c = l.map(q => curve(q)), z = [0]; for (let i = 0; i < l.length - 1; i++) { const h = l[i].length >> 1, e = Math.min(.3, .0025 / V(...l[i][h]).distanceTo(V(...l[i + 1][h]))); z.push(i + e, i + 1 - e); } z.push(l.length - 1);
  return net((u, v) => { const t = z[Math.round(v * (z.length - 1))], i = Math.min(l.length - 2, Math.floor(t)), p = c[i].getPoint(u).lerp(c[i + 1].getPoint(u), t - i); return [p.x, p.y, p.z * s]; }, nu, z.length - 1, mat);
};
// Auspuffrohr aus Stützpunkten [x, y, z, r, Naht], gefärbt nach den Anlassfarben; g.c = Mittellinie, g.t = Lage der Stützpunkte darauf
const rohr = (pts, m, ton, hell = 1) => {
  const p = pts.map(q => q.slice(0, 3)), c = curve(p), L = c.getLengths((pts.length - 1) * 24), t = pts.map((_, i) => L[i * 24] / L.at(-1)), a = new THREE.Color(), b = new THREE.Color();
  const far = x => { const i = Math.max(0, ton.findLastIndex(q => x >= q[0])), n = ton[i + 1]; a.set(ton[i][1]); if (n) a.lerp(b.set(n[1]), (x - ton[i][0]) / (n[0] - ton[i][0])); return a.multiplyScalar(hell); };
  const g = group(varTube(p, pts.map((q, i) => [t[i], q[3]]), m, 190, ton && far, 30));
  pts.forEach((q, i) => { if (!q[4]) return; const o = mesh(new THREE.TorusGeometry(q[3], .0013, 6, 40), ton ? M.raw : M.black, q.slice(0, 3)); o.quaternion.setFromUnitVectors(V(0, 0, 1), c.getTangentAt(t[i])); g.add(o); });
  return Object.assign(g, { c, t });
};
// Serienauspuff: zwei Krümmerbögen, Sammler, Schelle, dicke Birne, hinter dem Rahmenrohr zum Endtopf
const SERIE = [[.8595, .3098, .062, .03], [.8305, .3745, .082, .048], [.8173, .4651, .097, .056, 1], [.7968, .4924, .102, .0565], [.7709, .5209, .107, .054], [.7333, .5492, .111, .049], [.6927, .563, .112, .0415], [.6528, .5651, .111, .032], [.618, .5581, .106, .0225], [.5888, .5486, .1, .0165, 1], [.5445, .5454, .09, .0125], [.4946, .5433, .075, .0125], [.4375, .5426, .062, .0125], [.3791, .5431, .055, .0125], [.3129, .5409, .055, .0125], [.2476, .5427, .085, .0125], [.2108, .5449, .12, .0125], [.167, .5598, .144, .0125]];
const HOCH = b => [[.727, .444, 0, .0155], [.785, .424, .008, .0155], [.835, .39, .022, .016], [.858, .335, .045, .0175], [.845, .285, .068, .0195], [.81, .27, .086, .023, 1], [.783, .305, .096, .029], [.772, .356, .102, .036, 1], [.751, .417, .112, b * .9, 2], [.727, .454, .118, b, 2], [.695, .485, .121, b, 1], [.659, .511, .119, b * .87, 2], [.622, .526, .112, b * .68, 2], [.586, .531, .1, b * .47], [.55, .53, .084, .017, 1], [.5, .528, .062, .0125], [.45, .527, .05, .0125], [.395, .528, .055, .0125], [.335, .53, .082, .0125], [.28, .531, .118, .0125], [.21, .536, .144, .0125]];
// Tief verlegt nach dem Foto eines Voca: vor dem Motor nach unten, die Birne liegt unter der Fußraste, dahinter ein kurzer Endtopf
const TIEF = b => [[.727, .444, 0, .0155], [.79, .43, .004, .0155], [.842, .39, .018, .016], [.86, .328, .04, .0175], [.844, .258, .066, .0195], [.8, .213, .088, .024, 1], [.748, .199, .1, .034, 1], [.695, .195, .106, b * .85, 2], [.645, .194, .109, b, 1], [.59, .194, .11, b, 1], [.535, .197, .11, b * .85, 2], [.48, .203, .111, b * .58, 2], [.43, .212, .113, b * .34], [.39, .221, .117, .0145, 1], [.335, .236, .127, .012], [.275, .257, .141, .012], [.215, .283, .151, .0125]];
const PROFIL = [[.05, -.014], [.01, .043], [-.04, .03], [-.05, -.01], [-.018, -.042], [.036, -.04]]; // Endtopf der Serie: [hoch, außen]
const ALU = std(0xcfd1d3, .5, .4), serientopf = (a, b) => { // kantiges Alu mit schräg zulaufendem Ende
  const X = V(...b).sub(V(...a)).normalize(), Z = V(0, 0, 1).addScaledVector(X, -X.z).normalize(), Y = Z.clone().cross(X), ring = (u, k) => PROFIL.map(([h, z]) => [u, -h * k, z * k]), g = group();
  g.add(fass([ring(0, .97), ring(.003, 1), ring(.37, 1)], ALU), fass([ring(.372, 1.006), ring(.414, .56)], ALU), fass([ring(.4142, .42), ring(.415, .42)], M.blackHot, .001), rod([-.03, 0, 0], [.004, 0, 0], .0165, M.rubber, .0175, 24));
  for (const u of [.02, .35]) g.add(rod([u, 0, .034], [u, 0, .0385], .0042, M.steel, .0035, 14));
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); g.position.set(...a); return g;
};

// Scheibe mit Wellen- oder Zahnrand und Löchern
const lochscheibe = (r, innen, rand, lochreihe, d, mat) => {
  const s = new THREE.Shape(rand.map(([q, a]) => new THREE.Vector2(Math.cos(a) * (r + q), Math.sin(a) * (r + q))));
  s.holes.push(new THREE.Path().absarc(0, 0, innen, 0, 6.2832, true)); for (const [q, a, l] of lochreihe) s.holes.push(new THREE.Path().absarc(Math.cos(a) * q, Math.sin(a) * q, l, 0, 6.2832, true));
  return plate(s, d, mat, .0004);
};
const bremsscheibe = r => { const n = 10; return group(lochscheibe(r, r - .03, reihe(160, i => [.0045 * Math.sin(i * 6.2832 * n), i * 6.2832]), Array.from({ length: 30 }, (_, i) => [r - .009 - (i % 3) * .0065, i / 30 * 6.2832, .003]), .004, M.silver), ...Array.from({ length: 5 }, (_, i) => { const a = i * 1.2566, o = box(r - .06, .014, .005, M.black, [Math.cos(a) * (r / 2 + .002), Math.sin(a) * (r / 2 + .002), 0], [0, 0, a], .003); return o; })); };
const kettenrad = (z, mat) => { const r = .0021 * z; return lochscheibe(r, r * .5, reihe(z * 4, i => [.0035 * Math.cos(i * 6.2832 * z), i * 6.2832]), Array.from({ length: 8 }, (_, i) => [r * .76, i * .7854, r * .13]), .006, mat); };

export const BBUILD = {
  ...XBUILD,
  zylinder(p) { const g = XBUILD.zylinder(p); g.remove(...g.children.slice(-2)); return g; }, // ohne den Schlauch der Aerox
  vergaser(p) { const g = BUILD.vergaser(p); g.scale.multiplyScalar(.82 + (p.d - 12) * .012); return g; },
  auspuff(p, esd) {
    const { type, mat, belly = .055, seg, tief } = p.look, g = group(box(.05, .007, .06, M.steel, [.728, .443, 0], [0, 0, LAGE + Math.PI / 2], .003)), m = mat === 'black' ? M.blackHot : mat === 'steel' ? M.heat : mat === 'chrom' ? M.chrome : M.heatRaw, ton = ['black', 'chrom'].includes(mat) ? null : HEISS;
    if (type === 'serie') {
      const r = rohr(SERIE, M.heatRaw, NICKEL, .8), { c, t } = r; g.add(r, rod([.727, .444, 0], [.79, .424, 0], .0185, M.raw, .021, 28));
      for (const p of [[[.785, .423, .014], [.83, .43, .018], [.868, .415, .02], [.888, .375, .024], [.886, .332, .038], [.868, .308, .054], [.852, .318, .066]], [[.785, .423, -.014], [.84, .442, -.018], [.89, .42, -.016], [.911, .37, -.006], [.903, .318, .016], [.878, .291, .042], [.852, .308, .062]]]) g.add(rohr(p.map(q => [...q, .0165]), M.heatRaw, NICKEL, .85));
      const n = c.getTangentAt(t[2]), k = V(...SERIE[2]); for (const [d, q] of [[-.007, .0585], [.003, .0595]]) g.add(rod(k.clone().addScaledVector(n, d), k.clone().addScaledVector(n, d + .005), q, M.raw, q, 40)); // Schelle mit drei Schrauben
      const um = (x, a, r) => { const p = c.getPointAt(x), d = c.getTangentAt(x), u = V(0, 0, 1).addScaledVector(d, -d.z).normalize(), w = d.clone().cross(u); return p.addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r); }, rad = x => { const i = Math.max(1, t.findIndex(q => q >= x)); return SERIE[i - 1][3] + (SERIE[i][3] - SERIE[i - 1][3]) * (x - t[i - 1]) / (t[i] - t[i - 1]); };
      for (const a of [-.7, .9, 2.6]) { const o = um(t[2], a, .0635); g.add(rod(o.clone().addScaledVector(n, -.014), o.clone().addScaledVector(n, .014), .0042, M.steel, .0042, 10), rod(o.clone().addScaledVector(n, .006), o.clone().addScaledVector(n, .012), .0075, M.steel, .0075, 6)); }
      g.add(tube(reihe(26, u => um(t[2] + (t[10] - t[2]) * u, 1.02, rad(t[2] + (t[10] - t[2]) * u) + .0004)), .0014, M.raw, 90)); // Naht der beiden Halbschalen
      const von = t[3] - .004, bis = t[8] + .02; g.add(net((u, v) => { const x = von + (bis - von) * u, b = Math.sin(Math.PI * Math.min(.94, u * .9 + .1)) ** .45; return um(x, .02 + (v - .5) * 1.7 * b, rad(x) + .006 * Math.sin(Math.PI * v) ** .25).toArray(); }, 44, 16, DUNKEL)); // Hitzeblech
      for (const u of [.2, .82]) { const x = von + (bis - von) * u, o = um(x, .02, rad(x) + .004); g.add(rod(o, um(x, .02, rad(x) + .0105), .0058, M.steel, .0052, 6)); }
    } else g.add(rohr((tief ? TIEF : HOCH)(belly).map(q => (q[4] === 2 && !seg ? q.slice(0, 4) : q)), m, ton, mat === 'steel' ? 1 : .62));
    for (const s of [-1, 1]) g.add(spring([.732, .449, s * .024], [.788, .43, s * .024], .0042, 8, .0011, M.steel)); // Federn halten den Krümmer
    const topf = esd || p.look.esd, A = tief ? [.213, .284, .1515] : [.2, .538, .148], B = tief ? [-.06, .415, .158] : [-.1974, .7906, .148], q = t => A.map((v, i) => v + (B[i] - v) * t);
    if (type === 'serie' && !esd) g.add(serientopf([.1518, .5686, .148], B)); // eigene Form, erst ein Zubehörtopf ist rund
    else g.add(esdTopf(q(.03), B, tief ? { ...topf, r: .031, l: .25 } : { ...topf, r: .043, l: .4 }), ...(tief ? [.42, .74] : [.62, .7]).map(t => rod(q(t), q(t + (tief ? .045 : .03)), tief ? .0326 : .0452, M.steel, tief ? .0326 : .0452, 44)));
    g.add(tief ? tube([[.098, .352, .13], [.12, .4, .122], [.16, .45, .1]], .005, M.black, 16) : group(box(.024, .05, .008, M.silver, [.0187, .733, .126], [0, 0, .56], .004), rod([.0187, .7451, .124], [.0187, .7451, .134], .009, M.steel, .009, 6)));
    return g;
  },
  filter(p) {
    if (p.look.type !== 'box') return XBUILD.filter(p);
    return group(box(.1, .15, .12, M.plastic, [-.06, .02, 0], null, .02), box(.03, .1, .124, M.black, [-.06, .02, 0], null, .004), rod([.05, 0, 0], [-.015, .005, 0], .02, M.rubber, .026, 28));
  },
  zuendung(p) { const g = BUILD.zuendung(p), k = p.look.inner ? .72 : .92; g.scale.set(k, k, 1); return g; },
  kupplung(p) { // Korb mit Lamellen und Druckplatte
    const { col, korb } = p.look, g = group(), m = std(korb, .85, .35), b = std(col, .2, .7);
    g.add(own(latheZ([[.012, 0], [.052, 0], [.052, .008], [.012, .008]], m, 56), m));
    for (let i = 0; i < 5; i++) g.add(own(latheZ([[.03, .011 + i * .006], [.047, .011 + i * .006], [.047, .0145 + i * .006], [.03, .0145 + i * .006]], b, 56), b));
    for (let i = 0; i < 10; i++) { const a = i * .6283; g.add(own(box(.006, .014, .034, m, [Math.cos(a) * .05, Math.sin(a) * .05, .023], [0, 0, a], .002), m)); }
    g.add(own(rod([0, 0, .04], [0, 0, .046], .046, m, .043, 48), m)); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .4, x = Math.cos(a) * .025, y = Math.sin(a) * .025; g.add(rod([x, y, .045], [x, y, .053], .0085, M.steel, .0075, 20), rod([x, y, .053], [x, y, .056], .0045, M.black, .0045, 6)); }
    return g;
  },
  getriebe(p) { // Ritzel und Kette; das Kettenrad sitzt am Hinterrad
    const km = p.look.gold ? std(0xc9a24a, .9, .32) : M.raw, g = group(kettenrad(13, M.steel)), ro = kettenrad.r = .0021 * 51, d = [-RITZEL[0], RH - RITZEL[1]], L = Math.hypot(...d), w = Math.atan2(d[1], d[0]), ms = [], o = new THREE.Object3D(), n = V(-Math.sin(w), Math.cos(w));
    for (const s of [-1, 1]) for (let i = 0; i < 38; i++) { const t = (i + .5) / 38, r = .03 + (ro - .03) * t; o.position.set(d[0] * t + n.x * s * r, d[1] * t + n.y * s * r, 0); o.rotation.z = w + s * Math.asin((ro - .03) / L); o.updateMatrix(); ms.push(o.matrix.clone()); }
    for (const [x, y, r, a0, a1, k] of [[0, 0, .03, -1.45, 1.45, 7], [d[0], d[1], ro, 1.65, 4.6, 26]]) for (let i = 0; i <= k; i++) { const a = a0 + (a1 - a0) * i / k; o.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r, 0); o.rotation.z = a + Math.PI / 2; o.updateMatrix(); ms.push(o.matrix.clone()); }
    for (const z of [-.0045, .0045]) g.add(own(inst(new THREE.BoxGeometry(.0098, .0098, .0022), km, ms.map(m => m.clone().premultiply(new THREE.Matrix4().makeTranslation(0, 0, z)))), km));
    g.add(inst(new THREE.BoxGeometry(.006, .006, .008), M.black, ms)); return g;
  },
};
const S = ['seiten'], DUNKEL = dop(std(0x3a3b3d, .15, .62));
export const BMOUNT = {
  zylinder: { put: g => zyl(g, 0), out: [.05, .05, -.35], bolts: [[.65, .43, -.05], [.7, .41, -.05], [.69, .5, -.04]], at: [.67, .47, -.05], punkt: [.69, .47, .05], cam: [.2, .1, -.95], ghost: ['auspuff'] },
  kopf: { put: g => zyl(g, .0935), out: [.1, .02, -.35], bolts: [[.67, .52, -.04], [.73, .5, -.04], [.7, .53, -.03]], at: [.7, .53, -.05], punkt: [.73, .56, .05], cam: [.25, .15, -.95], ghost: ['auspuff'] },
  stutzen: { put: an(.545, .455, 0, .75), out: [-.02, .02, -.3], bolts: [[.55, .47, -.026], [.53, .445, -.026]], at: [.54, .47, -.03], cam: [-.15, .2, -.95], ghost: S },
  vergaser: { put: an(.49, .505, 0, -.25), out: [-.02, .02, -.35], bolts: [[.515, .5, -.03], [.465, .51, -.03]], at: [.49, .51, -.05], punkt: [.49, .5, .05], cam: [-.1, .2, -.95], ghost: S },
  filter: { put: (g, p) => { an(.4, p.look.type === 'box' ? .56 : .525, 0, -.25)(g); return g; }, out: [-.03, .02, -.35], bolts: [[.42, .54, -.04]], at: [.38, .56, -.07], punkt: [.36, .65, .1], cam: [-.2, .2, -.95], ghost: S },
  auspuff: { put: g => g, out: [.02, -.05, .4], bolts: [[.728, .444, .03], [.17, .56, .19], [.019, .745, .15]], at: [.4, .55, .14], cam: [.1, .08, 1.35] },
  tief: { put: g => g, out: [.02, -.05, .4], bolts: [[.728, .444, .03], [.39, .221, .14], [.05, .36, .19]], at: [.45, .28, .15], cam: [.1, .1, 1.35] }, // tief verlegter Auspuff
  zuendung: { put: g => { g.rotation.y = Math.PI; g.position.set(KW[0] + .025, KW[1], -.05); return g; }, out: [0, 0, -.3], bolts: [[.59, .38, -.1], [.665, .32, -.1]], at: [.625, .345, -.11], punkt: [.6, .36, .1], cam: [.1, .08, -.9], ghost: ['deckelL'] },
  kupplung: { put: an(.575, .37, .045), out: [0, 0, .3], bolts: [[.55, .39, .1], [.6, .35, .1]], at: [.575, .37, .11], cam: [-.1, .08, .9], ghost: ['deckelR', 'auspuff'] },
  getriebe: { put: an(...RITZEL), out: [0, 0, -.3], bolts: [[RITZEL[0], RITZEL[1], -.1], [0, RH, -.1]], at: [.36, .37, -.1], cam: [0, .08, -1.15], ghost: ['deckelL'] },
};
for (const [k, m] of Object.entries(BMOUNT)) if (k !== 'getriebe') { m.at = platz(m.at); m.bolts = m.bolts.map(platz); if (m.punkt) m.punkt = platz(m.punkt); }

export function rad(rim, vorn, kranz, spk = 0xc4c7c9) {
  const guss = rim.guss, R = guss ? (vorn ? .296 : .312) : vorn ? RV : RH, r0 = guss ? .221 : vorn ? .273 : .235, w = guss ? (vorn ? .05 : .064) : vorn ? .041 : .054, g = new THREE.Group(), m = std(rim.rim, .5, .42), A = o => own(o, m);
  const prof = []; for (let i = 0; i <= 22; i++) { const a = Math.PI * (i / 22 - .5), k = Math.max(0, Math.cos(a)), s = Math.sin(a); prof.push([r0 + (R - r0 - (guss ? 0 : .008)) * k ** (guss ? .52 : .6), Math.sign(s) * Math.abs(s) ** .82 * w * (1 - .28 * (1 - k) ** 6)]); // Wulst schließt am Felgenhorn an
  }
  const tm = std(0x1a1b1c, 0, .9, guss ? { bumpScale: 5, bumpMap: profil('sport') } : { roughnessMap: grain }); g.add(own(latheZ(prof, tm, 96), tm));
  if (!guss) { // Stollen: Paar in der Mitte, dazwischen versetzt die Schulterstollen
    const n = vorn ? 96 : 80, ms = [], o = new THREE.Object3D(), z = w / .041;
    for (let i = 0; i < n; i++) for (const [q, d, b] of i % 2 ? [[-.0105, 0, .1], [.0105, 0, -.1]] : [[-.027, .0075, .62], [.027, .0075, -.62], ...(i % 4 ? [] : [[0, 0, 0]])]) { const a = i / n * 6.2832; o.position.set(Math.cos(a) * (R - d - .006), Math.sin(a) * (R - d - .006), q * z); o.rotation.set(0, 0, a); o.rotateY(b); o.updateMatrix(); ms.push(o.matrix.clone()); }
    g.add(inst(new THREE.BoxGeometry(.022, .0205, .0155 * z), M.rubber, ms));
  }
  const b = w * .72; // Felge
  g.add(A(latheZ([[r0, -b], [r0 + .006, -b + .002], [r0 + .004, -b + .006], [r0 - .003, -b + .01], [r0 - .007, -b * .4], [r0 - .008, 0], [r0 - .007, b * .4], [r0 - .003, b - .01], [r0 + .004, b - .006], [r0 + .006, b - .002], [r0, b], [r0 - .009, b - .003], [r0 - .012, b * .6], [r0 - .016, b * .35], [r0 - .017, 0], [r0 - .016, -b * .35], [r0 - .012, -b * .6], [r0 - .009, -b + .003], [r0, -b]], dop(m), 88)));
  g.add(A(rod([0, 0, -.05], [0, 0, .05], .026, m, .026, 32)), ...[-1, 1].map(s => A(rod([0, 0, s * .026], [0, 0, s * .036], .041, m, .041, 36))), rod([0, 0, -.095], [0, 0, .095], .0085, M.steel));
  const sp = group();
  if (guss) { const f = shape([[.03, -.019], [.075, -.012], [.13, -.018], [.194, -.036], [.196, -.022], [.14, -.004], [.14, .004], [.196, .022], [.194, .036], [.13, .018], [.075, .012], [.03, .019]]); for (let i = 0; i < 5; i++) { const a = A(plate(f, .026, m, .005, 3)); a.rotation.z = i * 1.2566 + .3; sp.add(a); } }
  else {
    const sm = std(spk, .4, .45), dick = spk === 0xc4c7c9 ? .0017 : .0032, ms = [], o = new THREE.Object3D(), ri = r0 - .015;
    for (let i = 0; i < 36; i++) { const s = i % 2 ? 1 : -1, l = (i >> 1) % 2 ? 1 : -1, a = i / 36 * 6.2832, h = a + l * 1.05, p = V(Math.cos(h) * .038, Math.sin(h) * .038, s * .031), q = V(Math.cos(a) * ri, Math.sin(a) * ri, s * .005), d = q.clone().sub(p); o.position.copy(p).addScaledVector(d, .5); o.scale.set(1, d.length(), 1); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.updateMatrix(); ms.push(o.matrix.clone()); }
    sp.add(own(inst(new THREE.CylinderGeometry(dick, dick, 1, 6), sm, ms), sm));
  }
  const d = bremsscheibe(vorn ? .13 : .11); d.position.z = vorn ? -.058 : .066; g.add(d); // vorn links, hinten rechts
  if (!vorn) { const km = kranz.col === 0x6f7275 ? M.steel : ano(kranz.col), k = kettenrad(51, km); k.position.z = -.088; g.add(k, A(rod([0, 0, -.036], [0, 0, -.086], .036, m, .058, 32))); }
  const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(guss ? rim.rim : 0x5a5c5e).multiplyScalar(.6), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), blur = own(mesh(new THREE.RingGeometry(.04, r0 - .028, 48), bm), bm); blur.castShadow = blur.visible = false;
  g.add(sp, blur); g.userData = { blur, spokes: sp, R }; return g;
}

// Verkleidung rechts, Ecken [x, y, z] von der entzerrten Seitenansicht abgelesen; links gespiegelt
const KRAGEN = [ // Kühlerspoiler: Streifen unter der Sitzbank, Band darunter, Fläche mit Zeichen, Bein vor dem Kühler
  [[.3289, .7959, .108], [.4311, .8252, .104], [.5364, .8533, .106], [.6333, .8801, .106], [.6514, .9004, .096], [.6758, .9009, .095], [.6989, .8856, .1], [.7968, .8809, .106], [.8685, .865, .116], [.9576, .8425, .137], [1.0183, .8183, .158], [.5401, .8007, .128], [.62, .8298, .12], [.7072, .8564, .117], [.7473, .8625, .117], [.8003, .8569, .12], [.8603, .8407, .133], [.7568, .777, .148], [.6361, .7906, .139], [.4008, .7712, .113], [.4184, .7586, .112], [.5977, .7327, .136], [.7286, .7088, .147], [.7656, .7016, .149], [.4223, .7689, .118], [.5959, .7455, .143], [.7398, .7206, .155], [.769, .6704, .148], [.7795, .6186, .141], [.7869, .5796, .135], [.8435, .5451, .131], [.8464, .5674, .134], [.8501, .6392, .147], [.8565, .6822, .156], [.8672, .7084, .16], [.924, .7536, .166], [1.0082, .8075, .161], [.9931, .8175, .166], [.9129, .7637, .172], [.8545, .7185, .167], [.8402, .6818, .162], [.8336, .6323, .154], [.8284, .5762, .141], [.7826, .6992, .156], [.79, .6447, .151], [.8041, .5863, .141]],
  [[0, 1, 2, 11], [2, 3, 12, 11], [3, 4, 5, 6, 13, 12], [6, 7, 15, 14, 13], [7, 8, 16, 15], [8, 9, 37, 38, 17, 16], [9, 10, 37], [10, 36, 35, 38, 37], [35, 34, 39, 38], [17, 38, 39, 40, 43, 26], [0, 11, 18, 25, 24, 19], [18, 17, 26, 25], [19, 24, 20], [24, 25, 21, 20], [25, 26, 22, 21], [26, 43, 23, 22],
    [43, 40, 41, 42, 45, 44], [23, 43, 44, 28, 27], [44, 45, 29, 28], [45, 42, 30, 29], [42, 41, 32, 31, 30], [41, 40, 33, 32], [40, 39, 34, 33]]];
const HECK = [ // Heck: Bürzel über dem Rücklicht, Seitenteil bis unter die Sitzbank
  [[-.4409, .9095, .052], [-.3331, .9088, .063], [-.2185, .9058, .074], [-.1422, .9006, .083], [-.0911, .8912, .089], [-.0748, .885, .093], [-.4314, .8978, .06], [-.4101, .8943, .064], [-.3216, .8868, .076], [-.2199, .8744, .087], [-.1435, .8603, .096], [-.1053, .8442, .101], [-.4367, .9028, .061], [-.3215, .8971, .074], [-.2198, .8886, .085], [-.1435, .8771, .094], [-.1015, .8636, .1], [-.0663, .809, .103], [.0113, .7331, .111], [.0767, .6724, .114], [.124, .6332, .115], [.1689, .6107, .114], [.2303, .5923, .109], [.226, .6052, .11], [.2009, .659, .114], [.1614, .7086, .119], [.2244, .7315, .123], [.3471, .7467, .119], [.3444, .7545, .119], [.3698, .7589, .117], [.3993, .7698, .114], [.3289, .7959, .108], [.0639, .8581, .098], [.1941, .827, .103], [.2726, .8039, .106], [.0358, .8171, .113], [.1391, .7816, .121], [.1977, .7555, .124], [-.0464, .8028, .109], [.0259, .7358, .117], [.0886, .6777, .12], [.1332, .6423, .121], [.1728, .6236, .12], [.2075, .6178, .117], [.1802, .6612, .12], [.1527, .7045, .124]],
  [[0, 1, 2, 3, 4, 16, 15, 14, 13, 12], [12, 13, 14, 15, 16, 11, 10, 9, 8, 7, 6], [4, 5, 32, 35, 16], [32, 33, 36, 35], [33, 34, 31, 30, 29, 28, 27, 26, 37, 36], [16, 35, 39, 38, 11], [35, 36, 41, 40, 39], [36, 37, 26, 45, 44, 41], [44, 43, 42, 41],
    [11, 38, 39, 18, 17], [39, 40, 19, 18], [40, 41, 20, 19], [41, 42, 43, 22, 21, 20], [43, 44, 24, 23, 22], [44, 45, 25, 24], [45, 26, 25]]];
const BOX = [ // schwarze Deckel am Luftfilterkasten
  [[.1779, .7013, .108], [.2396, .7178, .113], [.3521, .7406, .108], [.3741, .7333, .104], [.3801, .7153, .102], [.3191, .6715, .1], [.3024, .6401, .1], [.2753, .5697, .095], [.2459, .59, .096], [.2068, .6515, .104], [.2993, .6529, .108]],
  [[0, 1, 10, 6, 7, 8, 9], [1, 2, 3, 4, 5, 10], [10, 5, 6]]];
const TANK = [ // schwarzer Tank im Ausschnitt des Spoilers
  [[.5345, .7983, .118], [.618, .8356, .1], [.7112, .8636, .1], [.7582, .8685, .1], [.8115, .8643, .102], [.8776, .8432, .108], [.7672, .7738, .128], [.6397, .7845, .124], [.6955, .8211, .112], [.7889, .8177, .114]],
  [[0, 1, 2, 8], [2, 3, 4, 9, 8], [4, 5, 6, 9], [0, 8, 9, 6, 7]]];
const DECKEL = [ // Klappe über dem Tankdeckel, reicht bis zur Mitte
  [[.6944, .9089, 0], [.7348, .927, 0], [.8026, .9324, 0], [.8355, .9133, 0], [.6837, .903, .045], [.7242, .918, .055], [.7916, .9221, .055], [.8249, .9061, .042], [.6949, .8816, .1], [.8046, .8772, .102], [.8259, .8835, .05], [.8259, .8835, 0]],
  [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [4, 5, 8], [5, 6, 9, 8], [6, 7, 10, 9], [3, 7, 10, 11]]];
const KEIL = [ // unterer Teil des Tanks, schaut unter dem Spoiler hervor
  [[.433, .7562, .112], [.5977, .7314, .136], [.6897, .716, .142], [.7326, .7064, .142], [.6901, .6693, .132], [.6693, .6431, .12], [.6164, .6462, .118], [.5436, .6646, .115], [.4907, .6988, .112], [.4447, .7371, .108], [.5467, .6787, .13], [.6114, .6732, .138], [.6339, .7073, .142]],
  [[0, 1, 12, 11, 10], [0, 10, 11, 6, 7, 8, 9], [1, 2, 3, 4, 5, 6, 11, 12]]];
const TRAEGER = [ // Innenkotflügel unter dem Heck, vorn der Arm für das Kennzeichen
  [[-.411, .8948, .05], [-.4133, .873, .05], [-.4182, .8614, .049], [-.4381, .8354, .047], [-.4855, .7614, .044], [-.4958, .7689, .044], [-.5059, .7585, .044], [-.5057, .7431, .044], [-.4915, .7344, .044], [-.4737, .7463, .044], [-.4449, .7827, .045], [-.4172, .8166, .046], [-.3946, .8388, .048], [-.3696, .8558, .052], [-.3535, .8625, .056], [-.3133, .8604, .064], [-.2437, .8615, .074], [-.1931, .852, .082], [-.1424, .8374, .09], [-.0787, .814, .099], [-.0658, .8091, .1], [-.1051, .8443, .1], [-.2195, .8745, .084], [-.3211, .8869, .072]],
  [[23, 14, 15], [23, 15, 16, 22], [22, 16, 17, 18, 21], [21, 18, 19, 20]], [[4, 7, 8, 9], [3, 4, 9, 10], [2, 3, 10, 11], [1, 2, 11, 12], [0, 1, 12, 13], [0, 13, 14, 23]]];
const DEKOR = { // Seriendekor 2021/22: gestreckter Schriftzug quer über beide Teile
  flaeche: [[[.363, .802], [.393, .809], [.479, .798], [.585, .789], [.705, .773], [.613, .776], [.580, .748], [.559, .750], [.594, .778], [.561, .780], [.532, .755], [.455, .769], [.479, .788], [.450, .792], [.428, .774], [.410, .775], [.406, .779], [.418, .784], [.422, .794], [.406, .798]],
  [[.622, .759], [.695, .756], [.696, .753], [.683, .741], [.606, .744]],
  [[.742, .769], [.767, .767], [.751, .759], [.722, .727], [.701, .729], [.727, .746]],
  [[.786, .750], [.870, .744], [.866, .737], [.837, .709], [.750, .723], [.766, .742]],
  [[.799, .779], [.922, .768], [.904, .757], [.792, .767], [.784, .773]],
  [[.922, .827], [.993, .819], [.939, .776], [.817, .784], [.855, .802], [.911, .823]],
  [[.789, .688], [.837, .684], [.836, .673], [.791, .676]],
  [[-.405, .9045], [-.322, .902], [-.218, .890], [-.141, .873], [-.093, .865], [-.115, .864], [-.218, .884], [-.322, .896], [-.398, .8995]],
  [[-.129, .884], [-.097, .886], [-.067, .877], [-.081, .869], [-.096, .870]],
  [[-.066, .867], [-.041, .863], [.047, .839], [.065, .849], [.082, .845], [.059, .831], [-.041, .854], [-.061, .862]],
  [[.082, .825], [.096, .829], [.173, .811], [.170, .804], [.145, .804]],
  [[.198, .796], [.225, .813], [.244, .808], [.217, .791]],
  [[-.098, .861], [-.054, .849], [-.009, .834], [.006, .839], [.054, .828], [.044, .819], [.011, .823], [-.054, .844]],
  [[-.076, .834], [-.020, .817], [-.010, .824], [.007, .820], [-.006, .810], [.030, .804], [.042, .811], [.114, .783], [.140, .777], [.198, .752], [.188, .750], [.036, .787], [-.042, .805], [-.062, .815]],
  [[.058, .811], [.087, .824], [.175, .800], [.153, .783], [.136, .783]],
  [[.148, .766], [.190, .788], [.211, .785], [.180, .764]],
  [[.191, .758], [.211, .751], [.226, .735], [.220, .733], [.205, .743], [.185, .754]],
  [[.218, .764], [.248, .778], [.309, .786], [.360, .766], [.334, .750], [.278, .745]]],
  dunkel: [[[.333, .797], [.437, .821], [.536, .849], [.642, .878], [.776, .878], [.823, .872], [.871, .856], [.966, .840], [1.002, .827], [.939, .831], [.887, .841], [.844, .852], [.797, .862], [.736, .865], [.696, .860], [.643, .845], [.550, .816], [.510, .806], [.477, .804], [.424, .816]],
  [[.794, .662], [.836, .660], [.824, .576], [.809, .581], [.800, .593]],
  [[-.043, .800], [.140, .753], [.219, .734], [.164, .715], [.158, .705], [.211, .614], [.177, .621], [.136, .641], [.062, .702], [.010, .752]]],
  fuge: [[-.128, .886], [-.132, .882], [-.093, .869], [-.041, .856], [.063, .829], [.194, .795], [.251, .783], [.312, .794], [.330, .796]], zeichen: [[.874, .801], [.887, .812], [.919, .810], [.914, .803], [.933, .807], [.960, .796], [.952, .791], [.924, .795], [.928, .789], [.894, .791], [.910, .798]] };
const KOTFLUEGEL = [ // Längslinien von der Mitte zum Rand
  [[1.1903, .9326, 0], [1.2354, .9336, 0], [1.298, .9361, 0], [1.3733, .9377, 0], [1.4362, .9353, 0], [1.4867, .9288, 0], [1.5376, .9112, 0], [1.5889, .8798, 0], [1.6404, .8446, 0], [1.6791, .8178, 0], [1.6947, .8056, 0]],
  [[1.1849, .9474, .04], [1.2301, .9471, .038], [1.293, .9477, .034], [1.3688, .946, .029], [1.4324, .9416, .024], [1.4836, .9319, .019], [1.5353, .9116, .014], [1.5872, .8789, .01], [1.6394, .8436, .006], [1.6786, .8167, .003], [1.6945, .805, .001]],
  [[1.1574, .9254, .066], [1.2267, .9294, .068], [1.2885, .9332, .07], [1.363, .9349, .072], [1.4254, .9349, .071], [1.4763, .9259, .067], [1.5284, .9031, .058], [1.5815, .8702, .046], [1.6351, .8371, .032], [1.6761, .8136, .018], [1.6936, .8046, .006]],
  [[1.1494, .9095, .074], [1.2259, .9124, .078], [1.2871, .9152, .084], [1.361, .9169, .089], [1.4229, .9145, .092], [1.4729, .9057, .092], [1.5253, .8865, .08], [1.5789, .8597, .063], [1.6334, .8301, .043], [1.6752, .8113, .023], [1.6933, .8041, .008]],
  [[1.1728, .8423, .08], [1.2262, .8621, .086], [1.287, .8797, .092], [1.3606, .8888, .097], [1.4223, .8926, .1], [1.4721, .8899, .1], [1.5246, .8707, .087], [1.5784, .8487, .068], [1.633, .8277, .046], [1.675, .8089, .025], [1.6931, .8035, .009]],
  [[1.1728, 0.8463, 0.072], [1.2262, 0.8661, 0.0774], [1.287, 0.8837, 0.0828], [1.3606, 0.8928, 0.0873], [1.4223, 0.8966, 0.09], [1.4721, 0.8939, 0.09], [1.5246, 0.8747, 0.0783], [1.5784, 0.8527, 0.0612], [1.633, 0.8317, 0.0414], [1.675, 0.8129, 0.0225], [1.6931, 0.8075, 0.0081]]];
const LAPPEN = [[[1.1724, 0.8469, 0], [1.1162, 0.8018, 0], [1.0815, 0.7596, 0], [1.0525, 0.7063, 0], [1.0312, 0.6567, 0], [1.0124, 0.6193, 0]],
  [[1.1604, .8429, .07], [1.1042, .7978, .082], [1.0695, .7556, .092], [1.0405, .7023, .098], [1.0192, .6527, .1], [1.0004, .6153, .1]],
  [[1.1285, .8633, .072], [1.0474, .8215, .086], [1.0203, .7636, .098], [.9988, .7081, .104], [.9867, .6523, .104], [.9816, .6151, .102]]];
const mk = (u, v, d = 0) => { const l = (v - 40) * .00036, t = d * .00126; return [1.0403 + .569 * l + .8225 * t, 1.1939 - .8225 * l + .569 * t, u * .00035]; }; // Punkt der Maske: u, v aus der Frontansicht, d = Tiefe

export class Beta extends Bike {
  mountOf(p) { return BMOUNT[p.look?.tief ? 'tief' : p.slot]; }
  put(slot, o, eltern = WELT.includes(slot) ? this.body : KLEID.includes(slot) ? this.kleid : this.mitte) { return super.put(slot, o, eltern); }
  setPart(slot, id) {
    const o = this.put(slot, BMOUNT[slot].put(bake(BBUILD[slot](PARTS[id], this.topf)), PARTS[id])); if (slot === 'getriebe') { this.kranz = PARTS[id].look; if (this.raederArt) this.raeder(...this.raederArt); } return o;
  }

  fixed() {
    const b = this.mitte = group(this.kleid = group()), f = this.frameMat, k = M.black, add = (...x) => b.add(...x), kleid = (...x) => this.kleid.add(...x), fest = (...x) => this.body.add(...x);
    b.scale.set(MITTE[0], MITTE[0], 1); b.position.set(MITTE[1], MITTE[2], 0); this.kleid.position.y = .02; this.body.add(b);
    this.lackS = [0, 0].map(() => dop(this.paint.clone())); this.kunst = dop(this.paintPlain.clone()); const p = dop(M.plastic.clone()), grau = dop(std(0x34363a, 0, .5));
    // Rahmen: dickes Zentralrohr je Seite, Oberzüge zum Lenkkopf, Unterzüge, Heckausleger
    for (const s of [-1, 1]) {
      add(tube([[.585, .735, s * .07], [.53, .69, s * .083], [.475, .635, s * .089], [.44, .575, s * .092], [.424, .5, s * .096], [.428, .43, s * .099], [.447, .38, s * .099], [.468, .33, s * .094], [.492, .278, s * .085], [.53, .252, s * .076]], .0215, f, 70, .5));
      add(tube([[.56, .715, s * .076], [.72, .765, s * .06], [.88, .84, s * .036], [.985, .91, s * .016]], .0165, f, 40), tube([[1.005, .865, 0], [.95, .72, s * .03], [.88, .56, s * .055], [.842, .425, s * .068], [.8, .305, s * .075], [.735, .26, s * .076], [.66, .252, s * .076], [.52, .252, s * .076]], .0145, f, 70, .4));
      add(tube([[.585, .74, s * .08], [.42, .755, s * .088], [.1, .83, s * .078], [-.2, .875, s * .05]], .0105, f, 40), rod([.385, .48, s * .086], [.255, .64, s * .086], .0105, f), rod([.255, .64, s * .086], [.12, .8, s * .08], .0095, f), rod([.43, .5, s * .09], [.385, .48, s * .086], .012, f));
      { const q = own(plate(shape([[.36, .468], [.412, .474], [.445, .47], [.45, .42], [.462, .33], [.462, .27], [.43, .262], [.405, .33], [.372, .42]]), .014, f, .004, 4), f); q.position.z = s * .1; add(q); }
      add(rod([.447, .395, s * .06], [.447, .395, s * .122], .0175, f, .0165, 24), rod([.447, .395, s * .12], [.447, .395, s * .1255], .0115, M.steel, .0115, 6), box(.06, .036, .03, f, [.435, .275, s * .095], [0, 0, .5], .008));
    }
    fest(rod([1.092, .892, 0], [1.018, 1.04, 0], .03, f, .03, 32)); add(box(.13, .1, .05, f, [.93, .885, 0], [0, 0, .5], .02));
    // Schwinge mit Kettenspanner, Umlenkhebel, Federbein
    const sw = std(0x17181a, .6, .45), w = Math.atan2(SCHWINGE[1] - RH, SCHWINGE[0]), lang = (u, h, z) => [u * Math.cos(w) - h * Math.sin(w), RH + u * Math.sin(w) + h * Math.cos(w), z];
    for (const s of [-1, 1]) { const q = own(plate(shape([[.585, .03], [.5, .034], [.02, .024], [-.055, .02], [-.055, -.02], [.02, -.026], [.5, -.036], [.585, -.032]]), .024, sw, .006, 5), sw); q.position.set(0, RH, s * .102); q.rotation.z = w; fest(q, rod([0, RH, s * .114], [0, RH, s * .124], .015, M.steel, .015, 6), box(.012, .02, .02, M.steel, lang(-.057, 0, s * .102), [0, 0, w], .002)); }
    fest(box(.05, .06, .18, sw, lang(.49, 0, 0), [0, 0, w], .012));
    add(box(.105, .02, .05, M.silver, [.375, .302, 0], [0, 0, -.12], .008), rod([.365, .42, 0], [.385, .48, 0], .017, M.silver, .017, 24), rod([.415, .56, 0], [.44, .67, 0], .024, k, .024, 28), spring([.37, .43, 0], [.42, .59, 0], .031, 6, .0055, k));
    // Tankkern, Kühlerdeckel, Kühler mit Lamellen
    kleid(loft([[.46, .74, .1, .05, 3], [.5, .74, .15, .1, 3], [.58, .74, .17, .18, 3], [.7, .735, .185, .25, 3.4], [.8, .735, .19, .24, 3.4], [.88, .75, .19, .17, 3.2], [.95, .765, .15, .12, 3], [1.0, .78, .08, .07, 3]], M.plastic, { nx: 50, nt: 48 }));
    kleid(rod([.868, .845, .05], [.871, .876, .05], .019, k, .019, 28), rod([.871, .874, .05], [.8715, .881, .05], .032, M.silver, .031, 8), rod([.8715, .881, .05], [.872, .888, .05], .022, M.silver, .017, 28), tube([[.82, .895, -.02], [.86, .935, -.02], [.91, .965, -.01], [.95, .985, .01]], .004, k, 20));
    for (const s of [-1, 1]) { const c = group(box(.028, .2, .078, k, null, null, .004)); for (let i = 0; i < 13; i++) c.add(box(.004, .004, .072, M.plastic, [.016, -.084 + i * .014, 0], [0, 0, .6], .001)); for (const y of [-.104, .104]) c.add(box(.034, .018, .08, k, [0, y, 0], null, .006)); c.position.set(.868, .685, s * .062); c.rotation.z = .2; add(c); }
    // Verkleidung beidseits
    const sd = group(); for (const s of [1, -1]) {
      const m = this.lackS[s > 0 ? 0 : 1];
      kleid(kantig(...KRAGEN, s, m, { um: .02 }), kantig(...HECK, s, m, { um: .018 }), kantig(...TANK, s, p), kantig(...DECKEL, s, p, { aus: [0, 1, .3], um: .012 }), kantig(...KEIL, s, grau, { um: .03 }), kantig(TRAEGER[0], TRAEGER[1], s, p, { um: 0 }), kantig([[.76, .858, .118], [.798, .856, .12], [.786, .83, .121], [.764, .83, .12]], [[0, 1, 2, 3]], s, m, { um: .004 }));
      for (const [x, y, z] of [[.776, .838, .121], [.1646, .6493, .1215]]) kleid(rod([x, y, s * (z - .006)], [x, y, s * (z + .002)], .0085, M.silver, .0078, 18), rod([x, y, s * z], [x, y, s * (z + .0032)], .0042, M.steel, .0042, 6));
      sd.add(kantig(...BOX, s, grau));
    } this.put('seiten', sd);
    // Heck: Abdeckung zwischen den Seitenteilen, Unterseite, Innenkotflügel
    const lage = (l, dy = 0, b = 1, h = 0) => (x, v) => { const t = v * (l.length - 1.001), i = Math.floor(t), a = l[i].map((q, j) => q + (l[i + 1][j] - q) * (t - i)), q = x * 2 - 1; return [a[0], a[1] + dy + h * (1 - Math.abs(q) ** 2.4), a[2] * q * b]; }, H = HECK[0];
    kleid(net(lage([...H.slice(0, 6), H[32]], 0, 1, .006), 20, 40, this.kunst), net(lage([H[0], H[12], H[6]]), 10, 4, this.kunst), net(lage([H[6], H[7], H[8]]), 8, 6, this.kunst), net(lage([H[7], H[8], H[9], H[10], H[11], H[17]], -.004, .97), 8, 30, p));
    { const t = dop(std(0xffffff, 0, .3, { transparent: true, map: canvasTex(256, 256, c => { c.fillStyle = '#f2f2ef'; c.beginPath(); [[30, 0], [226, 0], [196, 150], [150, 230], [106, 230], [60, 150]].forEach(q => c.lineTo(...q)); c.fill(); c.strokeStyle = c.fillStyle = '#d3180c'; c.lineWidth = 9; c.beginPath(); c.arc(128, 88, 56, 0, 7); c.stroke(); c.beginPath(); DEKOR.zeichen.forEach(([x, y]) => c.lineTo(128 + (x - .916) * 980, 88 - (y - .8) * 1900)); c.fill(); }) })); this.buerzel = own(net((x, v) => lage([H[1], H[2], H[3], H[4], H[5]], .0012, .74, .006)(1 - x, .28 + v * .7), 12, 16, t), t); this.kleid.add(this.buerzel); }
    kleid(net((x, v) => lage([[-.066, .806, .098], [.011, .732, .1], [.077, .67, .1], [.12, .6, .096], [.135, .53, .085], [.132, .44, .07]], 0, 1, .012)(x, v), 14, 40, p));
    this.motorblock(add);
    // Fußrasten-Ausleger, Bremspedal rechts, Schalthebel links, Seitenständer
    add(tube([[.455, .315, .1], [.5, .292, .118], [.56, .283, .124], [.6, .292, .122]], .007, M.silver, 24), box(.05, .012, .03, M.silver, [.612, .296, .122], [0, 0, .1], .003), rod([.352, .34, .122], [.356, .43, .122], .0095, M.silver, .0095, 20), rod([.356, .43, .122], [.357, .448, .122], .012, k, .012, 20), rod([.4, .318, .118], [.352, .345, .122], .004, M.steel));
    add(rod([.52, .315, -.075], [.52, .315, -.112], .008, M.steel), tube([[.52, .315, -.11], [.55, .28, -.122], [.585, .262, -.126]], .0065, M.silver, 20), rod([.588, .262, -.118], [.588, .262, -.16], .0095, M.rubber, .0095, 18));
    this.legs = group(rod([.405, .258, -.098], [.335, -.068, -.225], .0125, M.silver, .0105, 20), box(.075, .01, .042, M.silver, [.335, -.073, -.23], null, .004)); add(this.legs, rod([.425, .27, -.08], [.405, .258, -.1], .017, k, .017, 20));
    this.gabel_();
    bake(b, [this.kick, this.legs, this.slots.deckelR, this.slots.deckelL, this.slots.seiten]); bake(this.body, [b]); bake(this.kick); bake(this.legs);
  }

  motorblock(add) { // Minarelli AM6
    const o = [[.71, .33], [.7, .395], [.655, .428], [.6, .44], [.53, .432], [.475, .41], [.455, .36], [.46, .3], [.49, .262], [.56, .245], [.65, .25], [.695, .28]], c = [.58, .34], gross = (k, z) => shape(o.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]), true);
    add(plate(gross(1), .118, M.alu, .008), plate(gross(1.02), .005, M.aluDark, .0015)); add(box(.075, .035, .085, M.alu, [.645, .428, 0], [0, 0, LAGE], .01), box(.06, .05, .075, M.alu, [.565, .438, 0], [0, 0, .75], .01));
    const schrauben = (s, z, l) => l.map(([x, y]) => rod([x, y, s * z], [x, y, s * (z + .005)], .0052, M.steel, .0052, 6));
    // rechts: schwarzer Kupplungsdeckel, Wasserpumpe, Kickstarter
    const R = group(), rd = plate(shape([[.7, .35], [.69, .415], [.645, .445], [.58, .442], [.5, .43], [.465, .385], [.474, .328], [.52, .3], [.6, .296], [.67, .31]], true), .034, k_, .01, 5); rd.position.z = .072; R.add(rd, ...schrauben(1, .088, [[.686, .345], [.678, .408], [.638, .432], [.508, .418], [.476, .37], [.655, .318]]));
    this.put('deckelR', R); add(rod([.665, .355, .086], [.665, .355, .1], .025, k_, .021, 30), tube([[.665, .35, .094], [.695, .33, .085], [.735, .36, .058], [.775, .43, .044], [.84, .52, .05], [.888, .592, .055]], .0105, M.rubber, 40));
    this.kick = group(rod([0, 0, -.02], [0, 0, .012], .013, M.steel, .013, 20), tube([[0, 0, .006], [-.01, .05, .012], [-.014, .1, .015], [-.012, .15, .016]], .0072, k_, 30), rod([-.012, .152, .016], [.034, .158, .018], .008, M.silver, .008, 18), ...reihe(5, u => box(.004, .006, .018, M.silver, [-.004 + u * .034, .164 + u * .004, .017], null, .001))); this.kick.position.set(.5, .392, .098); add(this.kick);
    // links: runder Zündungsdeckel, Ritzelabdeckung
    const L = group(rod([.625, .345, -.05], [.625, .345, -.098], .066, k_, .062, 52), rod([.625, .345, -.098], [.625, .345, -.103], .058, k_, .054, 52), ...schrauben(-1, .098, [[.625, .404], [.676, .316], [.574, .316]])), rz = plate(shape([[.56, .4], [.5, .415], [.455, .385], [.45, .31], [.49, .275], [.56, .29]], true), .03, k_, .008, 5); rz.position.z = -.088; L.add(rz, ...schrauben(-1, .102, [[.475, .38], [.48, .3], [.545, .39]]));
    const t = script('Beta', .06, .015, '#c9ccce'); t.position.set(.625, .345, -.1035); t.rotation.y = Math.PI; L.add(t); this.put('deckelL', L);
  }

  gabel_() { // unten schwarze Holme, oben Chrom, zwei silberne Brücken
    const b = this.body, add = (...x) => b.add(...x), P = (y, z, d = 0) => [gabel(y) + d, y, z];
    for (const s of [-1, 1]) { const z = s * .104;
      add(rod(P(.285, z), P(.42, z), .0245, TITAN, .0265, 32), rod(P(.42, z), P(.66, z), .0265, TITAN, .027, 32), rod(P(.655, z), P(.69, z), .0278, TITAN, .029, 32), rod(P(.69, z), P(.698, z), .0235, k_, .021, 32), rod(P(.69, z), P(1.06, z), .0185, M.chrome, .0185, 32), rod(P(1.055, z), P(1.088, z), .024, M.aluDark, .022, 28), rod(P(1.088, z), P(1.093, z), .012, M.steel, .012, 6));
      add(rod(P(.847, z), P(.885, z), .0285, M.silver, .0285, 32), box(.03, .026, .02, M.silver, [gabel(.866) - .034, .86, s * .112], [0, 0, -.46], .006), rod([gabel(.866) - .036, .859, s * .12], [gabel(.866) - .036, .859, s * .127], .0075, M.steel, .0075, 18), rod(P(1.04, z), P(1.075, z), .0285, M.silver, .0285, 32)); }
    for (const [y, m] of [[.866, M.silver], [1.058, M.silver]]) { const q = box(.062, .034, .19, m, [gabel(y) - .012, y, 0], [0, 0, -.46], .012); add(q); }
    // Bremszange links, Leitung im Bogen über die Lichtmaske
    add(tube([[1.335, .43, -.09], [1.3, .52, -.135], [1.24, .66, -.135], [1.21, .8, -.132], [1.19, .95, -.13], [1.165, 1.06, -.126], [1.137, 1.125, -.112], [1.105, 1.178, -.075], [1.072, 1.206, -.025], [1.045, 1.212, .04], [1.018, 1.195, .115], [.995, 1.16, .185]], .0042, M.black, 90));
    // hintere Bremse rechts
    add(box(.075, .04, .034, M.silver, [.075, .378, .078], [0, 0, .1], .01), tube([[.11, .39, .085], [.3, .428, .118], [.5, .475, .118]], .0038, M.black, 24));
  }

  style(o, anbau) {
    const key = JSON.stringify([o, anbau, this.farbe]); if (key === this.styleKey) return; this.styleKey = key;
    const P = s => PARTS[anbau.find(id => PARTS[id]?.slot === s)] || PARTS[o[s]] || serie(s, 'beta'), l = PARTS[o.lack], licht = P('xlicht');
    for (const m of [...this.lackS, this.kunst]) { m.metalness = l.metal ? .5 : 0; m.roughness = l.metal ? .36 : .3; } this.kunst.color.set(l.col); this.dekor(l.col, P('xdekor').look); this.buerzel.visible = P('xdekor').look.typ === 'serie';
    this.raeder(P('xfelgen').look, this.farbe?.[P('xfelgen').id], P('bspeich').look ?? 0xc4c7c9, l.col);
    this.sitz({ ...P('bsitz').look, ...(P('bsitz').id === 'beq0' && l.sitz && { col: l.sitz }) }); this.maske(licht, P('xdekor').look.typ === 'serie'); this.lenker(P, anbau); this.klein(P, anbau); this.topfAn(P('xesd'));
  }

  raeder(...a) {
    this.raederArt = a; const [look, farbe, spk] = a, rim = farbe == null ? look : { ...look, rim: farbe };
    for (const [n, x, v] of [['vr', 1.428, true], ['hr', 0, false]]) { const w = this.put(n, rad(rim, v, this.kranz || PARTS.beg0.look, spk), this.root); w.position.set(x, w.userData.R, 0); w.rotation.z = -this.wheelSpin; }
    // Achsaufnahme und Bremszange sitzen bei den kleineren Motard-Rädern tiefer
    const g = group(box(.052, .085, .04, M.silver, [1.335, .392, -.07], [0, 0, .5], .012), box(.03, .05, .03, k_, [1.37, .395, -.088], [0, 0, .5], .008), ...[-1, 1].flatMap(s => [box(.044, .066, .034, TITAN, [1.424, .322, s * .104], [0, 0, .45], .012), rod([1.428, RV, s * .085], [1.428, RV, s * .128], .012, M.steel, .012, 6)])); g.position.y = this.slots.vr.position.y - RV; this.put('achse', g);
  }

  dekor(col, { typ, a }) {
    const hell = new THREE.Color(col).getHSL({}).l, css = '#' + new THREE.Color(col).getHexString(), dunkel = hell < .04;
    this.lackS.forEach((m, i) => {
      const s = i ? -1 : 1, W = 2048, H = Math.round(W * FELD.h / FELD.w), X = x => { const u = (x - FELD.x) / FELD.w; return (s > 0 ? u : 1 - u) * W; }, Y = y => (1 - (y - FELD.y) / FELD.h) * H, E = W / FELD.w;
      m.map?.dispose(); m.color.set(0xffffff); m.map = canvasTex(W, H, c => {
        const poly = (f, ...p) => { c.fillStyle = f; c.beginPath(); p.forEach(([x, y], j) => c[j ? 'lineTo' : 'moveTo'](X(x), Y(y))); c.closePath(); c.fill(); };
        const text = (t, x, y, h, f, w = 0, font = 'italic 700 100px "Barlow Condensed", sans-serif', rand) => { c.save(); c.translate(X(x), Y(y)); c.rotate(-s * w); c.font = font; const q = h * E / 72; c.scale(q, q); c.textAlign = 'center'; c.textBaseline = 'middle'; if (rand) { c.strokeStyle = rand; c.lineWidth = 12; c.lineJoin = 'round'; c.strokeText(t, 0, 0); } c.fillStyle = f; c.fillText(t, 0, 0); c.restore(); };
        c.fillStyle = css; c.fillRect(0, 0, W, H);
        if (typ === 'none') return;
        if (typ === 'serie') { // Rot trägt Weiß, Weiß und Schwarz tragen Rot
          const f = dunkel || hell > .7 ? '#d3180c' : '#f3f3f0', z = dunkel ? '#33363a' : '#141517', D = DEKOR;
          D.dunkel.forEach(q => poly(z, ...q)); D.flaeche.forEach(q => poly(f, ...q)); poly(css, ...D.zeichen);
          const zug = (t, w, p) => { c.strokeStyle = t; c.lineWidth = w * E; c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y]) => c.lineTo(X(x), Y(y))); c.stroke(); }, rund = (x, y, a, b, w) => zug(css, w, reihe(41, u => [x + Math.cos(u * 6.2832) * a, y + Math.sin(u * 6.2832) * b - Math.cos(u * 6.2832) * .006]));
          rund(.913, .8, .054, .019, .0035); zug(css, .005, reihe(25, u => [.1646 + Math.cos(u * 6.2832) * .0125, .6493 + Math.sin(u * 6.2832) * .0125])); zug('#17181a', .0035, D.fuge); text('RR', .814, .653, .0135, '#f3f3f0', -.08);
        } else { // Stage6: Farbfelder, schwarze Keile, große Schrift
          const tief = a === '#4a4e52' ? '#0f1011' : '#15171a', weiss = a === '#eef0f0' ? '#15171a' : '#f4f4f1', schrift = a === '#f2d600' || a === '#eef0f0' ? '#15171a' : '#ffffff';
          poly(a, [.3967, .9033], [1.08, .917], [1.08, .7381], [.8157, .5126], [.7888, .7256], [.4, .79]); poly(a, [-.42, .9543], [.4457, .965], [.4467, .7217], [.199, .559], [-.1078, .8021], [-.42, .8637]);
          poly(tief, [.8157, .5126], [.8882, .515], [1.0407, .7189], [.9814, .7255], [.8763, .634], [.818, .6484]); poly(weiss, [.8196, .6624], [.8707, .6468], [.9766, .7344], [.9573, .7375], [.867, .6686], [.8218, .6839]);
          poly(tief, [.4099, .8001], [.59, .801], [.666, .7959], [.593, .7447], [.4094, .7454]); poly(weiss, [.6154, .8014], [.6599, .8071], [.7162, .7875], [.6534, .7404], [.6202, .7353], [.6785, .781]);
          poly(tief, [.0158, .7513], [.1601, .5889], [.2749, .5701], [.2411, .6733], [.1167, .7564]); poly(weiss, [.1267, .7581], [.1508, .759], [.2607, .6783], [.2482, .656]);
          poly(tief, [-.42, .9188], [-.1319, .9244], [-.1984, .8935], [-.42, .8937]); poly(weiss, [-.1095, .9247], [-.0815, .9242], [-.1542, .886], [-.1818, .887]);
          text('STAGE6', .882, .793, .027, schrift, -.1, 'italic 800 100px "Barlow Condensed", sans-serif', a === '#eef0f0' || a === '#f2d600' ? weiss === '#15171a' ? '#fff' : a : '#15171a'); text('STAGE6', .5095, .776, .026, '#ffffff', -.1); text('STAGE6', .1532, .7926, .034, schrift, -.38, 'italic 800 100px "Barlow Condensed", sans-serif');
        }
      }); m.needsUpdate = true;
    });
  }

  sitz({ col, seite, logo }) {
    const S = [[-.0605, .8924, .1, .0112, 2.6], [-.0488, .8927, .135, .0203, 3], [.0207, .8845, .165, .0306, 3], [.1509, .8656, .196, .0505, 3.2], [.2825, .8436, .21, .0715, 3.4], [.3287, .8396, .212, .0748, 3.4], [.3887, .8451, .205, .0651, 3.2], [.4961, .865, .186, .0481, 3], [.6047, .8865, .155, .0334, 3], [.6413, .8915, .125, .0223, 3], [.6555, .8894, .09, .0084, 2.6]];
    const m = std(0xffffff, 0, .62, { bumpMap: grain, bumpScale: .5, map: canvasTex(1024, 256, (c, w, h) => {
      c.fillStyle = col; c.fillRect(0, 0, w, h);
      if (seite) for (const s of [0, 1]) { const X = x => (s ? .5 + (1 - x) / 2 : x / 2) * w; c.fillStyle = seite; c.beginPath(); [[.02, .72], [.25, .7], [.55, .62], [.85, .74], [.98, .85], [.98, 0], [0, 0]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x), (1 - y) * h)); c.fill(); c.save(); c.translate(X(.5), h * .515); c.scale(.62, 1); c.font = 'italic 800 56px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f4f4f0'; c.fillText(logo, 0, 0); c.restore(); }
    }) });
    this.put('sitz', group(own(loft(S, m, { nx: 70, nt: 56 }), m)));
  }

  maske(p, dekor) { // Frontmaske ab 2021: zwei Hörner, Mittelfeld mit Schlitz, Scheinwerfer als Schild, unten zwei Flügel; darunter der Kotflügel
    const g = group(), look = p.look, m = look ? dop(this.tint(p.id, lac(look.col)).clone()) : this.kunst, kf = this.kunst, beide = f => [1, -1].map(f), vorn = { aus: [.8, .55, 0] };
    const teil = (e, f, mat, o) => g.add(...beide(s => { const q = kantig(e, f, s, mat, o); return look && mat === m ? own(q, m) : q; })), mt = (e, f, mat, o) => teil(e.map(q => mk(...q)), f, mat, o);
    const E = [[0, 98, 3], [100, 92, 2], [183, 43, 0], [203, 58, -1.5], [199, 100, 4], [257, 150, -1], [216, 250, 14], [322, 285, -2], [324, 360, -2.5], [180, 397, 28], [225, 490, 20], [148, 497, 40], [0, 289, 18.5], [108, 297, 18], [0, 303, 13], [103, 310, 13.5], [0, 505, 42.5], [140, 513, 37], [0, 517, 38],
      [178, 540, 26], [200, 535, 24], [186, 590, 21.5], [153, 660, 14.5], [125, 712, 9], [0, 835, 2], [140, 622, 19], [100, 700, 8.5], [40, 755, 1], [0, 775, -2], [257, 572, -12], [170, 714, -8], [110, 790, -5], [0, 877, 0]];
    mt(E, [[0, 1, 13, 12], [1, 2, 4, 6, 9, 13], [2, 3, 5, 6, 4], [5, 7, 8, 6], [6, 8, 10, 11, 9], [14, 15, 9, 11, 16], [13, 9, 15], [16, 11, 17, 18], [11, 10, 20, 19, 17], [19, 20, 21, 25], [25, 21, 22, 26], [26, 22, 23, 27], [27, 23, 24, 28], [10, 8, 29, 21, 20], [29, 30, 22, 21], [30, 31, 23, 22], [31, 32, 24, 23]], m, { ...vorn, um: .016 });
    mt([[0, 288, 17], [106, 296, 16.5], [103, 312, 13], [0, 305, 12.5]], [[0, 1, 2, 3]], M.black, vorn);
    // Halteflügel mit Durchbruch, Halter zur Gabel
    mt([[262, 704, -23.6], [225, 710, -7], [185, 748, 4], [100, 815, 3], [30, 868, 1], [130, 855, -18], [175, 830, -28], [258, 744, -32]], [[0, 1, 2, 3, 4, 5, 6, 7]], m, { aus: [.6, 0, .8], um: .02 }); mt([[234, 734, -19], [192, 762, -2.5], [158, 792, -.5], [178, 794, -15], [222, 756, -23.5]], [[0, 1, 2, 3, 4]], M.black, { aus: [.6, 0, .8], um: 0, d: .001 });
    teil([[1.066, 1.09, .108], [1.106, 1.097, .11], [1.122, 1.036, .099], [1.08, 1.037, .106]], [[0, 1, 2, 3]], m, { um: .012 }); g.add(...beide(s => group(...[[1.086, 1.082], [1.085, 1.05], [1.101, 1.05]].map(([x, y], i) => rod([x, y, s * .1], [x, y, s * (i ? .109 : .113)], i ? .0045 : .0065, i ? M.black : M.steel, i ? .0045 : .0065, 14)))), rod([1.095, 1.0, 0], [1.15, 1.03, 0], .042, M.black, .062, 28));
    if (dekor && !look) { // Mittelfeld und Seitenstreifen beklebt, mit Schriftzug
      const hell = new THREE.Color(this.kunst.color).getHSL({}).l, auf = std(hell > .5 || hell < .04 ? 0xc3130a : 0xf0f0ed, 0, .3), w = (l, d = 1) => l.map(([u, v, t]) => [u, v, t + d]); auf.side = THREE.DoubleSide;
      mt(w([[0, 112, 4], [98, 107, 3.4], [178, 66, 2.2], [186, 100, 3.6], [201, 250, 13.6], [172, 376, 26], [115, 290, 17.6], [0, 281, 18]]), [[0, 1, 6, 7], [1, 2, 3, 4, 5, 6]], auf, { ...vorn, um: 0, d: .0006 }); mt(w([[214, 96, 2.6], [251, 152, .2], [306, 288, .4], [306, 330, 2], [172, 478, 34], [196, 400, 25], [224, 262, 13]]), [[0, 1, 2, 6], [2, 3, 4, 5, 6]], auf, { ...vorn, um: 0, d: .0006 });
      const n = V(.8225, .569, 0), t = script('Beta', .058, .0145, hell > .5 || hell < .04 ? '#f3f3f0' : '#141517'); t.position.set(...mk(0, 245, 18.5)); t.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1), V(-.569, .8225, 0), n)); g.add(t);
    }
    // Scheinwerferfeld in der Öffnung, dd = Abstand davor
    const F = [[503, 142, 33], [540, 180, 25.5], [622, 142, 18.5], [700, 102, 8], [755, 42, .5], [776, 3, -2.5]], feld = (dd, bauch, mat, nu = 28, nv = 28) => {
      const o = net((u, v) => { const y = F[0][0] + 273 * v, i = Math.min(F.length - 2, F.findLastIndex(f => y >= f[0])), k = (y - F[i][0]) / (F[i + 1][0] - F[i][0]), [w, x] = [1, 2].map(j => lerp_(F[i][j], F[i + 1][j], k)), q = u * 2 - 1; return mk(q * w, y, x + dd + bauch * (1 - q * q) * Math.sin(Math.PI * Math.min(1, v * .85 + .1))); }, nu, nv, mat), a = [];
      for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) { const v = i / nv, y = F[0][0] + 273 * v, f = Math.min(F.length - 2, F.findLastIndex(q => y >= q[0])), w = lerp_(F[f][1], F[f + 1][1], (y - F[f][0]) / (F[f + 1][0] - F[f][0])); a.push(.5 - (j / nu - .5) * w / 180, 1 - v); } o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(a, 2)); return o; };
    if (look?.cross) { // Startnummernfeld statt Scheinwerfer
      const t = dop(std(0xffffff, 0, .4, { map: canvasTex(320, 236, c => { c.fillStyle = '#' + new THREE.Color(look.col).getHexString(); c.fillRect(0, 0, 320, 236); c.fillStyle = look.col === 0x17181a ? '#f2f2ee' : '#16181a'; c.font = 'italic 800 150px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('50', 160, 92); }) })); g.add(own(feld(-1, 5, t), t));
    } else g.add(feld(-3, -9, scheinwerfer()), feld(-1, 9, glas_()), feld(-6, -14, M.black));
    // Kotflügel: Mulde in der Mitte, Grat, Schulter, Kante, Rand; dahinter der Lappen vor dem Kühler
    g.add(...beide(s => strak(KOTFLUEGEL, s, kf, 70)), ...beide(s => strak(LAPPEN, s, kf, 40)));
    if (dekor) { const weiss = std(kf.color.getHSL({}).l > .5 || kf.color.getHSL({}).l < .04 ? 0xc3130a : 0xf0f0ed, 0, .3); weiss.side = THREE.DoubleSide; for (const s of [1, -1]) { g.add(own(strak([[[1.2257, .8932, .0896], [1.2862, .8964, .0945], [1.3603, .8974, .099], [1.4593, .8989, .1015]].map(([x, y, z]) => [x, y, z]), [[1.2361, .8786, .0905], [1.2865, .8853, .0955], [1.3603, .8919, .1], [1.4592, .8959, .102]]], s, weiss, 20), weiss)); const t = script('Beta', .042, .0105, '#141517'); t.position.set(1.262, .888, s * .0945); t.rotation.y = s > 0 ? -.06 : Math.PI + .06; g.add(t); } }
    this.put('maske', g);
  }

  lenker(P, anbau) {
    const lp = P('xlenker'), bar = lp.bar, g = group(), k = M.black, h = bar?.hoch || 0, mitte = [1.025, 1.125], bm = this.tint(lp.id, bar ? ano(bar.col) : M.black, ano);
    const pts = s => [[mitte[0], mitte[1], 0], [mitte[0], mitte[1], s * .06], [mitte[0], mitte[1] + .03 + h * .5, s * .125], [mitte[0] - .02, mitte[1] + .055 + h, s * .19], [mitte[0] - .068, mitte[1] + .045 + h, s * .28], [mitte[0] - .128, mitte[1] + .03 + h, s * .4]];
    this.grips(g, pts, [...anbau, P('bhebel').id], bm);
    for (const s of [-1, 1]) g.add(rod([mitte[0] - .012, 1.06, s * .038], [mitte[0], mitte[1], s * .038], .014, M.silver, .016, 24), box(.042, .034, .026, M.silver, [mitte[0], mitte[1], s * .038], [0, 0, -.4], .012));
    if (bar?.fat) g.add(varTube([...pts(-1).slice(1, 4).reverse(), ...pts(1).slice(1, 4)], [[0, .0112], [.2, .0142], [.8, .0142], [1, .0112]], bm, 80));
    const pol = (w, y, x, r) => { const t = script(bar?.logo || 'Beta', w * .7, w * .175, '#f2f2ee'); t.position.set(x - r - .0008, y, 0); t.rotation.y = -Math.PI / 2; g.add(rod([x, y, -w / 2], [x, y, w / 2], r, M.rubber, r, 28), t); };
    if (bar?.strebe) { const a = pts(1)[3]; g.add(rod([a[0], a[1], -a[2]], [a[0], a[1], a[2]], .0065, bm, .0065, 20), ...[-1, 1].map(s => rod([a[0], a[1], s * (a[2] - .012)], [a[0], a[1], s * (a[2] + .012)], .0155, bm, .0155, 24))); pol(.18, a[1], a[0], .021); } else if (bar) pol(.13, mitte[1] + .02, mitte[0] - .002, .026);
    // Bremspumpe mit Behälter rechts, Kupplungsarmatur links, digitaler Tacho
    const e = s => { const c = curve(pts(s)); return c.getPointAt(1 - .185 / c.getLength()); }, r = e(1), l = e(-1);
    g.add(box(.05, .034, .06, M.silver, [r.x + .026, r.y + .002, r.z - .012], [0, .25, 0], .008), box(.04, .022, .044, M.silver, [r.x + .024, r.y + .024, r.z - .012], [0, .25, 0], .006), box(.032, .003, .034, k, [r.x + .024, r.y + .036, r.z - .012], [0, .25, 0], .001), box(.032, .034, .04, k, [l.x - .004, l.y - .004, l.z + .03], [0, -.25, 0], .008), box(.034, .036, .03, k, [r.x - .006, r.y - .006, r.z - .05], [0, .25, 0], .008));
    for (const s of [-1, 1]) { const q = e(s); g.add(tube([[q.x + .012, q.y - .012, q.z - s * .03], [q.x + .06, q.y - .03, q.z - s * .1], [1.09, 1.08, s * .05], [1.105, .98, s * .045], [1.06, .87, s * .05], [1.0, .8, s * .05]], .0042, k, 50)); }
    const d = group(box(.012, .05, .092, k, null, null, .005), mesh(new THREE.PlaneGeometry(.076, .038), this.anzeige(), [-.0068, .002, 0], [0, -Math.PI / 2, 0])); d.position.set(1.057, 1.143, 0); d.rotation.z = -.55; g.add(d); this.needles = [];
    const sp = P('xspiegel'); if (sp.look === 'ende' || !sp.look) for (const s of [-1, 1]) { // Serienspiegel rund an Stäben
      const c = pts(s).at(-1), q = e(s), m = this.tint(sp.id, sp.look ? ano(0x1a1b1d) : M.black, sp.look ? ano : lac), n = sp.look ? [c[0] - .02, c[1] + .075, c[2] + s * .035] : [q.x + .01, q.y + .2, q.z + s * .06], o = group(rod([.006, 0, 0], [-.008, 0, 0], .036, m, .047, 36), mesh(new THREE.CircleGeometry(.043, 36), M.chrome, [-.0085, 0, 0], [0, -Math.PI / 2, 0]));
      o.position.set(...n); o.rotation.y = -s * .22; g.add(o, tube(sp.look ? [c, [c[0], c[1] + .01, c[2] + s * .024], [n[0] + .006, n[1] - .02, n[2]]] : [[q.x, q.y, q.z], [q.x + .012, q.y + .08, q.z + s * .01], [n[0] + .008, n[1] - .02, n[2]]], .0052, m, 30)); }
    const hs = P('bhand'); if (hs.look) { const m = dop(this.tint(hs.id, std(hs.look.col, 0, .45)).clone()); for (const s of [-1, 1]) { const q = pts(s).at(-1), i = e(s), a = reihe(8, t => { const w = t * 2.1; return [lerp_(q[0] + .02, i.x + .085, Math.sin(w) ** .8), 0, lerp_(q[2] + s * .03, i.z - s * .02, t)]; });
      g.add(own(net((u, v) => { const n = Math.min(6, Math.floor(u * 7)), t = u * 7 - n, A = a[n], B = a[n + 1], b = (v - .5) * (.1 - .035 * u) * (1 - .75 * Math.abs(2 * u - 1) ** 5); return [lerp_(A[0], B[0], t) - 1.6 * b * b, lerp_(q[1], i.y, u) + .008 + b, lerp_(A[2], B[2], t)]; }, 40, 10, m), m), rod([i.x, i.y, i.z - s * .02], [i.x + .08, i.y + .004, i.z - s * .02], .006, k)); } }
    this.put('lenker', g); this.gauge(0, 0);
  }

  anzeige() { this.lcd ||= canvasTex(256, 128, () => {}); return this.lcdM ||= std(0xffffff, 0, .3, { map: this.lcd, emissive: 0xffffff, emissiveIntensity: .35, emissiveMap: this.lcd }); }
  gauge(kmh, rpm) { // Zahlen nur neu malen, wenn sie sich ändern
    const v = Math.round(kmh), r = Math.round(rpm / 500), key = v * 100 + r; if (key === this.lcdZahl || !this.lcd) return; this.lcdZahl = key;
    const c = this.lcd.image.getContext('2d'); c.fillStyle = '#b9c4b0'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#15191a'; c.font = '700 92px "Barlow Condensed", sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(v, 176, 80); c.font = '700 30px "Barlow Condensed", sans-serif'; c.fillText('km/h', 242, 104); for (let i = 0; i < 24; i++) { c.globalAlpha = i < r ? 1 : .15; c.fillRect(12 + i * 9.8, 10, 7, 16); } c.globalAlpha = 1; this.lcd.needsUpdate = true;
  }

  klein(P, anbau) { // Licht hinten, Blinker, Kennzeichen, Rasten, Deckel, Schläuche, Kettenschutz
    const g = group(), vorn = group(), k = M.black, bl = !P('xblinker').look; // vorn = sitzt an Gabel und Schwinge
    g.add(kantig([[-.405, .893, .052], [-.405, .872, .052], [-.418, .872, .05], [-.418, .892, .05]], [[0, 1, 2, 3]], 1, k, { um: .104 }), box(.055, .033, .1, k, [-.385, .8835, 0], null, .004));
    { const f = shape([[-.052, .002], [-.048, .0085], [-.038, .0115], [.038, .0115], [.048, .0085], [.052, .002], [.046, -.0065], [.016, -.0095], [0, -.0135], [-.016, -.0095], [-.046, -.0065]]), rot = std(0x9c0d08, .1, .12, { emissive: 0xff1408, emissiveIntensity: .12 }), led = std(0xff3a24, 0, .3, { emissive: 0xff2412, emissiveIntensity: .8 }), l = plate(f, .024, rot, .003); l.rotation.y = -Math.PI / 2; // schmales LED-Rücklicht, unten in der Mitte spitz
      const h = group(l, ...[-1, 1].flatMap(s => [rod([-.0125, .0015, s * .039], [-.0135, .0015, s * .039], .0078, M.silver, .0078, 24), rod([-.013, .0015, s * .039], [-.0145, .0015, s * .039], .0058, led, .0052, 20), ...reihe(5, u => box(.0015, .0042, .0042, led, [-.0132, .001 - .0035 * (1 - u), s * (.004 + u * .022)], null, .001))])); h.position.set(-.424, .8835, 0); h.rotation.z = .06; g.add(h); }
    const kz = anbau.includes('xkz'); if (kz) { const T = TRAEGER[0], pl = dop(M.plastic.clone()), bahn = (l, b) => net((x, v) => { const t = v * (l.length - 1.001), i = Math.floor(t), a = l[i].map((q, j) => q + (l[i + 1][j] - q) * (t - i)); return [a[0], a[1], a[2] * (x * 2 - 1) * b]; }, 6, 30, pl); // Arm als Rinne, darauf das Schild
      for (const s of [1, -1]) g.add(kantig(T, TRAEGER[2], s, pl, { um: .006 })); g.add(bahn([T[1], T[2], T[3], T[4], T[7]], 1));
      const h = group(box(.004, .134, .109, k, null, null, .001), mesh(new THREE.PlaneGeometry(.105, .13), plateMat('RR5'), [-.0032, 0, 0], [0, -Math.PI / 2, 0])); h.position.set(-.4735, .8, 0); h.rotation.z = -.57; g.add(h, box(.03, .012, .05, k, [-.43, .858, 0], [0, 0, -.6], .004)); }
    if (bl) for (const s of [-1, 1]) { // orange Blinker, nach außen spitz
      const bk = (x, y, z, n) => { const w = [[.017, .004], [.006, .016], [-.014, .014], [-.018, 0], [-.012, -.013], [.006, -.014]], ring = (q, f, d = 0) => w.map(([a, b]) => [x + (a * f + d) * n, y + b * f * n, s * (z + q * n)]); return group(fass([ring(-.004, .7), ring(.002, .8)], k, .001), fass([ring(.002, .8), ring(.016, 1), ring(.042, .74, -.002), ring(.062, .18, -.006)], M.orange, .002)); };
      vorn.add(rod([1.085, 1.05, s * .105], [1.11, 1.05, s * .14], .006, k), bk(1.112, 1.05, .14, 1)); g.add(rod([-.339, .8725, s * .068], [-.339, .871, s * .108], .0065, k), box(.032, .016, .012, k, [-.339, .873, s * .071], null, .004), bk(-.339, .871, .108, .9));
    }
    const ra = P('brast'), rm = ra.look == null ? M.steel : this.tint(ra.id, ano(ra.look), ano); for (const s of [-1, 1]) { // gezackte Rasten
      const f = shape([[-.026, -.034], [.026, -.034], [.022, .03], [-.022, .03]]); f.holes.push(new THREE.Path().setFromPoints([[-.017, -.026], [-.015, .022], [.015, .022], [.017, -.026]].map(q => new THREE.Vector2(...q)))); const o = plate(f, .014, rm, .002); o.rotation.x = Math.PI / 2; o.position.set(.435, .275, s * .152); g.add(o); if (s > 0) o.rotation.z = Math.PI; for (let i = 0; i < 5; i++) for (const x of [-.02, .02]) g.add(box(.006, .01, .006, rm, [.435 + x, .285, s * (.13 + i * .011)], null, .002)); g.add(box(.006, .008, .05, rm, [.435, .277, s * .152], null, .002));
    }
    { // Kupplungsdeckel mit Schriftzug, sitzt außen auf dem Motordeckel
      const d = P('bdeckel'), dm = d.look == null ? k : this.tint(d.id, ano(d.look), ano), o = group(rod([.575, .37, .086], [.575, .37, .1005], .064, dm, .0615, 60), rod([.575, .37, .1], [.575, .37, .1035], .0585, dm, .056, 60), ...[.3, 2.3, 4.4].map(a => rod([.575 + Math.cos(a) * .0605, .37 + Math.sin(a) * .0605, .1], [.575 + Math.cos(a) * .0605, .37 + Math.sin(a) * .0605, .1035], .0035, M.steel, .0035, 6))), t = script(d.look == null ? 'Beta' : 'VOCA', .07, .0175, '#e8e8e4'), u = script(d.look == null ? 'FACTORY' : 'RACING', .05, .0125, '#c9ccce'); t.position.set(.575, .38, .104); u.position.set(.575, .36, .104); o.add(t, u); this.put('kdeckel', o, this.slots.deckelR); }
    const sl = P('bschlauch'), sm = sl.look == null ? M.rubber : this.tint(sl.id, lac(sl.look)); for (const [q, r] of [[[[.71, .585, -.03], [.76, .64, -.045], [.83, .71, -.055], [.89, .755, -.055]], .0125], [[[.9, .76, -.05], [.89, .78, 0], [.9, .76, .05]], .011], [[[.634, .466, -.074], [.655, .47, -.1], [.74, .47, -.1], [.83, .51, -.08], [.888, .592, -.058]], .0115]]) g.add(tube(q, r, sm, 40), ...[q[0], q.at(-1)].map((e, i) => { const a = V(...e), b = V(...(i ? q.at(-2) : q[1])).sub(a).normalize(); return rod(a.clone().addScaledVector(b, .006), a.clone().addScaledVector(b, .014), r + .0018, M.steel, r + .0018, 24); }));
    { const c = P('bkschutz'), cm = c.look == null ? M.plastic : this.tint(c.id, ano(c.look), ano), o = plate(shape([[.47, .462], [.38, .464], [.1, .46], [-.02, .438], [-.01, .423], [.1, .438], [.38, .441], [.47, .441]]), .03, cm, .004); o.position.z = -.088; vorn.add(o);
      const e = plate(shape([[.06, .305], [.1, .225], [.19, .248], [.22, .33], [.17, .335], [.09, .32]]), .024, cm, .003); e.position.z = -.088; vorn.add(e); }
    this.put('klein', g); this.put('vorn', vorn);
  }
}
const TITAN = std(0x8f8a82, .72, .4), k_ = M.black, lerp_ = (a, b, t) => a + (b - a) * t;
let _g; const glas_ = () => _g ||= dop(std(0xffffff, 0, .05, { transparent: true, opacity: .07 }));
let _s; const scheinwerfer = () => _s ||= std(0xffffff, .5, .16, { side: THREE.DoubleSide, map: canvasTex(512, 376, (c, w, h) => { // oben senkrecht gerippter Spiegel, Birne mit Kappe, unten glatte Facetten und das gerippte Dreieck
  const form = (f, p) => { c.fillStyle = f; c.beginPath(); p.forEach(q => c.lineTo(q[0] * w, q[1] * h)); c.fill(); }, rund = (r, f, x = w / 2, y = h * .43) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  c.fillStyle = '#c3cbd0'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { const t = i / 46, q = Math.sin(i * 2.4) * .5 + Math.sin(i * 5.7) * .5; c.fillStyle = q > .25 ? `rgba(255,255,255,${.35 + q * .5})` : `rgba(48,55,60,${.1 + Math.abs(q) * .45})`; c.fillRect((.1 + t * .8) * w, 0, w / 46 * (.5 + Math.abs(q) * .5), h * (.52 - .1 * Math.abs(t - .5))); }
  form('#8d979d', [[0, 0], [.16, 0], [.2, .5], [.1, .5]]); form('#8d979d', [[1, 0], [.84, 0], [.8, .5], [.9, .5]]); form('rgba(255,255,255,.75)', [[.02, .05], [.1, .02], [.16, .42], [.12, .46]]); form('rgba(255,255,255,.75)', [[.98, .05], [.9, .02], [.84, .42], [.88, .46]]);
  form('#5d676d', [[.1, .5], [.42, .56], [.42, .82], [.26, .74]]); form('#6b757b', [[.9, .5], [.58, .56], [.58, .82], [.74, .74]]); form('#eef2f4', [[.16, .54], [.32, .56], [.4, .78], [.3, .74]]); form('#dfe5e8', [[.84, .54], [.68, .56], [.6, .78], [.7, .74]]); form('#aeb7bc', [[.42, .56], [.58, .56], [.56, .84], [.44, .84]]);
  form('#e6ebed', [[.26, .72], [.5, .86], [.74, .72], [.5, 1.02]]); c.strokeStyle = 'rgba(110,120,126,.55)'; c.lineWidth = 2; for (let i = 0; i < 18; i++) { const x = (.28 + i * .026) * w, k = Math.abs(i - 8.5) / 8.5; c.beginPath(); c.moveTo(x, h * (.87 - .13 * k)); c.lineTo(x, h * (1 - .22 * k)); c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.beginPath(); c.moveTo(.1 * w, .515 * h); c.lineTo(.9 * w, .515 * h); c.stroke();
  rund(54, 'rgba(60,68,74,.5)'); rund(47, '#6e777d'); rund(41, '#d6dcdf'); rund(33, '#3a4247'); rund(28, '#b9b4bb'); rund(9, '#f4f5f6', w / 2 - 8, h * .43 - 9);
}) });
