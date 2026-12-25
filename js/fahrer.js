// Fahrer: Helm, Jacke, Jeans, Stiefel. Arme und Beine folgen den Griffen und Rasten des jeweiligen Fahrzeugs
import * as THREE from 'three';
import { V, mesh, group, loft, canvasTex } from './geo.js';

const ARM = [.29, .27], BEIN = [.43, .43], RUMPF = .47, UP = V(0, 1);
// Sitzpunkt [x, y über der Bank] und Fuß [x, y, z] je Fahrzeug
const HALTUNG = { s51: { sitz: .1, fuss: [.47, .285, .225] }, schwalbe: { sitz: .12, fuss: [.62, .36, .2] }, aerox: { sitz: .3, fuss: [.74, .47, .17] }, zip: { sitz: .26, fuss: [.7, .33, .13] }, sfera: { sitz: .3, fuss: [.76, .345, .13] }, vespa: { sitz: .3, fuss: [.7, .345, .13] }, beta: { sitz: .42, fuss: [.555, .378, .16] } };

export class Fahrer {
  constructor() {
    const stoff = (a, b) => canvasTex(128, 128, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); for (let i = 0; i < 3500; i++) { c.fillStyle = b[i % b.length]; c.fillRect(i * 37 % w, i * 91 % h, 1, 3); } }, { repeat: [3, 3] });
    const M = (o, r = .85) => new THREE.MeshStandardMaterial({ roughness: r, metalness: 0, ...o });
    const jacke = M({ color: 0xffffff, map: stoff('#22262a', ['#2b3035', '#1a1d20']) }, .7), rot = M({ color: 0xb5170f }, .6), jeans = M({ color: 0xffffff, map: stoff('#2c3a50', ['#3b4c66', '#212d40']) }), leder = M({ color: 0x17181a }, .55);
    // Glied entlang y von 0 bis l mit wechselnder Dicke
    const glied = (l, r, m) => { const p = r.map(([t, q]) => new THREE.Vector2(q, t * l)); p.unshift(new THREE.Vector2(.001, -r[0][1] * .7)); p.push(new THREE.Vector2(.001, l + r.at(-1)[1] * .7)); return mesh(new THREE.LatheGeometry(new THREE.CatmullRomCurve3(p.map(q => V(q.x, q.y))).getPoints(26).map(q => new THREE.Vector2(Math.max(0, q.x), q.y)), 20), m); };
    this.arme = []; this.beine = [];
    for (const s of [-1, 1]) {
      const hand = group(loft([[-.045, 0, .05, .045, 2.4], [0, .006, .088, .062, 3], [.05, 0, .092, .06, 3], [.075, -.018, .08, .035, 2.4]], leder, { nx: 14, nt: 20 }));
      const schuh = group(loft([[-.075, .05, .06, .09, 2.6], [-.04, .045, .078, .1, 3], [.05, .032, .084, .075, 3], [.15, .02, .092, .05, 3], [.195, .012, .06, .03, 2.4]], leder, { nx: 20, nt: 20 }), glied(.13, [[0, .05], [1, .06]], leder));
      this.arme.push({ s, a: glied(ARM[0], [[0, .063], [.3, .062], [1, .047]], jacke), b: glied(ARM[1], [[0, .048], [.3, .047], [.9, .035], [1, .036]], jacke), h: hand });
      this.beine.push({ s, a: glied(BEIN[0], [[0, .095], [.35, .086], [1, .062]], jeans), b: glied(BEIN[1], [[0, .062], [.3, .066], [.85, .05], [1, .053]], jeans), h: schuh });
    }
    // Rumpf entlang x, wird aufgerichtet
    const r = loft([[-.1, 0, .3, .2, 2.6], [-.03, 0, .345, .235, 2.6], [.1, .005, .31, .215, 2.5], [.26, .012, .36, .235, 2.6], [.4, .008, .4, .2, 2.7], [.47, -.004, .3, .15, 2.4], [.53, -.012, .15, .13, 2]], jacke, { nx: 40, nt: 40 });
    const streifen = loft([[.255, .012, .366, .241, 2.6], [.285, .012, .374, .24, 2.6], [.315, .011, .384, .234, 2.6]], rot, { nx: 6, nt: 40 });
    this.rumpf = group(r, streifen);
    // Vollvisierhelm, Blick nach +x
    const lack = new THREE.MeshPhysicalMaterial({ color: 0xf2f2ee, roughness: .25, clearcoat: 1 }), dunkel = new THREE.MeshPhysicalMaterial({ color: 0x0b0d10, roughness: .06, clearcoat: 1 });
    const schale = mesh(new THREE.SphereGeometry(.138, 40, 28), lack); schale.scale.set(1.06, 1.04, .93);
    const kinn = loft([[.0, -.075, .2, .11, 2.6], [.06, -.078, .19, .1, 2.6], [.115, -.076, .15, .085, 2.8], [.152, -.074, .09, .06, 2.6]], lack, { nx: 16, nt: 24 });
    const visier = mesh(new THREE.SphereGeometry(.1425, 40, 16, Math.PI - 1.02, 2.04, 1.12, .66), dunkel); visier.scale.set(1.07, 1.04, .94);
    const band = mesh(new THREE.TorusGeometry(.1385, .009, 8, 48, Math.PI), rot, [0, 0, 0], [0, Math.PI / 2, 0]); band.scale.set(.93, 1.04, .8); band.position.x = -.004;
    this.kopf = group(schale, kinn, visier, band); this.kopf.scale.setScalar(.93);
    this.obj = group(this.rumpf, this.kopf, ...[...this.arme, ...this.beine].flatMap(g => [g.a, g.b, g.h]));
  }

  // Auf das Fahrzeug setzen: Bankhöhe wird am Modell gemessen
  setz(bike, art) {
    const h = this.h = HALTUNG[art], strahl = new THREE.Raycaster(); bike.root.updateWorldMatrix(true, true);
    const o = bike.body.localToWorld(V(h.sitz, 1.4)); strahl.set(o, V(0, -1)); const t = strahl.intersectObject(bike.slots.sitz, true)[0];
    this.y = t ? bike.body.worldToLocal(t.point.clone()).y : .78; this.griff = bike.griff; bike.body.add(this.obj);
  }

  // Zwei Glieder zwischen a und c, das Gelenk knickt in Richtung pol
  static knick(g, a, c, [l1, l2], pol) {
    const d = c.clone().sub(a), L = Math.min(d.length(), (l1 + l2) * .999); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hoch = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const q = pol.clone().addScaledVector(d, -pol.dot(d)).normalize(), b = a.clone().addScaledVector(d, x).addScaledVector(q, hoch), e = a.clone().addScaledVector(d, L);
    g.a.position.copy(a); g.a.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize()); g.b.position.copy(b); g.b.quaternion.setFromUnitVectors(UP, e.sub(b).normalize());
  }

  // rueck 0..1 = zurückgelehnt, th = Winkel des Fahrzeugs, v = Tempo (m/s)
  haltung(rueck, th, v) {
    const h = this.h, huft = V(h.sitz - rueck * .05, this.y + .075), g = this.griff;
    let w = .16 + Math.min(.22, v * .009) - rueck * .5; // Neigung nach vorn; so weit zurück, wie die Arme reichen
    const schulter = w => V(huft.x + Math.sin(w) * RUMPF, huft.y + Math.cos(w) * RUMPF), reich = ARM[0] + ARM[1] + .035;
    while (w < 1 && Math.hypot(schulter(w).x - g[1].x, schulter(w).y - g[1].y, .18 - Math.abs(g[1].z)) > reich) w += .02;
    const S = schulter(w); this.rumpf.position.copy(huft); this.rumpf.rotation.z = Math.PI / 2 - w;
    this.kopf.position.set(S.x + Math.sin(w) * .1 + .035, S.y + .185, 0); this.kopf.rotation.z = -th * .6 - .06;
    for (const a of this.arme) {
      const griff = g[a.s], hand = griff.clone().add(V(-.052, .012)), sch = V(S.x - .005, S.y - .045, a.s * .175);
      Fahrer.knick(a, sch, hand, ARM, V(-.25, -.75, a.s * .8)); a.h.position.copy(griff).add(V(-.012, .012)); a.h.rotation.set(0, 0, -.12);
    }
    for (const b of this.beine) {
      const [x, y, z] = h.fuss, fuss = V(x, y, b.s * z);
      Fahrer.knick(b, V(huft.x + .02, huft.y, b.s * .085), V(x - .03, y + .1, b.s * z), BEIN, V(.6, .8, b.s * .22)); b.h.position.copy(fuss).x -= .03; b.h.rotation.set(0, -b.s * .12, 0);
    }
  }
}
