// Werkstatt: Raum, Licht, Hebebühne, Werkbank, Teilelager, Rollenprüfstand
import * as THREE from 'three';
import { V, mesh, group, rod, tube, box, rrect, plate, latheZ, inst, canvasTex, shape, bake } from './geo.js';
import { M } from './bike.js';

const std = (color, metalness, roughness, extra) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
export const LIFT_X = 0, DYNO_X = -2.75;

export function environment(renderer) {
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  s.add(new THREE.Mesh(new THREE.BoxGeometry(10, 5, 10), new THREE.MeshBasicMaterial({ color: 0x54585a, side: THREE.BackSide })));
  const lit = (w, h, d, x, y, z, k, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
  lit(7, .1, .5, 0, 2.4, 1.6, 9); lit(7, .1, .5, 0, 2.4, -1.6, 9); lit(.1, 2, 3, 4.9, .4, 0, 5, 0xcfe2ff); lit(9.8, .1, 9.8, 0, -2.4, 0, .35, 0xa9a39a);
  lit(9.8, 1.6, .1, 0, -1.4, -4.9, .5, 0x3c4a52); lit(9.8, 1.6, .1, 0, -1.4, 4.9, .3, 0x30363a); lit(2, 1, .1, -2, .8, 4.8, 2.5);
  const t = pm.fromScene(s, .03).texture; pm.dispose();
  return t;
}

export class Workshop {
  constructor(scene) {
    const r = this.root = group(); scene.add(r);
    this.moebel = []; this.room(r); this.furniture(r); this.buildLift(r); this.buildDyno(r); this.lights(scene);
    const eigen = [this.deck, this.drum, this.fan, this.klemme, this.straps, ...this.moebel.map(m => m[0])];
    bake(r, [...eigen, ...this.arms]); for (const m of eigen) bake(m);
    this.liftH = 0;
    this.setLift(0);
  }

  room(r) {
    const W = 9.6, H = 3.1, D = 7.6, cx = -.6, cz = .9;
    const wall = canvasTex(1024, 512, (c, w, h) => {
      c.fillStyle = '#d9d9d2'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '90,86,76' : '255,255,250'},${Math.random() * .05})`; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 20 + Math.random() * 90, 10 + Math.random() * 50, Math.random() * 3, 0, 7); c.fill(); }
      const y = h * .55; c.fillStyle = '#365061'; c.fillRect(0, y, w, h); c.fillStyle = '#1d2b34'; c.fillRect(0, y, w, 5);
      for (let i = 0; i < 220; i++) { c.fillStyle = `rgba(${Math.random() < .6 ? '10,16,20' : '190,200,200'},${Math.random() * .09})`; c.fillRect(Math.random() * w, y + Math.random() * h * .45, 2 + Math.random() * 50, 1 + Math.random() * 5); }
      const g = c.createLinearGradient(0, h * .86, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); c.fillStyle = g; c.fillRect(0, h * .86, w, h);
    });
    const floor = canvasTex(1024, 1024, (c, w, h) => {
      c.fillStyle = '#7d7c78'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { const v = Math.random() * 255 | 0; c.fillStyle = `rgba(${v},${v},${v},.06)`; c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); }
      for (let i = 0; i < 46; i++) { const x = Math.random() * w, y = Math.random() * h, q = 14 + Math.random() * 80, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, `rgba(24,20,14,${.05 + Math.random() * .2})`); g.addColorStop(1, 'rgba(24,20,14,0)'); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); }
      c.strokeStyle = 'rgba(30,30,28,.55)'; c.lineWidth = 3; for (const p of [256, 768]) { c.beginPath(); c.moveTo(p, 0); c.lineTo(p, h); c.moveTo(0, p); c.lineTo(w, p); c.stroke(); }
    }, { repeat: [3, 2.4] });
    const plane = (w, h, m, p, rot) => { const q = mesh(new THREE.PlaneGeometry(w, h), m, p, rot); q.castShadow = false; r.add(q); return q; };
    const wm = std(0xffffff, 0, .75, { map: wall });
    plane(W, D, std(0xffffff, .05, .5, { map: floor }), [cx, 0, cz], [-Math.PI / 2, 0, 0]);
    plane(W, D, std(0xb9b9b2, 0, .95), [cx, H, cz], [Math.PI / 2, 0, 0]);
    plane(W, H, wm, [cx, H / 2, cz - D / 2]); plane(W, H, wm, [cx, H / 2, cz + D / 2], [0, Math.PI, 0]);
    plane(D, H, wm, [cx - W / 2, H / 2, cz], [0, Math.PI / 2, 0]); plane(D, H, wm, [cx + W / 2, H / 2, cz], [0, -Math.PI / 2, 0]);
    // Rolltor rechts mit Fensterband
    const gx = cx + W / 2 - .03, dm = std(0x9ba3a8, .5, .5);
    for (let i = 0; i < 13; i++) r.add(box(.03, .185, 2.9, i === 9 || i === 8 ? std(0xe8f2ff, 0, .3, { emissive: 0xcfe0f4, emissiveIntensity: .9 }) : dm, [gx, .1 + i * .19, .9], null, .008));
    r.add(box(.08, 2.6, .1, M.black, [gx, 1.3, -.6]), box(.08, 2.6, .1, M.black, [gx, 1.3, 2.4]), box(.1, .16, 3.1, M.black, [gx, 2.6, .9]));
    // Leuchtstoffröhren
    const tubeM = std(0xffffff, 0, .5, { emissive: 0xf6fbff, emissiveIntensity: 2.4 });
    for (const [x, z] of [[-2.7, -.3], [0, -.3], [2.5, -.3], [-2.7, 2], [0, 2], [2.5, 2]]) { const a = box(1.5, .05, .13, M.white, [x, H - .09, z]), b = rod([x - .7, H - .13, z], [x + .7, H - .13, z], .018, tubeM); a.castShadow = b.castShadow = false; r.add(a, b); }
    // Schild
    const sign = canvasTex(1024, 256, (c, w, h) => { c.fillStyle = '#1d2b34'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f3f3ee'; c.lineWidth = 8; c.strokeRect(18, 18, w - 36, h - 36); }); { const im = new Image(); im.onload = () => { const c = sign.image, h = 200, w = h * 690 / 330; c.getContext('2d').drawImage(im, (c.width - w) / 2, 28, w, h); sign.needsUpdate = true; }; im.src = 'logo.svg'; }
    const sm = std(0xffffff, .1, .35, { map: sign }); plane(1.9, .47, sm, [.05, 2.42, cz - D / 2 + .03]);
    const poster = canvasTex(512, 700, (c, w, h) => {
      c.fillStyle = '#e9e4d2'; c.fillRect(0, 0, w, h); c.fillStyle = '#0d4fae'; c.fillRect(0, 0, w, 420); c.fillStyle = '#f0b400'; c.beginPath(); c.arc(350, 190, 110, 0, 7); c.fill();
      c.strokeStyle = '#101214'; c.lineWidth = 15; for (const x of [140, 372]) { c.beginPath(); c.arc(x, 350, 54, 0, 7); c.stroke(); } c.lineWidth = 20; c.lineCap = 'round'; c.beginPath(); c.moveTo(140, 350); c.lineTo(225, 310); c.lineTo(300, 235); c.lineTo(372, 350); c.moveTo(130, 245); c.lineTo(225, 240); c.stroke(); c.fillStyle = '#b5170f'; c.beginPath(); c.moveTo(212, 248); c.lineTo(302, 252); c.lineTo(306, 210); c.lineTo(230, 215); c.fill();
      c.fillStyle = '#101214'; c.font = '700 118px "Barlow Condensed", sans-serif'; c.fillText('S 51', 36, 540); c.font = '600 42px "Barlow Condensed", sans-serif'; c.fillText('Zweitakt. Vier Gänge.', 40, 606); c.fillText('3,7 PS ab Werk.', 40, 654);
    });
    plane(.6, .82, std(0xffffff, 0, .7, { map: poster }), [2.75, 1.75, cz - D / 2 + .02]);
    // Bodenmarkierung Prüfstand
    const mk = std(0xd8a400, 0, .7);
    for (const z of [-.75, .75]) { const q = plane(2.9, .05, mk, [DYNO_X + .5, .003, z], [-Math.PI / 2, 0, 0]); q.castShadow = false; }
    // Weicher Kontaktschatten
    const sh = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
    const shm = new THREE.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false });
    for (const [x, z, w, d] of [[0, 0, 2.8, 1.2], [DYNO_X + .5, 0, 3, 1.5], [.1, -2.55, 4, 1.1], [-3.2, -2.55, 2.4, 1]]) { const q = plane(w, d, shm, [x, .006, z], [-Math.PI / 2, 0, 0]); q.receiveShadow = false; }
  }

  furniture(r) {
    const wood = std(0xffffff, 0, .7, { map: canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#8a6239'; c.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { c.strokeStyle = `rgba(${Math.random() < .5 ? '50,28,10' : '190,150,100'},${Math.random() * .25})`; c.lineWidth = Math.random() * 3; const y = Math.random() * h; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(170, y + 6, 340, y - 6, w, y + 3); c.stroke(); } }) });
    const steel = std(0x5d666c, .6, .5), red = std(0xa3150e, .3, .38), blue = std(0x1d4f8f, .3, .45), Z = -2.55, B = group();
    // Werkbank mit Schubladen, Schraubstock, Lampe
    const top = mesh(new THREE.BoxGeometry(2.3, .06, .66), wood, [.05, .88, Z]); B.add(top);
    for (const x of [-1.05, 1.13]) for (const z of [-.28, .28]) B.add(box(.06, .85, .06, steel, [x, .425, Z + z]));
    B.add(box(2.1, .03, .5, steel, [.05, .22, Z]), box(.62, .56, .56, red, [.78, .56, Z], null, .012));
    for (let i = 0; i < 4; i++) B.add(box(.58, .115, .02, red, [.78, .355 + i * .135, Z + .29]), box(.36, .014, .02, M.chrome, [.78, .385 + i * .135, Z + .305]));
    const vice = group(box(.12, .05, .16, blue, [0, .025, 0]), box(.09, .09, .1, blue, [0, .09, -.03]), box(.09, .09, .05, blue, [0, .09, .085]), box(.12, .025, .02, M.steel, [0, .13, .015]), box(.12, .025, .02, M.steel, [0, .13, .055]), rod([0, .08, .1], [0, .08, .22], .012, M.steel), rod([-.07, .08, .2], [.07, .08, .2], .006, M.steel)); vice.position.set(-.8, .91, Z + .2); B.add(vice);
    // Motorblock, Ölkanne, Flaschen, Lappen auf der Bank
    B.add(rod([-.35, .91, Z], [-.35, 1.0, Z], .045, M.alu), inst(new THREE.BoxGeometry(.13, .004, .13), M.alu, Array.from({ length: 8 }, (_, i) => new THREE.Matrix4().setPosition(-.35, .925 + i * .011, Z))));
    B.add(rod([-.08, .91, Z - .1], [-.08, 1.06, Z - .1], .05, std(0xe5a80a, .2, .4), .05, 24), rod([-.08, 1.06, Z - .1], [-.08, 1.1, Z - .1], .02, M.black), rod([.08, .91, Z - .12], [.08, 1.09, Z - .12], .035, std(0x15603a, .1, .4), .035, 20), rod([.08, 1.09, Z - .12], [.08, 1.13, Z - .12], .014, M.white), box(.2, .012, .14, std(0xb9462c, 0, .95), [.3, .916, Z + .12], [0, .4, 0]));
    B.add(tube([[1.05, .91, Z - .2], [1.05, 1.25, Z - .2], [.9, 1.45, Z - .05], [.75, 1.4, Z + .08]], .008, M.black), rod([.75, 1.4, Z + .08], [.71, 1.33, Z + .12], .03, blue, .075, 24));
    // Lochwand mit Werkzeug
    const pb = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#c9ced1'; c.fillRect(0, 0, w, h); c.fillStyle = '#5b6368'; for (let x = 8; x < w; x += 16) for (let y = 8; y < h; y += 16) { c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); } }, { repeat: [3, 2.4] });
    const wz = -2.88; B.add(mesh(new THREE.BoxGeometry(2.1, .85, .02), std(0xffffff, .3, .6, { map: pb }), [.05, 1.62, wz]));
    for (let i = 0; i < 9; i++) { const h = .13 + i * .018, x = -.88 + i * .085, y = 1.94; B.add(rod([x, y, wz + .03], [x, y - h, wz + .03], .006 + i * .0004, M.chrome), mesh(new THREE.TorusGeometry(.012 + i * .001, .005, 6, 16), M.chrome, [x, y + .008, wz + .03]), box(.026 + i * .002, .022, .009, M.chrome, [x, y - h - .008, wz + .03])); }
    for (let i = 0; i < 6; i++) { const x = .08 + i * .075; B.add(rod([x, 1.95, wz + .035], [x, 1.86, wz + .035], .014, i % 2 ? red : blue), rod([x, 1.86, wz + .035], [x, 1.74 - i * .008, wz + .035], .004, M.steel)); }
    B.add(rod([.66, 1.95, wz + .04], [.66, 1.62, wz + .04], .013, wood), box(.13, .045, .04, M.steel, [.66, 1.95, wz + .04]), rod([.8, 1.92, wz + .04], [.8, 1.64, wz + .04], .014, M.black), box(.1, .06, .05, M.black, [.8, 1.93, wz + .04]));
    for (const s of [-1, 1]) B.add(rod([.95 + s * .012, 1.78, wz + .035], [.95 + s * .04, 1.6, wz + .035], .009, red)); B.add(box(.04, .06, .015, M.steel, [.95, 1.81, wz + .035]));
    const ring = (x, y, q) => mesh(new THREE.TorusGeometry(q, .006, 6, 28), M.steel, [x, y, wz + .035]); B.add(ring(-.75, 1.42, .06), ring(-.55, 1.42, .075));
    B.add(box(.5, .05, .1, steel, [.45, 1.36, wz + .06])); for (let i = 0; i < 8; i++) B.add(rod([.24 + i * .06, 1.385, wz + .06], [.24 + i * .06, 1.42, wz + .06], .012 + i * .001, M.chrome, .012 + i * .001, 12));
    r.add(B); this.moebel.push([B, .05, -2.5, 1.35, .5]);
    // Teilelager: Regal mit Kartons, Zylindern, Reifen
    const R = group(), cols = ['#b98a55', '#a87945', '#c79c66']; const card = cols.map(c => std(c, 0, .9));
    for (const x of [-4.35, -2.35]) for (const z of [-2.82, -2.42]) R.add(box(.04, 2.1, .04, blue, [x, 1.05, z], null, .003));
    for (const y of [.18, .72, 1.26, 1.8]) R.add(box(2.04, .025, .46, steel, [-3.35, y, -2.62], null, .003));
    const lab = ['ZT', 'RZT', 'LT', 'PZ', 'JW']; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (const y of [.195, .735, 1.275]) for (let x = -4.25; x < -2.65;) { const w = .2 + rnd() * .2, h = .16 + rnd() * .22, d = .3; const b = mesh(new THREE.BoxGeometry(w, h, d), card[rnd() * 3 | 0], [x + w / 2, y + h / 2, -2.6 + rnd() * .04]); R.add(b);
      const t = lab[rnd() * 5 | 0]; const tm = std(0xffffff, 0, .7, { map: canvasTex(128, 64, (c) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#16181a'; c.font = '700 46px "Barlow Condensed", sans-serif'; c.textAlign = 'center'; c.fillText(t, 64, 48); }) }); R.add(mesh(new THREE.PlaneGeometry(.11, .055), tm, [x + w / 2, y + h * .6, b.position.z + d / 2 + .002])); x += w + .03; }
    for (let i = 0; i < 6; i++) { const t = mesh(new THREE.TorusGeometry(.235, .037, 12, 48), M.rubber, [-4.1 + i * .1, 2.09, -2.6], [0, Math.PI / 2 + .06, 0]); R.add(t); }
    r.add(R); this.moebel.push([R, -3.35, -2.6, 1.15, .4]);
    // Werkzeugwagen, Kompressor, Reifenstapel, Hocker
    const T = group(box(.62, .72, .42, red, [0, .5, 0], null, .014), box(.64, .03, .44, M.black, [0, .875, 0])); for (let i = 0; i < 5; i++) T.add(box(.56, .11, .02, red, [0, .22 + i * .132, .215]), box(.4, .013, .02, M.chrome, [0, .25 + i * .132, .23])); for (const x of [-.24, .24]) for (const z of [-.15, .15]) T.add(rod([x - .015, .06, z], [x + .015, .06, z], .06, M.rubber, .06, 20));
    T.add(rod([-.2, .9, .05], [.12, .9, .1], .009, M.chrome), rod([-.1, .91, -.08], [-.1, .98, -.08], .03, std(0x1f5fd0, .1, .4)), box(.16, .03, .1, M.steel, [.16, .905, -.08])); T.position.set(1.85, 0, -1.55); T.rotation.y = -.35; r.add(T); this.moebel.push([T, 1.85, -1.55, .5, .5]);
    const K = group(rod([-.35, .32, 0], [.35, .32, 0], .17, blue, .17, 32), box(.3, .2, .2, M.black, [-.05, .6, 0], null, .03), rod([.18, .5, -.08], [.18, .5, .08], .12, M.black, .12, 24), rod([-.25, .1, -.14], [-.25, .1, .14], .1, M.rubber, .1, 24)); K.position.set(3.25, 0, -2.3); r.add(K);
    for (let i = 0; i < 4; i++) r.add(mesh(new THREE.TorusGeometry(.235, .042, 12, 48), M.rubber, [3.3 + (i % 2) * .015, .045 + i * .082, -.9], [Math.PI / 2, 0, 0]));
    const S = group(rod([0, .46, 0], [0, .51, 0], .17, M.rubber, .165, 32)); for (let i = 0; i < 3; i++) { const a = i * 2.094; S.add(rod([Math.cos(a) * .08, .46, Math.sin(a) * .08], [Math.cos(a) * .2, 0, Math.sin(a) * .2], .012, M.chrome)); } S.position.set(2.7, 0, .6); r.add(S);
  }

  // Scherenhebebühne
  buildLift(r) {
    const y = std(0xd8a400, .2, .45), g = group(box(2.0, .05, .5, M.black, [.55, .025, 0]));
    this.deck = group(box(2.15, .05, .56, std(0x3a3f43, .6, .55), [.55, 0, 0]), box(2.15, .055, .02, y, [.55, 0, .285]), box(2.15, .055, .02, y, [.55, 0, -.285]), box(.1, .12, .08, y, [1.47, .08, .1]), box(.1, .12, .08, y, [1.47, .08, -.1]));
    for (let i = 0; i < 16; i++) this.deck.add(box(.015, .004, .46, M.steel, [-.45 + i * .132, .027, 0], null, 0));
    this.arms = [-1, 1].flatMap(z => [-1, 1].map(d => { const a = box(1.3, .05, .03, y, [.55, 0, z * (.2 + (d > 0 ? .035 : 0))]); a.userData.d = d; g.add(a); return a; }));
    this.cyl = group(); g.add(this.deck, this.cyl); g.position.x = LIFT_X - .55; r.add(g);
  }
  // Blendet Möbel aus, die zwischen Kamera c und Blickziel t stehen; Eintrag = [Gruppe, Mitte x, z, halbe Breite, Tiefe]
  frei(c, t) {
    const quer = (von, bis, m, h) => { const d = bis - von || 1e-6; return [(m - h - von) / d, (m + h - von) / d].sort((a, b) => a - b); };
    for (const [o, x, z, b, l] of this.moebel) { const [a0, a1] = quer(c.x, t.x, x, b), [b0, b1] = quer(c.z, t.z, z, l); o.visible = Math.max(a0, b0, 0) > Math.min(a1, b1, 1); }
  }
  setLift(h) {
    this.liftH = h; const top = .1 + h, mid = (top + .02) / 2, ang = Math.asin(Math.min(.98, (top - .07) / 1.3));
    this.deck.position.y = top; for (const a of this.arms) { a.position.y = mid; a.rotation.z = a.userData.d * ang; }
  }
  get deckY() { return this.liftH + .125; }

  // Rollenprüfstand: Trommel unter dem Hinterrad, Vorderrad in der Klemme
  buildDyno(r) {
    const dark = std(0x26292c, .5, .5), red = std(0xb5170f, .3, .4), g = group(), H = .3; this.dynoY = H + .02;
    for (const z of [-.42, .42]) g.add(box(2.7, H, .06, dark, [.5, H / 2, z], null, .01), box(2.7, .03, .065, red, [.5, H - .03, z + Math.sign(z) * .003], null, .004));
    g.add(box(.06, H, .8, dark, [1.82, H / 2, 0]), box(.06, H, .8, dark, [-.82, H / 2, 0]), box(1.55, .02, .8, std(0x43484c, .7, .5), [1.05, H - .01, 0]), box(.42, .02, .8, std(0x43484c, .7, .5), [-.63, H - .01, 0]));
    // Rillen ohne Kantenrundung: haarfeine Dreiecke blitzten sonst durch das Moped davor
    for (let i = 0; i < 11; i++) g.add(box(.012, .005, .74, M.steel, [.36 + i * .14, H + .001, 0], null, 0));
    // Trommel
    const R = .27; this.drum = group(); const dm = std(0xffffff, .85, .42, { map: canvasTex(1024, 64, (c, w, h) => { c.fillStyle = '#9da2a6'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? 40 : 230},${40},${40},0)`; } for (let x = 0; x < w; x += 8) { c.fillStyle = x % 16 ? '#8b9094' : '#a9aeb2'; c.fillRect(x, 0, 5, h); } c.fillStyle = '#e8c100'; c.fillRect(0, 0, 26, h); c.fillRect(512, 0, 26, h); }) });
    const body = mesh(new THREE.CylinderGeometry(R, R, .5, 64, 1, true), dm, null, [Math.PI / 2, 0, 0]);
    this.drum.add(body); for (const z of [-.25, .25]) { this.drum.add(rod([0, 0, z - .006], [0, 0, z + .006], R, dark, R, 48)); for (let i = 0; i < 5; i++) { const a = i * 1.2566; this.drum.add(rod([Math.cos(a) * .15, Math.sin(a) * .15, z - .008], [Math.cos(a) * .15, Math.sin(a) * .15, z + .008], .045, M.steel, .045, 20)); } }
    this.drum.add(rod([0, 0, -.42], [0, 0, .42], .03, M.steel)); this.drum.position.set(0, this.dynoY - R, 0); g.add(this.drum); this.drumR = R;
    g.add(box(.012, .02, .8, red, [-.415, H, 0]), box(.012, .02, .8, red, [.275, H, 0]));
    // Radklemme vorn und Spanngurte, spann() stellt beides auf das Fahrzeug ein
    this.klemme = group(); for (const z of [-1, 1]) this.klemme.add(box(.42, .16, .025, red, [0, H + .08, z * .08]), box(.03, .32, .025, red, [.19, H + .16, z * .08]));
    this.straps = group(); this.gurtM = std(0xe07b00, 0, .8); g.add(this.klemme, this.straps);
    // Gebläse vor dem Motor
    const F = group(mesh(new THREE.CylinderGeometry(.24, .24, .12, 40, 1, true), std(0xb5170f, .3, .4, { side: THREE.DoubleSide }), [0, .3, 0], [0, 0, Math.PI / 2]), rod([-.03, .3, 0], [.05, .3, 0], .05, dark), rod([.03, .07, 0], [.03, .53, 0], .012, dark), box(.2, .06, .36, dark, [0, .03, 0])); this.fan = group(); for (let i = 0; i < 5; i++) { const b = box(.01, .17, .08, M.steel, [0, .11, 0], [0, .5, 0]); this.fan.add(group(b)); this.fan.children[i].rotation.x = i * 1.2566; } this.fan.position.set(-.06, .3, 0); for (let i = 1; i < 5; i++) F.add(mesh(new THREE.TorusGeometry(i * .055, .003, 6, 40), M.chrome, [-.075, .3, 0], [0, Math.PI / 2, 0])); F.add(this.fan); F.position.set(1.25, 0, .98); F.rotation.y = .65; g.add(F);
    // Messpult
    const C = group(box(.5, .92, .4, dark, [0, .46, 0], null, .015), box(.5, .05, .42, red, [0, .9, 0]), rod([0, .92, -.08], [0, 1.05, -.08], .03, dark), box(.66, .42, .04, M.black, [0, 1.25, -.06], [-.12, 0, 0], .014));
    this.screenCanvas = document.createElement('canvas'); this.screenCanvas.width = 512; this.screenCanvas.height = 320;
    this.screenTex = new THREE.CanvasTexture(this.screenCanvas); this.screenTex.colorSpace = THREE.SRGBColorSpace;
    const sc = mesh(new THREE.PlaneGeometry(.62, .38), new THREE.MeshBasicMaterial({ map: this.screenTex, toneMapped: false }), [0, 1.252, -.036], [-.12, 0, 0]); sc.castShadow = false; C.add(sc, box(.36, .02, .14, M.plastic, [0, .935, .1], [.1, 0, 0])); C.position.set(.72, 0, -1.15); C.rotation.y = .1; g.add(C); this.moebel.push([C, DYNO_X + .72, -1.15, .6, .5]);
    g.position.x = DYNO_X; r.add(g); this.screen(null, 0, 0);
  }
  // Klemme ans Vorderrad, Gurte von den Griffen zum Rand der Bühne
  spann(b) {
    const x = this.klemme.position.x = b.slots.vr.position.x, y = this.dynoY;
    for (const o of this.straps.children) o.geometry.dispose(); this.straps.clear();
    for (const s of [-1, 1]) { const g = b.root.worldToLocal(b.body.localToWorld(b.griff[s].clone())), band = rod([g.x, g.y + y, g.z], [x - .12, y - .02, s * .39], .013, this.gurtM); band.scale.z = .2; this.straps.add(band, mesh(new THREE.TorusGeometry(.021, .005, 8, 24), this.gurtM, [g.x, g.y + y, g.z])); }
  }
  screen(pts, ps, rpm) {
    const c = this.screenCanvas.getContext('2d'); c.fillStyle = '#f3f5f6'; c.fillRect(0, 0, 512, 320); c.strokeStyle = '#cfd4d7'; c.lineWidth = 2; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(20, 90 + i * 44); c.lineTo(492, 90 + i * 44); c.stroke(); }
    c.fillStyle = '#121416'; c.font = '700 64px "Barlow Condensed", sans-serif'; c.fillText(ps.toFixed(1).replace('.', ',') + ' PS', 20, 66); c.font = '600 38px "Barlow Condensed", sans-serif'; c.textAlign = 'right'; c.fillText(Math.round(rpm) + ' U/min', 492, 60); c.textAlign = 'left';
    if (pts?.length > 1) { const mx = Math.max(5, ...pts.map(p => p[0] * p[1] / 7023.5)) * 1.1; c.strokeStyle = '#d8321c'; c.lineWidth = 6; c.beginPath(); pts.forEach(([r, n], i) => c[i ? 'lineTo' : 'moveTo'](20 + (r - 2500) / 11500 * 472, 306 - r * n / 7023.5 / mx * 210)); c.stroke(); }
    this.screenTex.needsUpdate = true;
  }

  lights(scene) {
    scene.add(new THREE.HemisphereLight(0xeef4ff, 0x5a5048, .75));
    const s = this.sun = new THREE.DirectionalLight(0xfff8ee, 2.1); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0004; s.shadow.normalBias = .008; s.shadow.radius = 4;
    Object.assign(s.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: .5, far: 7 }); scene.add(s, s.target);
    const rim = this.rim = new THREE.DirectionalLight(0xcfe2ff, .8); scene.add(rim, rim.target);
  }
  aim(x) { this.sun.position.set(x + 1.1, 3.6, 1.9); this.sun.target.position.set(x + .3, .4, 0); this.rim.position.set(x + 3, 2, -2.5); this.rim.target.position.set(x + .5, .5, 0); }
}
