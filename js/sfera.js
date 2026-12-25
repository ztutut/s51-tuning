// Piaggio Sfera 50, erste Serie (NSL, 1991 bis 1995): Breitscheinwerfer im Beinschild, Vorderrad an einer Schwinge nur auf der linken Seite.
// Linien aus elf Fotos auf Wikimedia Commons abgenommen, Maßstab: Raddurchmesser 90/90-10; der Radstand von 1280 mm ist daraus gemessen. Motor, Lenker und Zubehörlogik kommen von der Zip.
import * as THREE from 'three';
import { V, mesh, group, rod, tube, shape, plate, box, loft, haut, net, spring, canvasTex, bake } from './geo.js';
import { M, std, lac, own, plateMat, grain } from './bike.js';
import { Zip, ZBUILD, mix, bild, sechseck, tachoMat, radhaus } from './zip.js';
import { carbon, dop, reihe, weich, paar } from './aerox.js';

const VX = 1.28, DX = .08; // Vorderachse; so viel weiter vorn als an der Zip sitzt der Lenker

// Querschnitte [Lauf, x, y, z, ...] der rechten Seite
// Front: Mitte, Falz, Ecke, Flanke, Hinterkante; Lauf von oben bis zum Radausschnitt. Lack bis F1, graues Lichtband bis F2, dann wieder Lack
const F1 = .55, F2 = .79, FRONT = [
  [0, 1.034, .985, 0, 1.027, .985, .072, 1.008, .984, .122, .986, .983, .146, .966, .982, .153],
  [.2, 1.108, .885, 0, 1.098, .885, .085, 1.072, .885, .145, 1.046, .884, .17, 1.024, .882, .178],
  [.4, 1.186, .792, 0, 1.174, .792, .097, 1.142, .791, .161, 1.106, .789, .186, 1.076, .786, .194],
  [.55, 1.247, .72, 0, 1.235, .72, .106, 1.199, .719, .172, 1.156, .717, .196, 1.124, .714, .204],
  [.67, 1.286, .662, 0, 1.273, .662, .111, 1.236, .661, .178, 1.189, .66, .202, 1.152, .658, .209],
  [.79, 1.31, .603, 0, 1.297, .602, .114, 1.258, .601, .182, 1.206, .6, .205, 1.166, .598, .211],
  [.9, 1.312, .555, 0, 1.3, .553, .114, 1.26, .55, .18, 1.205, .546, .204, 1.16, .541, .211],
  [1, 1.288, .522, 0, 1.278, .519, .1, 1.246, .508, .152, 1.198, .496, .194, 1.146, .484, .211],
];
// Schenkel neben dem Vorderrad: Radausschnitt bis Trittbrett
const SCHENKEL = [
  [0, 1.288, .522, 0, 1.278, .519, .1, 1.246, .508, .152, 1.198, .496, .194, 1.146, .484, .211], [.12, 1.262, .488, .08, 1.25, .482, .118, 1.226, .472, .155, 1.18, .459, .193, 1.128, .448, .21],
  [.35, 1.2, .425, .11, 1.188, .422, .143, 1.165, .417, .171, 1.128, .409, .197, 1.082, .401, .208], [.62, 1.12, .335, .122, 1.108, .335, .153, 1.09, .337, .177, 1.06, .342, .197, 1.02, .348, .205],
  [.85, 1.03, .245, .124, 1.02, .249, .152, 1.004, .259, .175, .982, .285, .194, .956, .326, .201], [1, .97, .213, .12, .962, .219, .147, .95, .233, .17, .938, .265, .19, .92, .322, .2],
];
const INNEN = [[0, .934, .962], [.12, .934, .9], [.3, .95, .8], [.42, .976, .722], [.52, 1.0, .655], [.58, 1.004, .612], [.66, .978, .55], [.76, .948, .47], [.88, .91, .385], [1, .87, .327]]; // Innenseite in der Mitte
// Trittbrett: Mitte, Rand, Kante, Seitenstreifen, Unterkante; Lauf von vorn nach hinten
const TRITT = [
  [0, .868, .326, 0, .88, .324, .12, .912, .322, .199, .946, .268, .188, .96, .234, .168, .975, .216, .122], [.15, .82, .325, 0, .825, .324, .12, .835, .322, .188, .85, .288, .198, .855, .25, .19, .86, .215, .165],
  [.5, .72, .324, 0, .72, .323, .12, .72, .321, .19, .72, .287, .199, .72, .25, .192, .72, .214, .165], [.85, .6, .325, 0, .6, .324, .12, .59, .321, .19, .58, .287, .198, .575, .25, .19, .57, .218, .165], [1, .43, .326, 0, .43, .325, .12, .42, .321, .17, .42, .287, .174, .42, .25, .17, .42, .23, .16],
];
// Grauer Sockel unter der Sitzbank: Spalten von oben nach unten; Lauf von der Mitte vorn um die Ecke nach hinten
const SOCKEL = [
  [0, .628, .728, 0, .582, .668, 0, .552, .6, 0, .556, .51, 0, .585, .42, 0, .634, .325, 0], [.13, .622, .728, .062, .577, .668, .06, .548, .6, .06, .552, .51, .062, .58, .42, .068, .63, .325, .078],
  [.28, .59, .725, .116, .548, .665, .112, .522, .6, .11, .528, .51, .114, .554, .42, .124, .6, .325, .138], [.43, .5, .714, .142, .47, .658, .14, .455, .596, .14, .464, .51, .145, .494, .42, .156, .54, .325, .17],
  [.63, .35, .7, .15, .35, .652, .152, .36, .59, .154, .375, .51, .16, .4, .42, .168, .45, .325, .176], [1, .08, .74, .14, .08, .69, .148, .08, .6, .155, .08, .5, .16, .08, .42, .155, .08, .34, .145],
];
// Lackierte Backe: Linien von der Sitzkante bis zur Unterkante; Lauf von der gebogenen Vorderkante bis zur Rückleuchte
const BACKE = [
  [0, .168, .702, .15, .272, .668, .167, .366, .608, .177, .43, .52, .183, .472, .422, .187, .508, .326, .19], [.15, .136, .713, .15, .212, .675, .174, .288, .606, .187, .345, .505, .193, .388, .39, .195, .436, .232, .18],
  [.35, .09, .728, .148, .12, .69, .174, .15, .615, .188, .177, .525, .194, .202, .425, .196, .228, .3, .182], [.6, 0, .756, .137, .005, .712, .167, .012, .64, .184, .02, .565, .19, .03, .485, .19, .042, .395, .174],
  [.82, -.085, .776, .118, -.09, .738, .15, -.092, .68, .17, -.089, .615, .177, -.084, .55, .176, -.076, .463, .163], [1, -.148, .768, .1, -.178, .738, .124, -.192, .69, .142, -.183, .64, .156, -.17, .592, .16, -.158, .548, .156],
];
// Rückleuchte: oben, Bauch, unten; Lauf von der Seite um die Ecke bis zur Mitte
const LEUCHTE = [
  [0, -.19, .692, .141, -.181, .638, .157, -.163, .568, .158], [.3, -.222, .704, .12, -.226, .645, .13, -.203, .58, .128], [.6, -.238, .709, .08, -.25, .65, .087, -.224, .586, .085], [1, -.245, .711, 0, -.259, .652, 0, -.232, .589, 0],
];
const NASE = [ // Kotflügel: Grat, Schulter, Kante; Lauf von der Spitze nach hinten
  [0, 1.476, .392, 0, 1.47, .39, .022, 1.458, .384, .036], [.18, 1.44, .44, 0, 1.43, .428, .05, 1.408, .384, .074], [.45, 1.355, .502, 0, 1.345, .484, .066, 1.325, .384, .099], [.72, 1.265, .53, 0, 1.255, .505, .073, 1.232, .372, .103], [1, 1.17, .52, 0, 1.163, .485, .074, 1.128, .33, .1],
];
// Lenkerverkleidung im System der Zip: Ring ab Hals hinten über die Front, Oberkante, Tacho nach hinten; Lauf von der Mitte nach außen
const KOPF = [
  [0, 0, .828, .962, .928, .975, .968, .99, .964, 1.018, .928, 1.058, .88, 1.092, .796, 1.076, .783, 1.045, .797, .998], [.4, .08, .828, .966, .922, .979, .958, .994, .954, 1.021, .919, 1.058, .873, 1.09, .793, 1.075, .781, 1.045, .797, 1.0],
  [.7, .14, .815, .99, .882, .996, .914, 1.007, .911, 1.03, .884, 1.057, .85, 1.08, .787, 1.072, .776, 1.046, .789, 1.013], [.9, .178, .792, 1.014, .835, 1.014, .86, 1.021, .86, 1.04, .842, 1.06, .82, 1.073, .78, 1.068, .769, 1.046, .776, 1.026],
  [1, .19, .785, 1.02, .82, 1.018, .842, 1.024, .842, 1.041, .826, 1.058, .808, 1.069, .777, 1.066, .767, 1.046, .772, 1.03],
].map(([t, z, ...r]) => [t, ...[...r, r[0], r[1]].flatMap((x, i, a) => (i % 2 ? [] : [x, a[i + 1], z]))]);

const rand = f => [...reihe(14, i => f(i, 0)), ...reihe(14, i => f(1, i)).slice(1), ...reihe(14, i => f(1 - i, 1)).slice(1), ...reihe(14, i => f(0, 1 - i)).slice(1, -1)];
const front = s => { const h = haut(FRONT, s); return (q, t) => h(t, q); }; // q quer (Mitte 0, Kante 1), t von oben nach unten
const teil = (h, a, b) => (u, v) => h(u, mix(a, b, v)); // Ausschnitt einer Fläche längs
export const SBUILD = {
  ...ZBUILD,
  auspuff(p, esd) {
    if (p.look.topf !== 'sfera') return ZBUILD.auspuff(p, esd);
    // Serientopf: dicke runde Dose mit drei Sicken, vorn das geschlitzte Hitzeschild
    const k = M.blackHot, t = group(loft([[-.19, 0, .05, .06, 2.6], [-.18, 0, .1, .11, 2.6], [-.15, 0, .122, .132, 2.8], [.13, 0, .122, .132, 2.8], [.165, 0, .105, .115, 2.6], [.18, 0, .06, .06, 2.4]], k, { nx: 50, nt: 40 })), sm = std(0x3c3e40, .5, .5), s = shape([[-.135, -.034], [.13, -.034], [.138, .002], [.122, .02], [-.125, .02], [-.14, 0]]);
    for (let i = 0; i < 6; i++) { const x = -.098 + i * .036; s.holes.push(new THREE.Path([[x, -.022], [x + .012, -.022], [x + .022, .009], [x + .01, .009]].map(q => new THREE.Vector2(...q)))); }
    const sh = own(plate(s, .003, sm, .0006), sm); sh.position.set(0, -.022, .0655); t.add(sh, ...[-.118, .12].map(x => rod([x, -.018, .058], [x, -.018, .07], .006, M.steel, .006, 6)));
    for (const x of [-.06, .02, .1]) t.add(loft([[x - .004, 0, .125, .135, 2.8], [x + .004, 0, .125, .135, 2.8]], k, { nx: 1, nt: 40 }));
    t.position.set(0, .285, .165); t.rotation.z = -.06;
    return group(box(.05, .007, .06, M.steel, [.433, .27, 0], [0, 0, .09], .003), tube([[.436, .273, 0], [.446, .25, .006], [.44, .222, .035], [.4, .226, .09], [.33, .25, .14], [.24, .262, .165], [.16, .272, .165]], .0135, k, 50), t, rod([-.15, .285, .19], [-.215, .275, .19], .009, k, .009, 18));
  },
};

export class Sfera extends Zip {
  get art() { return 'sfera'; }
  get dx() { return DX; }
  get fuss() { return [.885, 1.055, .128, .185, .15]; }
  felge(P) { return { ...super.felge(P), n: 5, stern: 1 }; } // Felgenspray färbt das Sternrad
  bauteil(slot, p) { return SBUILD[slot](p, this.topf); }

  fixed() {
    const b = this.body, k = M.black, L = this.lid = group(), T = this.trieb = group(), add = (...x) => b.add(...x), u = dop(M.plastic.clone()), p = dop(this.paintPlain), mv = this.mv = dop(std(0x333538, 0, .62, { roughnessMap: grain })), linie = std(0x08090a, 0, .8);
    // Beinschild: Lack, Lichtband, Lack, Schenkel
    const mitte = new THREE.CatmullRomCurve3(INNEN.map(q => V(q[1], q[2], q[0]))), M_ = t => { let i = 1; while (i < INNEN.length - 1 && INNEN[i][0] < t) i++; return mitte.getPoint((i - 1 + (t - INNEN[i - 1][0]) / (INNEN[i][0] - INNEN[i - 1][0])) / (INNEN.length - 1)); };
    for (const s of [1, -1]) {
      const h = front(s), c = haut(SCHENKEL, s), r = t => (t < .62 ? h(1, t / .62) : c((t - .62) / .38, 1));
      add(net(teil(h, 0, F1), 44, 48, p), net((x, v) => h(mix(.212, 1, x), mix(F1, F2, v)), 40, 24, mv), ...[[F1, .572], [.772, F2]].map(([a, e]) => net((x, v) => h(x * .212, mix(a, e, v)), 12, 4, mv)), net(teil(h, F2, 1), 44, 24, p), net(c, 44, 30, p));
      for (const f of [F1, F2]) add(tube(reihe(50, x => h(x, f)), .0014, linie, 100));
      add(net((w, t) => { const a = r(t), m = M_(t), f = w < .5 ? 2 * w * w : 1 - 2 * (1 - w) ** 2, g = mix(1 - (1 - w) ** 3, f, weich(.5, .62, t) * (1 - weich(.93, 1, t)) * .8); return [mix(a[0], m.x, g), mix(a[1], m.y, g), a[2] * (1 - w)]; }, 40, 90, mv), tube(reihe(70, t => r(t)), .0045, mv, 130)); // Knieraum mit Mitteltunnel
      add(tube(reihe(30, t => c(.1 + .9 * t, 0)), .003, p, 60), net((x, v) => { const e = c(.1 + .9 * v, 0); return [e[0] - .035 * x, e[1] + .02 * x, e[2] * (1 - x)]; }, 8, 24, k)); // Radhaus
    }
    const F = (x, t) => { return front(x < .5 ? -1 : 1)(Math.abs(x * 2 - 1), t); };
    { const i = M_(0); add(net((x, v) => { const e = F(x, 0); return [mix(e[0], i.x, v), mix(e[1], i.y + .015, v), e[2] * (1 - v * .1)]; }, 40, 6, mv)); }
    // Handschuhfach: Klappe mit S50, darüber das Zündschloss
    { const K = (x, v) => { const t = mix(.15, .5, v), a = front(x < .5 ? -1 : 1)(1, t / .62), m = M_(t), w = 1 - Math.abs(x * 2 - 1) * .74, g = 1 - (1 - w) ** 3; return [mix(a[0], m.x, g) - .009, mix(a[1], m.y, g), a[2] * (1 - w)]; }, d = dop(M.plastic.clone()); add(net(K, 40, 24, d), tube([...rand(K), K(0, 0)], .0042, d, 160, 0));
      add(rod([.948, .918, .03], [.926, .915, .03], .017, k, .0165, 32), rod([.927, .915, .03], [.922, .9145, .03], .0085, M.steel, .008, 24));
      const e = bild((x, v) => { const q = K(mix(.4, .62, x), mix(.14, .34, v)); return [q[0] - .0022, q[1], q[2]]; }, schrift('S50')); b.add(e); this.zeichen = e; }
    // Drei Lüftungsschlitze und das Piaggio-Sechseck
    for (let i = 0; i < 3; i++) add(tube(reihe(10, x => { const y = (x - .5) * .05, q = F(.5 + y / .15, .085 + i * .026); return [q[0] + .0005, q[1], y]; }), .0032, k, 16));
    // Lenkrohr und Rahmen
    add(rod([1.12, .5, 0], [.925, .95, 0], .021, k), box(.1, .16, .18, k, [1.16, .6, 0], [0, 0, .4], .03), tube([[1.0, .37, 0], [.86, .27, 0], [.62, .262, 0], [.5, .32, 0]], .024, k, 24));
    // Trittbrett mit Längsrillen, seitlich lackierte Schwelle, Unterboden
    this.boden = group(...paar(s => net((x, v) => haut(TRITT, s)(v, x * .4), 30, 40, mv).translateY(0)), ...paar(s => net((x, v) => haut(TRITT, s)(v, .4 + x * .6), 30, 40, p)), net((x, v) => { const q = haut(TRITT, x < .5 ? -1 : 1)(v, 1); return [q[0], q[1] + .003, q[2] * Math.abs(x * 2 - 1)]; }, 8, 20, k));
    for (const s of [1, -1]) for (let i = 0; i < 7; i++) this.boden.add(tube([[.86, .3268, s * (.012 + i * .025)], [.75, .3252, s * (.012 + i * .025)], [.655, .3255, s * (.012 + i * .025)]], .0016, linie, 12));
    add(this.boden);
    // Heck hebt beim Schrauben mit der Sitzbank ab
    for (const s of [1, -1]) {
      const h = haut(BACKE, s), l = haut(LEUCHTE, s), so = haut(SOCKEL, s);
      const lin = {}, naht = v => lin[v] ??= (() => { let a = .3, e = .95; for (let i = 0; i < 14; i++) { const m = (a + e) / 2, q = h(v, m); if (q[1] > .565 - .21 * (q[0] + .165)) a = m; else e = m; } return a; })(); // gerade Seitenlinie von der Leuchte zu den Schlitzen
      const wulst = (x, v) => { const q = h(v, x), n = naht(v); return [q[0], q[1], q[2] + s * .006 * (weich(n - .015, n + .025, x) - weich(n + .03, 1, x)) * weich(0, .08, v)]; };
      L.add(net((x, v) => wulst(x, v), 60, 80, p), tube(reihe(40, x => h(0, x)), .005, p, 80), net((x, v) => { const q = h(0, x); return [q[0] - .02 * v, q[1] - .006 * v, q[2] - s * .035 * v]; }, 40, 4, p), tube(reihe(50, t => h(t, 1)), .0035, p, 90), net((x, v) => { const q = h(v, 1); return [q[0], q[1] + .012 * x, q[2] - s * .05 * x]; }, 4, 50, k));
      L.add(tube(reihe(60, t => { const v = .03 + .97 * t, q = wulst(naht(v), v); return [q[0], q[1], q[2] + s * .0008]; }), .0014, linie, 100));
      L.add(net((x, v) => { const a = h(1, x * .4), o = l(x, 0), e = [mix(-.148, -.19, Math.sin(x * Math.PI / 2)), mix(.768, .772, x), s * .1 * Math.cos(x * Math.PI / 2)], m = x < 0 ? a : o; return [mix(e[0], m[0], v) - .008 * Math.sin(Math.PI * v), mix(e[1], m[1], v) + .006 * Math.sin(Math.PI * v), mix(e[2], m[2], v)]; }, 40, 14, p)); // Lack über der Leuchte
      add(net((x, v) => so(v, x), 40, 70, mv));
      for (let i = 0; i < 3; i++) { const q = wulst(naht(.09) + .07 + i * .055, .09); L.add(box(.034, .0085, .006, k, [q[0], q[1], q[2] + s * .001], [0, s * .06, -.05], .003)); } // Schlitze vorn unten
      // Schwarze Blende mit klappbarer Fußraste
      const fr = group(plate(shape([[.0, -.03], [.2, -.03], [.205, .012], [.12, .02], [.075, .05], [.0, .052], [-.004, .02]].map(([x, y]) => [-x, y])), .012, mv, .004), box(.1, .03, .028, k, [-.095, -.004, s * .014], null, .012)); fr.position.set(.452, .27, s * .187); fr.rotation.z = -.33; L.add(fr);
    }
    { const a = haut(BACKE, 1); L.add(net((x, v) => { const q = a(v, 0); return [q[0] - (v > .99 ? .04 * Math.sin(x * Math.PI) : 0), q[1] - .003, q[2] * (x * 2 - 1)]; }, 12, 50, mv)); } // Deck unter der Sitzbank
    add(L);
    this.triebsatz(T);
    this.legs.position.y = 0; bake(b, [L, T, this.legs, this.boden, this.zeichen]); bake(L); bake(T, [this.kick, this.slots.haube]); bake(this.kick); bake(this.legs);
  }

  // Gezogene Schwinge mit lackierter Abdeckung links, Trommelbremse, Kotflügel
  vorn(P) {
    const g = group(), k = M.black, a = M.alu, p = this.paintPlain, y0 = .207, z = -.082, A = V(VX, y0, z), O = V(VX - .075, .262, z);
    const trommel = group(rod([0, 0, .03], [0, 0, 0], .058, M.aluDark, .055, 40), rod([0, 0, 0], [0, 0, -.012], .05, a, .044, 36)); trommel.position.copy(A).setZ(-.05);
    g.add(trommel, rod(A, O, .017, a, .021, 24), rod([VX, y0, -.108], [VX, y0, .03], .0085, M.steel), rod([VX, y0, -.1], [VX, y0, -.108], .013, M.steel, .013, 6), rod([O.x, O.y, -.1], [O.x, O.y, -.06], .02, a, .02, 28), rod([VX + .012, y0 + .02, z + .014], [VX - .03, .42, z + .014], .009, k, .009, 20), spring(V(VX + .008, y0 + .05, z + .014), V(VX - .028, .41, z + .014), .015, 7, .004, k));
    const s = shape([[.046, .16], [.044, .115], [.077, .075], [.07, .035], [.003, .008], [-.06, .04], [-.092, .1], [-.118, .168], [.046, .17]]), c = own(plate(s, .03, dop(p.clone()), .008, 5), p); c.position.set(VX, y0 + .008, z + .002); g.add(c);
    for (let i = 0; i < 3; i++) g.add(box(.052 - i * .006, .0065, .003, k, [VX - .038 - i * .002, .345 - i * .014, z - .0135], [0, 0, .03], .002)); g.add(rod([VX - .034, .3, z - .012], [VX - .034, .3, z - .0155], .006, k, .006, 16));
    g.add(tube([[VX - .02, y0 - .02, -.1], [VX - .12, .2, -.12], [VX - .16, .3, -.11], [VX - .13, .46, -.07]], .0042, k, 30), tube([[VX - .01, y0 + .01, -.1], [VX - .1, .235, -.125], [VX - .145, .33, -.115], [VX - .12, .47, -.06]], .0038, k, 30));
    g.add(rod([VX - .01, .41, -.05], [1.13, .47, 0], .02, k), rod([1.15, .43, 0], [1.1, .55, 0], .021, k));
    const fp = P('xfender'); if (fp.look !== 'none') { const m = dop((this.farbe?.[fp.id] == null ? p : lac(this.farbe[fp.id])).clone()); g.add(own(group(...paar(s => net(haut(NASE, s), 24, 40, m)), ...paar(s => { const h = haut(NASE, s); return tube(reihe(40, i => h(i, 1)), .0028, m, 60); })), m)); }
    return g;
  }

  schale(g) {
    const p = this.paintPlain, k = M.black, u = dop(M.plastic.clone()), n = 9, bis = 5.05 / n, ab = .55 / n;
    for (const s of [1, -1]) {
      const h = haut(KOPF, s);
      g.add(net((x, v) => h(x, mix(ab, bis, v)), 60, 60, p), net((x, v) => { const t = mix(bis, 1 + ab, v); return h(x, t > 1 ? t - 1 : t); }, 60, 50, u), tube(reihe(50, x => h(x, bis)), .0016, k, 60), tube(reihe(50, x => h(x, ab)), .002, k, 60));
      g.add(net((x, v) => { const q = h(1, v), m = [.8, 1.045, s * .19]; return [mix(m[0], q[0], x), mix(m[1], q[1], x), q[2] - s * .004 * (1 - x)]; }, 4, 40, k)); // Stirnseite am Griff
      const e = h(.86, .72), f = lac(s < 0 ? 0xe8c020 : 0xc4181c); g.add(box(.034, .012, .032, k, [e[0], e[1] + .002, e[2]], [0, 0, -.1], .003), box(.014, .008, .016, f, [.767, 1.043, s * .168], null, .003)); // Schalter
    }
    g.add(rod([.852, .93, 0], [.856, .985, 0], .045, k, .05, 32));
    // Tacho in einem flachen ovalen Fenster
    const D = (x, v, d) => { const q = x * 2 - 1, w = v * 2 - 1, r = Math.sqrt(1 - Math.min(1, Math.abs(w)) ** 2.4), e = haut(KOPF, q < 0 ? -1 : 1)(Math.abs(q) * .56 * (.62 + .38 * r), mix(5.16, 5.9, v) / n); return [e[0], e[1] + d, e[2]]; };
    const o = net((x, v) => D(x, v, .0014), 40, 12, dop(tachoMat())), uv = []; for (let i = 0; i <= 12; i++) for (let j = 0; j <= 40; j++) uv.push(j / 40, 1 - i / 12); o.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.add(o, tube([...rand((x, v) => D(x, v, .0025)), D(0, 0, .0025)], .0022, k, 120, 0), net((x, v) => D(x, v, .003 + .005 * Math.sin(Math.PI * v) * Math.sin(Math.PI * x)), 40, 10, dop(M.glass.clone())));
    const z = group(box(.044, .0012, .0018, M.red, [.022, 0, 0], null, .0004), rod([0, -.001, 0], [0, .0015, 0], .0045, k, .004, 16)), w = group(z), q = D(.5, .87, .0035), f = D(.5, .1, .0035); w.position.set(...q); w.rotation.z = Math.atan2(f[1] - q[1], f[0] - q[0]); w.scale.x = .8; this.needles.push(z); g.add(w);
  }
  leuchte() {} // sitzt im Beinschild, siehe rear()

  seat(p) {
    const o = p.look, m = o.carbon ? carbon(24) : std(this.farbe?.[p.id] ?? o.col, 0, .62, { roughnessMap: grain });
    // [x, oben, unten, Breite] von der Nase nach hinten: tiefe Mulde für den Fahrer, Stufe, hoher Soziusplatz
    const S = [[.655, .764, .738, .1], [.645, .788, .716, .19], [.62, .803, .7, .24], [.57, .81, .69, .275], [.49, .808, .682, .296], [.4, .808, .678, .308], [.33, .818, .68, .314], [.27, .844, .686, .316], [.2, .866, .697, .312], [.1, .885, .716, .3], [0, .9, .736, .28], [-.05, .902, .75, .252], [-.082, .88, .762, .212], [-.1, .83, .775, .15]];
    const g = group(own(loft(S.map(([x, h, u, b]) => [x, (h + u) / 2, b, h - u, 3.4]), m, { nx: 80, nt: 56 }), m)), naht = lac(0x3a3d40), n = q => { let i = 1; while (i < S.length - 1 && S[i][0] > q) i++; const [a, b] = [S[i - 1], S[i]], t = (q - a[0]) / (b[0] - a[0]); return a.map((v, j) => mix(v, b[j], t)); };
    const ring = (x, dx, r, mt) => { const [, h, u, b] = n(x), y = (h + u) / 2, e = 2 / 3.4; return tube(reihe(40, i => { const a = Math.PI * (i * 1.1 - .55), c = Math.cos(a), s = Math.sin(a), hh = n(x + dx * (1 - Math.max(0, c)))[1]; return [x + dx * (1 - Math.max(0, c)), y + Math.sign(c) * Math.abs(c) ** e * (c > 0 ? hh - y : y - u), Math.sign(s) * Math.abs(s) ** e * b / 2]; }), r, mt, 90); };
    g.add(ring(.285, .05, .0018, naht), ring(.0, 0, .0016, naht)); if (o.riemen) g.add(ring(.32, 0, .0042, M.black));
    for (const s of [-1, 1]) { g.add(tube(reihe(50, i => { const [, , u, b] = n(mix(.64, -.09, i)); return [mix(.64, -.09, i), u + .012, s * (b / 2 - .004)]; }), .0045, M.black, 80)); // Kederkante
      const d = [n(.17), n(.0)], q = [[.17, .795, d[0][3] / 2 - .008], [.155, .802, d[0][3] / 2 + .012], [.08, .826, .158], [.01, .852, d[1][3] / 2 + .014], [-.005, .856, d[1][3] / 2 - .008]].map(([x, y, z]) => [x, y, s * z]); g.add(tube(q, .009, M.plastic, 50)); } // Haltegriffe
    this.put('sitz', g, this.lid);
  }

  rear(P, anbau) {
    const g = group(), F = group(), k = M.black, bl = P('xblinker').look, O = M.orange, mv = this.mv, rot = std(0xc01018, .1, .2, { emissive: 0x500004, emissiveIntensity: .5 });
    // Lichtband: breiter Scheinwerfer, links und rechts die Blinker um die Ecke
    const A = (d, u0, u1) => s => (x, v) => { const h = front(s), u = mix(u0, u1, x), t = mix(.572, mix(.772, .735, weich(.45, .85, u)), v), q = h(u, t), n = weich(.15, .75, u); return [q[0] + d * (1 - n * .7), q[1] + d * .3, q[2] + s * d * n]; };
    const spiegel = dop(std(0xcfd6da, .75, .22, { emissive: 0xdfe6ea, emissiveIntensity: .07 })), glas = dop(M.glass.clone()), rl = std(0x7f888d, 0, .3, { transparent: true, opacity: .55 }); glas.opacity = .2;
    const Li = d => (x, v) => { const s = x < .5 ? -1 : 1; return A(d, 0, .212)(s)(Math.abs(x * 2 - 1), v); };
    F.add(own(net((x, v) => { const q = Li(0)(x, v), e = .034 * Math.min(1, Math.min(v, 1 - v) * 7) * Math.min(1, Math.min(x, 1 - x) * 12); return [q[0] + .001 - e, q[1], q[2]]; }, 70, 24, spiegel), spiegel), own(net(Li(.004), 60, 14, glas), glas), tube([...rand(Li(.002)), Li(.002)(0, 0)], .0022, k, 220, 0), rod([1.235, .66, 0], [1.262, .66, 0], .01, M.lamp, .013, 24));
    for (let i = 1; i < 26; i++) F.add(own(tube(reihe(8, v => Li(.0046)(i / 26, .04 + .92 * v)), i % 9 ? .00045 : .0011, rl, 10), rl)); // senkrechte Riffelung
    for (const s of [1, -1]) {
      const a = A(.004, .228, .87)(s), aus = bl === 'none', m = aus ? mv : O; F.add(net(a, 24, 14, dop(m.clone())), tube([...rand(A(.002, .228, .87)(s)), A(.002, .228, .87)(s)(0, 0)], .0022, aus ? mv : k, 160, 0));
      if (!aus) { for (let i = 1; i < 16; i++) F.add(tube(reihe(10, x => A(.0048, .228, .87)(s)(x, i / 16)), .0006, O, 12)); F.add(net(A(-.006, .228, .87)(s), 16, 10, dop(std(0xd8dcde, .9, .25)))); }
      if (bl === 'wing') F.add(tube(reihe(12, i => A(.009, .3, .8)(s)(i, .72 - .35 * i)), .0055, k, 30));
      // Rückleuchte: außen orange, Mitte rot
      const l = haut(LEUCHTE, s), c = (t0, t1, m) => net((x, v) => l(mix(t0, t1, x), v), 30, 24, dop(m.clone())); g.add(c(0, .49, aus ? mv : O), c(.505, 1, rot), tube(reihe(16, v => l(.498, v)), .0028, k, 30), tube(reihe(40, x => l(x, 0)), .0024, k, 60), tube(reihe(40, x => l(x, 1)), .0024, k, 60));
      for (let i = 1; i < 12; i++) g.add(tube(reihe(24, x => { const q = l(x, i / 12); return [q[0] - .0006 * x, q[1], q[2] + s * .0006 * (1 - x)]; }), .0006, i % 2 ? rot : O, 30));
      g.add(rod([.265, .685, s * .163], [.264, .686, s * .1735], .0115, k, .011, 24), rod([.264, .686, s * .1735], [.264, .686, s * .1752], .009, O, .0085, 24)); // Seitenrückstrahler neben der Sitzbank
    }
    // Spritzschutz mit Kennzeichen: läuft vom Heck in eine Spitze aus
    const S = (x, v) => { const s = x < .5 ? -1 : 1, q = Math.abs(x * 2 - 1), a = haut(LEUCHTE, s)(1 - q, 1), e = [mix(-.312, -.1, q ** 1.6), mix(.385, .47, q ** 1.2), s * mix(0, .15, Math.min(1, q * 1.25) ** .8)], w = v ** 1.15; return [mix(a[0], e[0], w), mix(a[1] - .002, e[1], v), mix(a[2], e[2], w)]; };
    if (anbau.includes('xkz')) { g.add(net(S, 60, 24, mv), tube(reihe(50, x => S(x, 1)), .003, mv, 80)); const h = group(box(.004, .134, .109, k, null, null, .001), mesh(new THREE.PlaneGeometry(.105, .13), plateMat('SFR'), [-.0032, 0, 0], [0, -Math.PI / 2, 0])), a = S(.5, .2), e = S(.5, .95); h.position.set((a[0] + e[0]) / 2 - .008, (a[1] + e[1]) / 2, 0); h.rotation.z = -Math.atan2(a[0] - e[0], a[1] - e[1]); g.add(h); } else g.add(radhaus(BACKE, LEUCHTE, .18, mv));
    // Aufkleber: Sechseck vorn, S50 neben der Sitzbank, Sfera auf der Backe
    F.add(bild((x, v) => { const y = (.5 - x) * .036, s = y < 0 ? -1 : 1, q = front(s)(Math.abs(y) / .3, mix(.155, .195, v)); return [q[0] + .002, q[1] + .001, y]; }, sechseck()));
    if (P('xdekor').look !== 'none') for (const s of [1, -1]) { const h = haut(BACKE, s), f = (t0, t1, a, b, d) => (x, v) => { const q = h(s > 0 ? mix(t1, t0, x) : mix(t0, t1, x), mix(a, b, v)); return [q[0], q[1], q[2] + s * d]; };
      g.add(bild(f(.52, .83, .34, .57, .0022), schrift('Sfera'))); }
    this.put('front', F); this.put('heck', g, this.lid);
    const w = group(); this.neon(P, w); this.put('unten', w);
  }
}

// Schriftzug mit dem geschwungenen S vor der Kugel
const schrift = t => canvasTex(512, 160, (c, w, h) => {
  const x = t === 'S50' ? 150 : 74; c.lineCap = c.lineJoin = 'round';
  const zug = (f, b, d) => { c.strokeStyle = c.fillStyle = f; c.lineWidth = b; c.save(); c.translate(d, d); c.beginPath(); c.arc(x, 74, 50, 0, 7); c.save(); c.globalAlpha = .9; if (b > 9) { c.fillStyle = '#c9ccce'; c.fill(); } c.restore(); c.beginPath(); c.moveTo(x - 62, 74); c.bezierCurveTo(x - 52, 118, x - 6, 118, x, 74); c.bezierCurveTo(x + 4, 34, x + 40, 30, x + 56, 52); c.stroke();
    if (t === 'S50') { c.beginPath(); c.moveTo(x + 122, 48); c.lineTo(x + 78, 48); c.lineTo(x + 76, 74); c.bezierCurveTo(x + 130, 58, x + 136, 112, x + 74, 104); c.moveTo(x + 178, 48); c.bezierCurveTo(x + 142, 48, x + 142, 106, x + 178, 106); c.bezierCurveTo(x + 214, 106, x + 214, 48, x + 178, 48); c.stroke(); }
    else { // f e r a in einem Strich, rund wie das Emblem
      const p = new Path2D(`M${x + 116} 40C${x + 84} 34 ${x + 86} 60 ${x + 86} 112M${x + 70} 72H${x + 112}M${x + 128} 84H${x + 184}C${x + 184} 50 ${x + 128} 50 ${x + 128} 84C${x + 128} 116 ${x + 168} 116 ${x + 184} 100M${x + 214} 112V84C${x + 214} 62 ${x + 232} 58 ${x + 254} 62M${x + 334} 112V84C${x + 334} 50 ${x + 276} 50 ${x + 276} 86C${x + 276} 118 ${x + 322} 116 ${x + 334} 92`); c.stroke(p); }
    c.restore(); };
  zug('#0d0e10', 17, 0); zug('#cfd2d4', 8, 0);
});
