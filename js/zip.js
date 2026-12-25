// Piaggio Zip Typ 1 (Fast Rider, 1996 bis 2000): luftgekühlter Zweitakter, Räder mit 10 Zoll.
// Seitenlinien aus dem Museumsfoto auf Wikimedia Commons abgenommen, Maßstab: Radstand 1200 mm. Motor und Schwinge teilt sie sich mit der Aerox.
import * as THREE from 'three';
import { PARTS, serie } from './catalog.js';
import { V, mesh, group, rod, tube, varTube, shape, plate, rrect, box, loft, haut, net, latheZ, guard, canvasTex, bake, curve } from './geo.js';
import { BUILD, M, std, ano, lac, own, script, plateMat, grain } from './bike.js';
import { Aerox, XBUILD, XMOUNT, LENKER, rad, carbon, dop, reihe, weich, paar } from './aerox.js';

const VR = [1.2, .207], HR = [0, .207], TIEF = .042, LAGER = [.46, .35]; // TIEF: so viel sitzt der Triebsatz tiefer als in der Aerox
const gabel = y => VR[0] + .005 - .46 * (y - VR[1]);
export const mix = (a, b, t) => a + (b - a) * t;

// Querschnitte [Lauf, x, y, z, ...] der rechten Seite
// Beinschild: Mitte, Falz, Schulter, Flanke, Hinterkante; Lauf von oben nach unten
const SCHILD = [
  [0, .938, .957, 0, .93, .955, .055, .915, .949, .1, .903, .937, .126, .9, .925, .133],
  [.06, .975, .934, 0, .966, .93, .062, .944, .918, .122, .924, .902, .146, .914, .892, .15],
  [.3, 1.069, .829, 0, 1.058, .824, .07, 1.028, .81, .136, .985, .794, .163, .958, .79, .167],
  [.55, 1.152, .706, 0, 1.139, .702, .077, 1.104, .692, .145, 1.05, .68, .172, 1.018, .676, .175],
  [.75, 1.2, .627, 0, 1.187, .624, .081, 1.148, .614, .149, 1.088, .602, .177, 1.05, .598, .181],
  [.86, 1.214, .584, 0, 1.2, .582, .083, 1.16, .572, .149, 1.1, .56, .178, 1.054, .554, .184],
  [.94, 1.193, .553, 0, 1.18, .552, .086, 1.148, .54, .142, 1.1, .528, .174, 1.048, .521, .185],
  [1, 1.163, .531, 0, 1.152, .53, .088, 1.13, .508, .13, 1.092, .496, .168, 1.04, .49, .186],
];
// Schenkel neben dem Vorderrad: Radhauskante bis Trittbrett
const SCHENKEL = [
  [0, 1.163, .531, 0, 1.152, .53, .088, 1.13, .508, .13, 1.092, .496, .168, 1.04, .49, .186], [.12, 1.142, .5, .072, 1.13, .492, .11, 1.112, .48, .145, 1.07, .468, .176, 1.026, .46, .188],
  [.35, 1.099, .449, .102, 1.088, .445, .135, 1.07, .438, .162, 1.035, .428, .182, .998, .412, .189], [.62, 1.03, .366, .113, 1.02, .365, .146, 1.003, .362, .17, .975, .356, .187, .952, .347, .19],
  [.85, .952, .276, .118, .944, .279, .15, .931, .285, .172, .914, .294, .186, .9, .304, .189], [1, .901, .226, .118, .896, .232, .145, .89, .245, .168, .884, .264, .183, .878, .284, .186],
];
const INNEN = [[0, .858, .925], [.1, .868, .86], [.28, .872, .79], [.42, .888, .722], [.56, .916, .64], [.64, .932, .596], [.68, .93, .565], [.74, .908, .515], [.83, .878, .45], [.92, .845, .37], [1, .812, .309]]; // Innenseite in der Mitte
// Trittbrett: Mitte, Rand, Kante, Seitenstreifen, Unterkante; Lauf von vorn nach hinten
const TRITT = [
  [0, .81, .308, 0, .83, .305, .1, .855, .3, .165, .878, .284, .186, .893, .25, .172, .901, .226, .14], [.15, .77, .308, 0, .78, .305, .1, .79, .297, .168, .8, .28, .189, .805, .245, .185, .81, .219, .165],
  [.5, .69, .311, 0, .69, .308, .1, .69, .298, .17, .69, .277, .19, .69, .243, .187, .69, .214, .165], [.85, .6, .319, 0, .6, .315, .1, .592, .303, .17, .585, .281, .189, .582, .248, .186, .58, .222, .165], [1, .555, .325, 0, .555, .322, .1, .55, .308, .17, .545, .286, .188, .54, .255, .185, .538, .229, .165],
];
// Lackiertes Heck: Spalten von der Sitzkante bis zur Trennlinie; Lauf von der Mitte vorn um die Ecke nach hinten
const HECK = [
  [0, .592, .717, 0, .54, .678, 0, .508, .605, 0, .504, .541, 0, .519, .478, 0, .546, .426, 0], [.1, .588, .717, .06, .535, .677, .055, .502, .605, .055, .497, .541, .058, .512, .478, .065, .54, .426, .072],
  [.2, .556, .713, .108, .508, .674, .098, .476, .604, .096, .47, .541, .102, .484, .479, .114, .51, .428, .127], [.31, .49, .702, .136, .452, .664, .126, .426, .601, .125, .418, .542, .132, .428, .484, .146, .45, .443, .158],
  [.46, .36, .678, .146, .342, .645, .147, .328, .6, .15, .318, .558, .157, .316, .52, .165, .32, .49, .17], [.64, .222, .684, .147, .206, .656, .157, .192, .63, .163, .18, .602, .168, .168, .575, .172, .161, .551, .174],
  [.82, .085, .729, .134, .072, .71, .148, .06, .688, .156, .05, .662, .161, .044, .634, .163, .042, .61, .163], [.94, .0, .748, .118, -.01, .735, .132, -.018, .716, .142, -.024, .692, .148, -.028, .668, .151, -.03, .642, .152], [1, -.03, .752, .108, -.036, .742, .12, -.04, .725, .13, -.043, .702, .138, -.044, .675, .142, -.044, .647, .143],
];
// Graues Unterteil mit Hüfte und Fersenmulde
const HUEFTE = [
  [0, .546, .426, 0, .553, .395, 0, .565, .35, 0, .584, .312, 0, .59, .3, 0, .59, .29, 0], [.08, .54, .426, .072, .548, .395, .074, .56, .35, .08, .58, .312, .09, .585, .298, .1, .585, .285, .11],
  [.17, .51, .428, .127, .518, .395, .13, .532, .35, .14, .55, .31, .158, .556, .286, .184, .55, .235, .165], [.28, .45, .443, .158, .452, .405, .162, .455, .355, .168, .458, .31, .178, .455, .28, .184, .448, .247, .168],
  [.45, .32, .49, .17, .318, .46, .186, .316, .425, .192, .314, .39, .189, .314, .355, .181, .315, .312, .168], [.65, .161, .551, .174, .158, .525, .178, .155, .5, .179, .153, .475, .177, .152, .45, .172, .151, .42, .162],
  [.84, .042, .61, .163, .04, .588, .163, .038, .565, .161, .036, .54, .158, .035, .518, .155, .034, .495, .15], [1, -.044, .647, .143, -.043, .628, .143, -.041, .605, .142, -.038, .58, .139, -.035, .555, .135, -.032, .53, .129],
];
// Leuchten am Heck: Spalten oben, Bauch, unten; Lauf von der Seite um die Ecke bis zur Mitte
const LEUCHTE = [
  [0, -.044, .69, .141, -.052, .636, .144, -.044, .578, .137], [.3, -.078, .7, .124, -.093, .64, .129, -.066, .582, .12], [.52, -.096, .705, .093, -.122, .64, .098, -.083, .585, .09], [.7, -.106, .708, .058, -.134, .641, .061, -.092, .586, .056], [1, -.111, .71, 0, -.141, .641, 0, -.097, .586, 0],
];
const NASE = [ // Kotflügel: Grat, Schulter, Kante; Lauf von der Spitze nach hinten
  [0, 1.368, .406, 0, 1.362, .404, .02, 1.35, .4, .032], [.18, 1.337, .443, 0, 1.327, .433, .044, 1.303, .397, .064], [.45, 1.258, .5, 0, 1.248, .485, .06, 1.228, .4, .082], [.72, 1.172, .528, 0, 1.162, .505, .068, 1.14, .398, .09], [1, 1.08, .515, 0, 1.075, .48, .07, 1.032, .366, .09],
];
// Lenkerverkleidung: Ring ab Hals hinten über Hals vorn, Lampe, Haube, Tacho nach hinten; Lauf von der Mitte nach außen
const KOPF = [
  [0, .846, .92, .897, .926, .948, .955, .984, .985, .972, 1.04, .938, 1.08, .884, 1.112, .795, 1.098, .8, 1.02], [.36, .846, .934, .893, .942, .942, .962, .972, .992, .961, 1.042, .93, 1.078, .878, 1.108, .788, 1.096, .794, 1.022],
  [.5, .84, .97, .884, .974, .918, .982, .944, 1.004, .936, 1.043, .909, 1.075, .864, 1.103, .776, 1.094, .784, 1.028], [.72, .808, .998, .842, 1, .868, 1.006, .886, 1.022, .882, 1.048, .865, 1.07, .832, 1.093, .752, 1.09, .762, 1.034], [1, .765, 1.012, .79, 1.012, .808, 1.016, .818, 1.03, .817, 1.048, .808, 1.066, .79, 1.082, .73, 1.084, .738, 1.04],
].map(([t, ...r]) => [t, ...[...r, r[0], r[1]].flatMap((x, i, a) => (i % 2 ? [] : [x, a[i + 1], t * .205]))]);

// Fersenmulde: hinten rund, nach vorn offen
const mulde = (x, y) => weich(.0, .02, x - .318) * weich(0, .014, y - (.318 + .1 * Math.max(0, .4 - x))) * weich(0, .012, .424 - y + .12 * Math.min(0, x - .37)) * (1 - weich(.5, .56, x));
// Wulst über dem Motor: setzt sich nach hinten mit einer klaren Kante vom Heck ab
const wulst = (x, y) => { const k = .492 - 1.1 * Math.max(0, x - .19) ** 1.6 - 5 * Math.max(0, .19 - x) ** 1.7; return weich(0, .02, k - y) * weich(.05, .12, x) * (1 - weich(.42, .56, x)); };
const huefte = s => { const h = haut(HUEFTE, s); return (u, v) => { const p = h(u, v); return [p[0], p[1], p[2] + s * (.013 * wulst(p[0], p[1]) - .03 * mulde(p[0], p[1]))]; }; };
const heck = s => { const h = haut(HECK, s); return (u, v, d = 0) => { const p = h(u, v); return [p[0] + (u < .2 ? d * (1 - u / .2) : 0), p[1], p[2] + s * d]; }; };

// Zylinderteile der Simson-Werkstatt, verkleinert auf den kleinen Piaggio-Fuß
const klein = g => { g.scale.set(.74, .87, .74); return g; };
// geprägtes Zeichen: helle Kante über dunkler Kante
const _sito = {}, sitoLogo = (hell = '#6f7476', dunkel = '#0c0d0e') => _sito[hell] ||= canvasTex(420, 300, c => {
  c.lineWidth = 9; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 92px "Barlow Condensed", sans-serif';
  for (const [d, f] of [[5, dunkel], [0, hell]]) {
    c.strokeStyle = c.fillStyle = f; for (const [a, b] of [[3.5, 5.93], [.36, 2.78]]) { c.beginPath(); c.arc(210 + d, 150 + d, 122, a, b); c.stroke(); }
    c.strokeRect(18 + d, 98 + d, 384, 104); c.fillText('SITO PLUS', 210 + d, 156 + d, 350);
  }
});
// Sito Plus nach dem Produktfoto: runde Dose, ovaler Hitzeschild mit Mulde, Schlitz und geprägtem Schriftzug, Haltearm oben, Endrohr hinten
const sitoPlus = () => {
  const k = M.blackHot, A = [.17, .322], B = [-.17, .414], R = .061, L = .174, sm = dop(std(0x36393a, .15, .42)), t = group(), pl = .013;
  const dose = latheZ([[.001, -L], [.024, -L + .002], [.042, -L + .012], [R - .002, -L + .034], [R, -L + .046], [R + .0012, -L + .047], [R + .0012, -L + .05], [R, -L + .051], [R, L - .051], [R + .0012, L - .05], [R + .0012, L - .047], [R, L - .046], [R - .002, L - .034], [.042, L - .012], [.024, L - .002], [.001, L]], k, 72); dose.rotation.y = Math.PI / 2;
  const schlitz = (x, y) => { const u = (x - .04) * .97 - (y - .008) * .24, v = (x - .04) * .24 + (y - .008) * .97; return Math.hypot(u / .043, v / .0125); };
  const hoch = (x, y) => { const r = Math.hypot(x / .168, y / .056), rund = Math.sqrt(R * R - y * y) + .0016; return rund + pl * weich(1, .84, r) - .011 * weich(.74, .62, r) - .016 * weich(1, .7, schlitz(x, y)); };
  const el = (rx, ry, x0, y0, dreh, dz) => (u, v) => { const a = u * 2 * Math.PI, X = Math.cos(a) * rx * v, Y = Math.sin(a) * ry * v, x = x0 + X * Math.cos(dreh) - Y * Math.sin(dreh), y = y0 + X * Math.sin(dreh) + Y * Math.cos(dreh); return [x, y, hoch(x, y) + dz]; };
  t.add(dose, own(net(el(.168, .056, 0, 0, 0, 0), 120, 60, sm), sm), net(el(.037, .0098, .04, .008, -.24, .0022), 48, 10, M.black));
  for (const [x, y] of [[-.062, .012], [.136, -.002]]) { const z = hoch(x, y); t.add(rod([x, y, z - .006], [x, y, z + .004], .0105, M.black, .0085, 28), rod([x, y, z], [x, y, z + .0052], .0045, M.steel, .0045, 6)); }
  const z = hoch(-.018, -.012), sl = std(0xffffff, .1, .5, { transparent: true, map: sitoLogo() }), q = own(mesh(new THREE.PlaneGeometry(.042, .03), sl), sl); q.castShadow = false; q.position.set(-.018, -.012, z + .0012); t.add(q);
  t.add(rod([-L + .012, -.022, 0], [-L - .026, -.027, .004], .0115, k, .0115, 32), rod([-L - .0255, -.0269, .004], [-L - .0265, -.027, .004], .009, M.black, .009, 32));
  const arm = plate(shape([[-.05, .05], [.05, .05], [.03, .085], [.034, .128], [.012, .136], [-.03, .1]], true), .012, k, .003); arm.position.z = -.03; t.add(arm, rod([.022, .128, -.045], [.022, .128, -.005], .0125, k, .0125, 28), rod([.022, .128, -.0046], [.022, .128, -.0044], .006, M.black, .006, 20)); // Haltearm mit Buchse
  t.position.set(0, (A[1] + B[1]) / 2, .182); t.rotation.z = Math.atan2(A[1] - B[1], A[0] - B[0]);
  return group(box(.05, .007, .06, M.steel, [.433, .27, 0], [0, 0, .09], .003), tube([[.436, .273, 0], [.446, .25, .006], [.44, .222, .035], [.4, .228, .09], [.33, .25, .14], [.26, .278, .168], [.15, .327, .182]], .0135, k, 50), t, box(.03, .05, .012, k, [.05, .36, .14]));
};
// Sito Plus für Runner/NRG/Zip (S0572) nach dem Produktfoto: schwarzer Resonanzbauch, silberner Hitzeschild, fester Endtopf aus Edelstahl mit krummem Endrohr
const sitoBauch = () => {
  const k = M.blackHot, A = [.2, .325], B = [-.2, .372], t = group(), FL = .9; // Bauch seitlich etwas flacher
  const form = new THREE.CatmullRomCurve3([[-.12, .034], [-.085, .04], [-.03, .057], [.03, .071], [.085, .074], [.13, .064], [.165, .044], [.185, .022], [.19, .0135]].map(q => V(q[0], q[1], 0))), pr = form.getPoints(70).map(q => [q.y, q.x]);
  const r = x => { const i = Math.min(pr.length - 1, Math.max(1, pr.findIndex(q => q[1] >= x))), [a, b] = [pr[i - 1], pr[i]]; return a[0] + (b[0] - a[0]) * (x - a[1]) / (b[1] - a[1]); };
  const bauch = latheZ(pr, k, 80); bauch.rotation.y = Math.PI / 2; bauch.scale.x = FL; t.add(bauch);
  const cx = .075, RX = .1, RY = .058, ed = Math.hypot, sm = dop(std(0xb6babd, .6, .34));
  const hoch = (x, y) => { const X = (x - cx) / RX, Y = y / RY, d = ed(X, Y), m = ed((X + .22) / .8, (Y + .12) / .86), n = ed((X + .3) / .98, (Y + .1) / 1.02), R = r(x); // zwei Bögen, vorn scharf, nach hinten auslaufend
    return FL * Math.sqrt(Math.max(0, R * R - y * y)) + .003 + .011 * weich(1, .72, d) - weich(-.55, .35, X) * (.0075 * weich(1.03, .9, m) + .0035 * weich(1.03, .93, n)); };
  t.add(own(net((u, v) => { const a = u * 2 * Math.PI, x = cx + Math.cos(a) * RX * v, y = Math.sin(a) * RY * v; return [x, y, hoch(x, y)]; }, 140, 70, sm), sm));
  for (const [x, y] of [[.035, -.002], [.143, .01]]) { const z = hoch(x, y); t.add(rod([x, y, z - .004], [x, y, z + .0035], .0098, M.black, .008, 28), rod([x, y, z], [x, y, z + .0046], .0042, M.steel, .0042, 6)); }
  const L = sitoLogo('#74797c', '#eef0f1'), lx = .118, ly = .03; t.add(bild((u, v) => { const X = (u - .5) * .026, Y = (.5 - v) * .0186, x = lx + X * .97 + Y * .24, y = ly - X * .24 + Y * .97; return [x, y, hoch(x, y) + .0008]; }, L, { metalness: .5 }));
  // Endtopf: Edelstahlhülse mit geprägtem Zeichen, schwarze Kappen
  const D = .05, a = -.245, b = -.108, st = std(0xc3c7c9, .9, .27);
  t.add(own(rod([a, 0, 0], [b, 0, 0], D, st, D, 72), st), rod([b, 0, 0], [b + .006, 0, 0], D + .0008, k, .036, 60), rod([a - .008, 0, 0], [a, 0, 0], .041, k, D + .0012, 60), rod([a, 0, 0], [a + .005, 0, 0], D + .0012, k, D + .0012, 60));
  t.add(bild((u, v) => { const w = .5 + (.5 - v) * 1.15, R = D + .0005; return [-.178 + (u - .5) * .086, Math.sin(w) * R, Math.cos(w) * R]; }, L, { metalness: .7, roughness: .3 }));
  t.add(tube([[a, .008, 0], [a - .022, .009, 0], [a - .042, -.002, .002], [a - .054, -.024, .004]], .0125, k, 40), rod([a - .0535, -.0232, .004], [a - .0543, -.0247, .004], .0105, M.black, .0105, 28));
  const arm = plate(shape([[.0, .05], [.09, .055], [.075, .085], [.078, .118], [.055, .126], [.025, .095]], true), .012, k, .003); arm.position.z = -.03; t.add(arm, rod([.066, .118, -.045], [.066, .118, -.005], .0125, k, .0125, 28));
  t.position.set(0, (A[1] + B[1]) / 2, .182); t.rotation.z = Math.atan2(A[1] - B[1], A[0] - B[0]);
  const fl = group(rod([0, -.003, 0], [0, .003, 0], .021, M.steel, .021, 6), rod([.015, -.007, 0], [.015, .007, 0], .004, M.steel, .004, 6), rod([-.015, -.007, 0], [-.015, .007, 0], .004, M.steel, .004, 6)); fl.position.set(.4, .228, .09); fl.quaternion.setFromUnitVectors(V(0, 1, 0), V(-.62, .1, .78).normalize());
  return group(box(.05, .007, .06, M.steel, [.433, .27, 0], [0, 0, .09], .003), tube([[.436, .273, 0], [.446, .25, .006], [.44, .222, .035], [.4, .228, .09], [.34, .25, .14], [.27, .295, .17], [.185, .3265, .182]], .0135, k, 60), t, fl, box(.03, .05, .012, k, [.05, .36, .14]));
};
export const ZBUILD = {
  ...XBUILD, zylinder: p => klein(BUILD.zylinder(p)), kopf: p => klein(BUILD.kopf(p)),
  auspuff(p, esd) {
    if (p.look.topf === 'sitoplus') return sitoPlus();
    if (p.look.topf === 'sitobauch') return sitoBauch();
    if (p.look.topf !== 'zip') return XBUILD.auspuff(p, esd);
    // Serientopf: schwarze Dose mit grauem Hitzeschild und drei Schrauben
    const k = M.blackHot, A = [.17, .316], B = [-.17, .418], w = Math.atan2(B[1] - A[1], B[0] - A[0]), t = group(plate(rrect(.36, .108, .05), .092, k, .034, 8)), sm = std(0x6d7174, .55, .5);
    t.add(own(plate(shape([[-.165, -.03], [-.12, -.05], [.1, -.05], [.168, -.036], [.172, .03], [.15, .046], [-.09, .05], [-.16, .02]], true), .02, sm, .008, 5), sm)); t.children[1].position.z = .046;
    for (const [x, y] of [[-.135, -.022], [.13, -.03], [.14, .024]]) t.add(rod([x, y, .05], [x, y, .0585], .008, M.steel, .008, 6));
    t.add(box(.04, .1, .094, k, [.165, .004, 0], null, .02), rod([.17, .03, 0], [.2, .03, .004], .0095, M.steel, .0095, 20)); t.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, .185); t.rotation.z = w;
    return group(box(.05, .007, .06, M.steel, [.433, .27, 0], [0, 0, .09], .003), tube([[.436, .273, 0], [.446, .25, .006], [.44, .222, .035], [.4, .228, .09], [.33, .25, .14], [.26, .274, .17], [.16, .308, .185]], .0135, k, 50), t, box(.03, .05, .012, M.steel, [.05, .36, .14]));
  },
};

// Ohne Kennzeichenhalter sieht man von hinten unter das Heck: schwarze Seitenwände innen und ein Dach überm Rad
export const radhaus = (seiten, leuchten, breit, m) => group(...paar(s => { const h = haut(seiten, s); return net((x, v) => { const q = h(x, v); return [q[0] - .006 * (1 - x), q[1], q[2] - s * Math.min(.007, Math.abs(q[2]))]; }, 40, 24, m); }),
  net((x, v) => { const s = x < .5 ? -1 : 1, q = Math.abs(x * 2 - 1), a = haut(leuchten, s)(1 - q, 1); return [mix(a[0] + .004, .16, v), mix(a[1] + .003, .6, v) - .04 * Math.sin(Math.PI * v), s * mix(Math.abs(a[2]) - .006 * q, breit * q, v)]; }, 40, 24, m));

export class Zip extends Aerox {
  // Abweichungen der Unterklasse: Art der Teile, Versatz von Gabel und Lenker nach vorn, Spiegelfuß [x, y, z, hoch, außen]
  get art() { return 'zip'; }
  get dx() { return 0; }
  get fuss() { return [.79, 1.085, .175, .12, .115]; }
  mountOf(p) {
    const m = XMOUNT[p.slot], t = ([x, y, z]) => [x, y - TIEF, z];
    return { ...m, at: t(m.at), bolts: m.bolts.map(t), ghost: ['zylinder', 'kopf', 'zuendung'].includes(p.slot) ? [...m.ghost, 'haube', 'deckelR'] : m.ghost };
  }
  gauge(kmh) { if (this.needles[0]) this.needles[0].rotation.y = Math.PI * (.5 - Math.min(kmh, 84) / 80); } // Fächertacho bis 80
  bauteil(slot, p) { return ZBUILD[slot](p, this.topf); }
  setPart(slot, id) { return this.put(slot, XMOUNT[slot].put(bake(this.bauteil(slot, PARTS[id])), PARTS[id]), this.trieb); }

  fixed() {
    const b = this.body, k = M.black, L = this.lid = group(), T = this.trieb = group(), add = (...x) => b.add(...x), u = dop(M.plastic.clone());
    dop(this.paintPlain); const p = this.paintPlain, mv = this.mv = dop(std(0x282a2d, 0, .6, { roughnessMap: grain })), linie = std(0x08090a, 0, .8);
    // Beinschild mit Schenkeln
    add(...paar(s => net(haut(SCHILD, s), 48, 72, p)), ...paar(s => net(haut(SCHENKEL, s), 48, 30, p)));
    const rand = s => { const a = haut(SCHILD, s), c = haut(SCHENKEL, s); return t => (t < .62 ? a(t / .62, 1) : c((t - .62) / .38, 1)); }, mitte = new THREE.CatmullRomCurve3(INNEN.map(q => V(q[1], q[2], q[0]))), M_ = t => { let i = 1; while (i < INNEN.length - 1 && INNEN[i][0] < t) i++; return mitte.getPoint((i - 1 + (t - INNEN[i - 1][0]) / (INNEN[i][0] - INNEN[i - 1][0])) / (INNEN.length - 1)); };
    for (const s of [1, -1]) {
      const r = rand(s), h = haut(SCHILD, s), c = haut(SCHENKEL, s);
      add(net((w, t) => { const a = r(t), m = M_(t), f = 1 - (1 - w) ** 3; return [mix(a[0], m.x, f), mix(a[1], m.y, f), a[2] * (1 - w)]; }, 30, 80, u), tube(reihe(60, t => r(t)), .0042, u, 120)); // Innenseite mit Gummikante
      add(tube(reihe(40, t => { const q = h(.02 + t * .72, .25); return [q[0] + .0004, q[1], q[2]]; }), .0011, linie, 80), tube(reihe(30, t => c(.1 + .9 * t, 0)), .003, p, 60)); // Falz der Mittelplatte
      add(net((x, v) => { const e = c(.1 + .9 * v, 0); return [e[0] - .035 * x, e[1] + .02 * x, e[2] * (1 - x)]; }, 8, 24, k)); // Radhaus
      const q = h(.71, .17); add(rod([q[0] - .004, q[1], q[2]], [q[0] + .003, q[1] + .002, q[2]], .0075, k, .0065, 20)); // Schrauben neben dem Schriftzug
    }
    { const o = (x, d) => { const s = x < 0 ? -1 : 1, q = haut(SCHILD, s)(0, Math.abs(x)); return [q[0] - d, q[1] - d * .1, q[2] * (1 - d)]; }, i = M_(0); add(net((x, v) => { const e = o(x * 2 - 1, 0); return [mix(e[0], i.x, v), mix(e[1], i.y, v), e[2] * (1 - v * .12)]; }, 40, 6, u)); } // Oberseite unter dem Lenker
    add(rod([.88, .868, .045], [.862, .866, .045], .013, M.steel, .012, 28), tube([[.582, .68, 0], [.61, .672, 0], [.618, .645, 0], [.6, .63, 0]], .008, k, 20)); // Zündschloss, Taschenhaken
    // Lufteinlass: vier Lamellen mit dunklem Schlitz, darüber PIAGGIO
    { const h = haut(SCHILD, 1), P = (t, z) => { let v = Math.abs(z) / .33; const q = h(t, Math.min(.3, v)); return [q[0], q[1], z]; };
      for (let i = 0; i < 4; i++) { const t = .765 + i * .026, z = .05 + i * .002; add(tube(reihe(16, x => P(t, (x * 2 - 1) * z)), .0036, k, 30), tube(reihe(20, x => { const e = P(t - .011, (x * 2 - 1) * (z + .016)); return [e[0] + .001, e[1], e[2]]; }), .0038, p, 40)); } }
    add(rod([gabel(.5), .5, 0], [gabel(.93), .93, 0], .021, k), box(.1, .16, .18, k, [1.08, .62, 0], [0, 0, .4], .03), tube([[.93, .36, 0], [.8, .255, 0], [.6, .25, 0], [.5, .32, 0]], .024, k, 24));
    // Trittbrett mit eingeprägten Rillen, Unterboden
    this.boden = group(...paar(s => net(haut(TRITT, s), 60, 40, mv)), net((x, v) => { const q = haut(TRITT, x < .5 ? -1 : 1)(v, 1); return [q[0], q[1] + .003, q[2] * Math.abs(x * 2 - 1)]; }, 8, 20, k));
    for (const s of [1, -1]) { const h = haut(TRITT, s), v = z => z / .3 * .5; for (const t of [.2, .36, .52, .68, .82]) this.boden.add(tube(reihe(12, x => { const q = h(t + .05 * x * x, v(.02 + .13 * x) * 1.3); return [q[0], q[1] + .0002, q[2]]; }), .0016, linie, 20)); for (const y of [.2, .31]) this.boden.add(tube(reihe(20, x => { const q = h(.12 + .76 * x, y); return [q[0], q[1] + .0002, q[2]]; }), .0016, linie, 30)); }
    add(this.boden);

    // Heck hebt beim Schrauben mit der Sitzbank ab
    L.add(...paar(s => net(heck(s), 90, 40, p)), ...paar(s => tube(reihe(50, i => heck(s)(i, 0)), .003, p, 90)));
    for (const s of [1, -1]) { // dunkle Blende um die Leuchte, Rückstrahler an der Seite
      const h = haut(HECK, s), l = haut(LEUCHTE, s);
      L.add(net((x, v) => { const a = h(.94 + .06 * v, 0), e = [.03, .745, .1 * s]; return [mix(a[0], e[0], x), mix(a[1], e[1], x) - .002, mix(a[2], 0, x)]; }, 10, 8, u));
      L.add(net((x, v) => { const a = v < .3 ? h(1, v / .3 * .5) : l(0, (v - .3) / .7), o = v < .3 ? h(1, v / .3 * .5) : l(0, (v - .3) / .7); return x ? a : [o[0] + .006, o[1], o[2] - s * .002]; }, 1, 20, mv));
      L.add(net((x, v) => { const a = l(x, 0), o = x < .3 ? h(1, .5 * (1 - x / .3)) : [mix(-.03, -.066, (x - .3) / .7), .752, s * .108 * (1 - (x - .3) / .7)]; return [mix(a[0], o[0], v) - .006 * Math.sin(Math.PI * v), mix(a[1], o[1], v) + .003 * Math.sin(Math.PI * v), mix(a[2], o[2], v)]; }, 40, 10, mv)); // Kappe über der Leuchte
      L.add(net((x, v) => { const a = l(x, 1); return [mix(a[0], -.03, v), mix(a[1], .532, v), mix(a[2], s * .128 * (1 - x), v)]; }, 24, 6, mv)); // Boden unter der Leuchte
    }
    L.add(net((x, v) => { const q = [mix(-.03, -.066, 1 - Math.abs(x * 2 - 1)), .752, (x * 2 - 1) * .108]; return [mix(q[0], .06, v), mix(q[1], .73, v), q[2]]; }, 20, 4, mv)); // Deck hinter der Sitzbank
    add(L);

    this.triebsatz(T);
    this.legs.position.y = 0; bake(b, [L, T, this.legs, this.boden]); bake(L); bake(T, [this.kick, this.slots.haube]); bake(this.kick); bake(this.legs);
  }
  // Triebsatz mit Gebläsehaube
  triebsatz(T) {
    const k = M.black; this.motorblock(T);
    T.add(box(.05, .05, .045, k, [.27, .425, .02]), guard(HR[0], .249, .236, 28, 142, .11, dop(M.plastic.clone())));
    const H = group(loft([[.372, .325, .1, .1, 4], [.38, .328, .142, .142, 5], [.45, .33, .142, .142, 5], [.505, .335, .13, .13, 5], [.515, .335, .11, .11, 4]], M.plastic, { nx: 20, nt: 40 }), rod([.44, .4, 0], [.44, .406, 0], .012, k, .012, 20)); this.put('haube', H, T); this.body.add(T);
  }

  shake(amp, t) { super.shake(amp, t); const [v, h] = this.tief || [0, 0]; this.body.rotation.z = -Math.atan((v - h) / (VR[0] + this.dx)); }

  style(o, anbau) {
    const key = JSON.stringify([o, anbau, this.farbe]); if (key === this.styleKey) return; this.styleKey = key;
    const P = k => PARTS[anbau.find(id => PARTS[id]?.slot === k)] || PARTS[o[k]] || serie(k, this.art), l = P('lack'), pl = this.paintPlain;
    pl.metalness = l.metal ? .5 : 0; pl.roughness = l.matt ? .62 : .3; pl.clearcoat = l.matt ? 0 : 1; pl.color.set(l.col);
    this.topfAn(P('xesd'));
    const reif = P('xreifen').look, rim = { ...this.felge(P), ring: P('xring').look, zoll: 10 };
    this.put('vr', rad(rim, reif.hinten ? { tread: 'road' } : reif, true, P('xbremse').look), this.root); this.put('hr', rad(rim, reif, false), this.root); this.slots.vr.position.set(VR[0] + this.dx, VR[1], 0); this.slots.hr.position.set(...HR, 0);
    this.chassis(P); this.bars(P, anbau); this.seat(P('xsitz')); this.rear(P, anbau);
  }

  // Gabel mit Bremssattel und Kotflügel
  vorn(P) {
    const k = M.black, bl = P('xbremse').look, F = (y, z) => [gabel(y), y, z], y0 = VR[1], g = group(rod([VR[0], y0, -.115], [VR[0], y0, .115], .008, M.steel));
    for (const s of [-1, 1]) {
      const z = s * .084; g.add(rod(F(y0 - .024, z), F(y0 + .035, z), .02, M.silver, .0205, 28), rod(F(y0 + .035, z), F(y0 + .2, z), .0185, M.silver, .0185, 28), rod(F(y0 + .19, z), F(y0 + .205, z), .021, k, .018, 24), rod(F(y0 + .2, z), F(.55, z), .0145, M.steel, .0145, 24), rod([VR[0], y0, s * .1], [VR[0], y0, s * .113], .0105, M.steel, .0105, 6));
    }
    const bx = bl.r - .018, sat = group(box(.04, .062, .028, M.silver, null, null, .01), rod([0, .012, -.015], [0, .012, -.019], .012, M.steel, .012, 24), box(.018, .085, .008, M.silver, [.01, -.008, .014])); sat.position.set(VR[0] - bx, y0 + .036, -.068); sat.rotation.z = .5; g.add(sat);
    g.add(tube([[VR[0] - bx, y0 + .065, -.085], [1.105, .36, -.115], [1.07, .5, -.08]], .004, k, 24), tube([[VR[0], y0, .105], [1.15, y0 + .02, .122], [1.09, .34, .115], [1.06, .5, .06]], .0042, k, 30)); // Bremsleitung, Tachowelle
    const fp = P('xfender'); if (fp.look !== 'none') { const m = dop((this.farbe?.[fp.id] == null ? this.paintPlain : lac(this.farbe[fp.id])).clone()); g.add(own(group(...paar(s => net(haut(NASE, s), 24, 40, m)), ...paar(s => { const h = haut(NASE, s); return tube(reihe(40, i => h(i, 1)), .0028, m, 60); })), m)); }
    return g;
  }
  // Federbein, Höherlegung, Lüfter- und Variodeckel
  chassis(P) {
    const dp = P('xdaempfer'), dl = dp.look || {}, ho = P('xhoch'), k = M.black, hm = (dl.mm || 0) / 1000 - (ho.look ? .035 : 0), g = this.vorn(P); this.tief = [0, hm];
    // Schwinge dreht mit
    const T = this.trieb, dreh = -Math.asin(hm / LAGER[0]); T.rotation.z = dreh; T.position.set(LAGER[0], LAGER[1], 0).sub(V(...LAGER).applyAxisAngle(V(0, 0, 1), dreh)); T.position.y -= TIEF;
    const lo = [-.03, .33 + hm, -.12]; if (ho.look) { const m = this.tint(ho.id, ano(ho.look.col), ano), q = group(own(plate(shape([[-.024, -.02], [.026, -.02], [.026, .04], [.012, .056], [-.018, .05]]), .05, m, .004, 3), m), rod([0, 0, -.03], [0, 0, .03], .009, M.steel, .009, 6)); q.position.set(...lo); lo[1] += .035; g.add(q); if (ho.look.logo) { const e = script('STR8', .034, .0085, '#e6e7e8'); e.position.set(-.028, .338 + hm, -.1455); e.rotation.y = Math.PI; g.add(e); } }
    this.federbein(g, dl, this.tint(dp.id, dl.col ? lac(dl.col) : k), lo, [.05, .56, -.105]);
    this.put('fahrwerk', g); this.legs.position.y = hm * .68; this.shake(0, 0); this.variodeckel(P);
    // Gebläsedeckel rechts: rund mit Rippen, als Sportteil mit Lufthutze
    const lu = P('xluft').look, h = group(latheZ([[.001, .075], [.03, .078], [.034, .1], [.06, .1], [.07, .09], [.074, .058]].reverse(), M.plastic, 48), box(.09, .1, .05, M.plastic, [.05, .012, .07], null, .02));
    if (lu) { const c = loft([[-.06, .0, .02, .06, 3], [-.03, .002, .06, .09, 3], [.02, .002, .075, .095, 3], [.055, .0, .06, .08, 3], [.06, 0, .05, .07, 3]], M.plastic, { nx: 20, nt: 32 }); c.position.z = .1; h.add(c); for (let i = 0; i < 4; i++) h.add(box(.006, .056, .07, M.blackHot, [-.02 + i * .02, 0, .104], [0, 0, -.35], .002)); }
    else for (let i = 0; i < 6; i++) h.add(box(.09 - Math.abs(i - 2.5) * .012, .0045, .004, M.black, [0, -.042 + i * .017, .1005], null, .001));
    h.position.set(.3, .315, 0); this.put('deckelR', h, T);
    const ki = P('xkick').look; if (this.kickArt !== ki) { this.kickArt = ki; const m = ki ? M.chrome : M.silver, d = group(rod([0, 0, .015], [0, 0, -.018], .012, M.steel, .012, 20), tube([[0, 0, -.012], [-.03, .004, -.02], [-.07, .024, -.024], [-.12, .03, -.022], [-.152, .034, -.022]], .0078, m, 40), rod([-.142, .034, -.018], [-.176, .036, -.05], .0085, M.rubber, .0085, 14)); this.kick.clear(); this.kick.add(...bake(d).children); }
  }

  bars(P, anbau) {
    const g = group(), lp = P('xlenker'), bar = lp.bar && LENKER[lp.look], k = M.black, c = [bar ? gabel(1.04) - .045 : .8, 1.045], u = dop(M.plastic.clone());
    const kurve = bar ? bar.p : [[0, 0, 0], [0, .002, .08], [-.018, .002, .16], [-.05, 0, .24], [-.078, -.002, .325]], pts = s => kurve.map(([x, y, z]) => [c[0] + x, c[1] + y, s * z]);
    const bm = !bar ? k : lp.bar.carbon ? carbon(10) : this.tint(lp.id, ano(lp.bar.col), ano), hebel = s => { const q = curve(pts(s)); return q.getPointAt(1 - .165 / q.getLength()); }, sp = P('xspiegel');
    this.grips(g, pts, anbau, bm);
    if (!sp.look) { const sm = this.tint(sp.id, M.plastic); for (const s of [-1, 1]) { // Serienspiegel: Stiel nach außen, tropfenförmiger Kopf
      const f = this.fuss, b = bar ? hebel(s) : V(f[0], f[1], s * f[2]), e = [b.x + .02, b.y + f[3], s * (Math.abs(b.z) + f[4])], q = group(), kopf = mesh(new THREE.SphereGeometry(1, 32, 20, Math.PI / 2, Math.PI), sm), glas = (m, x, w, h) => { const o = mesh(new THREE.CircleGeometry(1, 40), m, [x, 0, 0], [0, -Math.PI / 2, 0]); o.scale.set(w, h, 1); return o; };
      kopf.scale.set(.032, .047, .07); q.add(kopf, glas(sm, 0, .07, .047), glas(M.chrome, -.0012, .064, .042)); q.position.set(e[0], e[1] + .02, e[2] + s * .045); q.rotation.set(-s * .15, s * .15, 0);
      g.add(q, rod(b, [b.x + .002, b.y + .028, b.z], .012, M.rubber, .008, 20), tube([[b.x, b.y + .02, b.z], [b.x + .006, b.y + .07, b.z + s * .02], [e[0], e[1] - .015, e[2] - s * .035], [e[0] + .006, e[1] + .01, e[2] + s * .02]], .0058, sm, 40)); } }
    this.spiegel(g, sp, pts, hebel, bar); this.needles = [];
    if (bar) this.offen(g, bar, lp, bm, pts, hebel, P('xvorbau'));
    else this.schale(g, P);
    this.leuchte(g, P, bar);
    for (const s of [-1, 1]) { const b = hebel(s); if (bar) g.add(tube([[b.x + .018, b.y - .004, b.z - s * .018], [b.x + .05, b.y - .02, b.z - s * .05], [.9, .99, s * .05], [.885, .9, s * .03]], .0036, k, 40)); }
    this.put('lenker', g); g.position.x = this.dx; this.gauge(0);
  }
  // Schale: vorn Lack, hinten schwarz; die Lampe ist ausgeschnitten
  schale(g, P) {
    const p = this.paintPlain, k = M.black, u = dop(M.plastic.clone()), ab = 1 / 9, bis = 6.35 / 9, alt = P('xlicht').look;
    for (const s of [1, -1]) {
      const h = haut(KOPF, s), v0 = net((x, v) => h(x, mix(ab * 1.02, bis, v)), 90, 90, p), a = v0.geometry, ix = a.index.array, neu = [], drin = i => { const j = i % 91, r = Math.floor(i / 91); return this.lampe(j / 90, mix(ab * 1.02, bis, r / 90), alt); };
      for (let i = 0; i < ix.length; i += 3) if (![0, 1, 2].every(n => drin(ix[i + n]))) neu.push(ix[i], ix[i + 1], ix[i + 2]); a.setIndex(neu);
      g.add(v0, net((x, v) => { const t = mix(bis, 10 / 9 + .002, v); return h(x, t > 1 ? t - 1 : t); }, 50, 40, u), tube(reihe(50, x => h(x, bis)), .0016, k, 60));
      g.add(net((x, v) => { const q = h(1, v), m = [.777, 1.047, s * .205]; return [mix(m[0], q[0], x), mix(m[1], q[1], x), q[2] - s * .004 * (1 - x)]; }, 4, 40, k)); // Stirnseite am Griff
      const e = h(.8, .72), m = lac(s < 0 ? 0xe8c020 : 0xc4181c); g.add(box(.034, .01, .03, k, [e[0], e[1] + .003, e[2]], [0, 0, -.1], .003), box(.012, .006, .012, m, [e[0] - .006, e[1] + .01, e[2]], [0, 0, -.1], .002)); // Schalter
    }
    g.add(rod([.866, .9, 0], [.872, .955, 0], .034, k, .04, 32));
    // Tacho: flacher Fächer unter klarem Glas
    const D = (x, v, d) => { const s = x < .5 ? -1 : 1, q = haut(KOPF, s)(Math.abs(x * 2 - 1) * .52, mix(6.42, 7, v) / 9); return [q[0], q[1] + d, q[2]]; }, uhr = dop(tachoMat()), o = net((x, v) => D(x, v, .0012), 40, 10, uhr), uv = []; for (let i = 0; i <= 10; i++) for (let j = 0; j <= 40; j++) uv.push(j / 40, 1 - i / 10); o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.add(o, net((x, v) => D(x, v, .003 + .006 * Math.sin(Math.PI * v) * Math.sin(Math.PI * x)), 40, 10, dop(M.glass.clone())));
    const n = group(box(.044, .0012, .0018, M.red, [.022, 0, 0], null, .0004), rod([0, -.001, 0], [0, .0015, 0], .0045, k, .004, 16)), w = group(n), q = D(.5, .87, .0035), f = D(.5, .1, .0035); w.position.set(...q); w.rotation.z = Math.atan2(f[1] - q[1], f[0] - q[0]); w.scale.x = .68; this.needles.push(n); g.add(w);
  }
  // Umriss des Scheinwerfers auf der Schale: Fast Rider mit Kerbe oben, ältere Zip als Trapez
  lampe(q, v, alt) { const [u, o] = this.kante(q, alt), l = alt ? .465 : .47; return q < l && v * 9 > u && v * 9 < o; }
  kante(q, alt) { const e = weich(.4, .47, q); return alt ? [2.0 + .5 * e, 4.05 - .3 * e] : [1.92 + .75 * e * e, 3.42 + .72 * weich(.1, .22, q) - .45 * e]; }
  leuchte(g, P, bar) {
    const alt = P('xlicht').look;
    const at = d => (x, v) => { const s = x < .5 ? -1 : 1, q = Math.abs(x * 2 - 1) * .468, [u, o] = this.kante(q, alt), e = haut(KOPF, s)(q, mix(u, o, v) / 9), t = d(Math.abs(x * 2 - 1), v); return [e[0] + t, e[1], e[2]]; };
    const sm = dop(std(0xe3e7ea, .96, .14)), gl = dop(M.glass.clone()), rl = std(0xffffff, 0, .3, { transparent: true, opacity: .4 }); gl.opacity = .2;
    g.add(own(net(at((q, v) => -.006 - .036 * (1 - (q * .96) ** 4) * Math.sin(Math.PI * mix(.08, .92, v)) ** .6), 70, 30, sm), sm), own(net(at((q, v) => .002 + .003 * Math.sin(Math.PI * v)), 70, 16, gl), gl));
    for (let i = 1; i < 24; i++) g.add(own(tube(reihe(8, v => at(() => .0032)(i / 24, .06 + .88 * v)), .00045, rl, 10), rl)); // senkrechte Riffelung
    const R = at(() => .001); g.add(tube([...reihe(60, i => R(i, 0)), ...reihe(8, i => R(1, i)).slice(1), ...reihe(60, i => R(1 - i, 1)).slice(1), ...reihe(8, i => R(0, 1 - i)).slice(1, -1)], .0024, M.black, 260, 0), rod([.915, .984, 0], [.942, .983, 0], .007, M.lamp, .009, 24));
    if (bar) g.add(net((x, v) => { const e = R(x, v); return [mix(e[0], .9, .75 * Math.sin(Math.PI * v) ** .5), e[1], e[2] * (1 - .25 * Math.sin(Math.PI * v))]; }, 40, 20, dop(M.black.clone())), rod([.905, 1.0, 0], [gabel(.97), .97, 0], .012, M.black)); // offener Lenker: Lampe bleibt auf einem Halter
  }

  seat(p) {
    const o = p.look, f = this.farbe?.[p.id], m = o.carbon ? carbon(24) : std(f ?? o.col, 0, .62, { roughnessMap: grain });
    // [x, oben, unten, Breite] vom Sitzvorderteil nach hinten
    const S = [[.6, .772, .748, .13], [.594, .795, .722, .2], [.574, .818, .716, .238], [.54, .833, .708, .262], [.48, .838, .7, .284], [.4, .839, .686, .298], [.32, .845, .676, .304], [.24, .855, .68, .304], [.16, .866, .702, .3], [.1, .876, .728, .292], [.055, .88, .752, .28], [.02, .866, .772, .258], [-.012, .834, .786, .225], [-.03, .81, .795, .18]];
    const L = (a, w, mt, n) => loft(a.map(([x, h, u, b]) => [x, (h + u) / 2, b + w, h - u + w, 3.4]), mt, n), g = group(own(L(S, 0, m, { nx: 70, nt: 56 }), m)), naht = lac(0x3a3d40), n = q => S.reduce((a, b) => (Math.abs(b[0] - q) < Math.abs(a[0] - q) ? b : a));
    const ring = (x, dx, r, mt) => { const [, h, u, b] = n(x), y = (h + u) / 2; return tube(reihe(40, i => { const a = Math.PI * (i * 1.16 - .58), c = Math.max(0, Math.cos(a)), e = 2 / 3.4; return [x + dx * (1 - c), y + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e * (h - u) / 2, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e * b / 2]; }), r, mt, 90); };
    g.add(ring(.48, 0, .0016, naht), ring(.055, 0, .0016, naht)); if (o.riemen || !p.price) g.add(ring(.32, 0, .0035, m), ring(.32, .001, .0042, M.black));
    for (const s of [-1, 1]) { const q = group(plate(shape([[-.052, .012], [-.04, .028], [.03, .012], [.05, -.012], [.04, -.026], [-.03, -.008]], true), .008, M.black, .003, 4), rod([-.068, .034, 0], [-.068, .034, s * .005], .007, M.steel, .007, 20)); q.position.set(.142, .748, s * .151); q.rotation.x = s * .03; g.add(q); } // Griffmulden
    this.put('sitz', g, this.lid);
  }

  licht() {} // sitzt in der Lenkerverkleidung

  rear(P, anbau) {
    const g = group(), k = M.black, bl = P('xblinker').look, rot = std(0xc01018, .1, .2, { emissive: 0x500004, emissiveIntensity: .5 }), O = M.orange, mv = this.mv;
    const S1 = haut(SCHILD, 1);
    for (const s of [1, -1]) { // vorn: Raute zwischen Falz und Flanke; hinten um die Ecke gezogen
      const h = haut(SCHILD, s), E = [[.54, .92], [.55, .33], [.715, .86], [.815, .27]], a = d => (x, v) => { const t = mix(mix(E[0][0], E[1][0], x), mix(E[2][0], E[3][0], x), v), w = mix(mix(E[0][1], E[1][1], x), mix(E[2][1], E[3][1], x), v), q = h(t, w); return [q[0] + d * .7, q[1] + d * .3, q[2] + s * d * .5]; };
      const rnd = f => [...reihe(14, i => f(i, 0)), ...reihe(14, i => f(1, i)).slice(1), ...reihe(14, i => f(1 - i, 1)).slice(1), ...reihe(14, i => f(0, 1 - i)).slice(1, -1)];
      const vorn = bl === 'none' ? this.paintPlain : O; const v = group(net(a(.0025), 20, 20, dop(vorn.clone())), tube(rnd(a(.001)), .0022, bl === 'none' ? this.paintPlain : k, 160, 0)); if (bl !== 'none') for (let i = 1; i < 14; i++) v.add(tube(reihe(10, x => a(.0032)(x, i / 14)), .0006, M.orange, 12));
      (this._v ||= {})[s] = v;
      const l = haut(LEUCHTE, s), c = (t0, t1, m) => net((x, v) => l(mix(t0, t1, x), v), 30, 24, dop(m.clone())); g.add(c(0, .56, bl === 'none' ? mv : O), c(.575, 1, rot), tube(reihe(16, v => l(.568, v)), .0025, k, 30)); if (bl !== 'none') for (let i = 1; i < 12; i++) g.add(tube(reihe(10, v => { const q = l(.56 * i / 12, .04 + .92 * v); return [q[0] - .0004, q[1], q[2] + s * .0004]; }), .0006, O, 14));
      const y = haut(HUEFTE, s)(.8, .28); g.add(box(.034, .034, .006, k, [y[0], y[1], y[2] + s * .001], [0, 0, -.35], .004), box(.027, .027, .004, O, [y[0], y[1], y[2] + s * .0045], [0, 0, -.35], .003)); // Seitenrückstrahler
    }
    { const w = bl; if (w === 'wing') for (const s of [1, -1]) { const h = haut(SCHILD, s); g.add(varTube(reihe(4, i => { const q = h(.6 + i * .1, .8 - i * .15); return [q[0] + .006, q[1] + .004, q[2] + s * .005]; }), [[0, .001], [.4, .008], [1, .001]], k, 24, null, 14)); } }
    // Kennzeichenträger
    const kz = plate(shape([[-.088, .582], [-.04, .562], [-.05, .53], [-.1, .5], [-.155, .447], [-.2, .404], [-.268, .369], [-.262, .378], [-.212, .428], [-.165, .5], [-.13, .548]]), .13, mv, .006);
    if (anbau.includes('xkz')) { g.add(kz); const h = group(box(.004, .134, .109, k, null, null, .001), mesh(new THREE.PlaneGeometry(.105, .13), plateMat('ZIP'), [-.0032, 0, 0], [0, -Math.PI / 2, 0])); h.position.set(-.179, .494, 0); h.rotation.z = -.6; g.add(h); } else g.add(radhaus(HECK, LEUCHTE, .148, mv));
    if (anbau.includes('zpbg')) { // Haltebügel in Wagenfarbe, innen schwarz
      const m = dop((this.farbe?.zpbg == null ? this.paintPlain : lac(this.farbe.zpbg)).clone()), K = new THREE.CatmullRomCurve3([[.13, .722, .152], [.05, .752, .15], [-.05, .79, .142], [-.14, .825, .125], [-.196, .846, .095], [-.215, .853, .045], [-.217, .854, 0], [-.215, .853, -.045], [-.196, .846, -.095], [-.14, .825, -.125], [-.05, .79, -.142], [.05, .752, -.15], [.13, .722, -.152]].map(q => V(...q)));
      g.add(own(net((x, v) => { const c = K.getPointAt(v), t = K.getTangentAt(v), n = V(t.z, 0, -t.x).normalize(), a = x * 2 * Math.PI, e = Math.min(1, Math.min(v, 1 - v) * 9 + .25); return [c.x + n.x * Math.cos(a) * .023 * e, c.y + Math.sin(a) * .013, c.z + n.z * Math.cos(a) * .023 * e]; }, 20, 90, m), m));
      g.add(net((x, v) => { const q = K.getPointAt(mix(.2, .5, v)); return [q.x + .012 * v, q.y - .008, mix(-1, 1, x) * Math.max(0, q.z - .008)]; }, 8, 24, dop(M.plastic.clone())));
    }
    // Aufkleber: Piaggio-Sechseck, PIAGGIO über dem Lufteinlass, Zip-Schriftzug
    const dl = P('xdekor').look;
    const vorn = (t0, t1, z) => (x, v) => { const y = (x * 2 - 1) * -z, q = S1(mix(t0, t1, v), Math.min(.3, Math.abs(y) / .3)); return [q[0] + .0016, q[1] + .0006, y]; };
    const F = group(bild(vorn(.1, .185, .0165), sechseck()), bild(vorn(.685, .725, .038), wort('PIAGGIO', l => l > .5 ? '#1a1b1d' : '#c9ccce', this.paintPlain.color)), this._v[1], this._v[-1]);
    if (dl !== 'none') {
      F.add(bild(vorn(.585, .665, .055), schriftzug(dl)));
      for (const s of [1, -1]) { const h = heck(s), A = dl === 'fast' ? [.88, .36] : [.8, .5]; g.add(bild((x, v) => { const t = s > 0 ? mix(A[0], A[1], x) : mix(A[1], A[0], x), hoch = mix(.4, .92, v); return h(t, hoch, .0014); }, schriftzug(dl, s < 0 && dl === 'fast'))); }
    }
    this.put('front', F); this.put('heck', g, this.lid);
    const w = group(...paar(s => net(huefte(s), 130, 64, mv)), ...paar(s => tube(reihe(50, i => haut(HUEFTE, s)(.17 + .83 * i, 1)), .003, mv, 90)));
    for (const s of [1, -1]) { const q = huefte(s); w.add(tube(reihe(40, i => { const e = haut(HECK, s)(.02 + .98 * i, 1); return [e[0], e[1], e[2]]; }), .0012, k, 80)); const c = plate(shape([[.328, .412], [.34, .418], [.334, .39], [.334, .35], [.34, .326], [.326, .334], [.32, .37]], true), .004, k, .001); c.position.z = s * .1865; w.add(c); }
    this.neon(P, w); this.put('unten', w);
  }
}

// Aufkleber auf der Fläche at(u, v)
export const bild = (at, t) => { const m = std(0xffffff, .1, .4, { map: t, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), o = net(at, 24, 8, m), uv = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 24; j++) uv.push(j / 24, 1 - i / 8); o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.castShadow = false; return own(o, m); };
let _t, _s; const _z = {}, _w = {};
// Tacho: Fächer von 0 bis 80, vom Fahrer aus gelesen
export const tachoMat = () => _t ||= std(0xffffff, .1, .5, { map: canvasTex(640, 160, (c, w, h) => { c.fillStyle = '#17191b'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#f2f2ec'; c.lineWidth = 4; c.font = '600 26px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const P = (a, r) => [w / 2 - Math.cos(a) * r, 140 - Math.sin(a) * r * .68]; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; c.beginPath(); c.moveTo(...P(a, i % 2 ? 176 : 164)); c.lineTo(...P(a, 190)); c.stroke(); if (!(i % 4)) c.fillText(i * 5, ...P(a, 140)); } c.fillText('km/h', w / 2, 96); for (const [x, f] of [[60, '#3f9a4c'], [w - 60, '#d8a51e']]) { c.fillStyle = f; c.beginPath(); c.arc(x, 110, 11, 0, 7); c.fill(); } }) });
export const sechseck = () => canvasTex(128, 128, (c, w) => { const p = r => { c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } c.closePath(); }; p(62); c.fillStyle = '#e9ecee'; c.fill(); p(54); c.fillStyle = '#1f66b0'; c.fill(); c.strokeStyle = '#f2f4f5'; c.lineWidth = 9; c.lineCap = 'round'; c.stroke(new Path2D('M50 88V46C50 34 78 34 78 52S58 72 50 66M50 88C36 84 34 66 50 60')); });
const wort = (t, f, col) => canvasTex(256, 64, (c, w, h) => { c.fillStyle = f(col.getHSL({}).l); c.font = '700 54px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(w / 2, h / 2 + 3); c.scale(1.35, 1); c.fillText(t, 0, 0); c.restore(); });
// Schriftzüge der ersten Serie, mit rundem Pinselstrich gezeichnet; spiegel: Karos laufen immer nach hinten
const schriftzug = (art, spiegel) => canvasTex(1024, 256, (c, w, h) => {
  c.lineCap = c.lineJoin = 'round';
  const zip = (x, y, k, innen, aussen) => { c.save(); c.translate(x, y); c.scale(k, k); const p = new Path2D('M8 46C30 34 52 36 62 40C44 62 26 80 6 98C26 88 48 90 68 96M92 48L82 98M124 46C120 72 112 100 104 128M122 56C146 34 162 52 152 74C144 92 124 98 114 90'); for (const [f, b] of [[aussen, 30], [innen, 16]]) { c.strokeStyle = f; c.lineWidth = b; c.stroke(p); } c.fillStyle = art === 'fast' ? '#f4c518' : innen; c.beginPath(); c.arc(99, 22, art === 'fast' ? 13 : 9, 0, 7); if (art !== 'fast') { c.strokeStyle = aussen; c.lineWidth = 14; c.stroke(); } c.fill(); c.restore(); };
  if (art === 'zip') return zip(270, 20, 1.55, '#f2f2ea', '#1c3f9a');
  const x = spiegel ? 30 : 400; zip(x, 24, 1.5, '#2a6be0', '#1c3f9a');
  c.fillStyle = '#f6b01c'; c.strokeStyle = '#8a1a10'; c.lineWidth = 6; c.font = '700 120px "Barlow Condensed", sans-serif'; c.save(); c.translate(x + 246, 168); c.transform(1, 0, -.12, 1, 0, 0); c.scale(.74, 1); c.strokeText('FAST RIDER', 0, 0); c.fillText('FAST RIDER', 0, 0); c.restore();
  c.fillStyle = '#d2d6d9'; for (let i = 0; i < 6; i++) { const q = spiegel ? 636 + i * 62 : 344 - i * 62; c.fillRect(q, i % 2 ? 66 : 104, 60, 38); }
});
