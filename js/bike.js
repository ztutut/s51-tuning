// Prozedurales 3D-Modell der Simson S51 B. Maße in Metern, +X = Fahrtrichtung, +Z = rechte Fahrzeugseite.
// Umrisse abgenommen von Seitenfotos (Wikimedia Commons, S51 B1-3 von 1987 und B2-4 von 1980), Maßstab: Radstand 1210 mm.
import * as THREE from 'three';
import { PARTS } from './catalog.js';
import { esdLogo, kappenText } from './esdlogo.js';
import { V, mesh, group, rod, tube, varTube, latheZ, shape, plate, rrect, box, loft, guard, spring, inst, canvasTex, dispose, curve, bake } from './geo.js';

const FRONT = [1.21, .275], REAR = [0, .275], WR = .268;
const fork = t => [FRONT[0] - .44 * t, FRONT[1] + .898 * t];

export const std = (color, metalness, roughness, extra) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
export const grain = canvasTex(128, 128, (c, w, h) => {
  const d = c.createImageData(w, h);
  for (let i = 0; i < d.data.length; i += 4) { const n = 205 + Math.random() * 50; d.data[i] = d.data[i + 1] = d.data[i + 2] = n; d.data[i + 3] = 255; }
  c.putImageData(d, 0, 0);
}, { srgb: false, repeat: [3, 3] });

export const M = {
  chrome: std(0xffffff, 1, .1), steel: std(0xc6c8ca, 1, .24), raw: std(0x8d8a86, .9, .42),
  alu: std(0xb4b7b9, .75, .5, { roughnessMap: grain }), aluDark: std(0x808386, .7, .6, { roughnessMap: grain }), silver: std(0xb6b9bb, .55, .38),
  black: std(0x111213, .2, .42), blackHot: std(0x151515, .5, .6), rubber: std(0x18191a, 0, .82), plastic: std(0x1b1c1e, 0, .55),
  brass: std(0xb58a3a, 1, .3), white: std(0xf0f0ec, 0, .5), copper: std(0xb06a3c, 1, .35),
  orange: std(0xff7a10, 0, .25, { transparent: true, opacity: .92 }), red: std(0xb00c0a, 0, .2, { emissive: 0x400000 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xf4f8ff, metalness: 0, roughness: .08, transparent: true, opacity: .35, clearcoat: 1 }),
  lamp: std(0xfff6df, .2, .3, { emissive: 0xfff0c8, emissiveIntensity: .25 }),
  clear: std(0xf1f5f8, .15, .08, { transparent: true, opacity: .8 }), led: std(0xd01008, 0, .2, { emissive: 0xff1408, emissiveIntensity: .9 }), drl: std(0xffffff, 0, .3, { emissive: 0xeaf3ff, emissiveIntensity: 1.1 }), smoke: std(0x1d0a0a, .1, .1),
  heat: std(0xffffff, 1, .26, { vertexColors: true }), heatRaw: std(0xffffff, .9, .42, { vertexColors: true }),
};
const anos = {}; export const ano = c => (anos[c] ||= std(c, c === 0xf2f4f5 ? 1 : .8, .24)); // eloxiertes Alu
// Klarlack spiegelt streifend sonst zu 100 Prozent die dunkle Werkstatt: auf hellen Lacken gab das schwarze Pünktchen an den Blechkanten
THREE.ShaderChunk.lights_physical_fragment = THREE.ShaderChunk.lights_physical_fragment.replace('clearcoatF90 = 1.0', 'clearcoatF90 = .35');
const lacs = {}; export const lac = c => (lacs[c] ||= std(c, .1, .42)); // lackiert, Gummi, Kunststoff
const dyn = (o, col, rest) => { const m = std(col, ...rest); o.userData.ownMat = 1; return m; };
export const own = (m, mat) => { m.material = mat; m.userData.ownMat = 1; return m; };

// ---------- Motorteile (auch für Shop-Bilder verwendet) ----------
const CB = V(.682, .357), LEAN = -.576; // Zylinderfuß und 33 Grad Neigung nach vorn
const onCyl = (o, h) => { o.position.set(CB.x - Math.sin(LEAN) * h, CB.y + Math.cos(LEAN) * h, 0); o.rotation.z = LEAN; return o; };
const fins = (n, w, d, gap, th, mat, y0 = 0) => {
  const g = new THREE.ExtrudeGeometry(rrect(w, d, .013), { depth: th, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0009, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2);
  return inst(g, mat, Array.from({ length: n }, (_, i) => new THREE.Matrix4().setPosition(0, y0 + i * gap, 0)));
};
// Längsrippen eines Kopfs: gleiche Platten, entlang Z gestaffelt; fan = Auffächerung in rad
const ribs = (pts, n, gap, th, mat, fan = 0) => {
  const g = new THREE.ExtrudeGeometry(shape(pts), { depth: th, bevelEnabled: true, bevelSize: .0011, bevelThickness: .0009, bevelSegments: 2 });
  g.translate(0, 0, -th / 2); const o = new THREE.Object3D();
  return inst(g, mat, Array.from({ length: n }, (_, i) => { const k = i - (n - 1) / 2; o.position.set(0, .008, k * gap); o.rotation.x = k * fan; o.updateMatrix(); return o.matrix.clone(); }));
};
const bolts4 = (r, y0, y1) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([x, z]) => [rod([x * r, y0, z * r], [x * r, y1, z * r], .0052, M.steel, .0052, 6), rod([x * r, y1, z * r], [x * r, y1 + .006, z * r], .003, M.steel)]);
const plug = () => group( // Kerze mit gewinkeltem Stecker
  rod([0, 0, 0], [0, .009, 0], .0104, M.steel, .0104, 6), rod([0, .009, 0], [0, .024, 0], .0065, M.white, .005),
  rod([0, .018, 0], [0, .044, 0], .0095, M.black, .0095), rod([-.004, .04, 0], [.03, .05, 0], .0085, M.black, .0075), rod([.028, .0495, 0], [.04, .053, 0], .006, M.rubber));

export const BUILD = {
  zylinder(p) {
    const g = group(), w = p.look.w + .02, big = p.look.mtx, m = std(p.look.col, p.id === 'z50s' ? .35 : .75, p.id === 'z50s' ? .68 : .5, { roughnessMap: grain });
    const n = big ? 8 : 7;
    g.add(own(fins(n, w, w, .0635 / (n - 1), .0024, m, .012), m), own(rod([0, -.004, 0], [0, .083, 0], .037, m, .037, 28), m), own(rod([0, .079, 0], [0, .083, 0], .047, m, .047, 32), m));
    // Gussstege, Fußflansch, Auslass vorn, Einlass hinten
    for (const [x, z, a] of [[0, 1, 0], [0, -1, 0], [1, 0, 1], [-1, 0, 1]]) g.add(own(box(a ? .02 : .034, .066, a ? .034 : .02, m, [x * (w / 2 - .02), .044, z * (w / 2 - .02)]), m));
    g.add(own(box(.092, .008, .088, m, [0, .003, 0]), m), ...bolts4(.036, .006, .013));
    g.add(own(rod([.03, .03, 0], [w / 2 + .008, .022, 0], .0225, m, .0225, 24), m), rod([w / 2 + .004, .0225, 0], [w / 2 + .018, .02, 0], .0245, M.steel, .0245, 10));
    g.add(own(box(.02, p.look.reed ? .05 : .036, p.look.reed ? .066 : .056, m, [-w / 2 - .003, .046, 0]), m));
    if (p.look.reed) g.add(box(.022, .044, .06, M.black, [-w / 2 - .02, .046, 0]));
    if (p.price) { // Typenschild
      const t = canvasTex(256, 96, (c, W, h) => { c.fillStyle = '#14171a'; c.fillRect(0, 0, W, h); c.fillStyle = '#f3f3ee'; c.font = '700 74px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.name.replace(/ (Zylinderkit|Stage|Allday|bearbeitet|Pro).*/, '').replace('Allday', 'PZ'), W / 2, h / 2 + 4, W - 20); });
      const pm = std(0xffffff, .3, .4, { map: t }); g.add(own(mesh(new THREE.PlaneGeometry(.052, .0195), pm, [0, .044, w / 2 + .0022]), pm));
    }
    return g;
  },
  kolben(p) {
    const g = group(rod([0, 0, 0], [0, .052, 0], .029, M.alu, .029, 32), rod([-.0, .018, -.026], [0, .018, .026], .0075, M.steel));
    for (let i = 0; i < p.look.rings; i++) g.add(mesh(new THREE.TorusGeometry(.0292, .0011, 8, 40), M.steel, [0, .046 - i * .007, 0], [Math.PI / 2, 0, 0]));
    if (p.id === 'kbar') g.add(rod([0, .052, 0], [0, .0535, 0], .026, M.copper, .022, 32));
    return g;
  },
  kopf(p) {
    const g = group(), { type: t, dark } = p.look, m = std(dark ? 0x4a4d51 : t === 'serie' ? 0x9fa2a3 : 0xbfc2c4, dark ? .5 : .7, .5, { roughnessMap: grain });
    // Längsrippen mit abgeschrägten Ecken wie beim Original; sie tragen auf der Grundplatte
    const R = (w, h, c, foot = 0) => [[-w, foot], [w, foot], [w, h - c], [w - c * 1.05, h], [-w + c * 1.05, h], [-w, h - c]];
    const base = (w, h = .01) => own(box(w, h, w, m, [0, h / 2, 0], null, .012), m), add = (o, k = m) => g.add(own(o, k));
    const spark = (y, tilt = .12) => { const k = plug(); k.position.set(0, y, 0); k.rotation.z = -tilt; return k; };
    if (t === 'serie') {
      add(base(.122)); add(ribs(R(.061, .042, .026), 9, .0142, .0026, m)); add(rod([0, .006, 0], [0, .034, 0], .021, m, .017, 24));
      g.add(...bolts4(.036, .01, .04), spark(.03));
      if (p.price > 60) g.add(box(.05, .005, .03, M.black, [-.055, .05, 0]), box(.005, .03, .03, M.black, [-.08, .064, 0])); // Motorhalterung
    }
    if (t === 'fan') {
      add(base(.118)); add(ribs(R(.066, .064, .02), 11, .0092, .0026, m, .1)); add(rod([0, .006, 0], [0, .05, 0], .022, m, .018, 24));
      g.add(...bolts4(.036, .01, .03), spark(.046));
    }
    if (t === 'rd') {
      add(base(.128, .012)); add(ribs(R(.074, .056, .012, -.002), 9, .0166, .003, m)); add(rod([0, .006, 0], [0, .046, 0], .025, m, .022, 28));
      for (const z of [-1, 1]) add(box(.12, .012, .004, m, [0, .058, z * .066]));
      g.add(...bolts4(.036, .012, .044), spark(.042, 0));
    }
    if (t === 'cnc') { // gedrehter Kopf mit Ringrippen und Fase
      const prof = [[.001, .05], [.018, .05], [.02, .046]]; for (let i = 0; i < 6; i++) { const y = .044 - i * .0072, r = .05 + i * .0036; prof.push([.027, y], [r - .001, y], [r, y - .001], [r, y - .0026], [r - .001, y - .0036], [.027, y - .0036]); } prof.push([.03, .0], [.001, 0]);
      const l = latheZ(prof.map(([r, y]) => [r, -y]), m, 64); l.rotation.x = Math.PI / 2; m.metalness = .95; m.roughness = .3; m.side = THREE.DoubleSide; add(l); add(rod([0, 0, 0], [0, .006, 0], .06, m, .06, 48));
      g.add(...bolts4(.036, .01, .05), spark(.046, 0));
    }
    if (t === 'mtx') {
      add(base(.138, .012)); add(ribs([[-.076, 0], [.076, 0], [.078, .03], [.066, .05], [.04, .06], [-.04, .06], [-.066, .05], [-.078, .03]], 10, .0156, .003, m)); add(rod([0, .006, 0], [0, .046, 0], .026, m, .022, 28));
      g.add(...bolts4(.04, .012, .05), spark(.044, .2));
    }
    g.scale.set(1.1, 1, 1.1); return g;
  },
  vergaser(p) {
    const s = .8 + (p.d - 16) * .025, g = group(), m = std(p.look.col, .7, .42, { roughnessMap: grain }), t = p.look.type;
    const A = (o) => { own(o, m); g.add(o); return o; };
    A(rod([-.035, 0, 0], [.035, 0, 0], .0175, m, .0155, 24)); g.add(rod([-.0352, 0, 0], [-.03, 0, 0], .0125, M.blackHot));
    A(box(.042, .034, .044, m, [0, -.03, 0]));
    if (t === 'pwk') A(box(.036, .05, .042, m, [0, .032, 0])); else A(rod([0, .008, 0], [0, .05, 0], .0165, m, .0165, 24));
    g.add(t === 'pwk' ? box(.034, .012, .04, M.black, [0, .062, 0]) : rod([0, .05, 0], [0, .06, 0], .0185, t === 'bvf' ? M.silver : M.black, .0185, 28));
    g.add(rod([0, .06, 0], [0, .078, 0], .005, M.brass), rod([0, -.047, 0], [0, -.056, 0], .008, M.brass, .008, 6), rod([.008, .004, .016], [.008, .004, .03], .0035, M.brass), rod([-.012, -.012, .02], [-.012, -.012, .032], .0035, M.brass));
    g.scale.setScalar(s);
    g.scale.setScalar(1.2); return g;
  },
  stutzen(p) {
    const r = p.look.r, m = p.look.col ? M.silver : M.aluDark;
    return group(rod([-.034, 0, 0], [0, 0, 0], r, m, r, 20), box(.008, r * 2 + .008, .058, M.alu, [.002, 0, 0]), rod([.004, 0, -.022], [-.006, 0, -.022], .0045, M.steel, .0045, 6), rod([.004, 0, .022], [-.006, 0, .022], .0045, M.steel, .0045, 6));
  },
  filter(p) {
    const g = group(), t = p.look.type;
    if (t === 'box') {
      g.add(tube([[.045, 0, 0], [.015, .004, 0], [-.02, .01, 0]], .02, M.rubber, 12), box(.1, .13, .1, p.look.tint ? M.plastic : M.black, [-.062, .035, 0], null, .014));
      if (p.look.tint) g.add(box(.05, .08, .104, M.white, [-.062, .035, 0]));
    } else {
      const m = std(p.look.col, 0, t === 'foam' ? .95 : .7);
      const b = t === 'foam' ? rod([.02, 0, 0], [-.075, .012, 0], .031, m, .037, 28) : rod([.02, 0, 0], [-.06, .01, 0], .03, m, .024, 28);
      g.add(own(b, m), rod([.045, 0, 0], [.018, 0, 0], .021, t === 'foam' ? M.black : M.rubber, .024, 24), rod([t === 'foam' ? -.075 : -.06, .011, 0], [t === 'foam' ? -.08 : -.068, .012, 0], t === 'foam' ? .034 : .025, t === 'foam' ? m : M.chrome, .02, 24));
      if (t === 'cone') for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, c = Math.cos(a), s = Math.sin(a); g.add(rod([.018, c * .031, s * .031], [-.058, .01 + c * .025, s * .025], .0016, m, .0016, 4)); }
    }
    return g;
  },
  zuendung(p) {
    const g = group(), m = std(p.look.col, .8, .35);
    g.add(rod([0, 0, 0], [0, 0, .012], .055, M.alu, .055, 40));
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3; g.add(box(.022, .018, .012, M.copper, [Math.cos(a) * .038, Math.sin(a) * .038, .016], [0, 0, a])); }
    g.add(own(rod([0, 0, .014], [0, 0, .034], p.id === 'id25' ? .027 : .033, m, p.id === 'id25' ? .024 : .031, 40), m), rod([0, 0, .034], [0, 0, .042], .009, M.steel, .009, 6));
    return g;
  },
  kupplung(p) {
    const g = group(), m = std(p.look.col, .1, .8), n = p.look.n;
    g.add(rod([0, 0, 0], [0, 0, -.012], .058, M.steel, .058, 44));
    for (let i = 0; i < n; i++) g.add(own(rod([0, 0, -.014 - i * .006], [0, 0, -.0175 - i * .006], .051, m, .051, 36), m), rod([0, 0, -.0175 - i * .006], [0, 0, -.02 - i * .006], .046, M.steel, .046, 36));
    const z = -.014 - n * .006;
    g.add(rod([0, 0, z], [0, 0, z - .006], .044, M.alu, .04, 36));
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.add(rod([Math.cos(a) * .028, Math.sin(a) * .028, z - .004], [Math.cos(a) * .028, Math.sin(a) * .028, z - .013], .005, M.steel, .005, 6)); }
    return g;
  },
  auspuff(p, esd) {
    const { type, mat, belly = .05, fat, high, guard, end } = p.look;
    // hochgelegt: unter dem Zylinder durch, dann rechts am Seitendeckel hoch (nach Foto S51 E)
    const head = high ? [[.75, .34, 0], [.772, .322, .01], [.79, .285, .035], [.775, .243, .085], [.72, .24, .135], [.65, .285, .165], [.57, .345, .185]] : [[.75, .34, 0], [.772, .322, .01], [.79, .285, .03], [.782, .232, .058], [.735, .188, .09], [.66, .174, .122]];
    const heatCols = [[0, 0xc79a4a], [.05, 0x9a6fae], [.1, 0x5f7fc0], [.16, 0xb9a77a], [.26, 0xd9d9d6]];
    const heat = t => { for (let i = heatCols.length - 1; i >= 0; i--) if (t >= heatCols[i][0]) { const a = heatCols[i], b = heatCols[i + 1]; return b ? new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), (t - a[0]) / (b[0] - a[0])) : new THREE.Color(a[1]); } };
    const g = group(rod([.738, .349, 0], [.757, .336, .003], .0235, M.steel, .0235, 10));
    if (type === 'enduro') {
      const A = [.5, .378, .194], B = [-.285, .548, .206], q = t => A.map((v, i) => v + (B[i] - v) * t);
      g.add(tube([...head, A], .014, M.chrome, 60), rod(q(-.012), q(.02), .0185, M.steel, .0185, 20));
      g.add(varTube([A, q(.33), q(.66), B], [[0, .0155], [.03, .018], [.22, .034], [.985, .034], [1, .031]], M.chrome, 60, null, 32));
      g.add(rod(B, q(1.015), .031, M.chrome, .02, 32), rod(q(1.012), q(1.03), .011, M.blackHot), rod(q(.6), q(.625), .036, M.steel, .036, 32), box(.02, .05, .006, M.steel, [.012, .5, .162]));
      if (guard) { // Lochblech auf der Außenseite
        const a = V(...q(.12)), b = V(...q(.82)), d = b.clone().sub(a), s = mesh(new THREE.CylinderGeometry(.041, .034, d.length(), 40, 1, true, -1.75, 3.5), holes());
        s.position.copy(a).add(b).multiplyScalar(.5); s.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(s);
        for (const t of [.15, .79]) { const c = q(t); g.add(rod([c[0], c[1], c[2] + .03], [c[0], c[1], c[2] + .045], .006, M.steel, .006, 6)); }
      }
      return g;
    }
    if (type !== 'reso') { // gerader Zigarrenauspuff mit Schelle, Halter und Kappe
      const sk = mat === 'steel' ? M.steel : M.chrome, r = fat ? .041 : .0355, A = [.62, .176, .134], B = [-.255, .212, .165];
      g.add(tube([...head, A], .014, sk, 60), rod([.632, .1755, .131], [.608, .1765, .1355], .0185, M.steel, .0185, 20), box(.008, .02, .012, M.steel, [.62, .152, .134]));
      g.add(varTube([A, [.3, .189, .148], [0, .201, .158], B], [[0, .0155], [.03, .017], [.3, r * .78], [.42, r], [.985, r], [1, r * .93]], sk, 80, null, 32));
      g.add(rod(B, [-.268, .2125, .1655], r * .93, sk, r * .6, 32), rod([-.266, .2125, .1655], [-.278, .213, .166], .012, M.blackHot), rod([.012, .2005, .1575], [-.012, .2015, .1585], r + .002, M.steel, r + .002, 32), rod([.31, .1885, .1475], [.3, .189, .148], r * .8 + .002, M.steel, r * .82 + .002, 28));
      g.add(box(.02, .03, .006, M.steel, [0, .245, .15]));
      return g;
    }
    const m = { raw: M.heatRaw, steel: M.heat, black: M.blackHot, chrome: M.chrome }[mat], colors = mat === 'black' || mat === 'chrome' ? null : mat === 'raw' ? t => heat(t).multiplyScalar(.62) : heat;
    const path = high ? [...head, [.47, .388, .2], [.33, .418, .212], [.15, .455, .218], [-.02, .49, .213], [-.1, .507, .208]] : [...head, [.55, .178, .148], [.4, .2, .168], [.25, .232, .178], [.11, .268, .182], [-.02, .306, .182], [-.12, .338, .182]];
    g.add(varTube(path, high ? [[0, .0155], [.4, .017], [.48, .023], [.58, belly * .78], [.65, belly], [.79, belly], [.94, .016], [1, .012]] : [[0, .0155], [.3, .017], [.42, .023], [.55, belly * .78], [.62, belly], [.77, belly], [.92, .016], [1, .012]], m, 130, colors, 26));
    // Schweißnähte
    const c = curve(path);
    for (const [t, r] of high ? [[.4, .017], [.48, .023], [.65, belly], [.79, belly]] : [[.3, .017], [.42, .023], [.62, belly], [.77, belly]]) {
      const ring = mesh(new THREE.TorusGeometry(r, .0013, 6, 36), mat === 'black' ? M.black : M.raw);
      ring.position.copy(c.getPointAt(t)); ring.quaternion.setFromUnitVectors(V(0, 0, 1), c.getTangentAt(t)); g.add(ring);
    }
    const a = high ? [-.075, .502, .209] : [-.09, .327, .182], b = high ? [-.29, .548, .208] : [-.33, .408, .186], q = t => a.map((v, i) => v + (b[i] - v) * t);
    if (esd) g.add(rod(a, q(-.05), .031, M.black, .02, 28), esdTopf(a, b, esd));
    else g.add(rod(a, b, .031, M[end] || (mat === 'steel' ? M.steel : mat === 'black' ? M.alu : M.black), .031, 28), rod(a, q(-.05), .031, M.black, .02, 28), rod(q(.96), q(1.05), .033, M.black, .03, 28), rod(q(1.04), q(1.15), .012, M.steel));
    if (high) g.add(rod([.02, .475, .19], [.03, .49, .155], .006, M.black), rod([-.12, .54, .19], [-.09, .6, .15], .006, M.black));
    else g.add(rod([-.1, .36, .17], [.02, .5, .128], .006, M.black), rod([.33, .25, .15], [.36, .3, .08], .006, M.black));
    return g;
  },
};
// Einbaulage am Motorrad, Ausbaurichtung und Schraubpunkte
export const MOUNT = {
  zylinder: { put: g => onCyl(g, 0), out: [.25, .2, .3], bolts: [[.67, .41, .06], [.75, .37, .06], [.71, .42, .07]], at: [.71, .4, .06], cam: [-.1, .16, .95] },
  kolben: { put: g => onCyl(g, .02), out: [.25, .25, .25], bolts: [[.7, .39, .05], [.73, .43, .05]], at: [.71, .41, .06], cam: [-.1, .2, .95], ghost: ['zylinder', 'kopf'] },
  kopf: { put: g => onCyl(g, .083), out: [.2, .26, .2], bolts: [[.73, .47, .05], [.79, .43, .05], [.77, .48, .03]], at: [.74, .45, .06], cam: [.35, .4, .9] },
  stutzen: { put: g => { onCyl(g, .046); g.position.x -= .061; g.position.y += .041; return g; }, out: [-.05, .1, .35], bolts: [[.655, .45, .03], [.64, .43, .03]], at: [.645, .43, .05], cam: [-.15, .3, .9], ghost: [] },
  vergaser: { put: g => { g.position.set(.592, .455, 0); g.rotation.z = -.32; return g; }, out: [-.05, .05, .35], bolts: [[.62, .46, .03], [.585, .42, .03]], at: [.6, .45, .06], cam: [-.1, .25, .9] },
  filter: { put: (g, p) => { const open = p.look.type !== 'box'; g.position.set(open ? .553 : .52, open ? .478 : .482, open ? .01 : 0); g.rotation.set(open ? .25 : 0, 0, open ? -1.05 : 0); return g; }, out: [-.05, .1, .4], bolts: [[.56, .49, .04]], at: [.54, .53, .08], cam: [.2, .25, .9] },
  auspuff: { put: g => g, out: [.05, -.05, .45], bolts: [[.75, .34, .03], [.62, .176, .15], [0, .21, .19]], at: [.3, .2, .18], cam: [-.05, .05, 1.35] },
  zuendung: { put: g => { g.position.set(.66, .306, .047); return g; }, out: [0, 0, .3], bolts: [[.63, .335, .1], [.69, .28, .1]], at: [.66, .306, .11], cam: [.15, .1, .9], ghost: ['deckelR'] },
  kupplung: { put: g => { g.position.set(.61, .312, -.037); return g; }, out: [0, 0, -.3], bolts: [[.57, .34, -.1], [.63, .28, -.1]], at: [.6, .31, -.12], cam: [.1, .1, -.95], ghost: ['deckelL'] },
};

const HIGH = { bolts: [[.75, .34, .03], [.5, .378, .22], [.02, .485, .25]], at: [.3, .42, .24] };
let _holes; const holes = () => _holes ||= std(0x141516, .3, .5, { side: THREE.DoubleSide, alphaTest: .5, alphaMap: canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#000'; for (const [x, y] of [[16, 16], [48, 48]]) { c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); } }, { srgb: false, repeat: [5, 17] }) });

export const script = (t, w, h, ink = '#c9ccce', path) => { const m = std(0xffffff, .6, .45, { transparent: true, map: canvasTex(256, 64, (c, W, H) => { if (path) { c.strokeStyle = ink; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; c.transform(1, 0, -.35, 1, 18, 0); return c.stroke(new Path2D(path)); } c.fillStyle = ink; c.font = '700 60px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(W / 2, H / 2 + 4); c.scale(1.45, 1); c.fillText(t, 0, 0, 165); c.restore(); }) }); const q = own(mesh(new THREE.PlaneGeometry(w, h), m), m); q.castShadow = false; return q; };


// ---------- Endschalldämpfer zum Nachrüsten ----------
const verlauf = (schraeg, ...f) => std(0xffffff, .9, .2, { map: canvasTex(32, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, schraeg * w * 4, h); f.forEach((x, i) => g.addColorStop(i / (f.length - 1), x)); c.fillStyle = g; c.fillRect(0, 0, w, h); }) });
const gewebe = (a, b, n = 1.5) => std(0xffffff, .25, .3, { map: canvasTex(64, 64, c => { for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) { c.fillStyle = (x + y) % 4 < 2 ? a : b; c.fillRect(x * 8, y * 8, 8, 8); } }, { repeat: [5 * n, 7 * n] }) });
const _st = {}, STOFF = {
  neo: () => verlauf(1, '#2fa8dc', '#3f6fe0', '#8a3fd0', '#d048b8', '#e0a050', '#7ac070', '#2fa8dc', '#6a4fe0', '#c048c0'), lila: () => verlauf(1, '#4a78e0', '#5a55d8', '#8a48d0', '#c050c8', '#7a50d8', '#4a78e0', '#8a48d0'),
  regenbogen: () => verlauf(0, '#36b4dc', '#2a90e0', '#4a50d8', '#8a48c8', '#c8607a', '#d8a040', '#c79a3a'), titan: () => verlauf(0, '#3f9ad8', '#2f86cc', '#2c58b8', '#5a3a90', '#8a4a58', '#c08048', '#b98a4a'),
  carbon: () => gewebe('#3c4046', '#131416'), aramid: () => gewebe('#7d8440', '#15160f', 2),
};
const stoff = s => (typeof s === 'string' ? M[s] || (_st[s] ||= STOFF[s]()) : s === 0x1a1b1d ? M.black : ano(s));
// Von ein (Flansch) nach aus (Endstück). form: rohr = gebogenes Endrohr, trompete = schräger Stutzen mit Bördelrand, basic = genietete Kappe mit Rohr,
// mx = genietete Kappe, schräg abgeschnitten, cnc = Fräskappe mit umlaufendem Schriftzug (VOCA), rt = Gusskappe mit Rippen (Stage6 R/T), krm = glatte Drehkappe. ring = Breite der Endringe
export function esdTopf(ein, aus, { huelse, kappe = 'steel', form = 'rohr', l = .25, r = .03, logo, ring = .003, rohr = 'steel', gravur, farbe }) {
  // Wunschfarbe trifft die Hülse, bei Carbon und Farbverlauf die Kappen
  if (farbe != null) if (typeof huelse === 'number' || M[huelse]) huelse = farbe; else kappe = farbe;
  const X = V(...ein).sub(V(...aus)).normalize(), Z = V(0, 0, 1).addScaledVector(X, -X.z).normalize(), Y = Z.clone().cross(X), hoch = Math.sign(Y.y);
  const g = group(), H = stoff(huelse), K = stoff(kappe), E = stoff(rohr), z = (x0, r0, x1, r1, m, n = 40) => g.add(rod([x0, 0, 0], [x1, 0, 0], r0, m, r1, n)), cnc = ['cnc', 'rt', 'krm'].includes(form), niet = form === 'mx' || form === 'basic';
  // Fläche, die der Rundung folgt und von rechts lesbar ist; b×h Meter, Mitte bei x, Winkel a
  const schild = (tex, b, h, x, a, R, extra) => { const m = std(0xffffff, .1, .4, { transparent: true, map: tex, polygonOffset: true, polygonOffsetFactor: -2, ...extra }), q = own(mesh(new THREE.PlaneGeometry(b, h, 1, 24), m), m), p = q.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), w = hoch * (p.getY(i) / R + a); p.setXYZ(i, x + u * hoch, Math.sin(w) * R, Math.cos(w) * R); } q.geometry.computeVertexNormals(); q.castShadow = false; g.add(q); };
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); g.position.set(...ein);
  if (niet) ring = .02; else if (cnc) ring = form === 'krm' ? .022 : .008;
  z(.014, .017, 0, r, cnc ? K : M.steel); z(-.003, r, -l + .003, r, H, 56);
  const w = cnc ? .0025 : .0012, rb = r + w; z(0, rb, -ring, rb, K, 56); z(-l + (cnc ? .005 : ring), rb, -l, rb, K, 56);
  if (niet) for (const x of [-ring / 2, -l + ring / 2]) for (let i = 0; i < 12; i++) { // Nieten und Langlöcher im Wechsel, im Langloch scheint die Hülse durch
    const a = i * Math.PI / 6 + .3, c = Math.cos(a), s = Math.sin(a), pt = (x, a, R) => [x, Math.cos(a) * R, Math.sin(a) * R];
    if (i % 2) g.add(rod([x, c * r, s * r], [x, c * (rb + .0016), s * (rb + .0016)], .0032, M.raw, .0024, 10));
    else g.add(tube([-.17, 0, .17].map(d => pt(x, a + d, rb - .0016)), .0026, huelse === 'carbon' ? M.black : H, 8));
  }
  if (form === 'krm') { z(-l, rb, -l - .003, rb - .003, K, 56); z(-l - .003, r * .56, -l - .022, r * .56, K); z(-l - .0215, r * .46, -l - .0225, r * .46, M.blackHot); for (const x of [-.0045, -.018]) z(x, rb + .0003, x - .0012, rb + .0003, M.blackHot, 56); }
  else if (cnc) {
    const R1 = r * .74; z(-l, rb, -l - .003, rb, K, 40); z(-l - .003, rb, -l - .02, R1, K, 40); z(-l - .02, r * .6, -l - .03, r * .56, K); z(-l - .0295, r * .47, -l - .0305, r * .47, M.blackHot);
    if (form === 'rt') for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, c = Math.cos(a), s = Math.sin(a); g.add(rod([-l - .003, c * r * .97, s * r * .97], [-l - .024, c * r * .58, s * r * .58], .0022, K, .0022, 8)); }
    for (let i = 0; i < 5; i++) { const a = i * Math.PI / 2.5 + .75, c = Math.cos(a) * r * .82, s = Math.sin(a) * r * .82; g.add(rod([-l - .012, c, s], [-l - .0172, c, s], .0036, M.blackHot, .0036, 14)); }
  } else if (form === 'mx') {
    const L = .058, r1 = r * .62, kegel = (R0, R1, m) => { const q = new THREE.CylinderGeometry(R0, R1, L, 48, 1, true); q.rotateZ(-Math.PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < 0) p.setX(i, p.getX(i) - p.getY(i) * hoch * .75); q.computeVertexNormals(); g.add(mesh(q, m, [-l - L / 2, 0, 0])); };
    kegel(rb, r1, M.steel); const innen = _st.innen ||= std(0x0b0b0c, .3, .8, { side: THREE.BackSide }); kegel(rb - .001, r1 - .001, innen); z(-l - .006, r * .9, -l - .007, r * .9, M.blackHot);
  } else if (form === 'basic') {
    z(-l, rb, -l - .008, r * .86, M.steel); z(-l - .008, r * .86, -l - .014, r * .5, M.steel); const e = [-l - .062, -hoch * .012, 0]; g.add(tube([[-l - .01, 0, 0], [-l - .024, -hoch * .001, 0], e], .0125, E, 24), rod([-l - .0615, -hoch * .0118, 0], [-l - .0625, -hoch * .0122, 0], .0113, M.blackHot, .0113, 24));
  } else if (form === 'trompete') {
    z(-l, r, -l - .002, r * .93, M.steel, 56); const d = V(-1, -hoch * .42, 0).normalize(), pt = (k, u = 0) => [-l + d.x * k + u * -d.y * hoch, d.y * k, 0];
    g.add(rod(pt(-.004), pt(.036), .0162, E, .0148, 32), rod(pt(.036), pt(.041), .0148, E, .0186, 32), rod(pt(.041), pt(.0425), .0186, E, .0186, 32), rod(pt(.0422), pt(.043), .0143, M.blackHot, .0143, 32));
  } else {
    z(-l, r, -l - .003, r * .95, K); z(-l - .003, r * .55, -l - .006, r * .42, E);
    const e = [-l - .056, -hoch * .021, .016], f = [-l - .0575, -hoch * .0245, .0185]; g.add(tube([[-l - .003, 0, 0], [-l - .022, 0, 0], [-l - .044, -hoch * .007, .006], e], .0118, E, 28), rod(e, f, .0119, E, .0119, 24), rod(e, f.map((v, i) => v + (v - e[i]) * .1), .0098, M.blackHot, .0098, 24));
  }
  if (logo) { const o = esdLogo(logo); schild(o.tex, o.b, o.h, -l * o.x, o.a, r + .0006, { metalness: o.m, roughness: o.r }); }
  if (gravur) for (let k = 0; k < 3; k++) { // läuft um die Kappenschräge
    const m = std(0xffffff, .2, .4, { transparent: true, map: kappenText(gravur), polygonOffset: true, polygonOffsetFactor: -2 }), q = own(mesh(new THREE.PlaneGeometry(.03, 1, 16, 1), m), m), p = q.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = p.getY(i) * .55 + .5, a = k * 2.1 + .9 - p.getX(i) / r, R = r * .74 + (rb - r * .74) * v + .0007; p.setXYZ(i, -l - .02 + .017 * v, Math.sin(a) * R, Math.cos(a) * R); }
    q.geometry.computeVertexNormals(); q.castShadow = false; g.add(q);
  }
  return g;
}

// ---------- Fahrzeug ----------
const bakeSlot = (o, bike) => bake(o, [...(o.userData.blur ? [o.userData.blur, o.userData.spokes] : []), ...(bike.needles || [])]);
// Lenkerformen: Verlauf von der Mitte nach rechts außen
export const BARS = {
  serie: [[0, 0, 0], [0, .003, .05], [-.005, .052, .125], [-.03, .072, .19], [-.105, .066, .3], [-.185, .05, .432]],
  flach: [[0, 0, 0], [0, .002, .06], [.005, .014, .13], [-.01, .02, .2], [-.07, .014, .29], [-.13, .004, .4]],
  enduro: [[0, 0, 0], [0, .004, .05], [.0, .085, .14], [-.02, .108, .21], [-.08, .11, .31], [-.14, .108, .44]],
  cross: [[0, 0, 0], [0, .006, .05], [-.012, .115, .145], [-.03, .143, .195], [-.075, .147, .28], [-.12, .145, .375]],
  sport: [[0, 0, 0], [0, .004, .055], [-.006, .07, .14], [-.02, .092, .19], [-.07, .094, .28], [-.12, .09, .37]],
  breit: [[0, 0, 0], [0, .003, .055], [.004, .038, .13], [-.012, .052, .2], [-.08, .05, .32], [-.15, .042, .44]],
  stummel: [[.033, -.052, .1], [.018, -.05, .15], [-.004, -.052, .21], [-.034, -.06, .28], [-.068, -.07, .355]], // geklemmt am Standrohr
  m: [[0, 0, 0], [.02, .002, .06], [.055, .004, .12], [.045, -.02, .19], [-.02, -.04, .26], [-.1, -.055, .345]],
};
export class Bike {
  constructor() {
    this.root = new THREE.Group();
    this.body = new THREE.Group(); // vibriert mit dem Motor
    this.root.add(this.body);
    this.slots = {};
    this.wheelSpin = 0;
    this.paint = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .32, clearcoat: 1, clearcoatRoughness: .05 });
    this.paintPlain = this.paint.clone();
    this.frameMat = new THREE.MeshPhysicalMaterial({ color: 0x101112, roughness: .4, clearcoat: .7, clearcoatRoughness: .15 });
    this.fixed();
  }

  put(slot, obj, parent = this.body) {
    if (this.slots[slot]) dispose(this.slots[slot]);
    this.slots[slot] = obj;
    if (!obj.userData.baked) { bakeSlot(obj, this); obj.userData.baked = 1; }
    parent.add(obj);
    return obj;
  }

  get R() { return this.slots.hr.position.y || REAR[1]; } // Radhalbmesser
  mountOf(p) { return p.look.high ? { ...MOUNT[p.slot], ...HIGH } : MOUNT[p.slot]; }
  setPart(slot, id) { return this.put(slot, MOUNT[slot].put(bake(BUILD[slot](PARTS[id], this.topf)), PARTS[id])); }

  // Anderer Endschalldämpfer: der Auspuff wird mit ihm neu gebaut
  topfAn(p) {
    const farbe = this.farbe?.[p?.id], key = p?.look ? `${p.id} ${farbe}` : ''; if (key === (this.topfKey || '')) return;
    this.topfKey = key; this.topf = key ? { ...p.look, farbe } : null;
    const id = this.slots.auspuff?.userData.id; if (id && PARTS[id].look.type === 'reso') this.setPart('auspuff', id).userData.id = id;
  }
  // Wunschfarbe eines Teils, sonst das übliche Material
  tint(id, def, mk = lac) { const c = this.farbe?.[id]; return c == null ? def : mk(c); }

  apply(state, optik = state.optik, anbau = state.anbau) {
    this.farbe = state.farbe;
    for (const [s, id] of Object.entries(state.build)) if (this.slots[s]?.userData.id !== id) this.setPart(s, id).userData.id = id;
    this.style(optik, anbau);
  }

  // Baut nur neu, was sich optisch geändert hat
  style(o, anbau) {
    const key = JSON.stringify([o, anbau, this.farbe, o.dekor === 'd6' && this.text]);
    if (key === this.styleKey) return;
    const old = this.cur || {}, P = k => PARTS[o[k]], ch = (...k) => k.some(x => old[x] !== o[x]);
    this.styleKey = key; this.cur = { ...o, anbau: anbau.join(), text: this.text, farbe: JSON.stringify(this.farbe) };
    const extra = old.anbau !== this.cur.anbau || old.farbe !== this.cur.farbe;
    if (ch('lack', 'dekor') || (o.dekor === 'd6' && this.text !== old.text)) {
      const l = P('lack');
      for (const m of [this.paint, this.paintPlain]) { m.metalness = l.metal ? .65 : 0; m.roughness = l.metal ? .36 : .3; }
      this.paintPlain.color.set(l.col);
      this.paint.map?.dispose(); this.paint.map = decor(l.col, P('dekor').look, this.text); this.paint.needsUpdate = true;
      this.badge(P('dekor').look, l.col);
    }
    if (ch('rahmen')) this.frameMat.color.set(P('rahmen').col);
    if (ch('felgen', 'reifen') || old.farbe !== this.cur.farbe) this.wheels(P('felgen'), P('reifen').look);
    if (ch('lenker') || extra) this.bars(P('lenker'), anbau);
    if (ch('sitz') || old.farbe !== this.cur.farbe) this.seat(P('sitz'));
    if (ch('blech') || extra) this.guards(P('blech').look, anbau);
    if (extra) { this.extras(anbau); this.topfAn(anbau.map(id => PARTS[id]).find(p => p?.slot === 'esd')); }
  }

  fixed() {
    const f = this.frameMat, b = this.body, add = (...x) => b.add(...x);
    // Zentralrohr: Steuerkopf, unter dem Tank nach hinten, Sitzträger
    add(rod([.944, .69, 0], [.866, .85, 0], .024, f, .024, 24), rod([.95, .678, 0], [.94, .698, 0], .03, M.black, .03, 24), rod([.87, .842, 0], [.861, .86, 0], .03, M.black, .03, 24));
    add(tube([[.9, .775, 0], [.8, .73, 0], [.65, .672, 0], [.5, .645, 0], [.42, .63, 0]], .022, f, 40), box(.09, .05, .012, f, [.88, .74, 0], [0, 0, -.45]));
    add(rod([.62, .655, 0], [.66, .56, 0], .008, f), box(.03, .03, .1, f, [.42, .64, 0]));
    for (const s of [-1, 1]) {
      add(tube([[.46, .642, s * .03], [.38, .641, s * .085], [.1, .638, s * .1], [-.16, .638, s * .1], [-.2, .64, s * .06]], .0105, f, 50, .3));
      add(rod([.165, .636, s * .098], [.4, .297, s * .082], .0125, f), rod([.43, .64, s * .05], [.405, .3, s * .07], .012, f)); // Dreieck zur Schwingenlagerung
      add(rod([.4, .297, s * .06], [.4, .297, s * .105], .014, f, .014, 20), rod([.4, .297, s * .1], [.4, .297, s * .114], .009, M.steel, .009, 6));
      add(rod([.4, .29, s * .07], [.488, .212, s * .07], .012, f), rod([.4, .3, s * .055], [.52, .285, s * .05], .011, f));
      // Schwinge
      add(tube([[.4, .297, s * .078], [.25, .29, s * .092], [.08, .279, s * .098], [-.03, .275, s * .098]], .0135, f, 30), box(.075, .038, .007, f, [-.004, .275, s * .1]), rod([-.004, .275, s * .1], [-.004, .275, s * .115], .012, M.steel, .012, 6));
      add(rod([.079, .29, s * .1], [.079, .29, s * .142], .008, M.steel), rod([.125, .62, s * .1], [.125, .62, s * .142], .009, M.steel, .009, 6));
      // Soziusrasten (hochgeklappt) und Fußrasten
      add(rod([.3, .42, s * .09], [.197, .305, s * .135], .008, f), rod([.197, .25, s * .15], [.2, .275, s * .15], .012, M.steel), box(.03, .05, .006, M.steel, [.197, .262, s * .14]), rod([.2, .272, s * .152], [.212, .36, s * .156], .0165, M.rubber, .0155, 20));
      for (let i = 0; i < 9; i++) add(rod([.2014 + i * .0012, .282 + i * .0085, s * .1522], [.2018 + i * .0012, .285 + i * .0085, s * .1522], .0182, M.rubber, .0182, 16));
      add(tube([[.488, .212, s * .07], [.48, .196, s * .115], [.468, .205, s * .16], [.468, .222, s * .19]], .0085, f), rod([.468, .222, s * .18], [.468, .222, s * .285], .0165, M.rubber, .0165, 20), rod([.468, .222, s * .28], [.468, .222, s * .288], .019, M.rubber, .019, 20));
      // Telegabel: Alu-Tauchrohre, Staubkappen, lange Chromstandrohre
      const F = (t, z = .082) => [...fork(t), s * z];
      add(rod(F(-.015), F(.26), .0185, M.silver, .0205, 28), box(.045, .05, .03, M.silver, [FRONT[0] - .004, FRONT[1] + .004, s * .082], [0, 0, .45]), rod([FRONT[0], FRONT[1], s * .095], [FRONT[0], FRONT[1], s * .108], .0115, M.steel, .0115, 6));
      add(rod(F(.2), F(.245), .0245, M.silver, .0245, 24), rod(F(.255), F(.29), .024, M.black, .02, 24), rod(F(.28), F(.71), .015, M.steel, .015, 24), rod(F(.705), F(.715), .0165, M.steel, .0165, 6));
    }
    add(rod([.488, .212, -.076], [.488, .212, .076], .0135, f));
    add(rod([1.21, .275, -.105], [1.21, .275, .105], .008, M.steel), rod([0, .275, -.12], [0, .275, .12], .008, M.steel));
    // Haltebogen für den Schalldämpfer, nur rechts
    add(tube([[.12, .625, .14], [.07, .622, .15], [.045, .59, .155], [.03, .45, .155], [.004, .25, .155]], .0075, f, 40, .4));

    // Tank: oben flach mit harter Schulter, unten zur Mitte tief heruntergezogen
    const T = [[.898, .775, .738, .09], [.893, .795, .72, .138], [.876, .822, .709, .166], [.832, .84, .692, .19], [.74, .836, .66, .226], [.66, .829, .626, .25], [.6, .823, .608, .258], [.545, .816, .614, .256], [.49, .807, .642, .244], [.452, .796, .67, .224], [.434, .775, .695, .19], [.428, .755, .715, .12]];
    this.tank = loft(T.map(([x, t, u, w], i) => [x, (t + u) / 2, w, t - u, i ? 4 : 2.6]), this.paint, { nx: 90, nt: 80, taper: .3 });
    add(this.tank, rod([.7, .828, 0], [.7, .846, 0], .026, M.silver, .026, 36));
    add(rod([.6, .612, .03], [.6, .585, .03], .008, M.brass), tube([[.6, .588, .03], [.605, .55, .04], [.6, .51, .035], [.592, .482, .02]], .0035, std(0xb8a878, 0, .4)));

    // Herzkasten und tropfenförmige Seitendeckel
    add(box(.2, .2, .15, std(0xa9a99f, 0, .7), [.41, .52, 0], null, .03), box(.05, .09, .1, M.black, [.52, .5, 0], null, .01));
    const s = shape([[.266, .585], [.29, .617], [.353, .635], [.454, .636], [.525, .614], [.561, .572], [.556, .511], [.516, .443], [.456, .392], [.405, .379], [.345, .4], [.292, .478], [.262, .545]], true);
    for (const z of [-1, 1]) {
      const d = plate(s, .05, this.paintPlain, .021, 8); d.position.z = z * .1; add(d);
      const e = plate(s, .012, M.black, .003); e.position.z = z * .08; add(e);
      add(rod([.41, .612, z * .122], [.41, .612, z * .1275], .0085, M.steel, .0085, 20), box(.009, .002, .001, M.black, [.41, .612, z * .1278], null, .0004));
    }
    // Hupe mit Schlitzen, gerippte Zündspule unter dem Tank
    add(rod([.655, .552, .02], [.655, .552, .052], .03, M.black, .035, 32), rod([.655, .552, .05], [.655, .552, .056], .035, M.silver, .031, 36)); for (let i = -3; i <= 3; i++) add(box(.0022, .04 - Math.abs(i) * .006, .001, M.black, [.655 + i * .007, .552, .0565], null, .0004));
    add(rod([.75, .625, .02], [.8, .652, .02], .019, M.silver, .019, 24)); for (const k of [.1, .32, .54, .76, .98]) add(rod([.75 + .05 * k, .625 + .027 * k, .02], [.754 + .05 * k, .6272 + .027 * k, .02], .0235, M.silver, .0235, 24));

    this.engine(add, f); add(this.chain());
    // Bremspedal rechts, Kabel und Züge
    add(tube([[.45, .215, .11], [.5, .2, .17], [.58, .204, .176], [.61, .216, .174]], .0062, M.black, 24), box(.035, .007, .03, M.black, [.607, .222, .172]));
    add(tube([[.8, .468, 0], [.835, .485, .004], [.842, .53, .012], [.8, .575, .02], [.745, .59, .022], [.738, .615, .02], [.752, .626, .02]], .0035, M.black, 40), box(.012, .07, .02, f, [.775, .672, .012]), tube([[.61, .5, -.012], [.63, .57, -.03], [.75, .63, -.045], [.88, .76, -.05], [.93, .9, -.09]], .003, M.black));
    bake(b, [this.kick, this.legs, this.slots.deckelR, this.slots.deckelL]); bake(this.kick); bake(this.legs);
  }

  // Kettenkasten und Faltenschläuche (rechts), dy = Einfederung am Hinterrad
  chain(dy = 0) {
    const g = group(rod([0, .275 + dy, .058], [0, .275 + dy, .086], .088, M.plastic, .082, 44), plate(shape([[0, .36 + dy], [.1, .345 + dy * .8], [.16, .33 + dy * .7], [.16, .245 + dy * .7], [.1, .22 + dy * .8], [0, .19 + dy]]), .026, M.plastic, .006)); g.children[1].position.z = .07;
    for (const [y0, y1] of [[.322 + dy * .7, .345], [.252 + dy * .7, .272]]) { g.add(rod([.15, y0, .07], [.5, y1, .07], .0115, M.rubber, .0115, 14)); for (let i = 0; i < 26; i++) { const k = i / 26; g.add(rod([.155 + .34 * k, y0 + (y1 - y0) * k, .07], [.16 + .34 * k, y0 + (y1 - y0) * (k + .015), .07], .0148, M.rubber, .0148, 14)); } }
    return g;
  }

  // Motor M541 mit Deckeln, Hebeln und Hauptständer
  engine(add, f) {
    const b = this.body;
    const o = [[.742, .31], [.735, .352], [.7, .382], [.64, .385], [.56, .378], [.512, .366], [.496, .31], [.506, .258], [.56, .24], [.66, .236], [.722, .258]];
    add(plate(shape(o, true), .11, M.alu, .008));
    add(plate(shape(o.map(([x, y]) => [.62 + (x - .62) * 1.025, .31 + (y - .31) * 1.03]), true), .005, M.aluDark, .0015)); // Trennfuge
    { const foot = box(.1, .03, .092, M.alu, [.675, .356, 0]); foot.rotation.z = LEAN; add(foot); }
    for (let i = 0; i < 5; i++) add(box(.003, .012, .1, M.alu, [.55 + i * .03, .236, 0], null, .001));
    const screws = (sg, pts, z) => pts.map(([x, y]) => rod([x, y, sg * z], [x, y, sg * (z + .0045)], .005, M.steel, .005, 14));
    // rechts: Lichtmaschinendeckel, runde Haube mit Schriftzug, dahinter Ritzeldeckel
    const R = group(), rear = plate(shape([[.63, .372], [.52, .37], [.508, .36], [.505, .262], [.516, .25], [.63, .244], [.66, .27], [.66, .35]]), .034, M.alu, .008, 4); rear.position.z = .07; R.add(rear);
    R.add(rod([.66, .306, .05], [.66, .306, .092], .07, M.alu, .067, 56), rod([.66, .306, .092], [.66, .306, .0965], .067, M.alu, .062, 56), rod([.66, .306, .0964], [.66, .306, .0972], .058, M.aluDark, .058, 56), rod([.66, .306, .097], [.66, .306, .0985], .0545, M.alu, .054, 56));
    { const q = script('SIMSON', .082, .0205, '#5b5f62'); q.position.set(.66, .306, .0992); R.add(q); }
    R.add(...screws(1, [[.522, .355], [.522, .265], [.605, .358], [.605, .256]], .086), rod([.565, .335, .086], [.565, .35, .094], .011, M.alu, .009), tube([[.527, .37, .078], [.53, .4, .08], [.55, .46, .07], [.6, .56, .05]], .0032, M.black));
    this.put('deckelR', R);
    // links: Kupplungsdeckel mit runder Erhebung, Öleinfüllung
    const Lc = group(), cov = plate(shape([[.738, .31], [.728, .356], [.69, .38], [.6, .385], [.53, .374], [.492, .345], [.485, .29], [.505, .252], [.57, .238], [.66, .238], [.718, .262]], true), .036, M.alu, .013, 6); cov.position.z = -.072; Lc.add(cov);
    Lc.add(rod([.61, .312, -.088], [.61, .312, -.0955], .049, M.alu, .044, 48), rod([.61, .312, -.0955], [.61, .312, -.0962], .014, M.aluDark, .014, 30), rod([.555, .352, -.088], [.555, .352, -.0965], .0105, M.red, .0105, 24), rod([.6, .388, -.07], [.6, .405, -.07], .008, M.steel), ...screws(-1, [[.715, .335], [.7, .265], [.6, .37], [.51, .34], [.52, .268], [.62, .248]], .088));
    { const q = script('4', .04, .024, '#4a4e51'); q.position.set(.637, .312, -.0962); q.rotation.y = Math.PI; Lc.add(q); }
    this.put('deckelL', Lc);
    // Kickstarter und Schalthebel (links, gemeinsame Achse)
    this.kick = group(rod([0, 0, .02], [0, 0, -.012], .013, M.steel, .013, 20), tube([[0, 0, -.006], [.02, .04, -.014], [.034, .062, -.022], [.02, .076, -.03], [-.03, .083, -.04], [-.11, .1, -.045]], .0065, M.chrome, 50), rod([-.1, .098, -.045], [-.135, .105, -.045], .0095, M.chrome, .0095, 16));
    this.kick.position.set(.515, .285, -.1); add(this.kick);
    add(tube([[.515, .285, -.1], [.55, .262, -.115], [.6, .243, -.122], [.625, .238, -.122]], .0065, M.silver, 24), rod([.628, .238, -.118], [.628, .238, -.165], .0105, M.rubber, .0105, 16), rod([.515, .285, -.092], [.515, .285, -.108], .016, M.silver, .016, 16));
    // Hauptständer
    const legs = this.legs = group(...[-1, 1].flatMap(z => [rod([.462, .19, z * .045], [.492, .012, z * .1], .0085, M.silver, .0075), box(.05, .008, .016, M.silver, [.5, .008, z * .102])]), rod([.468, .15, -.056], [.468, .15, .056], .007, M.silver)); add(legs);
  }

  wheels(f, tyre) {
    const c = this.farbe?.[f.id], rim = c == null ? f.look : { ...f.look, rim: c, lack: 1 };
    for (const [k, c] of [['vr', FRONT], ['hr', REAR]]) {
      const w = this.put(k, makeWheel(rim, tyre), this.root);
      w.position.set(c[0], c[1], 0);
    }
  }

  // Lenkerrohr mit Griffen, Hebeln und Spiegeln; pts(s) = Verlauf von der Mitte nach außen
  grips(g, pts, anbau, bm, low) {
    const c = M.chrome, k = M.black, part = sl => anbau.map(id => PARTS[id]).find(p => p?.slot === sl && (p.look || !p.price)), sm = this.tint(anbau.includes('sp1') ? 'sp1' : 'spiegel', k);
    const gx = part('xgriffe')?.look; const grp = gx ? null : part('griffe'), gr = grp?.look, gm = this.tint(grp?.id || 'gr0', gr ? ano(gr) : M.rubber, gr ? ano : lac), xm = gx && this.tint(part('xgriffe').id, gx.typ === 'cnc' ? ano(gx.col) : lac(gx.col), gx.typ === 'cnc' ? ano : lac);
    const hp = part('hebel') || part('bhebel'), hl = hp?.look, hm = this.tint(hp?.id || 'hb0', hl ? ano(hl.col) : k, ano);
    for (const s of [-1, 1]) {
      const cv = curve(pts(s)), len = cv.getLength(), at = d => cv.getPointAt(1 - d / len), dir = cv.getTangentAt(.9); // at: Meter ab Lenkerende
      (this.griff ??= {})[s] = at(.065); // hier greift der Fahrer zu
      g.add(tube(pts(s), .011, bm, 50));
      if (gx) { // Rollergriffe: CNC mit Aluringen, Flame mit Flammen, Motocross mit Rippen
        const c = gx.typ === 'cross' ? xm : M.rubber; g.add(rod(at(.122), at(.004), .0165, c, .0165, 28));
        if (gx.typ === 'cnc') g.add(rod(at(.128), at(.104), .0215, xm, .018, 32), rod(at(.016), at(0), .019, xm, .019, 32));
        else { g.add(rod(at(.126), at(.121), .027, xm, .027, 32), rod(at(.012), at(0), .0185, xm, .0185, 28)); for (let i = 0; i < (gx.typ === 'cross' ? 7 : 0); i++) g.add(rod(at(.11 - i * .015), at(.106 - i * .015), .0185, c, .0185, 24)); }
        if (gx.typ === 'flame') { const n = V(0, 1, 0).cross(dir).normalize(), o = dir.clone().cross(n).normalize(); for (let i = 0; i < 5; i++) { const a = i * 1.257, w = t => at(.116 - t * .085 - (i % 2) * .006).addScaledVector(n, Math.cos(a + Math.sin(t * 9) * .22) * .0166).addScaledVector(o, Math.sin(a + Math.sin(t * 9) * .22) * .0166); g.add(varTube(Array.from({ length: 9 }, (_, k) => w(k / 8).toArray()), [[0, .0045], [.5, .0028], [1, .0005]], xm, 24, null, 8)); } }
      } else g.add(rod(at(.125), at(0), .0155, gr ? M.rubber : gm, .0165, 20), rod(at(.132), at(.122), .021, gm, .019, 20), rod(at(.0075), at(0), .0195, gm, .0175, 20));
      if (!gx) for (let i = 0; i < 12; i++) { const q = at(.115 - i * .0088); g.add(rod(q, q.clone().addScaledVector(dir, gr ? .0062 : .0035), .0178, gm, .0178, gr ? 24 : 14)); }
      if (low) g.add(rod(fork(.632).concat(s * .082), fork(.668).concat(s * .082), .024, bm, .024, 24), rod([.92, .866, s * .08], [.92, .866, s * .11], .014, bm, .013, 20));
      const h = at(.165), up = box(.036, .036, .045, k, [h.x, h.y + .002, h.z], [0, s * .5, 0], .01); g.add(up);
      const e = hl?.short ? .05 : .005, L = [[h.x + .02, h.y, h.z], [h.x + .055, h.y - .006, h.z + s * .03], [at(.07).x + .062, at(.07).y - .012, at(.07).z], [at(e).x + (hl?.short ? .058 : .045), at(e).y - .012, at(e).z]], lr = hl ? (hl.solid ? .0078 : .0065) : .0055;
      if (hl?.short) L[2] = [at(.09).x + .062, at(.09).y - .012, at(.09).z];
      g.add(tube(L, lr, hm, 30), rod(L[3], [L[3][0] - .003, L[3][1], L[3][2] + s * .005], lr + .0025, hm));
      if (hl && !hl.solid) g.add(rod([L[1][0] - .012, L[1][1] - .012, L[1][2]], [L[1][0] - .012, L[1][1] + .012, L[1][2]], .009, hl.screw ? ano(hl.screw) : k)); // Versteller
      if (hl?.flex) g.add(rod([L[2][0], L[2][1] - .011, L[2][2]], [L[2][0], L[2][1] + .011, L[2][2]], .0095, k), rod([L[2][0], L[2][1] + .01, L[2][2]], [L[2][0], L[2][1] + .013, L[2][2]], .004, M.steel, .004, 6)); // Klappgelenk
      if (anbau.includes('sp1')) { const q = at(0); g.add(rod(q, q.clone().addScaledVector(dir, .022), .013, k, .013, 20), tube([q.clone().addScaledVector(dir, .014), [q.x - .012, q.y + .03, q.z + s * .032], [q.x - .01, q.y + .055, q.z + s * .036]], .005, k, 16)); for (const m of mirror([q.x - .012, q.y + .088, q.z + s * .036], .75, sm)) g.add(m); }
      if (anbau.includes('spiegel')) { const q = at(.198), e = [q.x - .035, q.y + .15, q.z + s * .05]; g.add(rod([q.x, q.y, q.z], [q.x, q.y + .02, q.z], .008, M.steel, .008, 6), tube([[q.x, q.y + .015, q.z], [q.x + .012, q.y + .07, q.z + s * .008], e], .0045, c, 24), ...mirror([e[0] - .008, e[1] + .02, e[2] + s * .012], 1, sm)); }
    }
  }

  brace(g, kind, bar) {
    const k = M.black;
    if (kind === 'enduro') g.add(rod([.886, 1.0, -.128], [.886, 1.0, .128], .007, k));
    if (bar?.brace) { // Querstrebe mit Klemmen, beim ProTaper mit Polster
      const p = kind === 'cross' ? [.877, 1.0, .118] : [.882, .972, .125], b = ano(bar.brace);
      g.add(rod([p[0], p[1], -p[2]], [p[0], p[1], p[2]], .0065, b, .0065, 16)); for (const s of [-1, 1]) g.add(rod([p[0], p[1], s * (p[2] - .012)], [p[0], p[1], s * (p[2] + .004)], .0135, b, .0135, 20));
      if (bar.pad) { const t = script(bar.pad, .13, .032, '#f2f2ee'); t.position.set(p[0] - .0195, p[1], 0); t.rotation.y = -Math.PI / 2; g.add(rod([p[0], p[1], -.085], [p[0], p[1], .085], .0185, M.rubber, .0185, 24), t); }
    }
  }

  bars(lp, anbau) {
    const kind = lp.look, bar = lp.bar, bm = this.tint(lp.id, bar ? ano(bar.col) : M.chrome, ano), low = kind === 'stummel';
    const g = group(), [cx, cy] = [.887, .918], c = M.chrome, k = M.black, part = sl => anbau.map(id => PARTS[id]).find(p => p?.slot === sl && (p.look || !p.price));
    const bp = part('bruecke'), br = bp?.look, cm = this.tint(bp?.id || 'br0', br ? ano(br.clamp) : k, ano), ym = br?.yoke || !br ? cm : k;
    const li = part('licht'), pot = this.tint(li?.id || 'li0', k), bl = part('blinker'), blm = bl && this.tint(bl.id, bl.look === 'mini' && !bl.dark ? c : k);
    const P = BARS[kind];
    const pts = s => P.map(([x, y, z]) => [cx + x, cy + y, s * z]);
    this.grips(g, pts, anbau, bm, low);
    this.brace(g, kind, bar);
    if (!low) for (const s of [-1, 1]) g.add(box(.034, .04, .022, cm, [.887, .915, s * .04]), rod([.887, .933, s * .04], [.887, .939, s * .04], .006, M.steel, .006, 6)); // Klemmböcke
    // Gabelbrücken: Serie aus Stahl, CNC breiter und mit Taschen
    for (const t of [.5, .69]) {
      const [x, y] = fork(t), m = ym, w = br?.yoke ? .062 : .05;
      g.add(box(w, .024, .2, m, [x - .008, y, 0], [0, 0, -.455], .01), box(.06, .02, .06, m, [x - .04, y - .008, 0], [0, 0, -.455]));
      for (const s of [-1, 1]) { g.add(rod([x + .006, y - .0125, s * .082], [x - .005, y + .012, s * .082], br?.yoke ? .026 : .022, m, br?.yoke ? .026 : .022, 24)); if (br?.yoke) g.add(box(.03, .0262, .03, k, [x - .008, y, s * .036], [0, 0, -.455], .004), rod([x + .028, y - .002, s * .07], [x + .028, y - .002, s * .094], .004, M.steel, .004, 6)); }
    }
    // Scheinwerfer: schwarzer Topf, Chromring
    const [lx, ly] = [1.045, .838], face = [lx + .012, ly, 0];
    if (anbau.includes('maske')) g.add(loft([[1.075, .838, .165, .165, 2.6], [1.06, .842, .21, .205, 2.8], [1.0, .868, .235, .25, 3], [.95, .9, .22, .22, 3], [.93, .905, .19, .17, 3]], this.tint('maske', this.paintPlain), { nx: 24, nt: 40 }));
    else {
      g.add(varTube([[.952, ly + .003, 0], [.985, ly + .002, 0], [1.02, ly, 0], face], [[0, .012], [.12, .042], [.4, .063], [.75, .0715], [1, .0725]], pot, 30, null, 40));
      for (const s of [-1, 1]) g.add(box(.075, .024, .004, k, [.99, .8, s * .077], [0, 0, .4]), rod([1.012, ly, s * .066], [1.012, ly, s * .082], .009, M.steel, .009, 6));
    }
    const lens = mesh(new THREE.SphereGeometry(.15, 36, 12, 0, Math.PI * 2, 0, .475), M.glass); lens.rotation.z = -Math.PI / 2; lens.position.set(lx - .117, ly, 0);
    g.add(rod([lx + .004, ly, 0], [lx + .02, ly, 0], .076, li?.dark ? k : c, .0725, 48), lens);
    const disc = (r, m, x, y = ly, z = 0) => mesh(new THREE.CircleGeometry(r, 40), m, [x, y, z], [0, Math.PI / 2, 0]);
    if (li?.look === 'led') { // zwei Linsen übereinander, Ring als Standlicht
      g.add(disc(.0685, li.dark ? k : M.silver, lx + .0205), mesh(new THREE.TorusGeometry(.061, .0028, 8, 48), M.drl, [lx + .023, ly, 0], [0, Math.PI / 2, 0]), box(.004, .006, .112, k, [lx + .023, ly, 0], null, .001));
      for (const y of [-1, 1]) { g.add(rod([lx + .02, ly + y * .029, 0], [lx + .026, ly + y * .029, 0], .025, M.steel, .023, 32)); const o = mesh(new THREE.SphereGeometry(.02, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.clear, [lx + .026, ly + y * .029, 0], [0, 0, -Math.PI / 2]); o.scale.y = .45; g.add(o); }
    } else if (li?.look === 'klar') { // glatter Reflektor, Birne sichtbar
      g.add(disc(.0685, M.silver, lx + .0205)); for (const r of [.064, .05, .036]) g.add(mesh(new THREE.TorusGeometry(r, .004, 6, 40), c, [lx + .0205, ly, 0], [0, Math.PI / 2, 0]));
      g.add(rod([lx + .02, ly, 0], [lx + .03, ly, 0], .015, c, .012, 24), rod([lx + .03, ly, 0], [lx + .034, ly, 0], .007, M.drl, .005, 16));
    } else g.add(disc(.0685, lampMat(), lx + .0205));
    if (anbau.includes('gitter')) { const q = i => Math.sqrt(.07 ** 2 - (i * .019) ** 2), X = lx + .045, gk = this.tint('gitter', k); for (let i = -3; i <= 3; i++) g.add(rod([X, ly - q(i), i * .019], [X, ly + q(i), i * .019], .002, gk), rod([X + .002, ly + i * .019, -q(i)], [X + .002, ly + i * .019, q(i)], .002, gk)); g.add(mesh(new THREE.TorusGeometry(.071, .003, 8, 40), gk, [X, ly, 0], [0, Math.PI / 2, 0])); }
    // Instrumente: Tacho rechts, Drehzahlmesser links, schwarze Becher
    this.needles = [];
    for (const [s, txt, max] of [[1, 'km/h', 100], [-1, 'U/min', 12]]) {
      const d = group(rod([0, -.055, 0], [0, -.012, 0], .03, k, .036, 32), rod([0, -.012, 0], [0, 0, 0], .037, k, .037, 36), mesh(new THREE.TorusGeometry(.0345, .0022, 8, 40), c, [0, .001, 0], [Math.PI / 2, 0, 0]));
      const dial = mesh(new THREE.CircleGeometry(.0335, 40), gaugeMat(txt, max), [0, .0012, 0], [-Math.PI / 2, 0, -Math.PI / 2]);
      const nd = group(box(.024, .002, .001, M.red, [.009, 0, 0], null, .0005)); nd.position.y = .003; nd.children[0].rotation.x = Math.PI / 2;
      d.add(dial, nd); this.needles.push(nd); d.position.set(.963, .962, s * .043); d.rotation.z = .42; g.add(d);
    }
    if (bl && bl.id !== 'blx') for (const s of [-1, 1]) g.add(...blinker([.975, .752, s * .09], [1.02, .748, s * .155], 1, bl, blm));
    this.put('lenker', g);
    this.gauge(0, 0);
  }
  gauge(kmh, rpm) { [kmh / 100, rpm / 12000].slice(0, this.needles.length).forEach((v, i) => { this.needles[i].rotation.y = -Math.PI / 2 - .75 - Math.min(v, 1.05) * 4.78 + Math.PI; }); }

  seat(p) {
    // Wunschfarbe trifft den Akzent (Naht, Seite, Keder), bei einfarbigen Bänken den Bezug
    const o = { ...p.look }, f = this.farbe?.[p.id];
    if (f != null) { if (o.side) o.side = f; else if (!o.keder && o.step !== 'karo' && o.step !== 'wabe') o.col = f; if (o.stitch && o.step !== 'quer') o.stitch = f; }
    const m = o.step ? std(0xffffff, 0, .5, quilt(o.step, o.col, o.stitch)) : std(o.col, 0, .5, o.rib ? { bumpMap: ribTex(), bumpScale: 2.2 } : { roughnessMap: grain });
    // [x, oben, unten, Breite]
    const S = o.hump ? [[.43, .762, .705, .15], [.41, .78, .685, .21], [.32, .774, .66, .24], [.15, .764, .65, .25], [.05, .775, .65, .245], [.0, .83, .65, .235], [-.08, .865, .65, .22], [-.17, .845, .655, .18], [-.215, .81, .67, .13], [-.23, .775, .69, .06]]
      : o.form === 'comfort' ? [[.43, .765, .705, .15], [.412, .785, .684, .21], [.34, .783, .66, .238], [.2, .772, .651, .25], [.1, .774, .648, .252], [.03, .8, .648, .254], [-.06, .815, .648, .254], [-.15, .824, .65, .25], [-.198, .82, .658, .228], [-.215, .79, .685, .15]]
      : o.form === 'flach' ? [[.43, .755, .705, .15], [.412, .768, .684, .21], [.34, .758, .66, .236], [.2, .738, .651, .246], [.08, .734, .648, .248], [-.06, .74, .648, .246], [-.15, .748, .65, .236], [-.2, .748, .66, .206], [-.217, .732, .68, .14]]
      : o.form === 'spitz' ? [[.43, .762, .705, .15], [.412, .778, .684, .21], [.34, .77, .66, .238], [.2, .752, .651, .248], [.08, .75, .648, .242], [-.04, .76, .65, .216], [-.14, .758, .662, .168], [-.205, .74, .68, .114], [-.235, .722, .692, .06]]
      : o.short ? [[.43, .762, .705, .15], [.41, .78, .685, .21], [.32, .776, .66, .24], [.18, .77, .65, .25], [.06, .782, .65, .245], [.01, .785, .655, .225], [-.012, .765, .68, .15]]
        : [[.43, .762, .705, .15], [.412, .781, .684, .21], [.34, .778, .66, .238], [.2, .766, .651, .25], [.08, .764, .648, .252], [-.06, .776, .648, .254], [-.15, .785, .65, .25], [-.198, .782, .658, .228], [-.215, .757, .685, .15]];
    const L = (a, w = 0, mt = m, n) => loft(a.map(([x, t, u, b]) => [x, (t + u) / 2, b + w, t - u + w, 3.6]), mt, n);
    const g = group(own(o.step ? stepUV(L(S, 0, m, { nx: 60, nt: 64 }), 60, 64) : L(S, 0, m, { nx: 60, nt: 48 }), m));
    if (o.keder) for (const s of [-1, 1]) g.add(tube(S.slice(1, -1).map(([x, t, u, b]) => [x, t - (t - u) * .3, s * (b / 2 - .0005)]), .0032, lac(o.stitch), 60));
    if (o.logo) for (const s of [-1, 1]) { const t = ifa(o.side ? '#17181a' : '#e8e8e4'); t.position.set(-.13, .745, s * (o.side ? .1335 : .1285)); if (s < 0) t.rotation.y = Math.PI; g.add(t); }
    if (!o.hump && o.form !== 'flach' && o.form !== 'spitz') { const x = o.short ? .2 : .084, y = o.form ? .78 : .7655; g.add(own(L([[x + .011, y, .648, .25], [x, y, .648, .251], [x - .011, y + (o.form ? .004 : 0), .648, .252]], .005, m, { nx: 6, nt: 48 }), m)); }
    const end = S.at(-1)[0];
    if (o.side) { const c = std(o.side, 0, .5, o.step ? { roughnessMap: grain } : { bumpMap: ribTex(), bumpScale: 2.2 }); g.add(own(L(S.slice(1).map(([x, t, u, b]) => [x === end ? x - .004 : x, t - .022, u + .01, b]), .0045, c, { nx: 50, nt: 40 }), c)); }
    g.add(box(.42 - end - .03, .012, o.form === 'spitz' ? .1 : .2, M.black, [(.42 + end) / 2, .65, 0]));
    if (o.hump) g.add(L([[.01, .834, .75, .2], [-.08, .87, .7, .226], [-.17, .85, .69, .186], [-.22, .815, .7, .135], [-.236, .78, .71, .05]], .004, this.paintPlain, { nx: 24, nt: 40 }));
    this.put('sitz', g);
  }

  guards(o, anbau) {
    const m = (o.mat === 'paint' ? this.paintPlain : M[o.mat]).clone(); m.side = THREE.DoubleSide;
    const g = group(), own2 = x => own(x, m), P = (cx, cy, r, a) => [cx + Math.cos(a * Math.PI / 180) * r, cy + Math.sin(a * Math.PI / 180) * r];
    // Spritzlappen am Blechende
    const flap = (cx, cy, r, a, dx) => { const [x, y] = P(cx, cy, r - .004, a), l = plate(shape([[-.045, 0], [.045, 0], [.056, -.05], [.045, -.078], [-.045, -.078], [-.056, -.05]]), .006, M.rubber, .002); l.rotation.set(0, Math.PI / 2, 0); const w = group(l); w.position.set(x, y + .008, 0); w.rotation.z = dx; g.add(w); };
    const [fx, fz] = FRONT, up = o.high ? .07 : 0, a1 = o.short ? 140 : o.high ? 150 : 192;
    g.add(own2(guard(fx, fz + up, .31, o.short ? 66 : 54, a1, .108, m)));
    if (!o.high && !o.short) flap(fx, fz, .31, a1, -.45);
    if (!o.high) for (const s of [-1, 1]) g.add(rod([1.372, .508, s * .05], [1.115, .43, s * .098], .0048, M.silver), rod([1.115, .43, s * .098], [.93, o.short ? .4 : .366, s * .05], .0048, M.silver), rod([1.115, .43, s * .08], [1.115, .43, s * .105], .006, M.steel, .006, 6));
    const end = o.short ? 132 : 171;
    g.add(own2(guard(0, .302, .331, o.short ? 25 : 6, end, .124, m)));
    if (!o.short) flap(0, .302, .331, end, .75);
    const part = sl => anbau.map(id => PARTS[id]).find(p => p?.slot === sl), hp = part('heck'), he = hp?.look, hk = this.tint(hp?.id || 'he0', M.black), bl = part('blinker');
    // Rücklicht: schwarzer Sockel, rote Kappe mit Kante
    const [lx, ly] = o.short ? [-.27, .6] : [-.305, .574];
    g.add(tube([[-.19, .628, 0], [-.24, .615, 0], [lx, ly, 0]], .012, M.black, 12));
    if (he === 'schmal' || he === 'traeger') { // getönte LED-Leiste
      const x = he === 'traeger' ? lx - .035 : lx;
      g.add(box(.034, .036, .108, hk, [x - .006, ly + .012, 0], null, .012), box(.012, .026, .098, M.smoke, [x - .024, ly + .012, 0], null, .005));
      for (let i = -4; i <= 4; i++) g.add(box(.004, .008, .007, M.led, [x - .0295, ly + .012, i * .0105], null, .001));
      if (he === 'traeger') g.add(box(.13, .006, .1, hk, [-.28, .612, 0], [0, 0, .28]), box(.005, .15, .08, hk, [x - .012, ly - .06, 0], [0, 0, -.25]));
    } else if (he === 'rund') {
      g.add(rod([lx + .015, ly, 0], [lx - .036, ly, 0], .044, hk, .054, 36), rod([lx - .036, ly, 0], [lx - .05, ly, 0], .051, M.smoke, .048, 36));
      for (const [r, n] of [[.04, 18], [.026, 12], [.011, 5]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283; g.add(rod([lx - .049, ly + Math.sin(a) * r, Math.cos(a) * r], [lx - .052, ly + Math.sin(a) * r, Math.cos(a) * r], .0045, M.led, .0035, 8)); }
    } else g.add(box(.05, .1, .1, hk, [lx - .008, ly, 0], null, .03), rod([lx - .02, ly, 0], [lx - .036, ly, 0], .05, hk, .054, 36), rod([lx - .036, ly, 0], [lx - .064, ly, 0], .053, M.red, .047, 36), rod([lx - .064, ly, 0], [lx - .068, ly, 0], .047, M.red, .04, 36));
    if (anbau.includes('kennzeichen')) { const [kx, ky] = P(0, .302, .335, o.short ? 134 : 154); const pl = mesh(new THREE.PlaneGeometry(.105, .13), plateMat(), [-.0032, 0, 0], [0, -Math.PI / 2, 0]), h = group(box(.004, .134, .109, M.black, null, null, .001), pl); if (he === 'traeger') { h.position.set(lx - .053, ly - .085, 0); h.rotation.z = -.25; } else { h.position.set(kx - .02, ky - .03, 0); h.rotation.z = -.2; } g.add(h); }
    if (bl && bl.id !== 'blx') for (const s of [-1, 1]) g.add(...blinker([-.24, .628, s * .04], [-.265, .622, s * .15], -1, bl, this.tint(bl.id, bl.look === 'mini' && !bl.dark ? M.chrome : M.black)));
    this.put('blech', g);
  }

  extras(a) {
    const g = group(), has = k => a.includes(k), part = sl => a.map(id => PARTS[id]).find(p => p?.slot === sl);
    const fp = part('daempfer'), fe = fp?.look, fm = this.tint(fp?.id || 'fe0', fe === 'huelse' ? M.chrome : M.black, fe === 'huelse' ? ano : lac);
    const tp = part('deckel'), td = tp?.look, tm = this.tint(tp?.id || 'td0', td ? ano(td) : M.silver, ano);
    const sp = part('streben'), so = sp?.look;
    if (so) for (const s of [-1, 1]) { // gerade vom Steuerkopf zum Schwingenlager, wie an der S51 E
      const m = this.tint(sp.id, this.frameMat), a = [.908, .716, s * .036], b = [.405, .304, s * .088], q = t => a.map((v, i) => v + (b[i] - v) * t);
      g.add(rod(q(.03), q(.97), so.r, m, so.r, 20), rod(q(0), q(.05), so.r * .75, m, so.r, 16), rod(q(.95), q(1), so.r, m, so.r * .75, 16));
      g.add(rod([.908, .716, s * .022], [.908, .716, s * .05], .008, M.steel, .008, 6), rod([.405, .304, s * .08], [.405, .304, s * .108], .009, M.steel, .009, 6), rod(q(.45), q(.49), so.r + .003, M.black, so.r + .003, 20));
      if (so.stop) g.add(box(.05, .034, .006, m, [.918, .722, s * .044], [0, 0, -.6]), rod([.925, .728, s * .044], [.925, .728, s * .066], .0075, M.rubber));
    }
    for (const s of [-1, 1]) {
      const at = t => [.079 + .046 * t, .29 + .33 * t, s * .124], up = (t, r, m) => rod(at(t), at(t + .05), r, m, r, 24);
      if (fe === 'huelse') g.add(rod(at(0), at(.5), .017, M.black, .017, 20), rod(at(.4), at(.96), .0245, fm, .0245, 32), up(.37, .0265, fm));
      else if (fe === 'gas') { // Ausgleichsbehälter hinten am Dämpfer
        g.add(rod(at(0), at(.42), .019, M.black, .019, 24), rod(at(.4), at(1), .009, M.chrome), spring(at(.3), at(.93), .0235, 9, .0055, fm), up(.27, .028, M.silver), up(.92, .026, M.silver));
        const q = at(.86); g.add(rod([q[0] - .045, q[1] - .1, q[2]], [q[0] - .034, q[1] + .01, q[2]], .0165, M.black, .0165, 24), rod([q[0] - .034, q[1] + .01, q[2]], [q[0] - .033, q[1] + .018, q[2]], .0165, M.silver, .013, 24), box(.04, .018, .016, M.silver, [q[0] - .014, q[1] + .008, q[2]]));
      } else { // Serie: schwarze Feder oben, Dämpferrohr unten
        const c = fe === 'chrom';
        g.add(rod(at(0), at(.5), c ? .019 : .0145, c ? M.chrome : M.black, c ? .019 : .0145, 24), rod(at(.4), at(1), .008, M.steel), spring(at(.36), at(.93), .0205, 13, c ? .005 : .0042, fm), rod(at(.92), at(.97), .025, c ? M.chrome : M.steel, .021, 24), up(.33, .024, c ? M.chrome : M.black));
      }
    }
    g.add(rod([.7, .842, 0], [.7, .856, 0], .033, tm, .031, 40), rod([.7, .856, 0], [.7, .859, 0], .031, tm, .024, 40));
    if (td) { g.add(rod([.7, .858, 0], [.7, .863, 0], .02, M.black, .018, 6), rod([.7, .863, 0], [.7, .8645, 0], .012, tm, .011, 32)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.add(rod([.7 + Math.cos(a) * .035, .843, Math.sin(a) * .035], [.7 + Math.cos(a) * .033, .856, Math.sin(a) * .033], .006, tm, .005, 12)); } }
    else for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.add(rod([.7 + Math.cos(a) * .0325, .843, Math.sin(a) * .0325], [.7 + Math.cos(a) * .0315, .855, Math.sin(a) * .0315], .0018, tm, .0018, 5)); }
    if (has('balg')) for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const r = mesh(new THREE.TorusGeometry(.0195, .0075, 8, 24), this.tint('balg', M.rubber), [...fork(.272 + i * .0185), s * .082]); r.quaternion.setFromUnitVectors(V(0, 0, 1), V(-.44, .898, 0).normalize()); g.add(r); }
    if (has('traeger')) { // Haltebügel hinter der Sitzbank mit kleinem Träger
      for (const s of [-1, 1]) g.add(tube([[-.195, .64, s * .1], [-.21, .7, s * .102], [-.222, .8, s * .1], [-.222, .84, s * .08], [-.222, .848, s * .04], [-.222, .848, 0]], .0085, this.tint('traeger', M.chrome), 40, .4), tube([[-.2, .664, s * .1], [-.3, .672, s * .1], [-.37, .682, s * .09], [-.392, .685, s * .055], [-.393, .685, 0]], .0065, this.tint('traeger', M.chrome), 40, .4), rod([-.215, .74, s * .102], [-.33, .676, s * .098], .005, this.tint('traeger', M.chrome)));
      g.add(rod([-.3, .672, -.1], [-.3, .672, .1], .0055, this.tint('traeger', M.chrome)), box(.004, .02, .035, M.rubber, [-.228, .848, 0]));
    }
    if (has('buegel')) for (const s of [-1, 1]) g.add(tube([[.83, .69, s * .02], [.85, .64, s * .1], [.86, .52, s * .2], [.845, .36, s * .215], [.76, .255, s * .16], [.6, .225, s * .06]], .0115, this.tint('buegel', M.chrome), 60));
    this.put('anbau', g);
  }

  badge(look, col) {
    const g = group();
    if (look !== 'none') {
      const t = canvasTex(256, 256, c => { // gestreiftes S mit hochgestellter 51 und Elektronik-Balken
        c.lineJoin = 'miter'; const S = [[128, 112], [44, 112], [44, 168], [116, 168], [116, 224], [28, 224]];
        for (const [w, k] of [[50, '#0e0f10'], [40, '#f6f6f2'], [24, '#0e0f10'], [10, '#f6f6f2']]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); S.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); }
        c.fillStyle = '#0e0f10'; c.fillRect(128, 66, 116, 76); c.fillStyle = '#f6f6f2'; c.font = '700 78px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('51', 188, 108);
        c.fillStyle = '#0e0f10'; c.fillRect(56, 22, 188, 40); c.fillStyle = '#e3261b'; c.font = 'italic 700 38px "Barlow Condensed", sans-serif'; c.fillText('electronic', 150, 43); c.fillStyle = '#f6f6f2'; c.fillRect(56, 60, 188, 6);
      });
      for (const s of [-1, 1]) { const m = std(0xffffff, 0, .4, { map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), q = own(mesh(new THREE.PlaneGeometry(.078, .078), m, [.462, .478, s * .1256], [0, s > 0 ? 0 : Math.PI, 0]), m); q.castShadow = false; g.add(q); }
    }
    this.put('badge', g);
  }

  // Pro Bild aufgerufen: Drehwinkel, Motorvibration
  spin(da) {
    this.wheelSpin += da;
    const w = this.slots.hr; if (!w) return;
    w.rotation.z = -this.wheelSpin;
    const blur = Math.min(1, Math.max(0, Math.abs(da) * 1.6 - .25));
    w.userData.blur.material.opacity = blur * .55; w.userData.blur.visible = blur > .02;
    w.userData.spokes.visible = blur < .9;
  }
  shake(amp, t) {
    this.body.position.set(Math.sin(t * 91) * amp, Math.sin(t * 113 + 1) * amp, Math.sin(t * 77) * amp * .6);
  }
}

export const cap = (x, y, z, r, d, mat) => { const o = mesh(new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat, [x, y, z], [0, 0, d > 0 ? -Math.PI / 2 : Math.PI / 2]); o.scale.y = .42; return o; };
function mirror([x, y, z], k = 1, m = M.black) { return [rod([x, y, z], [x + .012, y, z], .056 * k, m, .05 * k, 36), rod([x + .012, y, z], [x + (k < 1 ? .018 : .04), y, z], .05 * k, m, k < 1 ? .034 : .014, 36), mesh(new THREE.CircleGeometry(.0525 * k, 36), M.chrome, [x - .001, y, z], [0, -Math.PI / 2, 0])]; }
function blinker(a, [x, y, z], d, p, m) {
  if (p.look === 'mini') { return [rod(a, [x, y, z], .005, m), loft([[x - .026, y, .018, .012, 2.6], [x - .008, y, .042, .026, 2.8], [x + .016, y, .05, .03, 3]].map(q => [x + (q[0] - x) * d, ...q.slice(1)]), m, { nx: 12, nt: 24 }), box(.006, .024, .043, M.clear, [x + d * .018, y, 0], null, .002)].map((o, i) => { if (i) o.position.z += z; return o; }); }
  const g = p.look === 'klar' ? M.clear : M.orange;
  return [rod(a, [x, y, z], .0065, M.steel), rod([x - d * .028, y, z], [x + d * .014, y, z], .02, m, .04, 30), rod([x + d * .014, y, z], [x + d * .024, y, z], .041, g, .041, 30), cap(x + d * .024, y, z, .04, d, g)];
}

export function makeWheel(rim, tyre) {
  // Felgenhorn: Serie 1,5 Zoll; auf breiten Felgen legt sich auch der Reifen breiter
  const q = 1 + ((rim.breit || 1.5) - 1.5) * .45, g = new THREE.Group(), w = tyre.w + .028 * (q - 1) * .8, r0 = .212, rm = std(rim.rim, rim.lack ? .55 : .9, rim.cast ? .4 : .22), hm = std(rim.hub, .7, .5);
  // Reifen
  const prof = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * (i / 20) - Math.PI / 2, k = Math.cos(a), s = Math.sin(a); prof.push([r0 + (WR - r0) * Math.max(0, k) ** .62, Math.sign(s) * Math.abs(s) ** .85 * w]); }
  const tm = new THREE.MeshStandardMaterial({ color: 0x1b1c1d, roughness: .9, ...treadTex(tyre) });
  g.add(own(latheZ(prof, tm, 96), tm));
  if (tyre.tread === 'knob') {
    const k = new THREE.BoxGeometry(.012, .016, .013), ms = [], o = new THREE.Object3D();
    for (let i = 0; i < 64; i++) for (const [z, d] of i % 2 ? [[-.024, .004], [0, 0], [.024, .004]] : [[-.012, .001], [.012, .001]]) { const a = i / 64 * 6.2832; o.position.set(Math.cos(a) * (WR - d), Math.sin(a) * (WR - d), z * w / tyre.w); o.rotation.z = a; o.updateMatrix(); ms.push(o.matrix.clone()); }
    g.add(inst(k, M.rubber, ms));
  }
  // Felge
  g.add(own(latheZ([[.219, -.028], [.222, -.024], [.21, -.02], [.198, -.011], [.196, 0], [.198, .011], [.21, .02], [.222, .024], [.219, .028], [.206, .024], [.192, .012], [.19, 0], [.192, -.012], [.206, -.024], [.219, -.028]].map(([r, z]) => [r, z * q]), rm, 72), rm));
  // Vollnabe mit Bremstrommel
  g.add(own(latheZ([[.001, -.05], [.03, -.05], [.034, -.043], [.076, -.042], [.079, -.036], [.079, .036], [.076, .042], [.034, .043], [.03, .05], [.001, .05]], hm, 40), hm));
  for (let i = -2; i <= 2; i++) g.add(own(latheZ([[.077, i * .011 - .0015], [.0825, i * .011 - .001], [.0825, i * .011 + .001], [.077, i * .011 + .0015]], hm, 40), hm));
  const sp = group();
  if (rim.cast) {
    const s = shape([[.06, -.02], [.12, -.0115], [.2, -.018], [.2, .018], [.12, .0115], [.06, .02]]);
    for (let i = 0; i < 5; i++) { const a = plate(s, .026, rm, .005, 3); a.rotation.z = i / 5 * 6.2832; sp.add(a); }
  } else {
    const sm = std(rim.spoke, 1, .25), ms = [], o = new THREE.Object3D();
    for (let i = 0; i < 36; i++) {
      const side = i % 2 ? 1 : -1, lead = (i >> 1) % 2 ? 1 : -1, a = i / 36 * 6.2832, h = a + lead * .95;
      const p = V(Math.cos(h) * .078, Math.sin(h) * .078, side * .03), q = V(Math.cos(a) * .196, Math.sin(a) * .196, side * .004), d = q.clone().sub(p);
      o.position.copy(p).addScaledVector(d, .5); o.scale.set(1, d.length(), 1); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.updateMatrix(); ms.push(o.matrix.clone());
    }
    sp.add(own(inst(new THREE.CylinderGeometry(.0016, .0016, 1, 6), sm, ms), sm));
  }
  const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(rim.cast ? rim.rim : 0x8a8d90).multiplyScalar(.6), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const blur = own(mesh(new THREE.RingGeometry(.07, .196, 48), bm), bm); blur.castShadow = false; blur.visible = false;
  g.add(sp, blur, rod([0, 0, -.06], [0, 0, .06], .012, M.steel));
  g.userData = { blur, spokes: sp };
  return g;
}

// ---------- Texturen ----------
// Gesteppte Bezüge: Naht als Farbe, Polster als Relief. Kachel in Metern.
const TILE = { quer: [.036, .036], karo: [.05, .05], wabe: [.032, .0554] }, quilts = {};
const LINES = { quer: [[0, -.1, 0, 1.1], [1, -.1, 1, 1.1]], karo: [[-.1, -.1, 1.1, 1.1], [-.1, 1.1, 1.1, -.1]], wabe: [[.5, -.1667, .5, .1667], [.5, .1667, 0, .3333], [.5, .1667, 1, .3333], [0, .3333, 0, .6667], [1, .3333, 1, .6667], [0, .6667, .5, .8333], [1, .6667, .5, .8333], [.5, .8333, .5, 1.1667]] };
export function quilt(kind, col, stitch) {
  const css = n => '#' + n.toString(16).padStart(6, '0'), [tw, th] = TILE[kind], w = 128, h = Math.round(w * th / tw), opt = { repeat: [1 / tw, 1 / th] };
  const draw = (c, lw, ink) => { c.strokeStyle = ink; c.lineWidth = lw; for (const [a, b, d, e] of LINES[kind]) { c.beginPath(); c.moveTo(a * w, b * h); c.lineTo(d * w, e * h); c.stroke(); } };
  return quilts[[kind, col, stitch]] ||= { bumpScale: 3,
    map: canvasTex(w, h, c => { c.fillStyle = css(col); c.fillRect(0, 0, w, h); c.setLineDash([9, 5]); draw(c, 4.5, css(stitch)); }, opt),
    bumpMap: canvasTex(w, h, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) draw(c, 34 - i * 4, `rgb(${[225, 200, 172, 142, 110, 78, 45, 15][i]},0,0)`); }, { ...opt, srgb: false }) };
}
// Loft-UVs in Meter umrechnen: längs x, quer die Abwicklung über Oberseite und Flanke
export function stepUV(q, nx, nt) {
  const p = q.geometry.attributes.position, uv = q.geometry.attributes.uv, row = nt + 2;
  for (let i = 0; i < (nx + 1) * row; i++) { const top = p.getY(Math.floor(i / row) * row), z = p.getZ(i), left = i % row > nt / 2; uv.setXY(i, p.getX(i), z + (left ? -1 : 1) * (top - p.getY(i))); }
  return q;
}
const _ifa = {}, ifa = ink => { const m = _ifa[ink] ||= std(0xffffff, 0, .6, { transparent: true, map: canvasTex(128, 128, c => { c.translate(64, 64); c.lineWidth = 6; c.strokeStyle = c.fillStyle = ink; c.beginPath(); c.moveTo(0, -58); c.lineTo(58, 0); c.lineTo(0, 58); c.lineTo(-58, 0); c.closePath(); c.stroke(); c.font = '700 44px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('IFA', 0, 3); }) }); const q = mesh(new THREE.PlaneGeometry(.04, .04), m); q.castShadow = false; return q; };
let _rib; export const ribTex = () => _rib ||= canvasTex(1024, 64, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 1024 / 44) { const g = c.createLinearGradient(x, 0, x + 23, 0); g.addColorStop(0, '#000'); g.addColorStop(.3, '#ddd'); g.addColorStop(.7, '#ddd'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(x, h * .35, 24, h); } }, { srgb: false });
function treadTex({ tread, white }) {
  const bumpMap = canvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#000'; c.lineWidth = 7;
    const line = (...p) => { c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); };
    if (tread === 'road') { for (const y of [50, 64, 78]) line(...Array.from({ length: 17 }, (_, i) => [i * 16, y + (i % 2 ? 4 : -4)])); for (let x = 0; x < w; x += 32) { line([x, 24], [x + 14, 40]); line([x, 104], [x + 14, 88]); } }
    if (tread === 'sport') { line([0, 64], [w, 64]); for (let x = 0; x < w; x += 64) { line([x, 26], [x + 44, 58]); line([x + 30, 102], [x + 74, 70]); } }
    if (tread === 'wide') { for (const y of [48, 80]) line([0, y], [w, y]); for (let x = 0; x < w; x += 40) { line([x, 20], [x + 26, 46]); line([x, 108], [x + 26, 82]); line([x + 12, 52], [x + 30, 76]); } }
  }, { srgb: false, repeat: [18, 1] });
  const o = { bumpMap, bumpScale: 5 };
  if (white) { o.color = 0xffffff; o.map = canvasTex(8, 256, (c, w, h) => { c.fillStyle = '#1b1c1d'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8e6df'; c.fillRect(0, 26, w, 30); c.fillRect(0, h - 56, w, 30); }); }
  return o;
}
const gauges = {};
export function gaugeMat(txt, max, col = '#f2f2ee') {
  return gauges[txt + max + col] ||= new THREE.MeshStandardMaterial({ roughness: .5, map: canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#0c0d0e'; c.fillRect(0, 0, w, w); c.translate(128, 128); c.strokeStyle = c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 26px "Barlow Condensed", sans-serif';
    const n = 6; for (let i = 0; i <= n * 4; i++) { const a = 2.36 + i / (n * 4) * 4.71, L = i % 4 ? 8 : 18; c.lineWidth = i % 4 ? 2 : 4; c.beginPath(); c.moveTo(Math.cos(a) * 118, Math.sin(a) * 118); c.lineTo(Math.cos(a) * (118 - L), Math.sin(a) * (118 - L)); c.stroke(); if (i % 4 === 0) c.fillText(Math.round(max * i / n / 4), Math.cos(a) * 82, Math.sin(a) * 82); }
    c.font = '600 20px "Barlow Condensed", sans-serif'; c.fillText(txt, 0, 62);
  }) });
}
let _la; export const lampMat = () => _la ||= new THREE.MeshStandardMaterial({ roughness: .18, metalness: .55, emissive: 0xfff0c8, emissiveIntensity: .08, map: canvasTex(256, 256, (c, w) => {
  const g = c.createRadialGradient(128, 128, 6, 128, 128, 128); g.addColorStop(0, '#fffdf2'); g.addColorStop(.18, '#c9c6b8'); g.addColorStop(.55, '#e8eaea'); g.addColorStop(1, '#8e9498'); c.fillStyle = g; c.fillRect(0, 0, w, w);
  for (let x = 0; x < w; x += 12) { c.fillStyle = 'rgba(40,46,50,.28)'; c.fillRect(x, 0, 2.5, w); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + 3, 0, 2, w); }
  c.fillStyle = 'rgba(40,46,50,.35)'; for (const y of [70, 128, 186]) c.fillRect(0, y, w, 2.5);
}) });
const _pl = {}; export const plateMat = (top = 'S51') => _pl[top] ||= new THREE.MeshStandardMaterial({ roughness: .4, map: canvasTex(240, 260, (c, w, h) => {
  c.fillStyle = '#f4f4f2'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#121212'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
  c.textAlign = 'center'; c.font = '700 104px"Barlow Condensed", sans-serif'; c.fillText(top, w / 2, 116); c.fillText('KBU', w / 2, 220);
}) });

// Tanklack mit Dekor: linke Texturhälfte = rechte Fahrzeugseite, Schrift bleibt beidseitig lesbar
function decor(col, look, word = 'SIMSON') {
  const base = '#' + new THREE.Color(col).getHexString(), light = new THREE.Color(col).getHSL({}).l > .45, ink = light ? '#141618' : '#f3f3ee', acc = light ? '#b5170f' : '#f0b400';
  return canvasTex(2048, 512, (c, W, h) => {
    c.fillStyle = base; c.fillRect(0, 0, W, h);
    const w = W / 2;
    for (const side of [0, 1]) {
      c.save(); c.beginPath(); c.rect(side * w, 0, w, h); c.clip(); c.translate(side * w, 0);
      const X = x => (side ? w - x : x), poly = (p, f) => { c.fillStyle = f; c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x), y)); c.fill(); };
      const text = (t, x, y, s, f, st = 'italic ') => { c.fillStyle = f; c.font = `${st}700 ${s}px "Barlow Condensed", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(X(x), y); c.scale(1.05, 1); c.fillText(t, 0, 0); c.restore(); };
      if (look === 'serie' || look === 'text') { // Blockschrift mit schwarzem Rand und Schatten, wie auf dem Werksaufkleber
        const t = look === 'serie' ? 'sımson' : word; c.save(); c.translate(X(610), 215); c.scale(1.3, 1); c.font = (look === 'serie' ? '700 150px' : '700 104px') + ' "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        c.strokeStyle = c.fillStyle = '#0e0f10'; c.lineWidth = 17; c.strokeText(t, 5, 6, 520); c.strokeText(t, 0, 0, 520); c.fillStyle = '#f6f6f2'; c.fillText(t, 0, 0, 520); c.restore();
      }
      if (look === 'stripes') { poly([[0, 190], [w, 175], [w, 225], [0, 240]], ink); poly([[0, 258], [w, 243], [w, 268], [0, 283]], acc); text('S51', 660, 370, 90, ink); }
      if (look === 'number') { c.fillStyle = '#f3f3ee'; c.beginPath(); c.ellipse(X(600), 232, 150, 118, 0, 0, 7); c.fill(); text('51', 600, 238, 190, '#141618', ''); }
      if (look === 'checker') { for (let i = 0; i < 16; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) { c.globalAlpha = Math.min(1, i / 8); poly([[i * 64, 170 + j * 40], [i * 64 + 64, 170 + j * 40], [i * 64 + 64, 210 + j * 40], [i * 64, 210 + j * 40]], ink); } c.globalAlpha = 1; }
      if (look === 'retro') ['#7a1a10', '#d2521a', '#f0a21c', '#f3e3b8'].forEach((f, i) => poly([[0, 330 + i * 26], [380, 330 + i * 26], [620, 170 + i * 26], [w, 170 + i * 26], [w, 197 + i * 26], [630, 197 + i * 26], [390, 357 + i * 26], [0, 357 + i * 26]], f));
      c.restore();
    }
  });
}
