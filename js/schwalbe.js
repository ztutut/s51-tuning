// Simson Schwalbe KR51/2: Karosserie um denselben Motor, dieselben Räder und Griffe wie die S51.
// Maße aus elf Fotos (Wikimedia Commons, u. a. KR51/2 L 1981 und KR51/2 N 1983) per Bündelausgleich zurückgerechnet, Maßstab: Radstand 1210 mm.
import * as THREE from 'three';
import { PARTS } from './catalog.js';
import { V, mesh, group, rod, tube, varTube, shape, plate, box, loft, shell, bahn, haut, net, auf, canvasTex, bake } from './geo.js';
import { Bike, M, std, BARS, ano, lac, own, plateMat, quilt, stepUV, ribTex, grain, gaugeMat, cap } from './bike.js';

// Hüllen: [x oben, y oben, x unten, y unten, Breite]
const PANZER = [[.262, .739, .263, .306, .3], [.2, .74, .2, .302, .305], [.15, .741, .142, .301, .306], [.125, .741, .119, .322, .306], [.11, .741, .108, .366, .306], [.075, .741, .08, .396, .306], [.02, .741, .02, .403, .304], [-.06, .732, -.055, .397, .297], [-.125, .706, -.118, .378, .286], [-.195, .651, -.175, .349, .266], [-.255, .575, -.235, .32, .244], [-.303, .485, -.285, .31, .222], [-.337, .34, -.327, .309, .198]];
// Bug des Panzers: runde Hälften mit Mittelnaht, unten in den Tunnel auslaufend. [Lauf von unten nach oben, dann Punkte von der Seite zur Mitte]
const BUG = [
  [0, .263, .306, .15, .33, .309, .1435, .388, .31, .1345, .415, .31, .129, .437, .31, .125], [.1, .2627, .451, .149, .33, .447, .143, .398, .44, .131, .431, .435, .1238, .4594, .43, .1159], [.2, .2625, .523, .1455, .331, .516, .1405, .402, .503, .121, .439, .496, .1075, .47, .488, .093],
  [.3, .2624, .578, .14, .332, .567, .1345, .398, .54, .104, .44, .531, .08, .4765, .522, .0536], [.36, .2623, .606, .1365, .331, .593, .1295, .39, .557, .09, .437, .5375, .05, .478, .53, 0], [.42, .2622, .631, .131, .3295, .618, .1245, .383, .583, .082, .415, .551, .043, .442, .537, 0],
  [.5, .2622, .659, .1224, .328, .648, .1165, .377, .617, .074, .397, .585, .037, .41, .56, 0], [.6, .2621, .688, .1097, .326, .679, .105, .374, .654, .067, .3895, .629, .034, .3985, .607, 0], [.7, .2621, .7106, .0942, .324, .703, .09, .3715, .685, .058, .3865, .668, .03, .3955, .653, 0],
  [.8, .262, .7265, .0752, .322, .7195, .072, .369, .706, .046, .384, .6975, .024, .394, .69, 0], [.9, .262, .736, .0504, .32, .73, .048, .366, .72, .03, .381, .7165, .015, .392, .713, 0], [1, .262, .739, 0, .32, .733, 0, .36, .727, 0, .376, .7245, 0, .39, .722, 0],
];
const TUNNEL = [[.478, .53, .437, .31, .25], [.53, .527, .5, .31, .25], [.585, .534, .57, .311, .249], [.65, .562, .64, .312, .246], [.7, .602, .69, .313, .242], [.757, .66, .745, .313, .238]];
// Lampenrahmen: Rundeck 172 x 164 mm, oben 7 Grad nach vorn geneigt; w = Winkel ab oben, s = Größe, d = nach vorn
const rand = (w, s = 1, d = 0) => { const c = Math.cos(w), q = Math.sin(w), h = Math.sign(c) * Math.abs(c) ** .633 * .0822 * s, z = Math.sign(q) * Math.abs(q) ** .633 * .0858 * s; return [1.0234 + h * .124 + d + .005 * (z / .0858) ** 2, .8463 + h * .992 - d * .124, z]; };
// Lampenmaske: [Lauf von oben Mitte außen herum nach unten Mitte, Winkel am Rahmen, dann Punkte bis zum Keder]
const MASKE = [
  [0, 0, .985, .926, 0, .93, .925, 0, .878, .92, 0, .826, .91, 0], [.1, 20, .985, .925, .043, .93, .924, .045, .878, .92, .05, .827, .912, .055], [.2, 38, .982, .919, .069, .93, .919, .074, .874, .918, .09, .829, .914, .108],
  [.28, 50, .98, .905, .0815, .928, .905, .088, .874, .905, .109, .839, .896, .1405], [.34, 60, .977, .89, .085, .928, .886, .0945, .887, .875, .1175, .857, .856, .1525], [.41, 75, .973, .866, .0868, .93, .849, .0965, .8985, .83, .1205, .8785, .81, .1536],
  [.48, 90, .971, .828, .0875, .933, .801, .0985, .9095, .781, .122, .8955, .762, .1541], [.54, 100, .971, .795, .0875, .937, .761, .0995, .9165, .733, .1245, .9065, .7085, .1568], [.6, 109, .973, .772, .0873, .94, .717, .1005, .9185, .661, .1325, .9085, .622, .169],
  [.62, 112, .974, .766, .087, .941, .703, .101, .919, .636, .137, .906, .595, .1755], [.64, 115, .976, .761, .087, .94, .695, .0985, .921, .633, .13, .912, .6, .164], [.72, 128, .983, .746, .087, .96, .69, .0925, .9475, .645, .1025, .9425, .6185, .1145],
  [.82, 142, .994, .747, .076, .984, .71, .082, .9785, .6785, .086, .979, .651, .0895], [.87, 150, .999, .748, .063, .993, .716, .068, .9915, .69, .072, .994, .666, .0745], [.93, 163, 1.002, .749, .035, .998, .72, .037, .9985, .696, .0395, 1.004, .6755, .042], [1, 180, 1.003, .749, 0, .9995, .722, 0, 1.0005, .699, 0, 1.007, .68, 0],
].map(([t, w, ...r]) => [t, ...rand(w * Math.PI / 180, .994, -.003), ...r]);
// Knieblech, eine Hälfte aus einem Stück: [Lauf von unten nach oben, Ansatz an der Haube bzw. in der Mitte x y z, tiefste Stelle der Kehle x y z, Außenkante x y z]
const FLUEGEL = [
  [0, .737, .311, .1175, .838, .312, .15, .776, .31, .264], [.08, .738, .345, .1174, .845, .345, .152, .794, .335, .27], [.2, .74, .395, .1167, .856, .395, .153, .812, .39, .2705], [.34, .742, .455, .1137, .872, .455, .152, .828, .46, .267], [.48, .744, .525, .1053, .888, .527, .15, .8435, .55, .2645],
  [.61, .747, .6, .0843, .9, .61, .15, .8565, .64, .26], [.66, .7525, .635, .0583, .9005, .65, .1525, .857, .678, .26], [.685, .7545, .6525, .027, .9005, .6705, .154, .857, .696, .2598], [.695, .755, .656, 0, .9005, .679, .155, .8568, .704, .2596], [.72, .7605, .672, 0, .9005, .7, .156, .8565, .725, .2592], [.81, .7785, .75, 0, .8885, .765, .154, .848, .795, .2565],
  [.87, .7852, .795, 0, .8715, .81, .1535, .8425, .84, .249], [.92, .788, .83, 0, .8505, .856, .152, .837, .876, .229], [.96, .789, .855, 0, .8345, .893, .141, .832, .899, .196], [.985, .79, .868, 0, .826, .906, .122, .826, .91, .15], [1, .79, .874, 0, .821, .9, .1, .821, .905, .112],
].map(([t, a, b, c, x, y, z, X, Y, Z]) => {
  const k = Math.min(1, Math.hypot(X - x, Y - y, Z - z) / .115), q = (f, d) => [x + (X - x) * f + d * k, y + (Y - y) * f, z + (Z - z) * f];
  // neben der Haube biegt das Blech im Viertelbogen ab, darüber schwingt es in S-Form zur Mitte
  const w = 1 - c / .119, h = f => { const r = f * Math.PI / 2; return [a + (x - a) * ((1 - w) * Math.sin(r) + w * (1 - Math.cos(2 * r)) / 2), b + (y - b) * f, c + (z - c) * ((1 - w) * (1 - Math.cos(r)) + w * f)]; };
  return [t, ...[0, .2, .4, .6, .78, .93].flatMap(h), ...q(.05, .002), ...q(.33, .009), ...q(.61, .0115), ...q(.89, .008), X, Y, Z];
});
// Vorderes Schutzblech: [Lauf von der Nase nach hinten unten, Grat x y, Kante x y, halbe Breite, Kantigkeit]
const NASE = [
  [0, 1.411, .597, 1.406, .589, .023, 2.2], [.03, 1.403, .608, 1.393, .5855, .0435, 2.2], [.1, 1.37, .634, 1.36, .5855, .061, 2.2], [.22, 1.29, .6715, 1.268, .583, .0725, 2.25], [.33, 1.212, .686, 1.17, .575, .0845, 2.3], [.44, 1.124, .684, 1.1, .552, .094, 2.4], [.54, 1.045, .6745, 1.053, .52, .098, 2.6],
  [.63, .985, .65, 1.022, .472, .098, 2.9], [.71, .935, .595, 1.005, .41, .0965, 3.4], [.8, .908, .5, .988, .35, .095, 4], [.88, .889, .4, .966, .287, .094, 4], [.95, .872, .3, .93, .245, .092, 4], [1, .862, .238, .888, .2205, .09, 4],
];
// Gebördelte Unterkante und Sicke auf halber Höhe f
const bord = (st, m, r = .0045) => [-1, 1].map(s => tube(st.map(q => [q[2], q[3], s * q[4] / 2]), r, m, 90));
const ende = (q, m, r, n) => { const [a, b, c, d, w] = q; return tube(Array.from({ length: 33 }, (_, i) => { const t = Math.PI * (i / 32 - .5), k = Math.max(0, Math.cos(t)) ** (2 / n), s = Math.sin(t); return [c + (a - c) * k, d + (b - d) * k, Math.sign(s) * Math.abs(s) ** (2 / n) * (w / 2 + .001)]; }), r, m, 90); };
// Schriftzug "Schwalbe", nachgezeichnet vom Foto: Umriss, danach die Durchbrüche
const SCHRIFT = [
  '95,50 700,22 1250,8 1330,20 1420,70 1500,145 1538,200 1548,262 1605,330 1596,350 1500,334 1474,322 1446,202 1430,204 1452,290 1300,302 1066,328 1040,295 1018,205 996,200 1012,300 985,335 940,345 642,372 612,250 590,246 612,374 105,428 103,320 265,302 268,278 150,275 118,235',
  '200,142 490,118 500,180 520,285 460,287 452,252 482,248 470,168 400,168 352,178 368,200 388,300 368,302 345,240 330,198 318,182 202,185',
  '562,112 800,88 1168,60 1185,130 1200,212 1172,215 1150,140 1130,100 910,122 918,170 920,238 902,240 885,170 872,142 806,142 815,200 812,245 785,245 770,180 755,142 692,148 703,220 706,265 682,265 668,200 648,152 568,152',
  '1233,66 1258,64 1290,208 1266,210', '1085,192 1100,190 1106,228 1092,232', '1362,180 1380,180 1388,222 1370,225', '1478,200 1505,200 1512,235 1486,235',
].map(t => t.split(' ').map(p => p.split(',').map(Number)).map(([x, y]) => new THREE.Vector2((x - 95) / 1505, (235 - .063 * (x - 95) - y) / 375)));
const reihe = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
const LENK = y => .997 - .4276 * (y - .6); // x der Lenkachse, 23 Grad geneigt
// Lenkerschale: [Lauf von der Mitte nach außen, dann rundherum: Unterkante vorn, Front, Oberkante, oben, hinten, unten, zurück]
const SCHALE = [
  [0, .853, .946, .851, .972, .836, .999, .806, 1.007, .776, 1.011, .772, .995, .815, .955], [.3, .848, .949, .847, .973, .832, 1, .803, 1.009, .774, 1.013, .77, .997, .81, .958], [.5, .83, .972, .834, .986, .82, 1.005, .795, 1.013, .77, 1.017, .766, 1.001, .8, .978],
  [.7, .806, .994, .812, 1.002, .803, 1.013, .785, 1.019, .764, 1.022, .758, 1.006, .785, .995], [1, .785, 1.005, .79, 1.013, .784, 1.024, .767, 1.03, .75, 1.031, .744, 1.016, .765, 1.005],
].map(([t, ...r]) => [t, ...[...r, r[0], r[1]].flatMap((x, i, a) => (i % 2 ? [] : [x, a[i + 1], t * .148]))]);
// Halbe Breite einer Hülle an Punkt (x, y), damit Sicken auf dem Blech liegen
const side = (st, x, y, n) => { let i = st.findIndex(s => s[0] < x); i = i < 1 ? 1 : i; const a = st[i - 1], b = st[i], t = (x - a[0]) / (b[0] - a[0]), q = k => a[k] + (b[k] - a[k]) * t, c = Math.min(1, Math.max(0, (y - q(3)) / (q(1) - q(3)))); return q(4) / 2 * (1 - c ** n) ** (1 / n); };

// Scheinwerfer: Hohlspiegel hinter 40 senkrechten Riffeln, beides steckt in der Normalenkarte; der Klarlack ist die glatte Außenseite des Glases.
// Was der Spiegel mehrfach umlenkt, leuchtet als gemaltes Bild mit: hell an den Seiten, dunkel über der Birne
const flecken = (c, w, ...l) => { for (const [x, y, q, ...f] of l) { const g = c.createRadialGradient(x, y, 0, x, y, q); f.forEach(([t, k]) => g.addColorStop(t, k)); c.fillStyle = g; c.fillRect(0, 0, w, w); } };
let _glas; const streuglas = () => _glas ||= new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: .14, clearcoat: 1, clearcoatRoughness: .03, emissive: 0xffffff, emissiveIntensity: .62,
  normalMap: canvasTex(512, 512, (c, w) => {
    const m = c.createImageData(w, w);
    for (let i = 0; i < w * w; i++) {
      const x = (i % w) / w * 2 - 1, y = 1 - (i / w | 0) / w * 2, q = Math.hypot(x, y) || 1, f = (x + 1) * 20 % 1 * 2 - 1, s = 1.1 * Math.sin(Math.PI * Math.min(1, q) ** .8) + .4 * q;
      const a = -x / q * s + f * (.2 + .35 / (1 + Math.exp(-9 * (y + .4)))), b = -y / q * s, l = Math.hypot(a, b, 1); m.data.set([(a / l + 1) * 127.5, (b / l + 1) * 127.5, (1 / l + 1) * 127.5, 255], i * 4);
    }
    c.putImageData(m, 0, 0);
  }, { srgb: false }),
  map: canvasTex(256, 256, (c, w) => { c.fillStyle = '#e4e9ec'; c.fillRect(0, 0, w, w); flecken(c, w, [128, 122, 32, [0, '#30373b'], [.5, '#474f54'], [1, 'rgba(71,79,84,0)']], [128, 128, 128, [0, 'rgba(0,0,0,0)'], [.94, 'rgba(0,0,0,0)'], [1, '#1c2022']]); }),
  emissiveMap: canvasTex(512, 512, (c, w) => {
    const b = document.createElement('canvas'), n = 40, d = w / n, h = a => [[0, `rgba(238,245,250,${a})`], [.45, `rgba(225,234,240,${a * .7})`], [1, 'rgba(225,234,240,0)']]; b.width = b.height = w; const r = b.getContext('2d');
    r.fillStyle = '#3d4549'; r.fillRect(0, 0, w, w);
    flecken(r, w, [70, 190, 150, ...h(1)], [445, 200, 145, ...h(1)], [250, 60, 95, ...h(.45)], [256, 470, 170, ...h(.55)], [262, 185, 120, [0, 'rgba(20,24,27,.85)'], [.55, 'rgba(24,29,31,.6)'], [1, 'rgba(24,29,31,0)']], [256, 300, 34, ...h(1)]);
    for (let i = 0; i < n; i++) c.drawImage(b, Math.min(w - 5 * d, Math.max(0, (i - 2) * d)), 0, 5 * d, w, i * d, 0, d, w);
    flecken(c, w, [256, 256, 256, [0, 'rgba(0,0,0,0)'], [.93, 'rgba(0,0,0,0)'], [1, '#000']]);
  }) });
// Kugelkappe nach vorn (+X) mit flach aufgelegtem Bild: r Randradius, h Wölbung, p vorderster Punkt
const kappe = (r, h, m, [x, y, z]) => { const R = (r * r + h * h) / 2 / h, g = new THREE.SphereGeometry(R, 48, 14, 0, Math.PI * 2, 0, Math.asin(r / R)), a = g.attributes; for (let i = 0; i < a.uv.count; i++) a.uv.setXY(i, .5 - a.position.getZ(i) / 2 / r, .5 - a.position.getX(i) / 2 / r); return mesh(g, m, [x - R, y, z], [0, 0, -Math.PI / 2]); };
const blank = std(0xe4e7e9, .55, .3); // poliertes Zink und Alu
// Hupendeckel: polierte Wölbung mit den Schlitzen des Originals
let _hupe; const hupe = () => _hupe ||= std(0xffffff, .9, .22, { map: canvasTex(256, 256, (c, w) => {
  c.fillStyle = '#dfe2e4'; c.fillRect(0, 0, w, w); c.lineCap = 'round'; const r = w / 2 / .918;
  for (const [f, d, b] of [['#f6f8f9', .02, 1], ['#0b0c0d', 0, 1]]) for (const q of [-1, 1]) for (const [x, y0, y1] of [[.655, -.41, .41], [.395, -.67, .67], [.135, -.72, -.31], [.135, .46, .79]]) { c.strokeStyle = f; c.lineWidth = .065 * r * b; c.beginPath(); c.moveTo(w / 2 + (q * x + d) * r, w / 2 + y0 * r); c.lineTo(w / 2 + (q * x + d) * r, w / 2 + y1 * r); c.stroke(); }
}) });
const OFFEN = ['auspuff', 'zylinder', 'kopf'];

export class Schwalbe extends Bike {
  fixed() {
    const f = this.frameMat, b = this.body, p = this.paintPlain, add = (...x) => b.add(...x), k = M.black;
    p.side = THREE.DoubleSide; this.schild = p.clone(); const tm = this.tunnelMat = p.clone();
    add(shell(PANZER, p, { nx: 90, n: 3.4, cap: true }), this.nase(p), this.maske(p));
    add(...bord(PANZER, p), ende(TUNNEL[0], k, .002, 2.75));
    add(tube([[.392, .725, 0], [.3965, .66, 0], [.4, .565, 0]], .0042, p, 30), tube([[.396, .57, -.012], [.418, .572, -.014], [.428, .59, -.016], [.424, .612, -.02]], .0034, k, 20)); // Mittelnaht, Benzinhahn
    // Sicken auf dem Panzer
    for (const s of [-1, 1]) {
      const bug = haut(BUG, s); add(net(bug, 60, 28, p), tube(reihe(12, i => bug(0, i)), .0045, p, 30));
      const on = q => new THREE.CatmullRomCurve3(q.map(([x, y]) => V(x, y, 0))).getPoints(60).map(({ x, y }) => [x, y, s * (side(PANZER, x, y, 3.4) - .0015)]);
      add(tube(on([[-.257, .325], [-.238, .39], [-.205, .472], [-.168, .532], [-.11, .584], [-.04, .612], [.05, .621], [.2, .625], [.252, .608], [.291, .57], [.307, .515], [.307, .45], [.299, .39], [.288, .316]]), .0058, p, 100));
      for (const [y, x0, x1] of [[.531, -.122, .245], [.46, -.157, .226]]) add(varTube(on([[x0, y - .006], [(x0 + x1) / 2, y], [x1, y + .006]]), [[0, .0015], [.35, .0058], [.94, .0068], [1, .003]], p, 40, null, 12));
      for (const [q, r, m] of [[[.422, .358], .008, M.steel], [[.172, .715], .0115, k]]) { const z = side(PANZER, ...q, 3.4) * s; add(rod([...q, z - s * .004], [...q, z + s * .0045], r, m, r * .85, 20)); }
      add(rod([.4, .297, s * .06], [.4, .297, s * .1], .014, f), rod([.4, .29, s * .07], [.488, .212, s * .07], .012, f), rod([.5, .3, s * .07], [.8, .31, s * .05], .012, f));
      // Soziusrasten: verchromte Schelle, oben nach vorn geneigt
      const r0 = [.125, .262, s * .168], r1 = [.172, .386, s * .176], R = t => r0.map((v, i) => v + (r1[i] - v) * t);
      add(rod([.2, .3, s * .1], [.13, .272, s * .165], .008, f), rod(R(-.06), R(.14), .0125, M.chrome, .0125, 20), rod(R(.1), R(1), .0145, M.rubber, .0165, 20), rod(R(.98), R(1.05), .0195, M.rubber, .018, 20)); for (let i = 0; i < 10; i++) add(rod(R(.16 + i * .082), R(.185 + i * .082), .018, M.rubber, .018, 16));
    }
    add(rod([.488, .212, -.076], [.488, .212, .076], .0135, f), rod([LENK(.62), .62, 0], [LENK(.88), .88, 0], .024, f, .024, 20), tube([[LENK(.7), .7, 0], [.86, .61, 0], [.74, .54, 0], [.6, .47, 0]], .022, f, 24), rod([.004, .25, .15], [.02, .39, .12], .007, f));

    // Motor (gleicher M541 wie in der S51), Kickstarter und Schalthebel außen am Trittbrett
    this.engine(add, f);
    this.kick.position.set(.515, .345, -.158); add(rod([.515, .345, -.12], [.515, .345, -.165], .011, M.steel), rod([.515, .345, -.1235], [.515, .345, -.1275], .03, k, .028, 28));
    add(tube([[.5, .33, -.13], [.53, .328, -.17], [.6, .366, -.18], [.672, .4, -.184]], .0065, M.chrome, 24), rod([.672, .4, -.168], [.672, .4, -.205], .0095, M.rubber));
    add(tube([[.765, .3, .14], [.772, .345, .155], [.755, .378, .17]], .0062, M.steel, 20), rod([.757, .374, .17], [.749, .39, .17], .015, M.rubber, .016, 16));

    // Haube: Motortunnel mit Trittbrettern, fährt beim Schrauben nach oben weg
    const T = this.tunnel = group(shell(TUNNEL, tm, { nx: 60, n: 2.75 }), ...bord(TUNNEL, tm), rod([.585, .528, 0], [.585, .54, 0], .008, k), rod([.585, .54, 0], [.585, .55, 0], .0145, k, .013, 8)), L = this.lid = group(T);
    const re = haut(FLUEGEL, 1), kante = reihe(30, i => re(0, i)), vorn = z => { const i = kante.findIndex(p => p[2] > z), a = kante[i - 1], b = kante[i]; return a[0] + (b[0] - a[0]) * (z - a[2]) / (b[2] - a[2]) - .005; }; // Gummi reicht bis an das Knieblech
    for (const s of [-1, 1]) {
      const eck = (d, x1) => shape([[.452 + d, .122 + d], [.456 + d, .19], [.474 + d, .228 - d], [.51, .2475 - d], [.56, .252 - d], [x1, .252 - d], [x1, .122 + d]], false);
      const t = (sh, d, m, y) => { const o = plate(sh, d, m, .003); o.rotation.x = Math.PI / 2; const w = group(o); w.scale.z = s; w.position.y = y; return w; };
      L.add(t(eck(0, .757), .02, M.silver, .303), t(shape([[.463, .133], [.467, .19], [.485, .217], [.521, .2365], [.571, .241], ...[.241, .23, .21, .19, .17, .155, .145, .133].map(z => [vorn(z), z])], false), .005, M.rubber, .3145), box(.345, .042, .005, M.alu, [.615, .333, s * .1265]), box(.09, .013, .006, k, [.7, .334, s * .1285]));
      for (let i = 0; i < 11; i++) { const z = .142 + i * .0088, x = vorn(z); L.add(box(x - .52, .0025, .003, M.black, [(x + .52) / 2, .3178, s * z], null, .001)); }
    }
    add(L); bake(T); bake(L, [T]);
    bake(b, [this.kick, this.legs, this.slots.deckelR, this.slots.deckelL, L]); bake(this.kick); bake(this.legs); this.cover(false);
  }

  // Schwingen und Federbeine; kürzere Federbeine setzen den Aufbau tiefer (vorn und hinten getrennt)
  chassis(part) {
    const f = this.frameMat, k = M.black, v = part('kvorn'), h = part('khinten'), a = this.tief = [v?.look?.mm / 1000 || 0, h?.look?.mm / 1000 || 0], fy = .275 + a[0], ry = .275 + a[1];
    const g = group(this.chain(a[1]), rod([1.21, fy, -.07], [1.21, fy, .07], .008, M.steel), rod([0, ry, -.12], [0, ry, .12], .008, M.steel)), vm = this.tint(v?.id || 'kv0', k), hm = this.tint(h?.id || 'kf0', k);
    for (const s of [-1, 1]) {
      const q = t => .3 + (fy - .3) * t; // Langschwinge: Lager im Schutzblech, Achse vorn
      g.add(tube([[.945, .6, s * .05], [.99, .46, s * .058], [.975, .3, s * .062]], .013, f, 20), tube([[.975, .3, s * .066], [1.1, q(.55), s * .068], [1.21, fy, s * .068]], .0115, f, 20), rod([1.21, fy, s * .06], [1.21, fy, s * .084], .013, M.steel, .013, 6), rod([1.21, fy, s * .084], [1.21, fy, s * .092], .007, M.steel));
      const lo = [1.135, q(.68) + .012, s * .073], hi = [1.075, .525, s * .067], D = t => lo.map((c, i) => c + (hi[i] - c) * t);
      g.add(box(.03, .03, .007, M.steel, [lo[0], lo[1] - .006, s * .076]), rod(D(0), D(.5), .0135, v?.look ? M.chrome : M.steel, .0135, 20), rod(D(.4), D(1), .0195, vm, .0195, 24), rod(D(.38), D(.43), .0205, v?.look ? M.chrome : k, .0205, 24));
      const w = (t, a0, b0) => a0 + (b0 - a0) * t;
      g.add(tube([[.4, .297, s * .078], [.25, w(.4, .297, ry), s * .092], [.08, w(.8, .297, ry) + .004, s * .098], [-.03, ry, s * .098]], .0135, f, 30), box(.075, .038, .007, f, [-.004, ry, s * .1]), rod([-.004, ry, s * .1], [-.004, ry, s * .118], .012, M.steel, .012, 6));
      g.add(rod([.079, ry + .015, s * .118], [.09, .4, s * .118], .0135, h?.look ? M.chrome : M.steel, .0135, 20), rod([.087, .36 + a[1] * .4, s * .118], [.105, .5, s * .116], .0195, hm, .0195, 24), rod([.079, ry + .015, s * .108], [.079, ry + .015, s * .136], .009, M.steel, .009, 6));
    }
    this.put('fahrwerk', g); this.legs.position.y = a[1] + (a[0] - a[1]) * .4; this.shake(0, 0);
  }
  shake(amp, t) { super.shake(amp, t); const [v, h] = this.tief || [0, 0]; this.body.position.y -= h; this.body.rotation.z = -Math.atan((v - h) / 1.21); }

  setPart(slot, id) {
    const g = super.setPart(slot, id);
    // Unter dem Panzer ist kein Platz: Resonanzauspuffe liegen flacher als an der S51
    if (slot === 'auspuff' && PARTS[id].look.type === 'reso') { const a = .15, [x, y] = [.75, .34]; g.rotation.z = a; g.position.set(x - x * Math.cos(a) + y * Math.sin(a), y - x * Math.sin(a) - y * Math.cos(a), 0); }
    g.visible = this.open || !this.tunnel.visible || OFFEN.includes(slot);
    return g;
  }
  // Bei geschlossener Haube wird nur gezeichnet, was zwischen den Knieblechflügeln zu sehen ist
  cover(open) { this.open = open; for (const k in this.slots) if (PARTS[this.slots[k].userData.id]?.motor || k.startsWith('deckel')) this.slots[k].visible = open || !this.tunnel.visible || OFFEN.includes(k); }

  style(o, anbau) {
    const key = JSON.stringify([o, anbau, this.farbe]); if (key === this.styleKey) return; this.styleKey = key;
    const P = k => PARTS[o[k]], l = P('lack'), part = sl => anbau.map(id => PARTS[id]).find(p => p?.slot === sl);
    const wheels = [o.felgen, o.reifen, this.farbe?.[o.felgen]].join(); if (wheels !== this.wheelKey) { this.wheels(P('felgen'), P('reifen').look); this.wheelKey = wheels; }
    this.topfAn(part('esd')); this.tunnel.visible = !part('kmotor')?.look; this.cover(this.open);
    const s = part('kschild'), sc = this.farbe?.[s?.id || 'ks0'];
    for (const m of [this.paintPlain, this.schild, this.tunnelMat]) { m.color.set(l.col); m.metalness = l.metal ? .65 : 0; m.roughness = l.metal ? .36 : .3; }
    if (sc != null) { this.schild.color.set(sc); this.schild.metalness = 0; }
    const tc = this.farbe?.km0; if (tc != null) { this.tunnelMat.color.set(tc); this.tunnelMat.metalness = 0; }
    this.shield(s?.look); this.chassis(part); this.bars(P('klenker'), part, anbau); this.seat(P('ksitz')); this.rear(part, anbau);
  }

  // Vorderes Schutzblech: Krone mit Mittelgrat, Taille, ausgestellte Kante
  nase(p) {
    const b = bahn(NASE), at = (u, v) => {
      const [X, Y, x, y, w, n] = b(v), a = (u - .5) * Math.PI, s = Math.abs(Math.sin(a)) ** (2 / n), c = Math.max(0, Math.cos(a)) ** (2 / n), q = x + (X - x) * c, r = y + (Y - y) * c;
      return [q, r, Math.sign(a) * (w * (s * (.95 - .05 * Math.exp(-(((c - .25) / .16) ** 2))) + .05 * (1 - c) ** 8) + s * .007 * Math.exp(-((q - 1) ** 2 + (r - .6) ** 2) / .0012))];
    };
    const g = group(net(at, 48, 90, p), tube([...reihe(24, i => at(0, 1 - i)), ...reihe(8, i => at(i, 0)).slice(1, -1), ...reihe(24, i => at(1, i))], .0038, p, 220), tube(reihe(24, i => at(i, 1)), .003, p), tube(reihe(24, i => { const [x, y] = at(.5, i * .73); return [x, y, 0]; }), .003, p, 90));
    for (const s of [-1, 1]) for (const [x, y, z] of [[1.001, .594, .093], [.9, .301, .092]]) g.add(rod([x, y, s * (z - .008)], [x, y, s * (z + .0025)], .0125, M.steel, .012, 24), rod([x, y, s * z], [x, y, s * (z + .008)], .0078, M.steel, .0072, 6));
    return g;
  }

  // Lampenmaske mit Keder, Scheinwerfer, Hupe und Zündschloss
  maske(p) {
    const k = M.black, at = haut(MASKE), g = group(net(at, 128, 24, p), ...[0, 1].map(d => tube(reihe(60, i => { const [x, y, z] = at(.19 + .62 * i, 1); return [x - d * (.003 + .0045 * (2 * i - 1) ** 2), y, z]; }), .0036, k, 180)), tube([...reihe(20, i => at(.19 * (1 - i), 1)), ...reihe(20, i => at(1 - .19 * i, 1)).slice(1)], .003, p, 90));
    // Rahmen: außen Rundeck, innen Trichter auf das runde Glas
    const kreis = (x, r) => w => [x, .8472 + r * Math.cos(w), r * Math.sin(w)], ecke = (q, d) => w => rand(w, q, d), R = [ecke(.985, -.006), ecke(1.004, -.0032), ecke(1.006, -.0012), ecke(.998, .0006), ecke(.978, 0), kreis(1.0165, .0722), kreis(1.012, .0695)], kd = std(0x2b2c2e, 0, .36); kd.side = THREE.DoubleSide;
    g.add(net((u, v) => R[Math.round(v * 6)](u * Math.PI * 2), 96, 6, kd));
    g.add(rod([1.002, .8472, 0], [1.0142, .8472, 0], .0702, M.chrome, .0692, 56), kappe(.0675, .013, streuglas(), [1.0278, .8472, 0]));
    for (const s of [-1, 1]) { const q = rand(Math.PI / 2, .915, 0); g.add(rod([q[0] - .008, q[1], s * q[2]], [q[0] - .001, q[1], s * q[2]], .0027, M.raw, .0024, 12)); }
    // Hupe: gewölbte Blechscheibe mit Bördelrand auf schwarzem Gummiring
    const h = group(rod([-.004, 0, 0], [.0105, 0, 0], .0325, k, .0325, 48), rod([.0095, 0, 0], [.0125, 0, 0], .0325, blank, .0318, 48), kappe(.0292, .0085, hupe(), [.0205, 0, 0]));
    h.position.set(1.0005, .7185, 0); h.rotation.z = -.05; g.add(h);
    // Schlitzschrauben oben, Klemmbleche an den unteren Ecken
    for (const s of [.5, -.5]) g.add(auf(group(rod([0, -.004, 0], [0, .0032, 0], .0074, blank, .006, 24), box(.0125, .0006, .0016, k, [0, .0033, 0], null, .0002)), at, .5 + s * .335, .9), auf(group(box(.02, .0022, .021, M.alu, null, null, .003), rod([0, 0, 0], [0, .003, 0], .0062, M.steel, .0055, 20), rod([0, .003, 0], [0, .006, 0], .0042, M.steel, .004, 6)), at, .5 + s * .617, .95, .0042));
    // Zündschloss links, Kontrollleuchte, Alukappe um die Lenksäule
    g.add(rod([.9175, .915, -.0295], [.9175, .927, -.0295], .029, k, .029, 40), rod([.9175, .92, -.0295], [.9175, .932, -.0295], .0272, blank, .0255, 40), rod([.9175, .932, -.0295], [.9175, .938, -.0295], .0115, k, .0105, 24), box(.03, .008, .008, k, [.9235, .941, -.0295]));
    g.add(rod([.887, .915, .003], [.887, .9265, .003], .0098, M.chrome, .009, 24), rod([.887, .9265, .003], [.887, .9275, .003], .0075, k, .007, 20));
    const o = plate(shape([[.034, 0], [.03, .05], [.021, .09], [.01, .113], [-.003, .109], [-.022, .091], [-.047, .078], [-.071, .062], [-.086, .036], [-.09, 0], [-.086, -.036], [-.071, -.062], [-.047, -.078], [-.022, -.091], [-.003, -.109], [.01, -.113], [.021, -.09], [.03, -.05]], true), .01, std(0x9ea3a6, .5, .45), .004, 4), w = group(o, ...[-1, 1].map(s => rod([-.052, 0, s * .055], [-.052, .0075, s * .055], .006, M.steel, .005, 16)));
    o.rotation.x = Math.PI / 2; w.position.set(.842, .902, 0); w.rotation.z = .404; g.add(w);
    return g;
  }

  // Knieblech: ein Pressteil von Flügel zu Flügel, unten offen zum Motor, hinten rechts der Batteriedeckel
  shield(plain) {
    const m = this.schild, g = group(ende(TUNNEL.at(-1), M.black, .0018, 2.75)), re = haut(FLUEGEL, 1);
    for (const s of [-1, 1]) {
      const at = haut(FLUEGEL, s); g.add(net(at, 72, 44, m), tube([...reihe(8, i => at(0, .25 + .72 * i)), ...reihe(40, i => at(i, 1)), ...[.57, .5, .43].map(v => at(1, v))], .0036, m, 160));
      for (const [u, v] of [[.925, .51], [.6, .635]]) g.add(auf(group(rod([0, -.001, 0], [0, -.004, 0], .009, M.steel, .009, 20), rod([0, -.004, 0], [0, -.009, 0], .006, M.steel, .006, 6)), at, u, v));
    }
    const eck = (a, b, r, w) => g.add(tube(reihe(60, i => { const e = f => { const c = f(i * Math.PI * 2); return Math.sign(c) * Math.abs(c) ** .45; }; return re(.8 + a * e(Math.cos), .25 + b * e(Math.sin)); }), r, w, 120));
    eck(.1, .085, .0016, M.black); eck(.065, .045, .0026, m);
    g.add(auf(rod([0, .001, 0], [0, -.004, 0], .006, M.steel, .005, 16), re, .885, .25), auf(rod([0, .001, 0], [0, -.0045, 0], .0125, M.black, .011, 20), haut(FLUEGEL, -1), .855, .41));
    if (!plain) { // Schriftzug nur auf dem linken Flügel, dem Blech nachgebogen
      const at = haut(FLUEGEL, -1), h = new THREE.Object3D(), legen = (o, d) => {
        // Dreiecke halbieren, bis sie der Wölbung folgen
        const e = o.geometry.toNonIndexed().attributes.position, t = [], pos = []; for (let i = 0; i < e.count; i += 3) t.push([0, 1, 2].map(k => V(0, 0).fromBufferAttribute(e, i + k)));
        while (t.length) {
          const q = t.pop(), l = [0, 1, 2].map(k => q[k].distanceTo(q[(k + 1) % 3])), k = l.indexOf(Math.max(...l)), [a, b, c] = [q[k], q[(k + 1) % 3], q[(k + 2) % 3]], m = a.clone().lerp(b, .5);
          if (l[k] > .09) t.push([a, m, c], [m, b, c]); else for (const p of q) pos.push(...auf(h, at, .766 + .046 * p.x + .0215 * p.y, .6016 + .3 * p.x, d + p.z).position);
        }
        o.geometry = new THREE.BufferGeometry(); o.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.geometry.computeVertexNormals(); return o;
      };
      const r = new THREE.Shape(SCHRIFT[0]), v = new THREE.Shape(SCHRIFT[0]); v.holes = SCHRIFT.slice(1).map(q => new THREE.Path(q)); g.add(legen(plate(r, .0008, M.black, 0), .0012), legen(plate(v, .0024, blank, 0), .0022));
    }
    this.put('schild', g);
  }

  bars(lp, part, anbau) {
    const g = group(), bl = part('kblinker'), kb = this.tint(bl?.id || 'kb0', lac(0xe8e2cf)), bar = lp.bar, c = [LENK(.972), .972], k = M.black;
    const kurve = bar ? BARS[lp.look] : [[-.036, .014, 0], [-.044, .024, .06], [-.066, .04, .13], [-.09, .049, .1825], [-.137, .073, .3], [-.144, .077, .32]];
    const pts = s => kurve.map(([x, y, z]) => [c[0] + x, c[1] + y, s * z]);
    this.grips(g, pts, anbau, bar ? this.tint(lp.id, bar.col == null ? M.chrome : ano(bar.col), ano) : k);
    g.add(rod([LENK(.86), .86, 0], [LENK(.975), .975, 0], .0165, M.steel, .0165, 20), rod([LENK(.905), .905, 0], [LENK(.932), .932, 0], .026, k, .021, 24));
    if (bar) { // Zubehörlenker: Klemmbock statt Lenkerschale
      const h = group(); this.brace(h, lp.look, bar); h.position.set(c[0] - .887, c[1] - .918, 0); g.add(h);
      g.add(box(.05, .022, .1, k, [c[0] + .002, c[1] - .024, 0], null, .008)); for (const s of [-1, 1]) g.add(box(.036, .036, .022, k, [c[0], c[1], s * .034]), rod([c[0], c[1] + .016, s * .034], [c[0], c[1] + .022, s * .034], .006, M.steel, .006, 6));
    } else { // Lenkerschale: vorn tief heruntergezogen, Flügelrad-Emblem, Standlicht obenauf
      const m = this.tint(lp.id, M.plastic); m.side = THREE.DoubleSide;
      g.add(net(haut(SCHALE), 64, 42, m)); for (const s of [-1, 1]) g.add(rod([.768, 1.017, s * .143], [.764, 1.02, s * .1485], .0125, k, .0125, 20));
      const e = group(rod([0, -.004, 0], [0, .0025, 0], .0165, M.chrome, .0155, 32), rod([0, .0025, 0], [0, .003, 0], .0125, M.white, .0125, 28), box(.0014, .001, .02, M.red, [0, .0032, 0], [0, .5, 0], .0004));
      for (const s of [-1, 1]) for (const [y, l] of [[.0045, .0255], [-.001, .0235], [-.0065, .02]]) e.add(box(.0045, .0022, l, M.chrome, [y, .0005, s * l / 2], null, .001)); // Schwingen
      e.position.set(.8515, .9775, 0); e.rotation.z = -1.25; g.add(e);
      g.add(box(.032, .012, .05, k, [.805, 1.009, 0], [0, 0, -.1], .004), box(.013, .024, .042, M.white, [.8145, 1.019, 0], [0, 0, -.1], .005), box(.003, .0255, .0435, M.chrome, [.8065, 1.0195, 0], [0, 0, -.1], .001), box(.013, .024, .042, M.red, [.7985, 1.0205, 0], [0, 0, -.1], .005));
    }
    for (const s of [-1, 1]) g.add(tube([[c[0] + kurve[2][0] + .01, c[1] + kurve[2][1] - .012, s * kurve[2][2]], [.86, .965, s * .085], [.878, .94, s * .04], [.872, .905, s * .02]], .0034, k, 24), tube([[c[0] + kurve[2][0] + .014, c[1] + kurve[2][1] - .006, s * kurve[2][2]], [.862, .982, s * .095], [.884, .95, s * .05], [.88, .905, s * .03]], .0028, k, 24));
    if (bl?.id !== 'kbx') for (const s of [-1, 1]) { // Ochsenaugen an den Lenkerenden, leuchten nach vorn und hinten
      const [x, y, z] = pts(s).at(-1), e = [x - .006, y + .004, z + s * .036], o = bl?.look === 'klar' ? M.clear : M.orange, q = d => [e[0] + d, e[1], e[2]];
      g.add(rod([x, y, z], e, .0135, kb, .024, 24), varTube([q(-.021), q(-.007), q(.007), q(.021)], [[0, .033], [.25, .0365], [.75, .0365], [1, .033]], kb, 16, null, 36), cap(...q(.02), .0325, 1, o), cap(...q(-.02), .0325, -1, o));
    }
    const nd = group(box(.019, .002, .001, M.red, [.007, 0, 0], null, .0005)); nd.children[0].rotation.x = Math.PI / 2; nd.position.y = .003; this.needles = [nd];
    const d = group(rod([0, -.014, 0], [0, -.0075, 0], .0285, k, .0285, 40), rod([0, -.008, 0], [0, 0, 0], .0275, M.chrome, .0255, 40), mesh(new THREE.CircleGeometry(.0236, 40), gaugeMat('km/h', 100), [0, .0012, 0], [-Math.PI / 2, 0, -Math.PI / 2]), nd); d.position.set(.918, .9315, .0312); g.add(d);
    this.put('lenker', g); this.gauge(0, 0);
  }

  seat(p) {
    const o = { ...p.look }, f = this.farbe?.[p.id]; if (f != null) o.top = f;
    const top = o.top ?? o.col, m = o.step ? std(0xffffff, 0, .5, quilt(o.step, top, o.stitch)) : std(top, 0, .5, o.rib ? { bumpMap: ribTex(), bumpScale: 2.2 } : { roughnessMap: grain }), base = std(o.col, 0, .5, { roughnessMap: grain });
    // [x, oben, unten, Breite]
    const S = o.short ? [[.468, .828, .794, .115], [.462, .844, .778, .15], [.42, .847, .762, .19], [.33, .836, .747, .24], [.18, .822, .741, .264], [.08, .812, .741, .248], [.03, .804, .744, .21], [.012, .79, .755, .14]]
      : [[.468, .838, .802, .115], [.463, .853, .788, .15], [.425, .858, .772, .19], [.35, .853, .757, .23], [.26, .847, .748, .254], [.165, .845, .742, .264], [.04, .848, .741, .268], [-.05, .858, .742, .264], [-.105, .862, .75, .252], [-.128, .857, .767, .232], [-.137, .843, .785, .19]].map(([x, t, u, b]) => [x, o.fat ? t + .018 : t, u, b]);
    const L = (a, w, mt, n) => loft(a.map(([x, t, u, b]) => [x, (t + u) / 2, b + w, t - u + w, 4.4]), mt, n);
    const g = group(own(o.step ? stepUV(L(S, 0, m, { nx: 60, nt: 64 }), 60, 64) : L(S, 0, m, { nx: 60, nt: 48 }), m));
    if (o.top != null && (o.step || o.rib)) g.add(own(L(S.map(([x, t, u, b], i) => [x + (i ? i === S.length - 1 ? -.003 : 0 : .003), u + (t - u) * .55, u, b]), .004, base, { nx: 50, nt: 40 }), base));
    if (!o.short) g.add(own(L([.165, .154, .143].map(x => [x, .846 + (o.fat ? .018 : 0), .74, .268]), .007, base, { nx: 6, nt: 48 }), base));
    this.put('sitz', g);
  }

  rear(part, anbau) {
    const g = group(), hp = part('kheck'), hk = this.tint(hp?.id || 'kh0', M.black), tp = part('ktraeger') || PARTS.kt1, x = -.372, y = .481;
    g.add(rod([-.27, .485, 0], [x + .054, y, 0], .036, hk, .048, 28));
    if (hp?.look === 'rund') {
      g.add(rod([x + .056, y, 0], [x - .024, y, 0], .046, hk, .052, 36), rod([x - .024, y, 0], [x - .04, y, 0], .049, M.smoke, .046, 36));
      for (const [r, n] of [[.038, 18], [.024, 12], [.01, 5]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283; g.add(rod([x - .039, y + Math.sin(a) * r, Math.cos(a) * r], [x - .042, y + Math.sin(a) * r, Math.cos(a) * r], .0045, M.led, .0035, 8)); }
    } else g.add(rod([x + .056, y, 0], [x, y, 0], .049, hk, .0535, 40), rod([x, y, 0], [x - .03, y, 0], .056, M.red, .0645, 40), rod([x - .03, y, 0], [x - .064, y, 0], .0645, M.red, .057, 40), rod([x - .064, y, 0], [x - .071, y, 0], .057, M.red, .048, 40));
    if (anbau.includes('kennzeichen')) { const h = group(box(.004, .134, .109, M.black, null, null, .001), mesh(new THREE.PlaneGeometry(.105, .13), plateMat('KR2'), [-.0032, 0, 0], [0, -Math.PI / 2, 0])); h.position.set(-.35, .352, 0); h.rotation.z = -.1; g.add(h); }
    if (tp.id !== 'kt0') { // Gepäckträger: zwei gummierte Holme, verchromte Bügel oben und unten
      const m = this.tint(tp.id, lac(tp.look?.col ?? 0x1a1b1d)), c = M.chrome, A = [-.135, .752], B = [-.338, .575], q = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
      for (const s of [-1, 1]) g.add(rod([...q(.04), s * .058], [...q(.96), s * .058], .0085, m, .0085, 16), rod([...q(.12), s * .058], [q(.12)[0] - .02, q(.12)[1] - .055, s * .07], .008, M.black), rod([...q(.72), s * .058], [q(.72)[0] + .015, q(.72)[1] - .05, s * .062], .008, M.black));
      for (const t of [.12, .72]) g.add(rod([...q(t), -.066], [...q(t), .066], .008, c, .008, 16));
      g.add(tube([[...q(.05), -.058], [...q(-.06), -.056], [A[0] + .012, A[1] + .055, -.03], [A[0] + .012, A[1] + .058, .03], [...q(-.06), .056], [...q(.05), .058]], .0062, c, 50, .4), tube([[...q(.95), -.058], [...q(1.05), -.056], [B[0] - .045, B[1] + .012, -.03], [B[0] - .045, B[1] + .012, .03], [...q(1.05), .056], [...q(.95), .058]], .0062, c, 50, .4));
      g.add(box(.29, .003, .024, M.rubber, [(A[0] + B[0]) / 2 - .008, (A[1] + B[1]) / 2 + .014, 0], [0, 0, Math.atan2(A[1] - B[1], A[0] - B[0])]));
      if (tp.look?.xl) for (const s of [-1, 1]) g.add(tube([[...q(.1), s * .066], [-.185, .84, s * .085], [-.2, .93, s * .08], [-.202, .955, s * .05], [-.202, .957, 0]], .0075, c, 40, .4));
    }
    if (anbau.includes('kleisten')) for (const s of [-1, 1]) g.add(tube([[.56, .288, s * .13], [.574, .288, s * .208], [.6, .288, s * .23], [.66, .288, s * .24], [.86, .288, s * .226]], .0055, M.chrome, 40), ...[.62, .74, .84].map(a => rod([a, .288, s * .234], [a, .288, s * .243], .004, M.steel)));
    this.put('blech', g);
  }
}
