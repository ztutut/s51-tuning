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
const HEISS = [[0, 0xc79a4a], [.06, 0x9a6fae], [.12, 0x5f7fc0], [.2, 0xb9a77a], [.32, 0xd9d9d6]], BRONZE = [[0, 0xa89a80], [.2, 0x9a8f7c], [1, 0xa39d92]];
const FELD = { x: -.42, y: .5, w: 1.5, h: .46 }; // Seitenansicht in Metern, darauf liegen die UV der Verkleidung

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
const SERIE = [[.788, .25, .084, .0225], [.777, .305, .094, .0245], [.772, .352, .1, .034, 1], [.765, .38, .104, .0415], [.751, .417, .11, .0465], [.727, .454, .115, .0485], [.695, .485, .118, .048], [.659, .511, .117, .0425], [.622, .526, .111, .0345], [.586, .531, .1, .025], [.55, .53, .084, .0165, 1], [.5, .528, .062, .0125], [.45, .527, .05, .0125], [.395, .53, .055, .0125], [.335, .535, .082, .0125], [.28, .542, .118, .0125], [.24, .552, .14, .0125]];
const HOCH = b => [[.727, .444, 0, .0155], [.785, .424, .008, .0155], [.835, .39, .022, .016], [.858, .335, .045, .0175], [.845, .285, .068, .0195], [.81, .27, .086, .023, 1], [.783, .305, .096, .029], [.772, .356, .102, .036, 1], [.751, .417, .112, b * .9, 2], [.727, .454, .118, b, 2], [.695, .485, .121, b, 1], [.659, .511, .119, b * .87, 2], [.622, .526, .112, b * .68, 2], [.586, .531, .1, b * .47], [.55, .53, .084, .017, 1], [.5, .528, .062, .0125], [.45, .527, .05, .0125], [.395, .53, .055, .0125], [.335, .535, .082, .0125], [.28, .542, .118, .0125], [.235, .553, .144, .0125]];
// Tief verlegt nach dem Foto eines Voca: vor dem Motor nach unten, die Birne liegt unter der Fußraste, dahinter ein kurzer Endtopf
const TIEF = b => [[.727, .444, 0, .0155], [.79, .43, .004, .0155], [.842, .39, .018, .016], [.86, .328, .04, .0175], [.844, .258, .066, .0195], [.8, .213, .088, .024, 1], [.748, .199, .1, .034, 1], [.695, .195, .106, b * .85, 2], [.645, .194, .109, b, 1], [.59, .194, .11, b, 1], [.535, .197, .11, b * .85, 2], [.48, .203, .111, b * .58, 2], [.43, .212, .113, b * .34], [.39, .221, .117, .0145, 1], [.335, .236, .127, .012], [.275, .257, .141, .012], [.215, .283, .151, .0125]];
const PROFIL = [[.05, -.014], [.01, .043], [-.04, .03], [-.05, -.01], [-.018, -.042], [.036, -.04]]; // Endtopf der Serie: [hoch, außen]
const serientopf = (a, b) => { // kantiges Alu, schräg abgeschnittenes Endstück, schwarzer Kunststoff als Hitzeschutz
  const X = V(...b).sub(V(...a)).normalize(), Z = V(0, 0, 1).addScaledVector(X, -X.z).normalize(), Y = Z.clone().cross(X), ring = (u, k, q = 0) => PROFIL.map(([h, z]) => [u + q * h, -h * k, z * k]), g = group();
  const auf = (i, u, w) => { const p = PROFIL[i], n = PROFIL[i + 1], h = p[0] + (n[0] - p[0]) * w, z = p[1] + (n[1] - p[1]) * w; return [u, -h * 1.05, z * 1.05]; };
  g.add(fass([ring(0, .45), ring(.055, 1), ring(.408, 1, .2)], M.alu), fass([ring(.411, 1.008, .2), ring(.487, .62, .7)], M.silver), fass([ring(.4872, .43, .7), ring(.4885, .43, .7)], M.blackHot, .001), rod([-.03, 0, 0], [.004, 0, 0], .0165, M.rubber, .0175, 24));
  g.add(kantig([auf(1, .03, .12), auf(1, .19, .1), auf(1, .315, .55), auf(1, .3, 1), auf(1, .015, 1), auf(2, .27, .7), auf(2, .02, .7)], [[0, 1, 2, 3, 4], [4, 3, 5, 6]], 1, dop(M.plastic.clone()), { aus: [0, 1, 1], um: .004 }), ...[[.09, .5], [.275, .6]].map(([u, w]) => { const p = auf(1, u, w); return rod(p, [p[0], p[1] + .0016, p[2] + .0036], .0055, M.steel, .0055, 18); }));
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); g.position.set(...a); return g;
};

// Scheibe mit Wellen- oder Zahnrand und Löchern
const lochscheibe = (r, innen, rand, lochreihe, d, mat) => {
  const s = new THREE.Shape(rand.map(([q, a]) => new THREE.Vector2(Math.cos(a) * (r + q), Math.sin(a) * (r + q))));
  s.holes.push(new THREE.Path().absarc(0, 0, innen, 0, 6.2832, true)); for (const [q, a, l] of lochreihe) s.holes.push(new THREE.Path().absarc(Math.cos(a) * q, Math.sin(a) * q, l, 0, 6.2832, true));
  return plate(s, d, mat, .0004);
};
const bremsscheibe = r => { const n = 10; return group(lochscheibe(r, r - .03, reihe(160, i => [.0045 * Math.sin(i * 6.2832 * n), i * 6.2832]), Array.from({ length: 30 }, (_, i) => [r - .009 - (i % 3) * .0065, i / 30 * 6.2832, .003]), .004, M.steel), ...Array.from({ length: 5 }, (_, i) => { const a = i * 1.2566, o = box(r - .06, .014, .005, M.black, [Math.cos(a) * (r / 2 + .002), Math.sin(a) * (r / 2 + .002), 0], [0, 0, a], .003); return o; })); };
const kettenrad = (z, mat) => { const r = .0021 * z; return lochscheibe(r, r * .5, reihe(z * 4, i => [.0035 * Math.cos(i * 6.2832 * z), i * 6.2832]), Array.from({ length: 8 }, (_, i) => [r * .76, i * .7854, r * .13]), .006, mat); };

export const BBUILD = {
  ...XBUILD,
  zylinder(p) { const g = XBUILD.zylinder(p); g.remove(...g.children.slice(-2)); return g; }, // ohne den Schlauch der Aerox
  vergaser(p) { const g = BUILD.vergaser(p); g.scale.multiplyScalar(.82 + (p.d - 12) * .012); return g; },
  auspuff(p, esd) {
    const { type, mat, belly = .055, seg, tief } = p.look, g = group(box(.05, .007, .06, M.steel, [.728, .443, 0], [0, 0, LAGE + Math.PI / 2], .003)), m = mat === 'black' ? M.blackHot : mat === 'steel' ? M.heat : mat === 'chrom' ? M.chrome : M.heatRaw, ton = ['black', 'chrom'].includes(mat) ? null : HEISS;
    if (type === 'serie') {
      const r = rohr(SERIE, M.heatRaw, BRONZE, .8), { c, t } = r; g.add(r, rod([.727, .444, 0], [.79, .421, 0], .0185, M.raw, .021, 28));
      for (const p of [[[.785, .423, .014], [.815, .409, .02], [.843, .378, .026], [.854, .325, .035], [.846, .275, .05], [.823, .25, .066], [.802, .25, .078], [.784, .285, .09]], [[.785, .423, -.014], [.828, .409, -.02], [.866, .37, -.016], [.879, .305, .002], [.866, .24, .03], [.833, .212, .058], [.802, .222, .076], [.784, .27, .09]]]) g.add(rohr(p.map(q => [...q, .0165]), M.heatRaw, BRONZE, .85));
      const n = c.getTangentAt(t[2]), k = V(...SERIE[2]); for (const [d, q] of [[-.007, .0415], [.003, .0425]]) g.add(rod(k.clone().addScaledVector(n, d), k.clone().addScaledVector(n, d + .005), q, M.raw, q, 40)); // Schelle mit drei Schrauben
      const um = (x, a, r) => { const p = c.getPointAt(x), d = c.getTangentAt(x), u = V(0, 0, 1).addScaledVector(d, -d.z).normalize(), w = d.clone().cross(u); return p.addScaledVector(u, Math.cos(a) * r).addScaledVector(w, Math.sin(a) * r); }, rad = x => { const i = Math.max(1, t.findIndex(q => q >= x)); return SERIE[i - 1][3] + (SERIE[i][3] - SERIE[i - 1][3]) * (x - t[i - 1]) / (t[i] - t[i - 1]); };
      for (const a of [-.7, .9, 2.6]) { const o = um(t[2], a, .0465); g.add(rod(o.clone().addScaledVector(n, -.014), o.clone().addScaledVector(n, .014), .0042, M.steel, .0042, 10), rod(o.clone().addScaledVector(n, .006), o.clone().addScaledVector(n, .012), .0075, M.steel, .0075, 6)); }
      g.add(tube(reihe(26, u => um(t[2] + (t[10] - t[2]) * u, 1.02, rad(t[2] + (t[10] - t[2]) * u) + .0004)), .0014, M.raw, 90)); // Naht der beiden Halbschalen
      const von = t[3] - .004, bis = t[8] + .02; g.add(net((u, v) => { const x = von + (bis - von) * u, b = Math.sin(Math.PI * Math.min(.94, u * .9 + .1)) ** .45; return um(x, .02 + (v - .5) * 1.7 * b, rad(x) + .006 * Math.sin(Math.PI * v) ** .25).toArray(); }, 44, 16, DUNKEL)); // Hitzeblech
      for (const u of [.2, .82]) { const x = von + (bis - von) * u, o = um(x, .02, rad(x) + .004); g.add(rod(o, um(x, .02, rad(x) + .0105), .0058, M.steel, .0052, 6)); }
    } else g.add(rohr((tief ? TIEF : HOCH)(belly).map(q => (q[4] === 2 && !seg ? q.slice(0, 4) : q)), m, ton, mat === 'steel' ? 1 : .62));
    for (const s of [-1, 1]) g.add(spring([.732, .449, s * .024], [.788, .43, s * .024], .0042, 8, .0011, M.steel)); // Federn halten den Krümmer
    const topf = esd || p.look.esd, A = tief ? [.213, .284, .1515] : [.235, .556, .148], B = tief ? [-.06, .415, .158] : [-.185, .842, .148], q = t => A.map((v, i) => v + (B[i] - v) * t);
    if (type === 'serie' && !esd) g.add(serientopf([.243, .551, .143], B)); // eigene Form, erst ein Zubehörtopf ist rund
    else g.add(esdTopf(q(.03), B, tief ? { ...topf, r: .031, l: .25 } : { ...topf, r: .043, l: .4 }), ...(tief ? [.42, .74] : [.62, .7]).map(t => rod(q(t), q(t + (tief ? .045 : .03)), tief ? .0326 : .0452, M.steel, tief ? .0326 : .0452, 44)));
    g.add(tief ? tube([[.098, .352, .13], [.12, .4, .122], [.16, .45, .1]], .005, M.black, 16) : box(.02, .055, .01, M.steel, [-.03, .78, .11], [0, 0, .3]));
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
const S = ['seiten'], DUNKEL = dop(std(0x5b5753, .85, .4));
export const BMOUNT = {
  zylinder: { put: g => zyl(g, 0), out: [.05, .05, -.35], bolts: [[.65, .43, -.05], [.7, .41, -.05], [.69, .5, -.04]], at: [.67, .47, -.05], punkt: [.69, .47, .05], cam: [.2, .1, -.95], ghost: ['auspuff'] },
  kopf: { put: g => zyl(g, .0935), out: [.1, .02, -.35], bolts: [[.67, .52, -.04], [.73, .5, -.04], [.7, .53, -.03]], at: [.7, .53, -.05], punkt: [.73, .56, .05], cam: [.25, .15, -.95], ghost: ['auspuff'] },
  stutzen: { put: an(.545, .455, 0, .75), out: [-.02, .02, -.3], bolts: [[.55, .47, -.026], [.53, .445, -.026]], at: [.54, .47, -.03], cam: [-.15, .2, -.95], ghost: S },
  vergaser: { put: an(.49, .505, 0, -.25), out: [-.02, .02, -.35], bolts: [[.515, .5, -.03], [.465, .51, -.03]], at: [.49, .51, -.05], punkt: [.49, .5, .05], cam: [-.1, .2, -.95], ghost: S },
  filter: { put: (g, p) => { an(.4, p.look.type === 'box' ? .56 : .525, 0, -.25)(g); return g; }, out: [-.03, .02, -.35], bolts: [[.42, .54, -.04]], at: [.38, .56, -.07], punkt: [.36, .65, .1], cam: [-.2, .2, -.95], ghost: S },
  auspuff: { put: g => g, out: [.02, -.05, .4], bolts: [[.728, .444, .03], [.23, .55, .19], [-.03, .78, .19]], at: [.4, .55, .14], cam: [.1, .08, 1.35] },
  tief: { put: g => g, out: [.02, -.05, .4], bolts: [[.728, .444, .03], [.39, .221, .14], [.05, .36, .19]], at: [.45, .28, .15], cam: [.1, .1, 1.35] }, // tief verlegter Auspuff
  zuendung: { put: g => { g.rotation.y = Math.PI; g.position.set(KW[0] + .025, KW[1], -.05); return g; }, out: [0, 0, -.3], bolts: [[.59, .38, -.1], [.665, .32, -.1]], at: [.625, .345, -.11], punkt: [.6, .36, .1], cam: [.1, .08, -.9], ghost: ['deckelL'] },
  kupplung: { put: an(.575, .37, .045), out: [0, 0, .3], bolts: [[.55, .39, .1], [.6, .35, .1]], at: [.575, .37, .11], cam: [-.1, .08, .9], ghost: ['deckelR', 'auspuff'] },
  getriebe: { put: an(...RITZEL), out: [0, 0, -.3], bolts: [[RITZEL[0], RITZEL[1], -.1], [0, RH, -.1]], at: [.36, .37, -.1], cam: [0, .08, -1.15], ghost: ['deckelL'] },
};
for (const [k, m] of Object.entries(BMOUNT)) if (k !== 'getriebe') { m.at = platz(m.at); m.bolts = m.bolts.map(platz); if (m.punkt) m.punkt = platz(m.punkt); }

export function rad(rim, vorn, kranz, spk = 0x1b1c1e) {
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
  g.add(A(latheZ([[r0, -b], [r0 + .006, -b + .002], [r0 + .004, -b + .006], [r0 - .012, -b + .01], [r0 - .02, -b * .4], [r0 - .022, 0], [r0 - .02, b * .4], [r0 - .012, b - .01], [r0 + .004, b - .006], [r0 + .006, b - .002], [r0, b], [r0 - .016, b - .006], [r0 - .028, b * .35], [r0 - .03, 0], [r0 - .028, -b * .35], [r0 - .016, -b + .006], [r0, -b]], dop(m), 88)));
  if (!guss) for (const s of [-1, 1]) g.add(latheZ([[r0 - .0035, s * (b + .0012)], [r0 - .0075, s * (b - .0008)]], dop(std(0xd8260e, 0, .4)), 96)); // roter Ring auf dem Horn
  g.add(A(rod([0, 0, -.05], [0, 0, .05], .026, m, .026, 32)), ...[-1, 1].map(s => A(rod([0, 0, s * .026], [0, 0, s * .036], .041, m, .041, 36))), rod([0, 0, -.095], [0, 0, .095], .0085, M.steel));
  const sp = group();
  if (guss) { const f = shape([[.03, -.019], [.075, -.012], [.13, -.018], [.194, -.036], [.196, -.022], [.14, -.004], [.14, .004], [.196, .022], [.194, .036], [.13, .018], [.075, .012], [.03, .019]]); for (let i = 0; i < 5; i++) { const a = A(plate(f, .026, m, .005, 3)); a.rotation.z = i * 1.2566 + .3; sp.add(a); } }
  else {
    const sm = std(spk, .4, .45), dick = spk === 0x1b1c1e ? .0017 : .0032, ms = [], o = new THREE.Object3D(), ri = r0 - .024;
    for (let i = 0; i < 36; i++) { const s = i % 2 ? 1 : -1, l = (i >> 1) % 2 ? 1 : -1, a = i / 36 * 6.2832, h = a + l * 1.05, p = V(Math.cos(h) * .038, Math.sin(h) * .038, s * .031), q = V(Math.cos(a) * ri, Math.sin(a) * ri, s * .005), d = q.clone().sub(p); o.position.copy(p).addScaledVector(d, .5); o.scale.set(1, d.length(), 1); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.updateMatrix(); ms.push(o.matrix.clone()); }
    sp.add(own(inst(new THREE.CylinderGeometry(dick, dick, 1, 6), sm, ms), sm));
  }
  const d = bremsscheibe(vorn ? .13 : .11); d.position.z = vorn ? -.058 : .066; g.add(d); // vorn links, hinten rechts
  if (!vorn) { const km = kranz.col === 0x6f7275 ? M.steel : ano(kranz.col), k = kettenrad(51, km); k.position.z = -.088; g.add(k, A(rod([0, 0, -.036], [0, 0, -.086], .036, m, .058, 32))); }
  const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(guss ? rim.rim : 0x5a5c5e).multiplyScalar(.6), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), blur = own(mesh(new THREE.RingGeometry(.04, r0 - .028, 48), bm), bm); blur.castShadow = blur.visible = false;
  g.add(sp, blur); g.userData = { blur, spokes: sp, R }; return g;
}

// Verkleidung rechts, Ecken [x, y, z] von der entzerrten Seitenansicht abgelesen; links gespiegelt
const KRAGEN = [ // Kühlerspoiler: Arm zur Sitzbank, Haken am Tank, Fläche vor dem Kühler
  [[.405, .786, .104], [.557, .829, .11], [.592, .799, .126], [.7785, .776, .15], [.47, .766, .117], [.5, .768, .121], [.808, .728, .16], [.47, .753, .103], [.495, .747, .105], [.801, .717, .143], [.82, .786, .152], [.859, .826, .142], [.908, .805, .163], [.86, .767, .168], [.935, .797, .17], [.75, .851, .124], [.778, .866, .116], [.865, .87, .108], [.94, .855, .118], [1.0535, .788, .13], [.943, .839, .138], [1.036, .776, .15], [1.018, .769, .163], [.872, .568, .151], [.853, .55, .142], [.815, .54, .136], [.828, .687, .148], [.826, .71, .155], [1.046, .769, .124], [.88, .56, .122]],
  [[0, 1, 2, 5, 4], [2, 3, 6, 5], [4, 5, 8, 7], [5, 6, 9, 8], [10, 11, 12, 13], [3, 10, 13], [3, 13, 6], [13, 12, 14, 6], [15, 16, 17, 20, 14, 12, 11], [17, 18, 19, 21, 20], [20, 21, 22, 14], [6, 14, 22, 23, 24, 25, 26, 27], [22, 21, 19, 28, 29, 23], [23, 29, 24]]];
const HECK = [ // Seitenteil vom Kennzeichen bis unter die Sitzbank
  [[-.402, .9, .046], [-.24, .906, .07], [-.021, .891, .097], [-.014, .866, .107], [-.019, .84, .113], [-.085, .845, .094], [-.14, .854, .083], [-.242, .866, .062], [-.398, .888, .045], [.015, .89, .098], [.14, .846, .106], [.25, .816, .11], [.398, .787, .104], [.108, .798, .128], [.231, .765, .136], [.277, .717, .127], [.324, .764, .124], [.468, .753, .105], [.42, .727, .108], [-.057, .83, .101], [-.038, .7925, .103], [-.026, .77, .103], [-.009, .753, .103], [.049, .711, .107], [.081, .684, .109], [.1, .672, .11], [.139, .666, .116], [.22, .686, .121], [.162, .604, .1], [.185, .595, .1], [.238, .58, .1], [.256, .5755, .1], [.261, .586, .1], [.256, .608, .104]],
  [[0, 1, 7, 8], [1, 2, 3, 4, 5, 6, 7], [2, 9, 10, 13, 4, 3], [10, 11, 14, 13], [11, 12, 16, 14], [16, 12, 17, 18, 15, 14], [4, 13, 14, 15, 27, 26, 25, 24, 23, 22, 21, 20, 19, 5], [25, 26, 27, 33, 32, 31, 30, 29, 28]]];
const BOX = [ // schwarze Deckel am Luftfilterkasten
  [[.215, .684, .1], [.28, .712, .106], [.42, .732, .102], [.455, .722, .096], [.44, .68, .096], [.4, .62, .096], [.365, .57, .094], [.345, .53, .092], [.335, .495, .088], [.285, .46, .084], [.262, .505, .087], [.243, .565, .093], [.25, .606, .098], [.36, .622, .114]],
  [[0, 1, 13, 6, 7, 8, 9, 10, 11, 12], [1, 2, 3, 4, 5, 13], [13, 5, 6]]];
const TANK = [ // Tankverkleidung über dem Arm: große Fläche, heller Streifen, dunkle Tasche hinter dem Haken
  [[.557, .823, .1], [.6, .846, .104], [.708, .872, .106], [.755, .85, .112], [.8, .838, .116], [.795, .797, .126], [.63, .798, .122], [.592, .8, .114], [.782, .783, .136], [.86, .828, .112], [.857, .815, .112], [.828, .791, .116], [.725, .882, .1], [.782, .872, .1]],
  [[0, 1, 2, 3, 4, 5, 6, 7], [7, 6, 5, 8], [2, 12, 13, 3]], [[4, 9, 10, 11, 8, 5]]];
const DECKEL = [ // Haube über dem Tank, reicht bis zur Mitte
  [[.705, .879, 0], [.835, .9, 0], [.868, .866, 0], [.722, .882, .055], [.838, .896, .05], [.872, .868, .045], [.735, .882, .088], [.85, .888, .082], [.738, .878, .1], [.868, .878, .094], [.732, .875, .102], [.79, .87, .107], [.866, .872, .104], [.88, .866, .07]],
  [[0, 1, 4, 3], [1, 2, 5, 4], [3, 4, 7, 6], [6, 7, 9, 8], [4, 5, 13, 9, 7], [8, 9, 12, 11, 10], [9, 13, 12]]];
const KEIL = [ // unterer Teil des Tanks, schaut unter dem Arm hervor
  [[.487, .74, .096], [.499, .756, .09], [.757, .716, .134], [.747, .697, .138], [.722, .64, .128], [.711, .627, .12], [.645, .622, .115], [.597, .638, .106], [.54, .692, .1], [.798, .715, .118], [.808, .702, .114], [.808, .672, .106], [.795, .635, .1]],
  [[1, 2, 3, 0], [0, 3, 4, 5, 6, 7, 8], [2, 9, 10, 11, 12, 4, 3]]];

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
      add(tube([[.56, .715, s * .076], [.72, .765, s * .06], [.88, .84, s * .036], [.985, .91, s * .016]], .0165, f, 40), tube([[1.005, .865, 0], [.97, .72, s * .03], [.91, .56, s * .055], [.862, .425, s * .068], [.8, .305, s * .075], [.735, .26, s * .076], [.66, .252, s * .076], [.52, .252, s * .076]], .0145, f, 70, .4));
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
    // Tankkern, Tankdeckel in der Mulde vor der Haube, Kühler mit Lamellen
    kleid(loft([[.46, .75, .1, .05, 3], [.5, .75, .15, .1, 3], [.58, .75, .17, .18, 3], [.7, .74, .185, .25, 3.4], [.8, .745, .19, .22, 3.4], [.88, .755, .19, .17, 3.2], [.95, .775, .15, .12, 3], [1.0, .79, .08, .07, 3]], M.plastic, { nx: 50, nt: 48 }));
    kleid(rod([.888, .825, 0], [.9, .858, 0], .033, k, .029, 36), rod([.9, .858, 0], [.902, .865, 0], .019, M.steel, .017, 28), tube([[.901, .862, 0], [.912, .91, .01], [.93, .95, .02], [.95, .985, .02]], .004, k, 20));
    for (const s of [-1, 1]) { const c = group(box(.028, .2, .078, k, null, null, .004)); for (let i = 0; i < 13; i++) c.add(box(.004, .004, .072, M.plastic, [.016, -.084 + i * .014, 0], [0, 0, .6], .001)); for (const y of [-.104, .104]) c.add(box(.034, .018, .08, k, [0, y, 0], null, .006)); c.position.set(.925, .69, s * .058); c.rotation.z = .42; add(c); }
    // Verkleidung beidseits
    const sd = group(); for (const s of [1, -1]) {
      const m = this.lackS[s > 0 ? 0 : 1];
      kleid(kantig(...KRAGEN, s, m, { um: .02 }), kantig(...HECK, s, m, { um: .02 }), kantig(TANK[0], TANK[1], s, grau), kantig(TANK[0], TANK[2], s, p), kantig(...DECKEL, s, grau, { aus: [0, 1, .3], um: .012 }), kantig(...KEIL, s, p, { um: .03 }));
      for (const [x, y, z] of [[.797, .855, .1235], [.206, .636, .111], [.44, .717, .102], [.5, .716, .097], [.325, .553, .095]]) kleid(rod([x, y, s * (z - .006)], [x, y, s * (z + .002)], .0078, k, .007, 18), rod([x, y, s * z], [x, y, s * (z + .0032)], .0042, M.steel, .0042, 6));
      sd.add(kantig(...BOX, s, grau));
    } this.put('seiten', sd);
    // Heck: Abdeckung zwischen den Seitenteilen, Innenkotflügel
    const grat = HECK[0].slice(0, 3).concat([HECK[0][9]]); kleid(net((x, v) => { const t = v * 2.999, i = Math.floor(t), a = grat[i].map((q, j) => q + (grat[i + 1][j] - q) * (t - i)), q = x * 2 - 1; return [a[0], a[1] + (.008 + .014 * Math.min(1, v * 2)) * (1 - Math.abs(q) ** 2.4), a[2] * q]; }, 20, 30, this.kunst), net((x, v) => { const q = x * 2 - 1, X = -.4 + v * .57, y = .879 - .012 * v - Math.max(0, v - .55) * .3; return [X, y - .012 * q * q, q * (.044 + .06 * Math.min(1, v * 1.4))]; }, 12, 20, p));
    add(shell([[-.23, .872, -.22, .85, .1], [-.12, .845, -.12, .81, .13], [.05, .755, .03, .72, .15], [.2, .62, .17, .6, .16], [.3, .47, .27, .47, .15]], p, { nx: 40 }));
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
      add(rod(P(.285, z), P(.59, z), .027, k_, .0275, 32), rod(P(.583, z), P(.606, z), .0305, k_, .031, 32), rod(P(.606, z), P(.616, z), .031, k_, .024, 32), rod(P(.6, z), P(1.06, z), .02, M.chrome, .02, 32), rod(P(1.055, z), P(1.088, z), .024, M.aluDark, .022, 28), rod(P(1.088, z), P(1.093, z), .012, M.steel, .012, 6));
      add(rod(P(.847, z), P(.885, z), .0285, M.silver, .0285, 32), box(.03, .026, .02, M.silver, [gabel(.866) - .034, .86, s * .112], [0, 0, -.46], .006), rod([gabel(.866) - .036, .859, s * .12], [gabel(.866) - .036, .859, s * .127], .0075, M.steel, .0075, 18), rod(P(1.04, z), P(1.075, z), .0285, M.silver, .0285, 32)); }
    for (const [y, m] of [[.866, M.silver], [1.058, M.silver]]) { const q = box(.062, .034, .19, m, [gabel(y) - .012, y, 0], [0, 0, -.46], .012); add(q); }
    // Bremszange links, Leitung im Bogen über die Lichtmaske
    add(tube([[1.335, .43, -.09], [1.3, .52, -.135], [1.24, .66, -.135], [1.21, .8, -.132], [1.19, .95, -.13], [1.168, 1.06, -.126], [1.14, 1.125, -.114], [1.11, 1.18, -.085], [1.085, 1.215, -.035], [1.06, 1.228, .04], [1.035, 1.2, .12], [1.0, 1.155, .19]], .0042, M.black, 90));
    // hintere Bremse rechts
    add(box(.075, .04, .034, M.silver, [.075, .378, .078], [0, 0, .1], .01), tube([[.11, .39, .085], [.3, .428, .118], [.5, .475, .118]], .0038, M.black, 24));
  }

  style(o, anbau) {
    const key = JSON.stringify([o, anbau, this.farbe]); if (key === this.styleKey) return; this.styleKey = key;
    const P = s => PARTS[anbau.find(id => PARTS[id]?.slot === s)] || PARTS[o[s]] || serie(s, 'beta'), l = PARTS[o.lack], licht = P('xlicht');
    for (const m of [...this.lackS, this.kunst]) { m.metalness = l.metal ? .5 : 0; m.roughness = l.metal ? .36 : .3; } this.kunst.color.set(l.col); this.dekor(l.col, P('xdekor').look);
    this.raeder(P('xfelgen').look, this.farbe?.[P('xfelgen').id], P('bspeich').look ?? 0x1b1c1e, l.col);
    this.sitz(P('bsitz').look); this.maske(licht); this.lenker(P, anbau); this.klein(P, anbau); this.topfAn(P('xesd'));
  }

  raeder(...a) {
    this.raederArt = a; const [look, farbe, spk] = a, rim = farbe == null ? look : { ...look, rim: farbe };
    for (const [n, x, v] of [['vr', 1.428, true], ['hr', 0, false]]) { const w = this.put(n, rad(rim, v, this.kranz || PARTS.beg0.look, spk), this.root); w.position.set(x, w.userData.R, 0); w.rotation.z = -this.wheelSpin; }
    // Achsaufnahme und Bremszange sitzen bei den kleineren Motard-Rädern tiefer
    const g = group(box(.052, .085, .04, M.silver, [1.335, .392, -.07], [0, 0, .5], .012), box(.03, .05, .03, k_, [1.37, .395, -.088], [0, 0, .5], .008), ...[-1, 1].flatMap(s => [box(.05, .062, .034, k_, [1.422, .325, s * .104], [0, 0, .45], .012), rod([1.428, RV, s * .085], [1.428, RV, s * .128], .012, M.steel, .012, 6)])); g.position.y = this.slots.vr.position.y - RV; this.put('achse', g);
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
        if (typ === 'serie') { // rot mit schwarzen Zacken; die schwarze Sport trägt es umgekehrt
          const z = dunkel ? '#dd2a0e' : '#141517';
          poly(z, [-.24, .905], [-.0214, .8904], [-.0194, .866]); poly(z, [-.0049, .8812], [.0148, .8809], [.14, .8425], [.25, .811], [.395, .784], [.324, .764], [.1527, .8057], [.0249, .8492], [-.003, .8606]); poly(z, [.324, .761], [.398, .779], [.4566, .7562], [.3973, .7401]);
          poly(z, [.4169, .7831], [.4463, .785], [.4699, .7834], [.4956, .778], [.5427, .7656], [.5628, .7581], [.5924, .7518], [.5638, .7674], [.554, .7837], [.5905, .7754], [.6112, .7713], [.6237, .7697], [.6724, .7702], [.7571, .7575], [.7981, .7428], [.7937, .7273], [.7568, .7328], [.7072, .734], [.5931, .7438], [.4959, .767], [.4818, .7676], [.4671, .7649], [.4438, .7707]);
          poly(css, [.591, .768], [.6133, .7652], [.6237, .7702], [.6349, .7537], [.6678, .7452], [.6392, .7457], [.6256, .7524], [.6006, .7618]); poly(css, [.6733, .7607], [.7078, .7599], [.7235, .7553], [.7477, .745], [.7371, .7399], [.7219, .7409], [.6999, .7502], [.6834, .7564]);
          poly(z, [.9253, .784], [1.0147, .7695], [.998, .746], [.8959, .7636]); text('Beta', .9578, .7643, .0195, '#f2f2ef', -.125, '800 100px Barlow, sans-serif');
          poly(z, [.8116, .7267], [.8825, .7148], [.9559, .6945], [.9226, .6573], [.9088, .6804], [.8837, .6894], [.8564, .7011], [.8308, .7025], [.8478, .6894], [.8368, .6876], [.8265, .7077], [.8148, .7145]);
          poly(z, [.8681, .6875], [.8752, .687], [.8787, .6845], [.8884, .6656], [.9141, .6469], [.9124, .644], [.8814, .6615], [.8576, .6829], [.8719, .6811]);
        } else { // Stage6: Farbfelder, schwarze Keile, große Schrift
          const tief = a === '#4a4e52' ? '#0f1011' : '#15171a', weiss = a === '#eef0f0' ? '#15171a' : '#f4f4f1', schrift = a === '#f2d600' || a === '#eef0f0' ? '#15171a' : '#ffffff';
          poly(a, [.3967, .9033], [1.08, .917], [1.08, .7381], [.8157, .5126], [.7888, .7256], [.4, .79]); poly(a, [-.42, .9543], [.4457, .965], [.4467, .7217], [.199, .559], [-.1078, .8021], [-.42, .8637]);
          poly(tief, [.8157, .5126], [.8882, .515], [1.0407, .7189], [.9814, .7255], [.8763, .634], [.818, .6484]); poly(weiss, [.8196, .6624], [.8707, .6468], [.9766, .7344], [.9573, .7375], [.867, .6686], [.8218, .6839]);
          poly(tief, [.4099, .8001], [.59, .801], [.666, .7959], [.593, .7447], [.4094, .7454]); poly(weiss, [.6154, .8014], [.6599, .8071], [.7162, .7875], [.6534, .7404], [.6202, .7353], [.6785, .781]);
          poly(tief, [.0158, .7513], [.1601, .5889], [.2749, .5701], [.2411, .6733], [.1167, .7564]); poly(weiss, [.1267, .7581], [.1508, .759], [.2607, .6783], [.2482, .656]);
          poly(tief, [-.42, .9188], [-.1319, .9244], [-.1984, .8935], [-.42, .8937]); poly(weiss, [-.1095, .9247], [-.0815, .9242], [-.1542, .886], [-.1818, .887]);
          text('STAGE6', .8996, .7674, .042, schrift, -.05, 'italic 800 100px "Barlow Condensed", sans-serif', a === '#eef0f0' || a === '#f2d600' ? weiss === '#15171a' ? '#fff' : a : '#15171a'); text('STAGE6', .5095, .776, .026, '#ffffff', -.1); text('STAGE6', .1532, .7926, .034, schrift, -.38, 'italic 800 100px "Barlow Condensed", sans-serif');
        }
      }); m.needsUpdate = true;
    });
  }

  sitz({ col, seite, logo }) {
    const S = [[.02, .894, .1, .018, 3], [.04, .89, .15, .038, 3], [.12, .877, .196, .068, 3.2], [.2, .858, .22, .096, 3.4], [.32, .8345, .224, .119, 3.4], [.45, .8315, .21, .117, 3.2], [.56, .85, .186, .084, 3], [.67, .87, .158, .044, 3], [.735, .879, .12, .018, 3], [.755, .88, .08, .01, 3]];
    const m = std(0xffffff, 0, .62, { bumpMap: grain, bumpScale: .5, map: canvasTex(1024, 256, (c, w, h) => {
      c.fillStyle = col; c.fillRect(0, 0, w, h);
      if (seite) for (const s of [0, 1]) { const X = x => (s ? .5 + (1 - x) / 2 : x / 2) * w; c.fillStyle = seite; c.beginPath(); [[.02, .72], [.25, .7], [.55, .62], [.85, .74], [.98, .85], [.98, 0], [0, 0]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x), (1 - y) * h)); c.fill(); c.save(); c.translate(X(.5), h * .515); c.scale(.62, 1); c.font = 'italic 800 56px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f4f4f0'; c.fillText(logo, 0, 0); c.restore(); }
    }) });
    const g = group(own(loft(S, m, { nx: 70, nt: 56 }), m)); g.add(...[-1, 1].map(s => tube(S.slice(1, -1).map(([x, y, w, h]) => [x, y - h * .1, s * (w / 2 + .0005)]), .0014, M.black, 60))); this.put('sitz', g);
  }

  maske(p) { // Frontmaske: zwei Hörner, Schlitz, abgesetzte Kante zum Scheinwerfer, darunter Halteflügel und Kotflügel
    const g = group(), look = p.look, m = look ? dop(this.tint(p.id, lac(look.col)).clone()) : this.kunst, kf = this.kunst, beide = f => [1, -1].map(f), vorn = { aus: [1, 0, 0] };
    const E = [[1.078, 1.162, 0], [1.076, 1.163, .046], [1.062, 1.182, .066], [1.055, 1.183, .078], [1.08, 1.141, .106], [1.108, 1.113, .1335], [1.12, 1.08, .136], [1.078, 1.168, .0795], [1.125, 1.126, .0875], [1.13, 1.1165, 0], [1.128, 1.1165, .036], [1.1385, 1.1035, 0], [1.136, 1.1035, .042], [1.187, 1.068, 0], [1.184, 1.0675, .053],
      [1.1745, 1.069, .07], [1.167, 1.0505, .0745], [1.163, 1.0515, .07], [1.115, 1.08, .13], [1.182, 1.0605, 0], [1.179, 1.0605, .0555]];
    const teil = (e, f, mat, o) => g.add(...beide(s => { const q = kantig(e, f, s, mat, o); return look && mat === m ? own(q, m) : q; }));
    teil(E, [[0, 1, 10, 9], [1, 2, 7, 8, 12, 10], [2, 3, 7], [3, 4, 8, 7], [11, 12, 14, 13], [8, 14, 12], [8, 4, 5, 15, 14], [5, 6, 16, 15], [6, 18, 17, 16], [13, 14, 20, 19], [14, 15, 16, 20]], m, { ...vorn, um: .02 }); teil([[1.112, 1.125, 0], [1.11, 1.124, .045], [1.127, 1.09, .05], [1.129, 1.09, 0]], [[0, 1, 2, 3]], M.black, vorn);
    const glas = curve([[1.179, 1.0605, .0555], [1.1735, 1.043, .0615], [1.1755, 1.006, .0535], [1.1835, .969, .0365], [1.1995, .942, .001]]), rahmen = curve([[1.167, 1.0505, .0745], [1.1665, 1.036, .0735], [1.1705, 1, .0645], [1.1815, .958, .045], [1.2045, .927, .001]]), hinten = curve([[1.115, 1.08, .13], [1.138, 1.038, .119], [1.16, 1.002, .1], [1.185, .96, .057], [1.2035, .921, .001]]), innen = curve([[1.163, 1.0515, .07], [1.1645, 1.036, .0725], [1.1695, 1, .064], [1.181, .958, .0445], [1.2035, .927, .001]]);
    for (const s of [1, -1]) for (const [a, b, w] of [[glas, rahmen, 0], [innen, hinten, -.006]]) { const q = net((u, v) => { const p = a.getPoint(u).lerp(b.getPoint(u), v), h = Math.sin(Math.PI * v) * w * Math.min(1, u * 5); return [p.x + h, p.y, s * (p.z + h * .8)]; }, 26, w ? 10 : 2, m); g.add(look ? own(q, m) : q); }
    // Scheinwerferfeld zwischen den Kanten, d = Abstand davor
    const F = [[0, .0565, 1.178], [.156, .0615, 1.1735], [.5, .0525, 1.1755], [.8, .036, 1.184], [1, .005, 1.199]], feld = (d, bauch, mat, nu = 28, nv = 28) => {
      const o = net((u, v) => { const i = Math.min(F.length - 2, F.findLastIndex(f => v >= f[0])), k = (v - F[i][0]) / (F[i + 1][0] - F[i][0]), [w, x] = [1, 2].map(j => lerp_(F[i][j], F[i + 1][j], k)), q = u * 2 - 1; return [x + d + bauch * (1 - q * q) * Math.sin(Math.PI * Math.min(1, v * .9 + .05)), 1.0605 - .118 * v, q * w]; }, nu, nv, mat), a = [];
      for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) a.push(1 - j / nu, 1 - i / nv); o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(a, 2)); return o; };
    if (look?.cross) { // Startnummernfeld statt Scheinwerfer
      const t = dop(std(0xffffff, 0, .4, { map: canvasTex(240, 280, c => { c.fillStyle = '#' + new THREE.Color(look.col).getHexString(); c.fillRect(0, 0, 240, 280); c.fillStyle = look.col === 0x17181a ? '#f2f2ee' : '#16181a'; c.font = 'italic 800 170px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('50', 120, 110); }) })); g.add(own(feld(0, .006, t), t));
    } else g.add(feld(-.001, -.03, scheinwerfer()), feld(.001, .014, glas_()), feld(-.006, -.034, M.black));
    // Halteflügel mit Durchbruch
    teil([[1.202, .935, .016], [1.185, .972, .06], [1.152, .98, .105], [1.139, .969, .118], [1.143, .951, .118], [1.167, .929, .09], [1.185, .918, .05], [1.2, .92, .02]], [[0, 1, 6, 7], [1, 2, 3, 4, 5, 6]], m, { aus: [.6, 0, .8], um: .018 }); teil([[1.173, .963, .078], [1.153, .972, .1025], [1.1475, .966, .112], [1.149, .956, .1125], [1.168, .94, .088]], [[0, 1, 2, 3, 4]], M.black, { aus: [.6, 0, .8], um: 0, d: .001 });
    // Kotflügel: Mittelgrat, Schulter, Seitenwand; dahinter zwei Lappen als Schutz für die Kühler
    const X = [1.168, 1.205, 1.26, 1.34, 1.42, 1.5, 1.58, 1.65, 1.7, 1.71], Y = [.926, .938, .945, .946, .937, .915, .88, .842, .814, .804], grat = [.026, .028, .03, .03, .028, .025, .021, .016, .012, .01], l = (z, y, dx = 0) => X.map((x, i) => [x + (i ? 0 : dx), y[i], z[i]]);
    const seite = [[.083, .09, .095, .094, .089, .08, .067, .052, .04, .032], [.8, .828, .858, .876, .878, .864, .838, .812, .8, .803]];
    g.add(...beide(s => strak([l(X.map(() => 0), Y), l(grat, Y.map(y => y - .001)), l(grat.map(z => z + .005), Y.map((y, i) => y - .008 + i * .0008)), l([.066, .072, .077, .076, .072, .064, .053, .042, .033, .027], [.905, .917, .923, .92, .908, .884, .852, .822, .805, .804]), l(...seite, .015), l(seite[0].map(z => z * .86), seite[1].map(y => y + .003), .015)], s, kf, 60)));
    teil([[1.172, .842, .025], [1.16, .838, .088], [1.105, .735, .1], [1.03, .628, .094], [1.012, .612, .068], [1.05, .675, .044], [1.105, .76, .02]], [[0, 1, 2, 6], [2, 3, 4, 5, 6]], kf, { aus: [.82, .5, .28], um: .05 });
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
    g.add(box(.05, .026, .085, k, [-.413, .907, 0], [0, 0, -.1], .006), box(.012, .018, .07, std(0xb01208, .1, .2, { emissive: 0xff1a08, emissiveIntensity: .25 }), [-.438, .907, 0], [0, 0, -.1], .005));
    const kz = anbau.includes('xkz'); if (kz) { g.add(box(.1, .012, .07, k, [-.368, .887, 0], [0, 0, -.05], .004), plate(shape([[-.378, .895], [-.43, .885], [-.496, .735], [-.486, .727], [-.408, .855]]), .06, k, .004)); const h = group(box(.004, .134, .109, k, null, null, .001), mesh(new THREE.PlaneGeometry(.105, .13), plateMat('RR5'), [-.0032, 0, 0], [0, -Math.PI / 2, 0])); h.position.set(-.488, .765, 0); h.rotation.z = -.42; g.add(h); }
    if (bl) for (const s of [-1, 1]) {
      const v = [1.116, 1.05, s * .145], q = kz ? [-.45, .825, s * .12] : [-.408, .885, s * .115]; vorn.add(rod([1.085, 1.05, s * .105], v, .006, k)); g.add(rod([q[0] + .01, q[1] + .005, s * .03], q, .0055, k)); // orange Tropfen neben der Lichtmaske, hinten klein
      vorn.add(loft([[v[0] + .026, v[1], .014, .008, 2.2], [v[0] + .018, v[1], .05, .024, 2.4], [v[0], v[1], .078, .034, 2.4], [v[0] - .017, v[1], .05, .026, 2.2]], M.orange, { nx: 14, nt: 28 }).translateZ(v[2] + s * .03)); g.add(loft([[q[0] + .015, q[1], .03, .018, 2.4], [q[0], q[1], .055, .03, 2.4], [q[0] - .022, q[1], .04, .02, 2.2]], M.orange, { nx: 12, nt: 24 }).translateZ(q[2]));
    }
    const ra = P('brast'), rm = ra.look == null ? M.steel : this.tint(ra.id, ano(ra.look), ano); for (const s of [-1, 1]) { // gezackte Rasten
      const f = shape([[-.026, -.034], [.026, -.034], [.022, .03], [-.022, .03]]); f.holes.push(new THREE.Path().setFromPoints([[-.017, -.026], [-.015, .022], [.015, .022], [.017, -.026]].map(q => new THREE.Vector2(...q)))); const o = plate(f, .014, rm, .002); o.rotation.x = Math.PI / 2; o.position.set(.435, .275, s * .152); g.add(o); if (s > 0) o.rotation.z = Math.PI; for (let i = 0; i < 5; i++) for (const x of [-.02, .02]) g.add(box(.006, .01, .006, rm, [.435 + x, .285, s * (.13 + i * .011)], null, .002)); g.add(box(.006, .008, .05, rm, [.435, .277, s * .152], null, .002));
      g.add(rod([.325, .54, s * .095], [.25, .41, s * .125], .0085, k), rod([.4, .48, s * .095], [.25, .41, s * .125], .0085, k), box(.125, .03, .016, M.silver, [.2, .447, s * .132], [0, 0, -.98], .005), ...reihe(4, u => box(.005, .03, .02, M.silver, [.168 + u * .064, .495 - u * .096, s * .132], [0, 0, -.98], .001))); // Soziusraste geklappt
    }
    { // Kupplungsdeckel mit Schriftzug, sitzt außen auf dem Motordeckel
      const d = P('bdeckel'), dm = d.look == null ? k : this.tint(d.id, ano(d.look), ano), o = group(rod([.575, .37, .086], [.575, .37, .1005], .064, dm, .0615, 60), rod([.575, .37, .1], [.575, .37, .1035], .0585, dm, .056, 60), ...[.3, 2.3, 4.4].map(a => rod([.575 + Math.cos(a) * .0605, .37 + Math.sin(a) * .0605, .1], [.575 + Math.cos(a) * .0605, .37 + Math.sin(a) * .0605, .1035], .0035, M.steel, .0035, 6))), t = script(d.look == null ? 'Beta' : 'VOCA', .07, .0175, '#e8e8e4'), u = script(d.look == null ? 'FACTORY' : 'RACING', .05, .0125, '#c9ccce'); t.position.set(.575, .38, .104); u.position.set(.575, .36, .104); o.add(t, u); this.put('kdeckel', o, this.slots.deckelR); }
    const sl = P('bschlauch'), sm = sl.look == null ? M.rubber : this.tint(sl.id, lac(sl.look)); for (const [q, r] of [[[[.71, .585, -.03], [.76, .64, -.045], [.83, .71, -.055], [.89, .755, -.055]], .0125], [[[.9, .76, -.05], [.89, .78, 0], [.9, .76, .05]], .011], [[[.634, .466, -.074], [.655, .47, -.1], [.74, .47, -.1], [.83, .51, -.08], [.888, .592, -.058]], .0115]]) g.add(tube(q, r, sm, 40), ...[q[0], q.at(-1)].map((e, i) => { const a = V(...e), b = V(...(i ? q.at(-2) : q[1])).sub(a).normalize(); return rod(a.clone().addScaledVector(b, .006), a.clone().addScaledVector(b, .014), r + .0018, M.steel, r + .0018, 24); }));
    { const c = P('bkschutz'), cm = c.look == null ? M.plastic : this.tint(c.id, ano(c.look), ano), o = plate(shape([[.47, .462], [.38, .464], [.1, .46], [-.02, .438], [-.01, .423], [.1, .438], [.38, .441], [.47, .441]]), .03, cm, .004); o.position.z = -.088; vorn.add(o);
      const e = plate(shape([[.06, .305], [.1, .225], [.19, .248], [.22, .33], [.17, .335], [.09, .32]]), .024, cm, .003); e.position.z = -.088; vorn.add(e); }
    this.put('klein', g); this.put('vorn', vorn);
  }
}
const k_ = M.black, lerp_ = (a, b, t) => a + (b - a) * t;
let _g; const glas_ = () => _g ||= dop(std(0xffffff, 0, .05, { transparent: true, opacity: .16 }));
let _s; const scheinwerfer = () => _s ||= std(0xffffff, .55, .16, { side: THREE.DoubleSide, map: canvasTex(256, 384, (c, w, h) => { // glatter Spiegel mit Facetten, Birne mit dunkler Kappe
  const lauf = (g, l) => { l.forEach(([p, f]) => g.addColorStop(p, f)); return g; }, x = w / 2, y = h * .4, form = (f, p) => { c.fillStyle = f; c.beginPath(); p.forEach(q => c.lineTo(q[0] * w, q[1] * h)); c.fill(); }, rund = (r, f, a = x, b = y) => { c.fillStyle = f; c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); };
  c.fillStyle = lauf(c.createRadialGradient(x, y, 20, x, y, h * .62), [[0, '#eef2f4'], [.3, '#a9b3b9'], [.62, '#dde3e6'], [1, '#6d777d']]); c.fillRect(0, 0, w, h);
  form('rgba(60,68,74,.55)', [[0, 0], [.24, 0], [.36, .27], [.12, .36], [0, .3]]); form('rgba(60,68,74,.4)', [[1, 0], [.78, 0], [.66, .26], [.9, .36], [1, .3]]); form('rgba(255,255,255,.75)', [[.3, 0], [.46, 0], [.47, .2], [.4, .22]]); form('rgba(255,255,255,.55)', [[.58, 0], [.72, 0], [.62, .22], [.55, .2]]);
  form('rgba(52,60,66,.45)', [[.18, .52], [.4, .56], [.46, .74], [.34, .74]]); form('rgba(52,60,66,.35)', [[.84, .5], [.62, .56], [.56, .74], [.68, .72]]); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 7; c.beginPath(); c.arc(x, h * .52, w * .42, .5, 2.64); c.stroke(); form('rgba(235,240,243,.7)', [[.3, .82], [.7, .82], [.5, 1]]);
  rund(44, 'rgba(70,79,85,.55)'); rund(36, '#c9d1d6'); rund(24, lauf(c.createRadialGradient(x - 8, y - 9, 2, x, y, 24), [[0, '#aab4ba'], [.5, '#4d565c'], [1, '#23282c']]));
}) });
