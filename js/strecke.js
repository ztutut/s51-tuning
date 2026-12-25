// Landschaft zum Straßennetz: Fahrbahnen, Kreuzungen, Alleen, Felder, Seen, Wälder und drei Dörfer, dazu Himmel und Licht
import * as THREE from 'three';
import { V, group, rod, canvasTex, inst, bake } from './geo.js';
import { std, blatt, rnd } from './welt.js';
import { Doerfer } from './dorf.js';
import { BREITE } from './fahrt.js';
import { WEGE, STRASSEN, KNOTEN, FELDER, SEEN, ACKER, belag, uferlinie } from './wege.js';

const DUNST = 0xcddae2, ZELLE = 16;

export class Strecke {
  constructor(renderer) {
    const sc = this.scene = new THREE.Scene(); sc.fog = new THREE.Fog(DUNST, 90, 760);
    this.cam = new THREE.PerspectiveCamera(60, 1, .08, 1600);
    this.auf = STRASSEN.ring; // Straße, an der gerade gebaut wird: ort, winkel, band und die Dörfer beziehen sich darauf
    this.raster = new Map(); for (const w of WEGE) if (!w.vor) for (let i = 0; i < w.p.length; i += 2) this.fach(this.raster, w.p[i].x, w.p[i].z).push(w.p[i]);
    this.fest = new Map(); // feste Körper je Fach, siehe stoss in fahrt.js
    this.sperr = []; this.rotoren = []; this.fern = []; this.voll = new Map(); // Sperrkreise [x, z, r] für Bäume, Windräder, je nach Entfernung ausgeblendete Teile, bestellte Felder
    this.himmel(renderer); this.boden(); new Doerfer(this); for (const l of SEEN) this.see(...l); this.natur(); this.ferne(); this.schilder();
  }
  fach(m, x, z) { const k = Math.floor(x / ZELLE) * 4096 + Math.floor(z / ZELLE); let l = m.get(k); if (!l) m.set(k, l = []); return l; }
  ort(s, q, y) { return this.auf.ort(s, q, y); }
  winkel(s) { return this.auf.winkel(s); }
  // Abstand zur nächsten Straßenmitte, ab 32 m genügt „weit weg“
  abstand(x, z) { let m = 1e9; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const p of this.raster.get(Math.floor(x / ZELLE + i) * 4096 + Math.floor(z / ZELLE + j)) || []) m = Math.min(m, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(m); }
  jeStrasse(f) { for (const w of Object.values(STRASSEN)) { this.auf = w; f(w); } this.auf = STRASSEN.ring; }
  // Viele gleiche Dinge, in Kacheln geteilt: was außer Sicht oder zu weit weg ist, wird nicht gezeichnet
  streue(geo, mat, l, weit, schatten = true) {
    const k = new Map(); for (const m of l) { const e = m.elements, id = Math.floor(e[12] / 160) + ',' + Math.floor(e[14] / 160); k.has(id) ? k.get(id).push(m) : k.set(id, [m]); }
    for (const [id, t] of k) { const i = inst(geo, mat, t), [x, z] = id.split(',').map(q => (+q + .5) * 160); i.castShadow = schatten; this.scene.add(i); this.fern.push([i, x, z, weit + 113]); }
  }

  himmel(renderer) {
    const sc = this.scene, tex = canvasTex(2048, 512, (c, w, h) => { // oben Zenit, unten Horizont
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f6fb5'); g.addColorStop(.55, '#7fb0da'); g.addColorStop(1, '#d5e2ea'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 34; i++) { // Quellwolken: viele weiche Bälle auf flacher Unterseite
        const x = rnd() * w, y = h * (.42 + rnd() * .46), q = (1.15 - y / h) * 1.5, b = 60 + rnd() * 120;
        for (const dx of [-w, 0, w]) for (let j = 0; j < 26; j++) { const u = (j * .618 % 1) * 2 - 1, r = (14 + (j * 7 % 19)) * (1.2 - u * u) * q, X = x + dx + u * b * q, Y = y - (j * .37 % 1) * r * 1.3; const f = c.createRadialGradient(X, Y, 0, X, Y, r); f.addColorStop(0, 'rgba(255,255,255,.34)'); f.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = f; c.fillRect(X - r, Y - r, 2 * r, 2 * r); }
      }
    });
    tex.wrapS = THREE.RepeatWrapping;
    const dom = this.dom = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2 + .02), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })); dom.renderOrder = -2;
    const pm = new THREE.PMREMGenerator(renderer), klein = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), dom.material), wiese = new THREE.Mesh(new THREE.CircleGeometry(50, 24), new THREE.MeshBasicMaterial({ color: 0x5d6a45 })), sonne = new THREE.Mesh(new THREE.SphereGeometry(2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff2d8).multiplyScalar(40) }));
    wiese.rotation.x = -Math.PI / 2; wiese.position.y = -1; sonne.position.set(18, 26, 14); klein.add(ball, wiese, sonne);
    sc.environment = pm.fromScene(klein, 0, .1, 100).texture; sc.environmentIntensity = .85; pm.dispose();
    // Waldkante am Horizont
    const wald = canvasTex(2048, 128, (c, w, h) => { for (const [f, y0, a] of [['#9db1b3', .3, 26], ['#7f9789', .55, 16]]) { c.fillStyle = f; for (let x = 0; x < w; x += 3) { const y = h * y0 + Math.sin(x / w * 6.2832 * 3) * a + Math.sin(x / w * 6.2832 * 7 + 2) * a * .5 + rnd() * 7; c.fillRect(x, y, 4, h); } } });
    const ring = this.ring = new THREE.Mesh(new THREE.CylinderGeometry(1000, 1000, 95, 64, 1, true), new THREE.MeshBasicMaterial({ map: wald, side: THREE.BackSide, transparent: true, fog: false, depthWrite: false })); ring.position.y = 38; ring.renderOrder = -1;
    sc.add(dom, ring, new THREE.HemisphereLight(0xdcebff, 0x6a7048, .7));
    const l = this.sonne = new THREE.DirectionalLight(0xfff0d6, 3.1); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -.0005; l.shadow.normalBias = .02;
    Object.assign(l.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 }); sc.add(l, l.target);
  }
  // Himmel und Schatten wandern mit
  folge(p, vor) { this.dom.position.set(p.x, 0, p.z); this.ring.position.set(p.x, 38, p.z); this.sonne.target.position.copy(p).addScaledVector(vor, 7); this.sonne.position.copy(this.sonne.target.position).add(V(18, 26, 14)); const t = performance.now() / 1000; this.rotoren.forEach((r, i) => (r.rotation.x = t * .9 + i)); for (const [o, x, z, weit] of this.fern) o.visible = (x - p.x) ** 2 + (z - p.z) ** 2 < weit * weit; }

  // Streifen neben oder auf der Straße von q0 bis q1; h = Höhe
  band(q0, q1, mat, { von = 0, bis = this.auf.n, h = 0, u = 1, v = 12, schritt = 2 } = {}) {
    const pos = [], uv = [], idx = [], m = Math.ceil((bis - von) / schritt);
    for (let i = 0; i <= m; i++) { const s = Math.min(bis, von + i * schritt); for (const [q, x] of [[q0, 0], [q1, u]]) { const o = this.ort(s, q, h); pos.push(o.x, o.y, o.z); uv.push(x, s / v); } if (i < m) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3)); g.setIndex(idx);
    const o = new THREE.Mesh(g, blatt(mat)); o.receiveShadow = true; this.scene.add(o); return o;
  }

  boden() {
    const streu = (c, w, h, n, f) => { for (let i = 0; i < n; i++) f(rnd() * w, rnd() * h); };
    const gras = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#566b34'; c.fillRect(0, 0, w, h); streu(c, w, h, 15000, (x, y) => { c.fillStyle = ['#475c2aaa', '#687d3eaa', '#7d864c88', '#3d5024aa'][rnd() * 4 | 0]; c.fillRect(x, y, 1 + rnd() * 1.5, 2 + rnd() * 7); }); }, { repeat: [1, 1] });
    const g = new THREE.PlaneGeometry(3600, 3600, 90, 90), f = []; for (let i = 0; i < g.attributes.position.count; i++) { const v = .78 + rnd() * .3; f.push(v, v * (.95 + rnd() * .08), v * .92); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(f, 3)); g.attributes.uv.array.forEach((x, i, a) => (a[i] = x * 720));
    const wiese = new THREE.Mesh(g, std(0xffffff, gras, { vertexColors: true })); wiese.rotation.x = -Math.PI / 2; wiese.position.set(140, -.05, 180); wiese.receiveShadow = true; this.scene.add(wiese);
    // Bankett und Fahrbahn: Asphalt mit Rissen, Flicken, Leitlinie 4 m Strich, 8 m Lücke; wiederholt sich alle 24 m
    const kies = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#7d7a5c'; c.fillRect(0, 0, w, h); streu(c, w, h, 6000, (x, y) => { c.fillStyle = ['#5f6b38bb', '#98907499', '#6b6650aa', '#a59c8488'][rnd() * 4 | 0]; c.fillRect(x, y, 2 + rnd() * 2, 2 + rnd() * 3); }); }, { repeat: [1, 1] });
    const vor = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n }), kiesM = std(0xffffff, kies, vor(1));
    const strasse = canvasTex(512, 2048, (c, w, h) => {
      c.fillStyle = '#6b6c6c'; c.fillRect(0, 0, w, h);
      streu(c, w, h, 84000, (x, y) => { const v = rnd() * 255 | 0; c.fillStyle = `rgba(${v},${v},${v},.13)`; c.fillRect(x, y, 1 + rnd() * 2, 1 + rnd() * 2); });
      for (const x of [.17, .33, .67, .83]) { const d = c.createLinearGradient((x - .07) * w, 0, (x + .07) * w, 0); d.addColorStop(0, 'rgba(30,30,32,0)'); d.addColorStop(.5, 'rgba(30,30,32,.2)'); d.addColorStop(1, 'rgba(30,30,32,0)'); c.fillStyle = d; c.fillRect((x - .07) * w, 0, .14 * w, h); }
      c.fillStyle = 'rgba(70,71,73,.45)'; c.fillRect(w * .62, h * .58, w * .17, h * .05); c.strokeStyle = 'rgba(40,40,42,.4)'; c.lineWidth = 2; c.strokeRect(w * .62, h * .58, w * .17, h * .05);
      for (let i = 0; i < 4; i++) { c.beginPath(); let x = rnd() * w, y = rnd() * h; c.moveTo(x, y); for (let j = 0; j < 14; j++) c.lineTo(x += (rnd() - .5) * 34, y += 7 + rnd() * 12); c.strokeStyle = 'rgba(35,35,37,.38)'; c.lineWidth = 1.5; c.stroke(); }
      c.fillStyle = '#dcdcd4'; for (const x of [.03, .95]) c.fillRect(x * w, 0, .02 * w, h); for (const y of [0, h / 2]) c.fillRect(w * .49, y, w * .02, h / 6);
      streu(c, w, h, 2500, (x, y) => { c.fillStyle = 'rgba(95,96,96,.55)'; c.fillRect(x, y, 2, 2); });
    }, { repeat: [1, 1] });
    strasse.anisotropy = 8;
    // Dorfwege ohne Linien, Kreuzungsflächen aus dem gleichen Asphalt; Feldwege mit zwei Fahrspuren und Grasstreifen
    const glatt = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#6b6c6c'; c.fillRect(0, 0, w, h); streu(c, w, h, 21000, (x, y) => { const v = rnd() * 255 | 0; c.fillStyle = `rgba(${v},${v},${v},.13)`; c.fillRect(x, y, 1 + rnd() * 2, 1 + rnd() * 2); }); }, { repeat: [1, 1] });
    const spur = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#8a785a'; c.fillRect(0, 0, w, h); streu(c, w, h, 9000, (x, y) => { c.fillStyle = ['#75654aaa', '#a08c69aa', '#6a5a42aa', '#b3a07c88'][rnd() * 4 | 0]; c.fillRect(x, y, 1 + rnd() * 4, 1 + rnd() * 4); }); for (let i = 0; i < 5200; i++) { const m = i % 3, x = m ? (m === 1 ? rnd() * .16 : 1 - rnd() * .16) : .5 + (rnd() - .5) * .24; c.fillStyle = ['#5c7034', '#6f8440', '#7d864c'][rnd() * 3 | 0]; c.fillRect(x * w, rnd() * h, 2 + rnd() * 2, 3 + rnd() * 7); } }, { repeat: [1, 1] });
    glatt.anisotropy = spur.anisotropy = 8;
    const M = { land: std(0xffffff, strasse, { roughness: .92, ...vor(3) }), eng: std(0xffffff, glatt, { roughness: .92, ...vor(3) }), feld: std(0xffffff, spur, vor(3)) }, flick = std(0xffffff, glatt, { roughness: .92, ...vor(4) }), rand = std(0xffffff, kies, vor(2));
    this.jeStrasse(w => {
      const e = w.zu ? {} : { von: 13, bis: w.n - 13 }; this.band(-BREITE, BREITE, M[w.art], { ...e, schritt: 1, v: w.art === 'land' ? 24 : 6 });
      if (w.art !== 'feld') for (const s of [-1, 1]) this.band(s * (BREITE - .05), s * (BREITE + .75), kiesM, { ...e, h: -.015, v: 1.2 });
    });
    // Einmündungen: Fläche mit ausgerundeten Ecken bis zur Mitte der Hauptstraße, darunter etwas breiter das Bankett
    const linie = [], teer = [], schotter = [];
    for (const { w, s, arme } of KNOTEN) for (const { st, ende, seite } of arme) {
      const rein = ende ? st : st.her, mund = d => { const q = 3 + d, l = []; for (let j = -12; j <= 12; j += 2) l.push(w.ort(s + j, seite * 2.72)); for (const e of [1, -1]) { const b = rein.ort(rein.n - 13, e * seite * q), a = w.ort(s + e * (12 + d), seite * q), c = w.ort(s + e * q, seite * q); const kurve = []; for (let t = 0; t <= 8; t++) { const u = t / 8, x = 1 - u; kurve.push(V(a.x * x * x + 2 * c.x * x * u + b.x * u * u, 0, a.z * x * x + 2 * c.z * x * u + b.z * u * u)); } l.push(...(e > 0 ? kurve : kurve.reverse())); }
        const g = new THREE.ShapeGeometry(new THREE.Shape(l.map(p => new THREE.Vector2(p.x, -p.z)))); g.rotateX(-Math.PI / 2); g.attributes.uv.array.forEach((x, i, a) => (a[i] = x / 6)); return g; };
      if (st.art !== 'feld') schotter.push(mund(.75)); teer.push([mund(0), st.art === 'feld']);
      if (st.art !== 'feld') for (let q = .45; q < 2.9; q += .75) { const o = new THREE.Object3D(); o.position.copy(rein.ort(rein.n - 4.2, q, .004)); o.rotation.set(-Math.PI / 2, 0, -rein.winkel(rein.n - 4)); o.updateMatrix(); linie.push(o.matrix.clone()); }
    }
    const flaeche = (g, m, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.receiveShadow = true; sc.add(o); }, sc = this.scene, dreck = std(0xffeccc, kies, vor(4));
    for (const g of schotter) flaeche(g, rand, -.012); for (const [g, f] of teer) flaeche(g, f ? dreck : flick); this.streue(new THREE.PlaneGeometry(.5, .5), std(0xdcdcd4, null, vor(6)), linie, 160, false);

    // Felder: Bestand mit Oberseite und Kante zur Straße
    const feld = (a, b, hoch) => [canvasTex(256, 256, (c, w, h) => { c.fillStyle = a; c.fillRect(0, 0, w, h); streu(c, w, h, 9000, (x, y) => { c.fillStyle = b[rnd() * b.length | 0]; c.fillRect(x, y, 2 + rnd() * 3, 2 + rnd() * 3); }); }, { repeat: [1, 1] }),
      canvasTex(256, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(.35, hoch); g.addColorStop(1, '#2d3a18'); c.fillStyle = g; c.fillRect(0, 0, w, h); streu(c, w, h, 1700, (x, y) => { c.fillStyle = b[rnd() * b.length | 0] + '77'; c.fillRect(x, y, 2, 4 + rnd() * 16); }); }, { repeat: [1, 1] })];
    const F = { raps: feld('#d9bd1c', ['#f0d934', '#b99c12', '#8f9a2a', '#e6cc22'], '#6f8428'), korn: feld('#bfa45a', ['#d6bd74', '#a78c45', '#c9b066', '#8f7a3a'], '#a08a48'), mais: feld('#4f7a2a', ['#6b9636', '#3d6420', '#85a645', '#5a8a30'], '#47702a') }, hoch = { raps: .42, korn: .14, mais: .34 }; // niedrig, damit man durchfahren kann: Stoppelfeld und junger Mais
    for (const f in F) F[f] = F[f].map(m => std(0xffffff, m));
    for (const [id, q0, q1, von, bis, f] of FELDER) {
      this.auf = STRASSEN[id]; const [m, k] = F[f], h = hoch[f];
      this.band(q0, q1, m, { von, bis, h, u: Math.abs(q1 - q0) / 2.5, v: 2.5, schritt: 5 });
      for (const q of [q0, q1]) this.wand(q, von, bis, h, k);
      for (const s of [von, bis]) this.stueck([this.ort(s, q0), this.ort(s, q1)], h, k);
      for (let s = von; s <= bis; s += 4) for (let q = Math.abs(q0); q <= Math.abs(q1); q += 4) { const p = this.ort(s, q * Math.sign(q0)); this.voll.set(Math.round(p.x / 8) * 4096 + Math.round(p.z / 8), f); }
    }
    this.auf = STRASSEN.ring;
  }
  // Festen Körper eintragen; er steht in jedem Fach, das er mit 3 m Rand berührt
  sperre(k) { const r = k.r + 3; for (let i = Math.floor((k.x - r) / ZELLE); i <= Math.floor((k.x + r) / ZELLE); i++) for (let j = Math.floor((k.z - r) / ZELLE); j <= Math.floor((k.z + r) / ZELLE); j++) this.fach(this.fest, i * ZELLE, j * ZELLE).push(k); }
  // Alles an einem Bauwerk, was zwischen 25 cm und 1,6 m hoch ist, wird fest: Wände, Zäune, Säulen, Pfosten. Dächer und Vordächer nicht
  feste(o) {
    o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(), m = new THREE.Matrix4(), da = [], a = -o.rotation.y, C = Math.cos(a), S = Math.sin(a);
    o.traverse(t => { if (!t.isMesh) return; t.geometry.boundingBox || t.geometry.computeBoundingBox(); const b = t.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(inv, t.matrixWorld)); if (b.max.y + o.position.y > .25 && b.min.y + o.position.y < 1.6) da.push(b); });
    da.sort((p, q) => (q.max.x - q.min.x) * (q.max.z - q.min.z) - (p.max.x - p.min.x) * (p.max.z - p.min.z)); const e = .12;
    da.forEach((b, i) => { if (da.slice(0, i).some(g => b.min.x > g.min.x - e && b.max.x < g.max.x + e && b.min.z > g.min.z - e && b.max.z < g.max.z + e)) return; const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2, l = Math.max(.04, (b.max.x - b.min.x) / 2), t = Math.max(.04, (b.max.z - b.min.z) / 2); this.sperre({ x: o.position.x + x * C - z * S, z: o.position.z + x * S + z * C, r: Math.hypot(l, t), a, l, b: t, h: b.max.y + o.position.y }); });
  }
  staemme(l, r) { for (const { elements: e } of l) this.sperre({ x: e[12], z: e[14], r: r * Math.hypot(e[0], e[2]), h: 0 }); }
  nah(x, z) { return this.fest.get(Math.floor(x / ZELLE) * 4096 + Math.floor(z / ZELLE)) || []; }
  belag(x, z) { const b = belag(x, z); return b.art === 'wiese' && this.imFeld({ x, z }) ? ACKER : b; }
  imFeld(p) { return this.voll.has(Math.round(p.x / 8) * 4096 + Math.round(p.z / 8)); }
  // Pflanzen im Feld stehen nur im Umkreis von 22 m und wandern mit: je Rasterpunkt immer dieselbe Pflanze
  halme(x, z) {
    const E = 1.1, N = 20, i0 = Math.round(x / E), j0 = Math.round(z / E), k = i0 * 4096 + j0; if (k === this.halmK) return; this.halmK = k; const m = this.pflanzen, o = this.halmO ??= new THREE.Object3D(), c = this.halmC ??= new THREE.Color(); let n = 0;
    for (let i = i0 - N; i <= i0 + N; i++) for (let j = j0 - N; j <= j0 + N; j++) { const q = Math.abs(Math.sin(i * 12.99 + j * 78.23) * 43758.5) % 1, r = q * 97 % 1; o.position.set((i + q - .5) * E, -.02, (j + r - .5) * E); const f = (i - i0) ** 2 + (j - j0) ** 2 < N * N && this.voll.get(Math.round(o.position.x / 8) * 4096 + Math.round(o.position.z / 8)); if (!f || belag(o.position.x, o.position.z).art !== 'wiese') continue;
      o.rotation.y = q * 6.3; o.scale.set(1.5, { raps: 1.75, korn: .7, mais: 1.5 }[f] * (.8 + r * .4), 1.5); o.updateMatrix(); m.setMatrixAt(n, o.matrix); m.setColorAt(n++, c.set({ raps: 0xffe23a, korn: 0xffdf9a, mais: 0xb6e070 }[f])); }
    m.count = n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
  }
  wand(q, von, bis, h, mat, schritt = 5) { const l = []; for (let s = von; s <= bis; s += schritt) l.push(this.ort(s, q)); this.stueck(l, h, mat); }
  stueck(l, h, mat) { // senkrechte Fläche entlang einer Punktreihe
    const pos = [], uv = [], idx = []; let d = 0; l.forEach((p, i) => { if (i) d += p.distanceTo(l[i - 1]); pos.push(p.x, -.05, p.z, p.x, h, p.z); uv.push(d / 2.5, 0, d / 2.5, 1); if (i) { const a = i * 2 - 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); mat.side = THREE.DoubleSide; this.scene.add(new THREE.Mesh(g, mat));
  }

  natur() {
    const sc = this.scene, o = new THREE.Object3D(), setz = (p, rot, s, sy = s) => { o.position.copy(p); o.rotation.set(0, rot, 0); o.scale.set(s, sy, s); o.updateMatrix(); return o.matrix.clone(); };
    const imDorf = s => this.auf.orte.some(([a, b]) => s > a - 15 && s < b + 15), imWald = s => this.auf.wald.some(([a, b]) => s > a && s < b), frei = (p, d) => !this.sperr.some(([x, z, r]) => (p.x - x) ** 2 + (p.z - z) ** 2 < (r + d) ** 2);
    // Laub: Zweige als freigestellte Flächen rund um die Krone, Normalen nach außen gerichtet
    const laub = canvasTex(256, 256, (c, w) => { for (let i = 0; i < 520; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * w * .46, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r; c.save(); c.translate(x, y); c.rotate(rnd() * 6.3); c.fillStyle = ['#4d6e26', '#5f822f', '#76983a', '#3d5a1e', '#87a548'][rnd() * 5 | 0]; c.beginPath(); c.ellipse(0, 0, 11, 5, 0, 0, 7); c.fill(); c.restore(); } });
    const krone = (() => { const pos = [], nor = [], uv = [], idx = [], m = V(0, 5.4), X = V(1), Y = V(0, 1), N = V(0, 0), q = new THREE.Quaternion();
      for (let i = 0; i < 46; i++) { const y = 1 - 2 * (i + .5) / 46, a = i * 2.39996, r = Math.sqrt(1 - y * y), d = V(Math.cos(a) * r, y, Math.sin(a) * r), p = d.clone().multiply(V(1.75, 2.35, 1.75)).multiplyScalar(.62 + .38 * (i * .618 % 1)).add(m); q.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)); X.set(1, 0, 0).applyQuaternion(q); Y.set(0, 1, 0).applyQuaternion(q); const b = pos.length / 3, g = 1.05;
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const e = p.clone().addScaledVector(X, u * g).addScaledVector(Y, v * g); pos.push(e.x, e.y, e.z); N.copy(e).sub(m).normalize(); N.y += .35; N.normalize(); nor.push(N.x, N.y, N.z); uv.push((u + 1) / 2, (v + 1) / 2); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; })();
    const rinde = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#5b5143'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.fillStyle = rnd() < .5 ? '#3a3229aa' : '#857a66aa'; c.fillRect(rnd() * w, rnd() * h, 2, 8 + rnd() * 26); } });
    const stamm = new THREE.CylinderGeometry(.13, .2, 4.6, 9, 1); stamm.translate(0, 2.2, 0);
    const baum = []; const pflanz = (p, s) => { if (this.abstand(p.x, p.z) > 4.6) baum.push(setz(p, rnd() * 6.3, s, s * (.95 + rnd() * .2))); };
    this.jeStrasse(w => {
      if (w.art !== 'feld') for (let s = 4; s < w.n - 4; s += 13) for (const q of [-1, 1]) { const p = this.ort(s + rnd() * 2, q * (6.7 + rnd() * .4)); if (!imDorf(s) && !imWald(s) && !w.offen(s, q, 13) && frei(p, 1) && rnd() < (w.art === 'land' ? .88 : .3)) pflanz(p, .95 + rnd() * .35); }
      for (const [s, q] of w.garten) { const p = this.ort(s, q); if (frei(p, 1.8) && this.abstand(p.x, p.z) > 7 && !this.imFeld(p)) baum.push(setz(p, rnd() * 6.3, .62 + rnd() * (Math.abs(q) > 25 ? .6 : .3))); }
    });
    for (let w = 0; w < 46; w++) { const x = -680 + rnd() * 1660, z = -480 + rnd() * 1340; for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 62, p = V(x + Math.cos(a) * r, 0, z + Math.sin(a) * r); if (this.abstand(p.x, p.z) > 24 && frei(p, 12) && !this.imFeld(p)) baum.push(setz(p, a, 1.1 + rnd() * .7)); } } // Waldstücke
    const laubM = blatt(std(0xe4e8d8, laub, { alphaTest: .45 })); laubM.map.anisotropy = 2;
    this.staemme(baum, .2); for (const [g, m] of [[stamm, std(0xffffff, rinde)], [krone, laubM]]) this.streue(g, m, baum, 560);
    // Grasbüschel am Straßenrand
    const halme = farben => canvasTex(128, 128, (c, w, h) => { for (let i = 0; i < 70; i++) { const x = rnd() * w, b = (rnd() - .5) * 34; c.strokeStyle = farben[rnd() * 4 | 0]; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x, h * .5, x + b, h * (.1 + rnd() * .55)); c.stroke(); } }), halm = halme(['#66803a', '#7f9947', '#55702d', '#a3a45c']), hell = halme(['#c9c9b4', '#e6e6d2', '#9fa886', '#f4f4e4']);
    const buschel = new THREE.BufferGeometry(); buschel.setAttribute('position', new THREE.Float32BufferAttribute([-.32, 0, 0, .32, 0, 0, .32, .42, 0, -.32, .42, 0, 0, 0, -.32, 0, 0, .32, 0, .42, .32, 0, .42, -.32], 3)); buschel.setAttribute('normal', new THREE.Float32BufferAttribute(Array(8).fill([0, 1, 0]).flat(), 3)); buschel.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2)); buschel.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    const halmM = f => blatt(std(f, halm, { alphaTest: .4 })); this.kiefern(setz, buschel, halmM(0x9db878));
    const gr = []; this.jeStrasse(w => { for (let i = 0; i < w.n * 3.4; i++) { const s = rnd() * w.n, q = (rnd() < .5 ? -1 : 1) * ((w.art === 'feld' ? 2.9 : 3.75) + rnd() ** 1.6 * 5), p = this.ort(s, q, -.06); if ((!imDorf(s) || Math.abs(q) > 5.6) && !imWald(s) && this.abstand(p.x, p.z) > (w.art === 'feld' ? 2.8 : 3.7) && !w.kahl.some(([a, b, c, d]) => s > a && s < b && q > c && q < d)) gr.push(setz(p, rnd() * 6, .6 + rnd() * .8)); } });
    this.streue(buschel, halmM(0xffffff), gr, 110, false);
    this.pflanzen = new THREE.InstancedMesh(buschel, blatt(std(0xffffff, hell, { alphaTest: .4 })), 1700); this.pflanzen.setColorAt(0, new THREE.Color()); this.pflanzen.count = 0; this.pflanzen.frustumCulled = false; this.pflanzen.receiveShadow = true; sc.add(this.pflanzen);
    // Leitpfosten alle 50 m, in engen Kurven außen rot-weiße Richtungstafeln
    const pf = canvasTex(32, 256, (c, w, h) => { c.fillStyle = '#eeeeea'; c.fillRect(0, 0, w, h); c.fillStyle = '#16181a'; c.fillRect(0, h * .16, w, h * .24); c.fillStyle = '#f5f7ff'; c.fillRect(w * .3, h * .2, w * .4, h * .15); }), pg = new THREE.BoxGeometry(.05, 1, .12); pg.translate(0, .5, 0);
    const po = [], ta = []; this.jeStrasse(w => { if (w.art === 'land') for (let s = w.zu ? 0 : 25; s < w.n - 10; s += 50) for (const q of [-1, 1]) if (!imDorf(s) && !w.offen(s, q)) po.push(setz(this.ort(s, q * 3.75), -this.winkel(s), 1)); });
    this.staemme(po, .06); this.streue(pg, std(0xffffff, pf, { roughness: .6 }), po, 220);
    const pfeil = canvasTex(256, 256, (c, w) => { c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, w, w); c.fillStyle = '#c4161c'; for (const x of [-.02, .5]) { c.beginPath(); for (const [a, b] of [[x, 0], [x + .24, 0], [x + .48, .5], [x + .24, 1], [x, 1], [x + .24, .5]]) c.lineTo(a * w, b * w); c.fill(); } });
    this.jeStrasse(w => { if (w.art === 'land') for (let s = 0; s < w.n; s += 14) if (Math.abs(w.kr(s)) > 1 / 62 && !w.offen(s, 0, 17) && (w.zu || Math.min(s, w.n - s) > 20)) { const r = Math.sign(w.kr(s)), a = this.winkel(s); o.position.copy(this.ort(s, -r * 5.1, .85)); o.rotation.set(0, -a - Math.PI / 2 + r * .5, 0); o.scale.set(-r * -1, 1, 1); o.updateMatrix(); ta.push([o.matrix.clone(), r]); } });
    const tg = new THREE.PlaneGeometry(.75, .75), tr = tg.clone(); tr.attributes.uv.array.forEach((x, i, a) => { if (i % 2 === 0) a[i] = 1 - x; }); const tm = std(0xffffff, pfeil, { roughness: .5, side: THREE.DoubleSide });
    for (const r of [-1, 1]) { const l = ta.filter(t => t[1] === r).map(t => { t[0].decompose(o.position, o.quaternion, o.scale); o.scale.set(1, 1, 1); return o.matrix.compose(o.position, o.quaternion, o.scale).clone(); }); if (l.length) { this.staemme(l, .1); this.streue(r > 0 ? tg : tr, tm, l, 260); const st = new THREE.CylinderGeometry(.025, .025, 1.25, 8); st.translate(0, -.25, -.03); this.streue(st, std(0x9a9fa2, null, { metalness: .6, roughness: .5 }), l, 200); } }
  }

  // Kiefernwald links und rechts der Straße: hohe rötliche Stämme, Schirmkronen
  kiefern(setz, buschel, halm) {
    const nadel = canvasTex(256, 256, (c, w) => { for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * w * .4, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r; c.strokeStyle = ['#2f4a2a', '#3c5c33', '#4b6c3b', '#25391f'][rnd() * 4 | 0]; c.lineWidth = 1.7; for (let j = 0; j < 12; j++) { const b = a - 1.1 + j * .2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * 21, y + Math.sin(b) * 21); c.stroke(); } } });
    const borke = canvasTex(64, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#b0663a'); g.addColorStop(.5, '#8d5a3c'); g.addColorStop(1, '#4e4138'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { c.fillStyle = rnd() < .6 ? '#2a201a88' : '#d08a5a55'; c.fillRect(rnd() * w, rnd() * h, 3, 6 + rnd() * 16); } });
    const stamm = new THREE.CylinderGeometry(.1, .21, 11, 9, 1); stamm.translate(0, 5.4, 0); const pos = [], nor = [], uv = [], idx = [], N = V(0, 0);
    for (let i = 0; i < 30; i++) { const y = 7.2 + (i / 30) * 4.6, a = i * 2.4, r = 1.7 * Math.sqrt(1 - ((y - 9) / 3.4) ** 2) * (.55 + .45 * (i * .618 % 1)), cx = Math.cos(a) * r, cz = Math.sin(a) * r, k = 1.15, h = (i % 3 - 1) * .5; const b = pos.length / 3;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = cx + Math.cos(a) * v * k - Math.sin(a) * u * k, z = cz + Math.sin(a) * v * k + Math.cos(a) * u * k, Y = y + v * h - Math.abs(u) * .12; pos.push(x, Y, z); N.set(x, (Y - 8.4) * 1.2 + 1.2, z).normalize(); nor.push(N.x, N.y, N.z); uv.push((u + 1) / 2, (v + 1) / 2); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const krone = new THREE.BufferGeometry(); krone.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); krone.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); krone.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); krone.setIndex(idx);
    const l = [], gras = []; this.jeStrasse(w => { for (const [a, b] of w.wald) for (let s = a; s < b; s += 3.4) for (const q of [-1, 1]) for (let i = 0; i < 3; i++) { const p = this.ort(s + rnd() * 3, q * (6.2 + (i + rnd()) ** 1.5 * 7)); if (this.abstand(p.x, p.z) > 5.6) l.push(setz(p, rnd() * 6.3, .85 + rnd() * .4, .85 + rnd() * .35)); const g = this.ort(s + rnd() * 3, q * (4.6 + rnd() * 14), -.05); if (this.abstand(g.x, g.z) > 3.8) gras.push(setz(g, rnd() * 6, .7 + rnd() * .7, .5 + rnd() * .5)); } });
    this.staemme(l, .21); for (const [g, m] of [[stamm, std(0xffffff, borke)], [krone, blatt(std(0xfff0c4, nadel, { alphaTest: .4 }))]]) this.streue(g, m, l, 560);
    // Waldboden und Waldgras
    const boden = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#5c4b34'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { c.fillStyle = ['#6e5a3c', '#45382a', '#7d6a48', '#4b5a30'][rnd() * 4 | 0]; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 6, 1.5); } }, { repeat: [1, 1] });
    const bodenM = std(0xffffff, boden, { polygonOffset: true, polygonOffsetFactor: -.5, polygonOffsetUnits: -.5 }); this.jeStrasse(w => { for (const [a, b] of w.wald) for (const q of [-1, 1]) this.band(q * (w.art === 'feld' ? 2.9 : 3.7), q * 34, bodenM, { von: a - 4, bis: b + 4, h: -.03, u: 10, v: 3, schritt: 4 }); });
    this.streue(buschel, halm, gras, 110, false);
  }
  // Teich oder See: Ufer und spiegelndes Wasser, dazu Schilf
  see(x, z, a, b, dichte) {
    this.wasser ??= std(0x35525a, null, { roughness: .07, metalness: .35, envMapIntensity: .6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); this.ufer ??= std(0x8b8159, null, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const [k, m, y] of [[1.07, this.ufer, -.04], [1, this.wasser, -.035]]) { const s = new THREE.Shape(); for (let i = 0; i < 48; i++) { const w = i / 48 * 6.2832, r = k * uferlinie(w); s[i ? 'lineTo' : 'moveTo'](Math.cos(w) * a * r, Math.sin(w) * b * r); } const o = new THREE.Mesh(new THREE.ShapeGeometry(s), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; this.scene.add(o); }
    for (let i = -1; i <= 1; i++) this.sperr.push([x + i * a * .6, z, b * 1.1]);
    const h = canvasTex(128, 128, (c, w, t) => { for (let i = 0; i < 34; i++) { const X = 8 + rnd() * (w - 16), B = (rnd() - .5) * 18, k = t * (.05 + rnd() * .4); c.strokeStyle = ['#6d7f3c', '#8c9150', '#55682e'][rnd() * 3 | 0]; c.lineWidth = 2.4; c.beginPath(); c.moveTo(X, t); c.quadraticCurveTo(X, t * .5, X + B, k); c.stroke(); if (rnd() < .3) { c.strokeStyle = '#5a3a22'; c.lineWidth = 5; c.beginPath(); c.moveTo(X + B * .8, k + 16); c.lineTo(X + B, k); c.stroke(); } } });
    const o = new THREE.Object3D(), l = [], g = new THREE.PlaneGeometry(1.3, 1.7); g.translate(0, .8, 0); for (let i = 0; i < (a + b) * 6 * dichte; i++) { const w = i % 9 < 6 ? rnd() * 2.6 + 2.6 : rnd() * 6.28, r = .96 + rnd() * .1; o.position.set(x + Math.cos(w) * a * r, -.05, z - Math.sin(w) * b * r); o.rotation.y = rnd() * 6; o.scale.setScalar(.6 + rnd() * .5); o.updateMatrix(); l.push(o.matrix.clone()); }
    const i = inst(g, blatt(std(0xffffff, h, { alphaTest: .4 })), l); i.castShadow = false; this.scene.add(i);
  }
  // Windräder am Horizont, Strommasten und Strohballen auf der Wiese
  ferne() {
    const weiss = std(0xe9ecee, null, { roughness: .6 }), holz = std(0x5d4c3a), sc = this.scene;
    for (const [x, z] of [[690, -160], [800, -40], [700, 190], [890, 280], [-330, 520], [-470, 40]]) { const t = group(rod([0, -1, 0], [0, 62, 0], 1.7, weiss, .9, 14), rod([-2.4, 62.6, 0], [2.6, 62.6, 0], 1.3, weiss, 1.1, 12)), r = group(rod([0, 0, 0], [1, 0, 0], .9, weiss, .5, 12)); for (let i = 0; i < 3; i++) { const b = rod([0, 0, 0], [0, 26, 0], 1, weiss, .18, 8); b.scale.x = .3; const f = group(b); f.rotation.x = i * 2.0944; r.add(f); } r.position.set(-3, 62.6, 0); t.add(r); t.position.set(x, 0, z); t.rotation.y = -.5; t.traverse(o => { o.castShadow = false; }); this.rotoren.push(r); sc.add(t); this.feste(t); }
    const masten = group(), orte = []; for (let s = 1815; s <= 2085; s += 45) { const p = this.ort(s, 13); if (this.abstand(p.x, p.z) < 6) continue; const a = this.winkel(s), m = group(rod([0, -.2, 0], [0, 7.6, 0], .14, holz, .1, 9), rod([0, 7.1, -.95], [0, 7.1, .95], .055, holz, .055, 6)); for (const z of [-.8, 0, .8]) m.add(rod([0, 7.15, z], [0, 7.36, z], .05, weiss, .035, 8)); m.position.copy(p); m.rotation.y = -a; masten.add(m); orte.push([.8, 0, -.8].map(q => this.ort(s, 13 + q, 7.36))); }
    const draht = std(0x2a2c2e); for (let i = 1; i < orte.length; i++) for (let k = 0; k < 3; k++) { const a = orte[i - 1][k], b = orte[i][k], pts = [0, .25, .5, .75, 1].map(t => a.clone().lerp(b, t).setY(7.36 - 2.4 * t * (1 - t))); for (let j = 1; j < 5; j++) masten.add(rod(pts[j - 1].toArray(), pts[j].toArray(), .014, draht, .014, 4)); }
    this.feste(masten); bake(masten); sc.add(masten);
    const stroh = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#c4a253'; c.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { c.fillStyle = ['#d9ba6a', '#a78640', '#e3ca82', '#8f7134'][rnd() * 4 | 0]; c.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 12, 1.4); } }), o = new THREE.Object3D(), l = [], g = new THREE.CylinderGeometry(.75, .75, 1.25, 26); g.rotateZ(Math.PI / 2);
    for (let i = 0; i < 46; i++) { const s = 1830 + rnd() * 255, q = (i % 2 ? 1 : -1) * (17 + rnd() * 42); o.position.copy(this.ort(s, q, .7)); o.rotation.y = rnd() * 3; o.updateMatrix(); if (this.abstand(o.position.x, o.position.z) > 9 && !this.imFeld(o.position)) l.push(o.matrix.clone()); }
    this.staemme(l, .72); sc.add(inst(g, std(0xffffff, stroh), l));
  }
  // Vorwegweiser vor jeder Kreuzung, an der Seitenstraße dazu „Vorfahrt gewähren“
  schilder() {
    const zink = std(0x9a9fa2, null, { metalness: .6, roughness: .5 }), pfeil = { links: [-1, 0], gerade: [0, -1], rechts: [1, 0] }, dreieck = [], name = (k, r) => k[r]?.name || (r === 'gerade' && k.vorn);
    for (const w of WEGE) for (const k of w.kreuz) {
      const zeilen = ['gerade', 'links', 'rechts'].filter(r => name(k, r)), s = k.s - (k.ende ? 21 : 24), H = zeilen.length * .46 + .1, orts = (w.vor || w).orte.length && Math.abs(w.rand(s) - 2.95) < .1;
      const t = canvasTex(320, Math.round(320 * H / 1.7), (c, b, h) => { c.fillStyle = '#f2c200'; c.fillRect(0, 0, b, h); c.strokeStyle = '#111'; c.lineWidth = 5; c.strokeRect(5, 5, b - 10, h - 10); zeilen.forEach((r, i) => { const y = (i + .5) * h / zeilen.length, [x, z] = pfeil[r]; c.save(); c.translate(38, y); c.rotate(Math.atan2(z, x)); c.beginPath(); c.moveTo(-18, 0); c.lineTo(14, 0); c.moveTo(3, -12); c.lineTo(16, 0); c.lineTo(3, 12); c.lineWidth = 7; c.stroke(); c.restore(); c.fillStyle = '#111'; c.textBaseline = 'middle'; let p = 46; do c.font = `600 ${p}px "Barlow Condensed",sans-serif`; while (c.measureText(name(k, r)).width > b - 86 && p--); c.fillText(name(k, r), 70, y + 2); }); });
      const m = std(0xffffff, t, { roughness: .5 }), hinten = zink, g = group(); for (const [z, mat, dreh] of [[.02, m, 0], [-.02, hinten, Math.PI]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1.7, H), mat); o.position.set(0, 2.1, z); o.rotation.y = dreh; g.add(o); }
      for (const x of [-.6, .6]) g.add(rod([x, 0, -.05], [x, 2.1 + H / 2, -.05], .03, zink, .03, 8)); const p = w.ort(s, orts ? 4.3 : 4.9), a = w.winkel(s); g.position.copy(p); g.rotation.y = -a - Math.PI / 2; this.scene.add(g); this.feste(g); this.fern.push([g, p.x, p.z, 170]);
      if (k.ende) { const o = new THREE.Object3D(); o.position.copy(w.ort(w.n - 8.5, 5.4)); o.rotation.y = -w.winkel(w.n - 8.5) - Math.PI / 2; o.updateMatrix(); dreieck.push(o.matrix.clone()); }
    }
    const v = canvasTex(128, 128, (c, w) => { for (const [f, r] of [['#c4161c', 62], ['#f4f4f0', 38]]) { c.fillStyle = f; c.beginPath(); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2.0944; c.lineTo(64 + Math.cos(a) * r, 50 + Math.sin(a) * r); } c.fill(); } }), tg = new THREE.PlaneGeometry(.95, .95), pg = new THREE.CylinderGeometry(.03, .03, 2.3, 8); tg.translate(0, 2.05, .04); pg.translate(0, 1.15, 0);
    this.staemme(dreieck, .05); this.streue(tg, std(0xffffff, v, { alphaTest: .5, side: THREE.DoubleSide }), dreieck, 170); this.streue(pg, zink, dreieck, 170);
  }
}
