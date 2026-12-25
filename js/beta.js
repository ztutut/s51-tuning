// Beta RR 50 (ab 2021) nach Fotos: Maße in Metern, Hinterachse x = 0, +x nach vorn, +z = rechte Seite
import * as THREE from 'three';
import { V, mesh, group, rod, curve, tube, varTube, latheZ, shape, plate, box, loft, shell, net, spring, inst, canvasTex, bake, rrect } from './geo.js';
import { Bike, BUILD, M, esdTopf, std, ano, lac, own, script, plateMat, grain } from './bike.js';
import { XBUILD, dop, reihe, carbon, profil } from './aerox.js';
import { PARTS, serie } from './catalog.js';

const KW = [.6, .345], LAGE = -.33, RV = .338, RH = .316, NEIG = .4986; // Kurbelwelle, Zylinderneigung, Radhalbmesser, Lenkkopfwinkel
const gabel = y => 1.405 - NEIG * (y - .338);
const zyl = (g, h) => { const l = .08 + h; g.position.set(KW[0] + .02 - Math.sin(LAGE) * l, KW[1] + Math.cos(LAGE) * l, 0); g.rotation.z = LAGE; g.scale.setScalar(1.3); return g; };
const an = (x, y, z, r = 0) => g => { g.position.set(x, y, z); g.rotation.z = r; return g; };
const HEISS = [[0, 0xc79a4a], [.06, 0x9a6fae], [.12, 0x5f7fc0], [.2, 0xb9a77a], [.32, 0xd9d9d6]];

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
    const { type, mat, belly = .055, seg } = p.look, g = group(), serie = type === 'serie';
    // Krümmer schlägt vor dem Zylinder einen Bogen nach unten, die Birne steigt rechts am Zylinder hoch und läuft unter der Sitzbank nach hinten
    const pfad = [[.727, .444, 0], [.778, .425, .012], [.845, .405, .03], [.882, .345, .05], [.868, .29, .07], [.828, .283, .088], [.803, .325, .1], [.795, .39, .108], [.768, .468, .114], [.712, .535, .114], [.64, .568, .108], [.55, .575, .098], [.45, .562, .1], [.35, .545, .112], [.27, .54, .128], [.225, .552, .138]];
    const b = serie ? .042 : belly, R = [[0, .0155], [.34, .0165], [.42, .021], [.53, b * .82], [.6, b], [.7, b * .96], [.8, .0165], [.86, .0135], [1, .0135]], naht = [.34, .42, .53, .6, .7, .8, ...(seg ? [.38, .475, .565, .65, .75] : [])];
    const far = t => { const i = Math.max(0, HEISS.findLastIndex(q => t >= q[0])), a = HEISS[i], n = HEISS[i + 1], c = new THREE.Color(a[1]); return (n ? c.lerp(new THREE.Color(n[1]), (t - a[0]) / (n[0] - a[0])) : c).multiplyScalar(mat === 'steel' ? 1 : .62); };
    const c = curve(pfad), rad = t => { const i = Math.max(1, R.findIndex(q => q[0] >= t)), [x, y] = [R[i - 1], R[i]]; return x[1] + (y[1] - x[1]) * (t - x[0]) / (y[0] - x[0]); };
    g.add(box(.05, .007, .06, M.steel, [.728, .443, 0], [0, 0, LAGE + Math.PI / 2], .003), varTube(pfad, R, mat === 'black' ? M.blackHot : mat === 'steel' ? M.heat : M.heatRaw, 190, mat === 'black' ? null : far, 30));
    for (const t of naht) { const q = mesh(new THREE.TorusGeometry(rad(t), .0013, 6, 40), mat === 'black' ? M.black : M.raw); q.position.copy(c.getPointAt(t)); q.quaternion.setFromUnitVectors(V(0, 0, 1), c.getTangentAt(t)); g.add(q); }
    if (serie) { // Hitzeblech auf der Birne
      const h = net((u, v) => { const t = .5 + u * .27, m = c.getPointAt(t), d = c.getTangentAt(t), n = V(0, 0, 1).addScaledVector(d, -d.z).normalize(), o = d.clone().cross(n), a = (v - .5) * 2.5, r = rad(t) + .007 * Math.sin(Math.PI * u) ** .3; return m.addScaledVector(n, Math.cos(a) * r).addScaledVector(o, Math.sin(a) * r).toArray(); }, 40, 14, dop(M.raw.clone())); g.add(h);
      for (const t of [.54, .74]) { const m = c.getPointAt(t); g.add(rod([m.x, m.y, m.z + b], [m.x, m.y, m.z + b + .009], .006, M.steel, .006, 6)); }
    }
    const A = [.235, .556, .148], B = [-.185, .842, .148], q = t => A.map((v, i) => v + (B[i] - v) * t);
    g.add(esdTopf(q(.06), B, { ...(esd || p.look.esd || { huelse: 'alu', ring: .014 }), r: serie ? .046 : .043, l: serie ? .42 : .4 }), box(.02, .055, .01, M.steel, [-.03, .78, .125], [0, 0, .3]));
    if (serie) g.add(rod(q(.0), q(.24), .04, M.plastic, .0495, 40)); // schwarze Kunststoffkappe vorn
    else g.add(...[.62, .7].map(t => rod(q(t), q(t + .03), .0452, M.steel, .0452, 44)));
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
    const km = p.look.gold ? std(0xc9a24a, .9, .32) : M.raw, g = group(kettenrad(13, M.steel)), ro = kettenrad.r = .0021 * 51, d = [-.487, -.029], L = Math.hypot(...d), w = Math.atan2(d[1], d[0]), ms = [], o = new THREE.Object3D(), n = V(-Math.sin(w), Math.cos(w));
    for (const s of [-1, 1]) for (let i = 0; i < 38; i++) { const t = (i + .5) / 38, r = .03 + (ro - .03) * t; o.position.set(d[0] * t + n.x * s * r, d[1] * t + n.y * s * r, 0); o.rotation.z = w + s * Math.asin((ro - .03) / L); o.updateMatrix(); ms.push(o.matrix.clone()); }
    for (const [x, y, r, a0, a1, k] of [[0, 0, .03, -1.45, 1.45, 7], [d[0], d[1], ro, 1.65, 4.6, 26]]) for (let i = 0; i <= k; i++) { const a = a0 + (a1 - a0) * i / k; o.position.set(x + Math.cos(a) * r, y + Math.sin(a) * r, 0); o.rotation.z = a + Math.PI / 2; o.updateMatrix(); ms.push(o.matrix.clone()); }
    for (const z of [-.0045, .0045]) g.add(own(inst(new THREE.BoxGeometry(.0098, .0098, .0022), km, ms.map(m => m.clone().premultiply(new THREE.Matrix4().makeTranslation(0, 0, z)))), km));
    g.add(inst(new THREE.BoxGeometry(.006, .006, .008), M.black, ms)); return g;
  },
};
const S = ['seiten'];
export const BMOUNT = {
  zylinder: { put: g => zyl(g, 0), out: [.05, .05, -.35], bolts: [[.65, .43, -.05], [.7, .41, -.05], [.69, .5, -.04]], at: [.67, .47, -.05], punkt: [.69, .47, .05], cam: [.2, .1, -.95], ghost: ['auspuff'] },
  kopf: { put: g => zyl(g, .0935), out: [.1, .02, -.35], bolts: [[.67, .52, -.04], [.73, .5, -.04], [.7, .53, -.03]], at: [.7, .53, -.05], punkt: [.73, .56, .05], cam: [.25, .15, -.95], ghost: ['auspuff'] },
  stutzen: { put: an(.545, .455, 0, .75), out: [-.02, .02, -.3], bolts: [[.55, .47, -.026], [.53, .445, -.026]], at: [.54, .47, -.03], cam: [-.15, .2, -.95], ghost: S },
  vergaser: { put: an(.49, .505, 0, -.25), out: [-.02, .02, -.35], bolts: [[.515, .5, -.03], [.465, .51, -.03]], at: [.49, .51, -.05], punkt: [.49, .5, .05], cam: [-.1, .2, -.95], ghost: S },
  filter: { put: (g, p) => { an(.4, p.look.type === 'box' ? .56 : .525, 0, -.25)(g); return g; }, out: [-.03, .02, -.35], bolts: [[.42, .54, -.04]], at: [.38, .56, -.07], punkt: [.36, .65, .1], cam: [-.2, .2, -.95], ghost: S },
  auspuff: { put: g => g, out: [.02, -.05, .4], bolts: [[.728, .444, .03], [.23, .55, .19], [-.03, .78, .19]], at: [.4, .55, .14], cam: [.1, .08, 1.35] },
  zuendung: { put: g => { g.rotation.y = Math.PI; g.position.set(KW[0] + .025, KW[1], -.05); return g; }, out: [0, 0, -.3], bolts: [[.59, .38, -.1], [.665, .32, -.1]], at: [.625, .345, -.11], punkt: [.6, .36, .1], cam: [.1, .08, -.9], ghost: ['deckelL'] },
  kupplung: { put: an(.575, .37, .045), out: [0, 0, .3], bolts: [[.55, .39, .1], [.6, .35, .1]], at: [.575, .37, .11], cam: [-.1, .08, .9], ghost: ['deckelR', 'auspuff'] },
  getriebe: { put: an(.487, .345, -.088), out: [0, 0, -.3], bolts: [[.487, .345, -.1], [0, .316, -.1]], at: [.3, .34, -.1], cam: [0, .08, -1.15], ghost: ['deckelL'] },
};

export function rad(rim, vorn, kranz, spk = 0x1b1c1e) {
  const guss = rim.guss, R = guss ? (vorn ? .296 : .312) : vorn ? RV : RH, r0 = guss ? .221 : vorn ? .273 : .235, w = guss ? (vorn ? .05 : .064) : vorn ? .041 : .054, g = new THREE.Group(), m = std(rim.rim, .5, .42), A = o => own(o, m);
  const prof = []; for (let i = 0; i <= 22; i++) { const a = Math.PI * (i / 22 - .5), k = Math.max(0, Math.cos(a)), s = Math.sin(a); prof.push([r0 + (R - r0) * k ** (guss ? .52 : .6), Math.sign(s) * Math.abs(s) ** .82 * w]); }
  const tm = std(0x1a1b1c, 0, .9, guss ? { bumpScale: 5, bumpMap: profil('sport') } : { roughnessMap: grain }); g.add(own(latheZ(prof, tm, 96), tm));
  if (!guss) { // Stollen
    const n = vorn ? 56 : 48, ms = [], o = new THREE.Object3D(), z = w / .041;
    for (let i = 0; i < n; i++) for (const [q, d, b] of i % 2 ? [[-.011, 0, 0], [.011, 0, 0]] : [[-.0265, .006, .5], [.0265, .006, -.5], ...(i % 4 ? [] : [[0, -.001, 0]])]) { const a = i / n * 6.2832; o.position.set(Math.cos(a) * (R - d - .003), Math.sin(a) * (R - d - .003), q * z); o.rotation.set(0, 0, a); o.rotateY(b); o.updateMatrix(); ms.push(o.matrix.clone()); }
    g.add(inst(new THREE.BoxGeometry(.017, .02, .0145 * z), M.rubber, ms));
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

// Kantiges Blech zwischen Linienzügen [[x, y, z], ...] gleicher Länge (oben nach unten). Die UV liegen in Metern auf der Seitenansicht
const FELD = { x: -.36, y: .47, w: 1.44, h: .5 };
const auf = (l, u) => { const n = l.length - 1, i = Math.min(n - 1, Math.floor(u * n)), t = u * n - i; return l[i].map((v, j) => v + (l[i + 1][j] - v) * t); };
const blech = (linien, s, mat, nu = 60, nv = 16, dz = 0) => {
  const o = net((u, v) => { const n = linien.length - 1, i = Math.min(n - 1, Math.floor(v * n)), t = v * n - i, a = auf(linien[i], u), b = auf(linien[i + 1], u); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, s * (a[2] + (b[2] - a[2]) * t + dz)]; }, nu, nv, mat);
  const p = o.geometry.attributes.position, uv = []; for (let i = 0; i < p.count; i++) { const u = (p.getX(i) - FELD.x) / FELD.w; uv.push(s > 0 ? u : 1 - u, (p.getY(i) - FELD.y) / FELD.h); }
  o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return o;
};
const rand = (l, s, r, mat) => tube(l.map(([x, y, z]) => [x, y, s * z]), r, mat, l.length * 8, .08);
// Tankverkleidung: Streifen bis zur Sitzbank, oben der Kragen am Tankdeckel, unten die Spitze vor dem Kühler
const KRAGEN = [
  [[.41, .787, .108], [.51, .817, .121], [.59, .806, .134], [.70, .785, .144], [.757, .852, .134], [.83, .867, .13], [.90, .865, .132], [.975, .815, .133], [1.045, .765, .128]],
  [[.413, .782, .11], [.52, .787, .128], [.60, .776, .142], [.70, .752, .155], [.765, .765, .165], [.83, .757, .168], [.90, .75, .166], [.975, .745, .154], [1.042, .752, .13]],
  [[.42, .775, .108], [.50, .748, .124], [.60, .728, .138], [.70, .703, .148], [.785, .682, .152], [.802, .495, .13], [.85, .50, .13], [.93, .615, .138], [1.02, .728, .13]],
];
const HECK = [
  [[-.335, .917, .05], [-.24, .921, .07], [-.13, .924, .086], [-.02, .926, .098], [.075, .912, .108], [.18, .862, .116], [.28, .828, .116], [.36, .80, .112], [.418, .778, .108]],
  [[-.33, .911, .054], [-.235, .905, .078], [-.115, .885, .098], [0, .86, .114], [.09, .82, .126], [.20, .765, .132], [.28, .765, .128], [.36, .768, .12], [.42, .768, .111]],
  [[-.32, .905, .05], [-.225, .885, .068], [-.09, .835, .092], [-.01, .75, .108], [.07, .68, .116], [.28, .555, .112], [.262, .69, .116], [.32, .72, .114], [.425, .745, .109]],
];
const BOX = [ // schwarze Seitendeckel am Luftfilterkasten
  [[.232, .68, .108], [.30, .708, .11], [.38, .73, .112], [.46, .742, .11]], [[.27, .60, .118], [.33, .63, .124], [.39, .66, .122], [.46, .70, .114]], [[.28, .475, .1], [.34, .49, .104], [.38, .58, .108], [.46, .69, .11]],
];

export class Beta extends Bike {
  mountOf(p) { return BMOUNT[p.slot]; }
  setPart(slot, id) {
    const o = this.put(slot, BMOUNT[slot].put(bake(BBUILD[slot](PARTS[id], this.topf)), PARTS[id])); if (slot === 'getriebe') { this.kranz = PARTS[id].look; if (this.raederArt) this.raeder(...this.raederArt); } return o;
  }

  fixed() {
    const b = this.body, f = this.frameMat, k = M.black, add = (...x) => b.add(...x), beide = q => [1, -1].flatMap(q);
    this.lackS = [0, 0].map(() => dop(this.paint.clone())); this.kunst = dop(this.paintPlain.clone()); const p = dop(M.plastic.clone()), kante = this.kante = this.paintPlain.clone();
    // Rahmen: Zentralrohre, Unterzüge, Heckausleger
    for (const s of [-1, 1]) {
      add(tube([[1.075, .9, s * .02], [.98, .84, s * .06], [.8, .74, s * .1], [.62, .67, s * .098], [.52, .59, s * .09], [.463, .46, s * .082], [.455, .33, s * .08], [.45, .24, s * .07]], .0165, f, 60, .4));
      add(tube([[1.1, .8, 0], [1.0, .66, s * .022], [.93, .5, s * .055], [.875, .37, s * .066], [.79, .262, s * .068], [.68, .222, s * .068], [.45, .212, s * .068], [.43, .26, s * .07]], .0135, f, 70, .4));
      add(tube([[.62, .74, s * .08], [.42, .755, s * .088], [.1, .83, s * .078], [-.2, .875, s * .05]], .0105, f, 40), rod([.465, .47, s * .082], [.12, .8, s * .08], .0095, f), rod([.44, .34, s * .06], [.44, .34, s * .105], .019, M.steel, .019, 20), rod([.44, .34, s * .1], [.44, .34, s * .112], .012, M.black, .012, 6));
      add(tube([[.44, .23, s * .072], [.43, .232, s * .1]], .011, f, 6), rod([.55, .5, s * .06], [.64, .56, s * .02], .008, f));
    }
    add(rod([1.112, .8, 0], [1.03, .965, 0], .03, f, .03, 32), box(.13, .1, .05, f, [1.0, .845, 0], [0, 0, .5], .02));
    // Schwinge mit Kettenspanner, Federbein
    const sw = std(0x17181a, .6, .45); for (const s of [-1, 1]) { const q = own(plate(shape([[.47, .375], [.4, .378], [.02, .343], [-.055, .335], [-.055, .295], [.02, .29], [.4, .312], [.47, .318]]), .024, sw, .006, 5), sw); q.position.z = s * .102; add(q, rod([0, .316, s * .114], [0, .316, s * .124], .015, M.steel, .015, 6), box(.012, .02, .02, M.steel, [-.057, .316, s * .102], null, .002)); }
    add(box(.05, .06, .18, sw, [.37, .345, 0], null, .012), rod([.36, .4, 0], [.385, .47, 0], .017, M.silver, .017, 24), rod([.415, .56, 0], [.44, .67, 0], .024, M.black, .024, 28), spring([.365, .41, 0], [.42, .59, 0], .031, 6, .0055, M.black));
    // Tank, Tankdeckel, Kühler mit Lamellen
    add(loft([[.44, .74, .1, .05, 3], [.48, .74, .15, .12, 3], [.55, .735, .2, .24, 3], [.65, .73, .236, .29, 3.4], [.75, .75, .25, .3, 3.4], [.84, .775, .244, .28, 3.2], [.92, .81, .226, .235, 3], [.98, .84, .17, .16, 3], [1.01, .85, .1, .08, 3]], M.plastic, { nx: 60, nt: 56 }));
    add(rod([.925, .915, 0], [.927, .945, 0], .034, M.black, .03, 36), rod([.927, .945, 0], [.9275, .95, 0], .02, M.steel, .018, 28), tube([[.927, .948, 0], [.97, .985, 0], [1.02, 1.03, .01]], .004, M.black, 16));
    for (const s of [-1, 1]) { const c = group(box(.028, .2, .098, M.black, null, null, .004)); for (let i = 0; i < 13; i++) c.add(box(.004, .004, .092, M.plastic, [.016, -.084 + i * .014, 0], [0, 0, .6], .001)); for (const y of [-.104, .104]) c.add(box(.034, .018, .1, M.aluDark, [0, y, 0], null, .006)); c.position.set(.945, .61, s * .075); c.rotation.z = .42; add(c); }
    // Verkleidung beidseits
    for (const s of [1, -1]) {
      const m = this.lackS[s > 0 ? 0 : 1];
      add(blech(KRAGEN, s, m, 96, 20), blech(HECK, s, m, 96, 20)); for (const L of [KRAGEN, HECK]) add(rand(L[0], s, .0022, kante), rand(L[2], s, .0022, kante), rand([L[0].at(-1), L[1].at(-1), L[2].at(-1)], s, .0022, kante));
      add(blech([KRAGEN[2], KRAGEN[2].map(([x, y, z], i) => [x - .015, y + .012, z - (i > 3 ? .045 : .03)])], s, p, 60, 3)); // Umschlag nach innen
      add(blech([HECK[2].slice(0, 6), HECK[2].slice(0, 6).map(([x, y, z]) => [x + .02, y + .03, z - .035])], s, p, 40, 3));
      for (const [x, y, z] of [[.60, .765, .146], [.955, .74, .159], [.02, .8, .122], [.335, .745, .122]]) add(rod([x, y, s * (z - .004)], [x, y, s * (z + .003)], .0075, k, .007, 18), rod([x, y, s * z], [x, y, s * (z + .0036)], .0035, M.steel, .0035, 6));
    }
    const sd = group(); for (const s of [1, -1]) { sd.add(blech(BOX, s, p, 30, 12), rand(BOX[0], s, .002, M.plastic), rand(BOX[2], s, .002, M.plastic), rand([BOX[1][0], BOX[1][1], BOX[1][2]], s, .0016, M.plastic)); } this.put('seiten', sd);
    // Heck: Abdeckung zwischen den Seitenteilen, Innenkotflügel
    add(net((x, v) => { const a = auf(HECK[0], v * .4), q = x * 2 - 1; return [a[0], a[1] + .008 * (1 - q * q), a[2] * q]; }, 16, 30, this.kunst), net((x, v) => { const q = x * 2 - 1, X = -.335 + v * .5, y = .889 - .01 * v - Math.max(0, v - .55) * .3; return [X, y - .012 * q * q, q * (.048 + .06 * Math.min(1, v * 1.4))]; }, 12, 20, p));
    add(shell([[-.23, .872, -.22, .85, .1], [-.12, .845, -.12, .81, .13], [.05, .755, .03, .72, .15], [.2, .62, .17, .6, .16], [.3, .47, .27, .47, .15]], p, { nx: 40 }));
    this.motorblock(add);
    // Fußrasten-Ausleger, Bremspedal rechts, Schalthebel links, Seitenständer
    add(tube([[.47, .27, .1], [.53, .25, .118], [.6, .235, .122], [.635, .24, .12]], .007, M.silver, 24), box(.05, .012, .03, M.silver, [.645, .243, .12], null, .003), rod([.36, .4, .125], [.37, .47, .125], .011, M.black, .011, 20), rod([.375, .3, .125], [.36, .4, .125], .004, M.steel));
    add(rod([.52, .275, -.075], [.52, .275, -.112], .008, M.steel), tube([[.52, .275, -.11], [.55, .24, -.122], [.585, .222, -.126]], .0065, M.silver, 20), rod([.588, .222, -.118], [.588, .222, -.16], .0095, M.rubber, .0095, 18));
    this.legs = group(rod([.4, .22, -.088], [.33, .012, -.2], .011, M.steel, .01, 20), box(.055, .01, .04, M.steel, [.33, .009, -.205], null, .003)); add(this.legs, rod([.425, .235, -.07], [.4, .22, -.09], .016, k, .016, 20));
    this.gabel_();
    bake(b, [this.kick, this.legs, this.slots.deckelR, this.slots.deckelL, this.slots.seiten]); bake(this.kick); bake(this.legs);
  }

  motorblock(add) { // Minarelli AM6
    const o = [[.71, .33], [.7, .395], [.655, .428], [.6, .44], [.53, .432], [.475, .41], [.455, .36], [.46, .3], [.49, .262], [.56, .245], [.65, .25], [.695, .28]], c = [.58, .34], gross = (k, z) => shape(o.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]), true);
    add(plate(gross(1), .118, M.alu, .008), plate(gross(1.02), .005, M.aluDark, .0015)); add(box(.075, .035, .085, M.alu, [.645, .428, 0], [0, 0, LAGE], .01), box(.06, .05, .075, M.alu, [.565, .438, 0], [0, 0, .75], .01));
    const schrauben = (s, z, l) => l.map(([x, y]) => rod([x, y, s * z], [x, y, s * (z + .005)], .0052, M.steel, .0052, 6));
    // rechts: schwarzer Kupplungsdeckel, Wasserpumpe, Kickstarter
    const R = group(), rd = plate(shape([[.7, .34], [.68, .405], [.6, .435], [.5, .42], [.465, .36], [.475, .29], [.54, .258], [.64, .262], [.69, .295]], true), .034, k_, .01, 5); rd.position.z = .072; R.add(rd, ...schrauben(1, .088, [[.685, .33], [.665, .398], [.6, .425], [.51, .41], [.476, .35], [.495, .285], [.57, .268], [.655, .28]]));
    this.put('deckelR', R); add(rod([.66, .3, .088], [.66, .3, .112], .027, M.aluDark, .022, 30), tube([[.66, .3, .112], [.69, .275, .12], [.74, .29, .1], [.8, .4, .07], [.87, .51, .068]], .0105, M.rubber, 40));
    this.kick = group(rod([0, 0, -.02], [0, 0, .014], .013, M.steel, .013, 20), tube([[0, 0, .008], [-.014, .05, .02], [-.026, .11, .026], [-.03, .16, .03]], .0068, M.silver, 30), rod([-.03, .155, .02], [-.03, .155, .07], .0085, M.silver, .0085, 18)); this.kick.position.set(.502, .328, .098); add(this.kick);
    // links: runder Zündungsdeckel, Ritzelabdeckung
    const L = group(rod([.625, .345, -.05], [.625, .345, -.098], .068, k_, .064, 52), rod([.625, .345, -.098], [.625, .345, -.103], .058, k_, .054, 52), ...schrauben(-1, .098, [[.625, .404], [.676, .316], [.574, .316]])), rz = plate(shape([[.56, .4], [.5, .415], [.455, .385], [.45, .31], [.49, .275], [.56, .29]], true), .03, k_, .008, 5); rz.position.z = -.088; L.add(rz, ...schrauben(-1, .102, [[.475, .38], [.48, .3], [.545, .39]]));
    const t = script('Beta', .06, .015, '#c9ccce'); t.position.set(.625, .345, -.1035); t.rotation.y = Math.PI; L.add(t); this.put('deckelL', L);
  }

  gabel_() { // unten schwarze Holme, oben Chrom, zwei silberne Brücken
    const b = this.body, add = (...x) => b.add(...x), P = (y, z, d = 0) => [gabel(y) + d, y, z];
    for (const s of [-1, 1]) { const z = s * .104;
      add(rod(P(.285, z), P(.55, z), .027, k_, .0275, 32), rod(P(.545, z), P(.575, z), .0305, k_, .029, 32), rod(P(.56, z), P(1.075, z), .02, M.chrome, .02, 32), rod(P(1.07, z), P(1.11, z), .024, M.aluDark, .022, 28), rod(P(1.11, z), P(1.115, z), .012, M.steel, .012, 6));
      add(rod(P(.80, z), P(.838, z), .0285, M.silver, .0285, 32), rod(P(1.055, z), P(1.09, z), .0285, M.silver, .0285, 32)); }
    for (const [y, m] of [[.819, M.silver], [1.072, M.silver]]) { const q = box(.062, .034, .19, m, [gabel(y) - .012, y, 0], [0, 0, -.46], .012); add(q); }
    // Bremszange links, Leitung im Bogen über die Lichtmaske
    add(tube([[1.335, .43, -.09], [1.3, .52, -.135], [1.235, .66, -.135], [1.2, .8, -.13], [1.185, .95, -.125], [1.19, 1.12, -.12], [1.165, 1.25, -.06], [1.11, 1.285, .06], [1.055, 1.245, .16], [1.01, 1.19, .2]], .0042, M.black, 90));
    // hintere Bremse rechts
    add(box(.075, .04, .034, M.silver, [.075, .378, .078], [0, 0, .1], .01), tube([[.11, .385, .085], [.2, .38, .118], [.34, .39, .12]], .0038, M.black, 24));
  }

  style(o, anbau) {
    const key = JSON.stringify([o, anbau, this.farbe]); if (key === this.styleKey) return; this.styleKey = key;
    const P = s => PARTS[anbau.find(id => PARTS[id]?.slot === s)] || PARTS[o[s]] || serie(s, 'beta'), l = PARTS[o.lack], licht = P('xlicht');
    for (const m of [...this.lackS, this.kunst]) { m.metalness = l.metal ? .5 : 0; m.roughness = l.metal ? .36 : .3; } this.kunst.color.set(l.col); this.kante.color.set(P('xdekor').look.a || l.col); this.dekor(l.col, P('xdekor').look);
    this.raeder(P('xfelgen').look, this.farbe?.[P('xfelgen').id], P('bspeich').look ?? 0x1b1c1e, l.col);
    this.sitz(P('bsitz').look); this.maske(licht, l.col); this.lenker(P, anbau); this.klein(P, anbau); this.topfAn(P('xesd'));
  }

  raeder(...a) {
    this.raederArt = a; const [look, farbe, spk] = a, rim = farbe == null ? look : { ...look, rim: farbe };
    for (const [n, x, v] of [['vr', 1.428, true], ['hr', 0, false]]) { const w = this.put(n, rad(rim, v, this.kranz || PARTS.beg0.look, spk), this.root); w.position.set(x, w.userData.R, 0); w.rotation.z = -this.wheelSpin; }
    // Achsaufnahme und Bremszange sitzen bei den kleineren Motard-Rädern tiefer
    const g = group(box(.052, .085, .04, M.silver, [1.335, .392, -.07], [0, 0, .5], .012), box(.03, .05, .03, k_, [1.37, .395, -.088], [0, 0, .5], .008), ...[-1, 1].flatMap(s => [box(.05, .062, .034, k_, [1.422, .325, s * .104], [0, 0, .45], .012), rod([1.428, RV, s * .085], [1.428, RV, s * .128], .012, M.steel, .012, 6)])); g.position.y = this.slots.vr.position.y - RV; this.put('achse', g);
  }

  dekor(col, { typ, a }) {
    const hell = new THREE.Color(col).getHSL({}).l, css = '#' + new THREE.Color(col).getHexString(), dunkel = hell < .2;
    this.lackS.forEach((m, i) => {
      const s = i ? -1 : 1, W = 2048, H = Math.round(W * FELD.h / FELD.w), X = x => { const u = (x - FELD.x) / FELD.w; return (s > 0 ? u : 1 - u) * W; }, Y = y => (1 - (y - FELD.y) / FELD.h) * H, E = W / FELD.w;
      m.map?.dispose(); m.color.set(0xffffff); m.map = canvasTex(W, H, c => {
        const poly = (f, ...p) => { c.fillStyle = f; c.beginPath(); p.forEach(([x, y], j) => c[j ? 'lineTo' : 'moveTo'](X(x), Y(y))); c.closePath(); c.fill(); };
        const text = (t, x, y, h, f, w = 0, font = 'italic 700 100px "Barlow Condensed", sans-serif', rand) => { c.save(); c.translate(X(x), Y(y)); c.rotate(-s * w); c.font = font; const q = h * E / 72; c.scale(q, q); c.textAlign = 'center'; c.textBaseline = 'middle'; if (rand) { c.strokeStyle = rand; c.lineWidth = 12; c.lineJoin = 'round'; c.strokeText(t, 0, 0); } c.fillStyle = f; c.fillText(t, 0, 0); c.restore(); };
        c.fillStyle = css; c.fillRect(0, 0, W, H);
        if (typ === 'none') return;
        if (typ === 'serie') { // rot mit schwarzen Zacken; die schwarze Sport trägt es umgekehrt
          const z = dunkel ? '#dd2a0e' : '#141517', w = dunkel ? '#141517' : '#f2f2ef';
          poly(z, [.0, .892], [.09, .868], [.2, .828], [.4, .782], [.405, .762], [.3, .792], [.18, .822], [.06, .858]);
          poly(z, [-.215, .896], [-.02, .888], [-.012, .87], [-.17, .876]);
          poly(z, [.45, .792], [.545, .806], [.532, .789], [.60, .80], [.588, .782], [.655, .787], [.70, .772], [.77, .748], [.79, .722], [.70, .744], [.6, .752], [.606, .764], [.53, .765], [.537, .777]);
          poly(z, [.80, .704], [.985, .70], [.92, .612], [.885, .56], [.90, .63], [.872, .664], [.805, .676]);
          text('Beta', .905, .757, .034, dunkel ? '#dd2a0e' : '#141517', -.02, '800 100px "Barlow Condensed", sans-serif'); text('RR', .89, .682, .026, w, .02); text('RR', -.105, .8835, .013, w, .02);
        } else { // Stage6: Farbfelder, schwarze Keile, große Schrift
          const tief = a === '#4a4e52' ? '#0f1011' : '#15171a', weiss = a === '#eef0f0' ? '#15171a' : '#f4f4f1', schrift = a === '#f2d600' || a === '#eef0f0' ? '#15171a' : '#ffffff';
          poly(a, [.40, .9], [1.08, .9], [1.08, .72], [.80, .47], [.78, .69], [.40, .79]); poly(a, [-.36, .96], [.45, .96], [.45, .72], [.22, .54], [-.1, .8], [-.36, .87]);
          poly(tief, [.80, .47], [.87, .47], [1.03, .70], [.97, .705], [.86, .59], [.80, .60]); poly(weiss, [.80, .612], [.855, .602], [.965, .714], [.945, .716], [.852, .622], [.80, .632]);
          poly(tief, [.41, .8], [.60, .80], [.67, .787], [.60, .74], [.41, .745]); poly(weiss, [.625, .80], [.665, .80], [.715, .77], [.655, .727], [.625, .727], [.68, .768]);
          poly(tief, [.02, .74], [.18, .57], [.30, .55], [.25, .66], [.12, .75]); poly(weiss, [.13, .752], [.155, .752], [.27, .665], [.262, .64]);
          poly(tief, [-.36, .925], [-.12, .925], [-.18, .898], [-.36, .9]); poly(weiss, [-.10, .925], [-.075, .925], [-.14, .887], [-.165, .89]);
          text('STAGE6', .885, .745, .042, schrift, -.05, 'italic 800 100px "Barlow Condensed", sans-serif', a === '#eef0f0' || a === '#f2d600' ? weiss === '#15171a' ? '#fff' : a : '#15171a'); text('STAGE6', .515, .772, .026, '#ffffff', -.1); text('STAGE6', .155, .79, .034, schrift, -.38, 'italic 800 100px "Barlow Condensed", sans-serif');
        }
      }); m.needsUpdate = true;
    });
  }

  sitz({ col, seite, logo }) {
    const S = [[.028, .9, .1, .02, 3], [.045, .905, .15, .035, 3], [.12, .892, .196, .06, 3.2], [.2, .873, .22, .085, 3.4], [.32, .846, .222, .1, 3.4], [.45, .843, .206, .1, 3.2], [.56, .856, .184, .084, 3], [.67, .884, .156, .05, 3], [.745, .908, .12, .02, 3], [.765, .912, .08, .012, 3]];
    const m = std(0xffffff, 0, .62, { bumpMap: grain, bumpScale: .5, map: canvasTex(1024, 256, (c, w, h) => {
      c.fillStyle = col; c.fillRect(0, 0, w, h);
      if (seite) for (const s of [0, 1]) { const X = x => (s ? .5 + (1 - x) / 2 : x / 2) * w; c.fillStyle = seite; c.beginPath(); [[.02, .72], [.25, .62], [.55, .5], [.85, .7], [.98, .85], [.98, 0], [0, 0]].forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x), (1 - y) * h)); c.fill(); c.save(); c.translate(X(.5), h * .72); c.scale(.62, 1); c.font = 'italic 800 78px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f4f4f0'; c.fillText(logo, 0, 0); c.restore(); }
    }) });
    const g = group(own(loft(S, m, { nx: 70, nt: 56 }), m)); g.add(...[-1, 1].map(s => tube(S.slice(1, -1).map(([x, y, w, h]) => [x, y - h * .1, s * (w / 2 + .0005)]), .0014, M.black, 60))); this.put('sitz', g);
  }

  maske(p, col) { // Frontmaske: zwei Hörner oben, Schlitz, darunter der spitze Scheinwerfer
    const g = group(), look = p.look, m = look ? dop(this.tint(p.id, lac(look.col)).clone()) : this.kunst, lerp = (a, b, t) => a + (b - a) * t;
    const T = [[0, .062, 1.128, 1.075], [.16, .088, 1.143, 1.07], [.36, .104, 1.17, 1.067], [.46, .109, 1.2, 1.068], [.62, .102, 1.213, 1.08], [.8, .08, 1.212, 1.115], [1, .05, 1.2, 1.155]]; // Lauf von oben, halbe Breite, x Mitte, x Rand
    const at = (u, v, d = 0) => { let i = 1; while (i < T.length - 1 && T[i][0] < v) i++; const [a, b] = [T[i - 1], T[i]], t = (v - a[0]) / (b[0] - a[0]), [w, xm, xr] = [1, 2, 3].map(j => lerp(a[j], b[j], t)), q = u * 2 - 1, h = Math.abs(q); return [xm - (xm - xr) * h ** 1.9 + d + .009 * Math.exp(-(((h - .56 - .12 * (1 - v)) / .1) ** 2)) * Math.max(0, 1 - v / .6) ** .5, lerp(1.182 + .03 * Math.exp(-(((h - .72) / .22) ** 2)) - .02 * h ** 8, .925 + .05 * h ** 1.4, v), q * w]; };
    { const f = net((u, v) => at(u, v), 56, 60, m); g.add(look ? own(f, m) : f); }
    g.add(tube(reihe(60, u => at(u, 0)), .0028, m, 100), ...[0, 1].map(u => tube(reihe(24, v => at(u, v)), .0028, m, 50)), tube(reihe(40, u => at(u, 1)), .0028, m, 60));
    const uv = (o, U, Vv) => { const a = []; for (let i = 0; i <= Vv; i++) for (let j = 0; j <= U; j++) a.push(1 - j / U, 1 - i / Vv); o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(a, 2)); return o; };
    if (look?.cross) { const t = dop(std(0xffffff, 0, .4, { transparent: true, map: canvasTex(240, 200, c => { c.fillStyle = look.col === 0x17181a ? '#f2f2ee' : '#16181a'; c.font = 'italic 800 180px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('50', 120, 108); }) })); g.add(own(uv(net((u, v) => at(.2 + u * .6, .34 + v * .36, .002), 30, 16, t), 30, 16), t)); }
    else {
      const breit = v => .46 * Math.min(1, .86 + v * .5) * (1 - Math.max(0, (v - .28) / .72) ** 1.5 * .8), L = (u, v, d) => at(.5 + (u - .5) * breit(v) * 1.06, lerp(.44, .93, v) + .03 * Math.abs(u * 2 - 1) ** 2 * (1 - v), d);
      g.add(uv(net((u, v) => L(u, v, .0015), 30, 30, scheinwerfer()), 30, 30), net((u, v) => L(u, v, .006 + .007 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u)), 24, 24, glas_()));
      g.add(tube([...reihe(20, u => L(u, 0, .004)), ...reihe(24, v => L(1, v, .004)).slice(1), ...reihe(12, u => L(1 - u, 1, .004)).slice(1), ...reihe(24, v => L(0, 1 - v, .004)).slice(1)], .0026, M.black, 160));
      g.add(net((u, v) => at(.36 + u * .28, .215 + v * .06, .0018), 16, 4, dop(M.black.clone()))); // Lufteinlass
      const t = script('Beta', .046, .0115, look && look.col > 0x888888 ? '#16181a' : '#f2f2ee'), e = at(.5, .1, .004); t.position.set(...e); t.rotation.set(0, Math.PI / 2, 0); t.rotateX(-.28); g.add(t);
    }
    // Seitenflügel über dem Kotflügel, Vorderkotflügel in Wagenfarbe
    const kf = this.kunst; g.add(shell([[1.145, .80, 1.12, .765, .13], [1.165, .87, 1.14, .82, .155], [1.195, .922, 1.18, .872, .175], [1.3, .94, 1.3, .885, .186], [1.42, .918, 1.415, .862, .176], [1.53, .868, 1.52, .82, .15], [1.63, .805, 1.62, .775, .108], [1.695, .757, 1.685, .744, .05]], kf, { nx: 70, nt: 48, n: 5.5 }));
    for (const s of [-1, 1]) g.add(blech([[[1.135, 1.0, .104], [1.18, .985, .09], [1.205, .965, .05]], [[1.12, .955, .1], [1.17, .945, .092], [1.215, .935, .05]]], s, m, 16, 6));
    this.put('maske', g);
  }

  lenker(P, anbau) {
    const lp = P('xlenker'), bar = lp.bar, g = group(), k = M.black, h = bar?.hoch || 0, mitte = [gabel(1.13) + .012, 1.145], bm = this.tint(lp.id, bar ? ano(bar.col) : M.black, ano);
    const pts = s => [[mitte[0], mitte[1], 0], [mitte[0], mitte[1], s * .06], [mitte[0] - .012, mitte[1] + .03 + h * .5, s * .125], [mitte[0] - .035, mitte[1] + .055 + h, s * .19], [mitte[0] - .085, mitte[1] + .045 + h, s * .28], [mitte[0] - .145, mitte[1] + .03 + h, s * .4]];
    this.grips(g, pts, [...anbau, P('bhebel').id], bm);
    for (const s of [-1, 1]) g.add(rod([mitte[0] - .012, 1.075, s * .038], [mitte[0], mitte[1], s * .038], .014, M.silver, .016, 24), box(.042, .034, .026, M.silver, [mitte[0], mitte[1], s * .038], [0, 0, -.4], .012));
    if (bar?.fat) g.add(varTube([...pts(-1).slice(1, 4).reverse(), ...pts(1).slice(1, 4)], [[0, .0112], [.2, .0142], [.8, .0142], [1, .0112]], bm, 80));
    const pol = (w, y, x, r) => { const t = script(bar?.logo || 'Beta', w * .7, w * .175, '#f2f2ee'); t.position.set(x - r - .0008, y, 0); t.rotation.y = -Math.PI / 2; g.add(rod([x, y, -w / 2], [x, y, w / 2], r, M.rubber, r, 28), t); };
    if (bar?.strebe) { const a = pts(1)[3]; g.add(rod([a[0], a[1], -a[2]], [a[0], a[1], a[2]], .0065, bm, .0065, 20), ...[-1, 1].map(s => rod([a[0], a[1], s * (a[2] - .012)], [a[0], a[1], s * (a[2] + .012)], .0155, bm, .0155, 24))); pol(.18, a[1], a[0], .021); } else if (bar) pol(.13, mitte[1] + .02, mitte[0] - .002, .026);
    // Bremspumpe mit Behälter rechts, Kupplungsarmatur links, digitaler Tacho
    const e = s => { const c = curve(pts(s)); return c.getPointAt(1 - .185 / c.getLength()); }, r = e(1), l = e(-1);
    g.add(box(.05, .034, .06, M.silver, [r.x + .026, r.y + .002, r.z - .012], [0, .25, 0], .008), box(.04, .022, .044, M.silver, [r.x + .024, r.y + .024, r.z - .012], [0, .25, 0], .006), box(.032, .003, .034, k, [r.x + .024, r.y + .036, r.z - .012], [0, .25, 0], .001), box(.032, .034, .04, k, [l.x - .004, l.y - .004, l.z + .03], [0, -.25, 0], .008), box(.034, .036, .03, k, [r.x - .006, r.y - .006, r.z - .05], [0, .25, 0], .008));
    for (const s of [-1, 1]) { const q = e(s); g.add(tube([[q.x + .012, q.y - .012, q.z - s * .03], [q.x + .06, q.y - .03, q.z - s * .1], [1.08, 1.1, s * .05], [1.06, .98, s * .035], [1.02, .88, s * .03]], .0042, k, 50)); }
    const d = group(box(.012, .056, .092, k, null, null, .005), mesh(new THREE.PlaneGeometry(.076, .038), this.anzeige(), [-.0068, .002, 0], [0, -Math.PI / 2, 0])); d.position.set(1.088, 1.175, 0); d.rotation.z = -.75; g.add(d); this.needles = [];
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
    const g = group(), k = M.black, bl = !P('xblinker').look;
    g.add(box(.05, .026, .085, k, [-.335, .892, 0], [0, 0, -.1], .006), box(.012, .018, .07, std(0xb01208, .1, .2, { emissive: 0xff1a08, emissiveIntensity: .25 }), [-.36, .892, 0], [0, 0, -.1], .005));
    const kz = anbau.includes('xkz'); if (kz) { g.add(box(.1, .012, .07, k, [-.29, .872, 0], [0, 0, -.05], .004), plate(shape([[-.30, .88], [-.352, .87], [-.418, .72], [-.408, .712], [-.33, .84]]), .06, k, .004)); const h = group(box(.004, .134, .109, k, null, null, .001), mesh(new THREE.PlaneGeometry(.105, .13), plateMat('RR5'), [-.0032, 0, 0], [0, -Math.PI / 2, 0])); h.position.set(-.41, .75, 0); h.rotation.z = -.42; g.add(h); }
    if (bl) for (const s of [-1, 1]) {
      const v = [gabel(1.0) + .01, .995, s * .15], q = kz ? [-.372, .81, s * .12] : [-.33, .87, s * .115]; g.add(rod([gabel(1.0), .995, s * .11], v, .006, k), rod([q[0] + .01, q[1] + .005, s * .03], q, .0055, k)); // orange Tropfen neben der Lichtmaske, hinten klein
      g.add(loft([[v[0] + .035, v[1], .02, .012, 2.2], [v[0] + .025, v[1], .055, .03, 2.4], [v[0], v[1], .075, .038, 2.4], [v[0] - .02, v[1], .05, .028, 2.2]], M.orange, { nx: 14, nt: 28 }).translateZ(v[2] + s * .03)); g.add(loft([[q[0] + .015, q[1], .03, .018, 2.4], [q[0], q[1], .055, .03, 2.4], [q[0] - .022, q[1], .04, .02, 2.2]], M.orange, { nx: 12, nt: 24 }).translateZ(q[2]));
    }
    const ra = P('brast'), rm = ra.look == null ? M.steel : this.tint(ra.id, ano(ra.look), ano); for (const s of [-1, 1]) { // gezackte Rasten
      const f = shape([[-.026, -.034], [.026, -.034], [.022, .03], [-.022, .03]]); f.holes.push(new THREE.Path().setFromPoints([[-.017, -.026], [-.015, .022], [.015, .022], [.017, -.026]].map(q => new THREE.Vector2(...q)))); const o = plate(f, .014, rm, .002); o.rotation.x = Math.PI / 2; o.position.set(.44, .238, s * .152); g.add(o); if (s > 0) o.rotation.z = Math.PI; for (let i = 0; i < 5; i++) for (const x of [-.02, .02]) g.add(box(.006, .01, .006, rm, [.44 + x, .248, s * (.13 + i * .011)], null, .002)); g.add(box(.006, .008, .05, rm, [.44, .24, s * .152], null, .002));
      g.add(rod([.25, .44, s * .115], [.19, .36, s * .125], .009, M.aluDark, .008, 16)); // Soziusraste geklappt
    }
    { // Kupplungsdeckel mit Schriftzug, sitzt außen auf dem Motordeckel
      const d = P('bdeckel'), dm = d.look == null ? k : this.tint(d.id, ano(d.look), ano), o = group(rod([.575, .37, .086], [.575, .37, .1], .058, dm, .054, 52)), t = script(d.look == null ? 'Beta' : 'VOCA', .07, .0175, '#e8e8e4'), u = script(d.look == null ? 'FACTORY' : 'RACING', .05, .0125, '#c9ccce'); t.position.set(.575, .38, .102); u.position.set(.575, .36, .102); o.add(t, u); this.put('kdeckel', o, this.slots.deckelR); }
    const sl = P('bschlauch'), sm = sl.look == null ? M.rubber : this.tint(sl.id, lac(sl.look)); for (const [q, r] of [[[[.71, .585, -.03], [.76, .63, -.055], [.84, .67, -.075], [.905, .7, -.075]], .0125], [[[.9, .7, -.07], [.89, .72, 0], [.9, .7, .07]], .011], [[[.634, .466, -.074], [.655, .47, -.1], [.74, .47, -.1], [.84, .49, -.085], [.9, .53, -.075]], .0115]]) g.add(tube(q, r, sm, 40), ...[q[0], q.at(-1)].map((e, i) => { const a = V(...e), b = V(...(i ? q.at(-2) : q[1])).sub(a).normalize(); return rod(a.clone().addScaledVector(b, .006), a.clone().addScaledVector(b, .014), r + .0018, M.steel, r + .0018, 24); }));
    { const c = P('bkschutz'), cm = c.look == null ? M.plastic : this.tint(c.id, ano(c.look), ano), o = plate(shape([[.4, .42], [.33, .425], [.1, .44], [-.02, .43], [-.01, .415], [.1, .418], [.33, .4], [.4, .395]]), .03, cm, .004); o.position.z = -.088; g.add(o);
      const e = plate(shape([[.06, .3], [.12, .262], [.17, .262], [.2, .3], [.17, .31], [.09, .31]]), .024, cm, .003); e.position.z = -.088; g.add(e); }
    this.put('klein', g);
  }
}
const k_ = M.black, lerp_ = (a, b, t) => a + (b - a) * t;
let _g; const glas_ = () => _g ||= dop(std(0xffffff, 0, .05, { transparent: true, opacity: .16 }));
let _s; const scheinwerfer = () => _s ||= std(0xffffff, .55, .16, { side: THREE.DoubleSide, map: canvasTex(256, 384, (c, w, h) => { // facettierter Reflektor mit Birnenkappe
  const g = c.createRadialGradient(w / 2, h * .38, 10, w / 2, h * .4, h * .62); g.addColorStop(0, '#d5dade'); g.addColorStop(.35, '#8f979d'); g.addColorStop(1, '#4d555b'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.lineWidth = 3; for (let i = -7; i <= 7; i++) { c.strokeStyle = i % 2 ? 'rgba(28,33,37,.8)' : 'rgba(240,244,246,.75)'; c.beginPath(); c.moveTo(w / 2 + i * 9, h * .36); c.lineTo(w / 2 + i * 30, i % 2 ? h : 0); c.stroke(); }
  c.fillStyle = '#5d646a'; c.beginPath(); c.ellipse(w / 2, h * .38, 40, 46, 0, 0, 7); c.fill(); c.fillStyle = '#eef1f3'; c.beginPath(); c.ellipse(w / 2, h * .37, 25, 30, 0, 0, 7); c.fill(); c.fillStyle = '#d9dcd0'; c.beginPath(); c.ellipse(w / 2, h * .8, 16, 18, 0, 0, 7); c.fill();
}) });
