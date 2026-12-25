// Zwei Dörfer an der Landstraße: Zweitakthausen (Kirche, Teich, Feuerwehr) und Kolbenrode (Pflaster, Fachwerk, Tankstelle, Plattenbau)
import * as THREE from 'three';
import { mesh, group, rod, canvasTex, bake } from './geo.js';
import { std, blatt, rnd } from './welt.js';
import { STRASSEN, TEICH } from './wege.js';

const DOPPEL = { side: THREE.DoubleSide };
// Quader mit Textur im Metermaß (m = Kachelgröße), damit Putz und Ziegel überall gleich groß sind
function quader(w, h, d, mat, x = 0, y = 0, z = 0, m = 3) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, mass = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < 24; i++) { const [a, b] = mass[i / 4 | 0]; uv.setXY(i, uv.getX(i) * a / m, uv.getY(i) * b / m); }
  return mesh(g, mat, [x, y, z]);
}
const prisma = (pts, tiefe, mat, bevel = 0) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: tiefe - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); g.translate(0, 0, -tiefe / 2 + bevel); g.attributes.uv.array.forEach((x, i, a) => (a[i] = x / 3)); return mesh(g, mat); };
const kachel = (w, h, f) => canvasTex(w, h, f, { repeat: [1, 1] });
const streu = (c, w, h, n, farben, b, t) => { for (let i = 0; i < n; i++) { c.fillStyle = farben[rnd() * farben.length | 0]; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * b, 1 + rnd() * t); } };

function stoffe() {
  const putz = kachel(256, 256, (c, w, h) => { c.fillStyle = '#f4f2ec'; c.fillRect(0, 0, w, h); streu(c, w, h, 5000, ['#00000009', '#ffffff1c', '#6b5f4a0a'], 5, 5); });
  const ziegel = (a, b) => kachel(256, 256, (c, w, h) => { c.fillStyle = '#2a1712'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { const X = x * 32 - (y % 2) * 16, g = c.createLinearGradient(X, 0, X + 30, 0), f = rnd() < .5 ? a : b; g.addColorStop(0, f[0]); g.addColorStop(.4, f[1]); g.addColorStop(1, f[0]); c.fillStyle = g; c.beginPath(); c.roundRect(X, y * 32 - 4, 30, 34, [0, 0, 9, 9]); c.fill(); } });
  const holz = kachel(256, 256, (c, w, h) => { for (let x = 0; x < 16; x++) { const v = 78 + rnd() * 34; c.fillStyle = `rgb(${v + 14},${v},${v * .78})`; c.fillRect(x * 16, 0, 15, h); c.fillStyle = '#1c150f'; c.fillRect(x * 16 + 15, 0, 1, h); } streu(c, w, h, 900, ['#00000022', '#ffffff10'], 1, 40); });
  const klinker = kachel(512, 512, (c, w, h) => { c.fillStyle = '#a2978a'; c.fillRect(0, 0, w, h); for (let y = 0; y < 32; y++) for (let x = 0; x < 13; x++) { c.fillStyle = ['#8a4636', '#96503d', '#7e3e30', '#9d5a45'][rnd() * 4 | 0]; c.fillRect(x * 42.67 - (y % 2) * 21.3, y * 16, 40.5, 13.6); } });
  const platte = kachel(256, 256, (c, w, h) => { c.fillStyle = '#d5d2c8'; c.fillRect(0, 0, w, h); streu(c, w, h, 5000, ['#00000014', '#ffffff22', '#8a7f6a1c'], 4, 4); c.strokeStyle = '#8d8a82'; c.lineWidth = 5; c.strokeRect(0, 0, w, h); });
  const latten = kachel(256, 128, (c, w, h) => { c.fillStyle = '#e9e5da'; for (let x = 6; x < w; x += 32) { c.beginPath(); c.moveTo(x, h); c.lineTo(x, 22); c.lineTo(x + 9, 6); c.lineTo(x + 18, 22); c.lineTo(x + 18, h); c.fill(); } c.fillRect(0, 34, w, 10); c.fillRect(0, 88, w, 10); });
  const hecke = kachel(256, 256, (c, w, h) => { c.fillStyle = '#3c5422'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = ['#4d6b2a', '#5f8033', '#2e4219'][rnd() * 3 | 0]; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 7, 3.5, rnd() * 6, 0, 7); c.fill(); } });
  const gehweg = kachel(256, 256, (c, w, h) => { c.fillStyle = '#6f6d68'; c.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) { const v = 142 + rnd() * 26; c.fillStyle = `rgb(${v},${v - 3},${v - 9})`; c.fillRect(x * 64 - (y % 2) * 32, y * 64, 61, 61); } streu(c, w, h, 2600, ['#00000016', '#ffffff16'], 3, 3); });
  const stein = kachel(512, 512, (c, w, h) => { c.fillStyle = '#3f3d39'; c.fillRect(0, 0, w, h); for (let y = 0; y < 20; y++) for (let x = 0; x < 21; x++) { const v = 96 + rnd() * 50, X = x * 25.6 - (y % 2) * 12.8, g = c.createRadialGradient(X + 11, y * 25.6 + 9, 2, X + 12, y * 25.6 + 12, 17); g.addColorStop(0, `rgb(${v + 28},${v + 26},${v + 20})`); g.addColorStop(1, `rgb(${v * .62},${v * .62},${v * .6})`); c.fillStyle = g; c.beginPath(); c.roundRect(X + rnd() * 2, y * 25.6 + rnd() * 2, 22 + rnd() * 2, 22 + rnd() * 2, 6); c.fill(); } });
  const wand = c => std(c, putz), lack = (c, r = .35) => std(c, null, { roughness: r });
  return {
    wand: [0xe9ddbf, 0xd9bf8c, 0xd2dbd3, 0xe5c5ab, 0xe4e0d6, 0xc9b9a0, 0xb8c6d2].map(wand), dach: [ziegel(['#7c3322', '#b05a3f'], ['#6d2d1f', '#9c4a34']), ziegel(['#4a3029', '#6e4a3f'], ['#40302b', '#5d443b'])].map(t => std(0xffffff, t)), schiefer: std(0xffffff, ziegel(['#33383d', '#59616a'], ['#2c3136', '#4b525a'])),
    holz: std(0xffffff, holz), balken: std(0x3b2a1e), klinker: std(0xffffff, klinker), platte: std(0xffffff, platte), sockel: std(0x77736a, putz), rahmen: lack(0xf1efe8, .5), glas: std(0x18242c, null, { roughness: .06, metalness: .55 }), bank: std(0xa9a59a), tuer: [0x5a3b25, 0x2f4a3a, 0x7a2f22, 0x33475a].map(c => lack(c, .5)), laden: [0x3f5d43, 0x7a3b2a, 0x3e566b].map(c => lack(c, .6)),
    zink: std(0x8b9196, null, { metalness: .6, roughness: .45 }), beton: std(0xb9b6ae, putz), rot: lack(0xb5170f), weiss: lack(0xeeece4), schwarz: lack(0x15171a), chrom: std(0xd8dadc, null, { metalness: 1, roughness: .15 }), gummi: std(0x1a1b1c), latten: blatt(std(0xffffff, latten, { alphaTest: .5 })), hecke: std(0xffffff, hecke), gehweg: () => std(0xffffff, gehweg), stein: () => std(0xffffff, stein, { roughness: .8 }),
    lampe: lack(0xf7f3df, .3),
  };
}

export class Doerfer {
  constructor(welt) {
    this.w = welt; this.m = stoffe(); this.g = group();
    const S = STRASSEN; for (const [k, w, von, bis] of [['zweitakthausen', S.ring, 690, 960], ['kolbenrode', S.ring, 1230, 1480], ['auspuffingen', S.nord, 380, 700], ['waldsee', S.muehle, 200, 350]]) { this.w.auf = w; this[k](von, bis); this.w.auf = w; this.fertig(von, bis); }
    this.w.auf = S.ring;
  }
  fertig(von, bis) { if (this.w.auf.orte.length) for (let i = 0; i < 90; i++) this.w.auf.garten.push([von - 20 + rnd() * (bis - von + 40), (i % 2 ? 1 : -1) * (26 + rnd() * 38)]); const p = this.w.ort((von + bis) / 2); for (const o of this.g.children) this.w.feste(o); bake(this.g); this.w.scene.add(this.g); this.w.fern.push([this.g, p.x, p.z, 800]); this.g = group(); } // je Dorf wenige Netze
  // Stellt etwas an die Straße: Vorderseite (+z) zeigt zur Fahrbahn. laengs verschiebt entlang der Straße, r = Sperrkreis für Bäume
  stell(o, s, q, { dreh = 0, laengs = 0, y = 0, r = 0 } = {}) {
    const p = this.w.ort(s, q, y), a = this.w.winkel(s); p.x += Math.cos(a) * laengs; p.z += Math.sin(a) * laengs;
    if (r) { if (this.w.abstand(p.x, p.z) < r * .62 + 3.4) return false; this.w.sperr.push([p.x, p.z, r]); }
    o.position.copy(p); o.rotation.y = -a + (q > 0 ? Math.PI : 0) + dreh; this.g.add(o); return true;
  }

  // ---------- Bauteile ----------
  fenster(g, x, y, z, { b = 1.05, h = 1.3, laden, bogen } = {}) {
    const m = this.m, put = (...a) => { const o = quader(...a); o.castShadow = false; g.add(o); };
    put(b + .16, h + .16, .07, m.rahmen, x, y, z); for (const s of b > .8 ? [-1, 1] : [0]) put(s ? b / 2 - .06 : b, h - .08, .03, m.glas, x + s * b / 4, y, z + .035);
    put(b + .3, .06, .2, m.bank, x, y - h / 2 - .1, z + .06); if (laden) for (const s of [-1, 1]) put(.5, h + .1, .05, laden, x + s * (b / 2 + .36), y, z + .02);
  }
  haus({ B = 10, T = 8, st = 1, wand = 0, dach = 0, fach = false, laden, gaube = false, tuer = 1, klinker = false, dh = T * .42, laeden = null } = {}) {
    const m = this.m, g = group(), H = .4 + 2.75 * st, w = klinker ? m.klinker : m.wand[wand], d = m.dach[dach] || m.schiefer, n = Math.max(3, Math.round(B / 2.6));
    g.add(quader(B, H, T, w, 0, H / 2), quader(B + .1, .45, T + .1, m.sockel, 0, .22));
    const giebel = prisma([[-T / 2, 0], [T / 2, 0], [0, dh]], B, w); giebel.rotation.y = Math.PI / 2; giebel.position.y = H; g.add(giebel);
    const L = Math.hypot(T / 2, dh) + .55, a = Math.atan2(dh, T / 2);
    for (const s of [-1, 1]) { const e = quader(B + .7, .14, L, d, 0, H + dh - Math.sin(a) * L / 2 + .09, s * Math.cos(a) * L / 2, 2); e.rotation.x = s * a; g.add(e, rod([-B / 2 - .35, H - .2, s * (T / 2 + .52)], [B / 2 + .35, H - .2, s * (T / 2 + .52)], .06, m.zink, .06, 8)); }
    g.add(rod([B / 2 - .12, .1, T / 2 + .1], [B / 2 - .12, H - .2, T / 2 + .1], .045, m.zink, .045, 8), quader(.6, 1.7, .6, m.klinker, B * .22, H + dh + .1, -T * .1), quader(.72, .1, .72, m.beton, B * .22, H + dh + .98, -T * .1));
    const xs = i => (i - (n - 1) / 2) * (B - 1.2) / n, L2 = laden != null ? m.laden[laden] : null;
    for (const [seite, sg] of [[0, 1], [1, -1]]) { // Straße und Hof
      const f = group(); f.rotation.y = seite ? Math.PI : 0; g.add(f);
      for (let e = 0; e < st; e++) for (let i = 0; i < n; i++) {
        const y = .4 + 1.5 + e * 2.75;
        if (!e && !seite && laeden) continue;
        if (!e && i === tuer) { f.add(quader(1.25, 2.25, .1, m.rahmen, xs(i), 1.5, T / 2), quader(1, 2.1, .08, m.tuer[(wand + dach) % 4], xs(i), 1.45, T / 2 + .04), quader(.4, .5, .03, m.glas, xs(i), 2, T / 2 + .08), quader(1.6, .36, .9, m.beton, xs(i), .18, T / 2 + .45), quader(1.7, .08, .9, d, xs(i), 2.85, T / 2 + .45, 2)); }
        else this.fenster(f, xs(i), y, T / 2 + .02, { laden: seite ? null : L2 });
      }
    }
    for (const s of [-1, 1]) { const f = group(); f.rotation.y = s * Math.PI / 2; g.add(f); for (let e = 0; e < st; e++) for (const z of [-1.9, 1.9]) this.fenster(f, z, 1.9 + e * 2.75, B / 2 + .02); if (dh > 2.6) this.fenster(f, 0, H + .95, B / 2 + .02, { b: .8, h: 1 }); }
    if (fach) for (const [k, br, ab] of [[0, B, T / 2], [Math.PI / 2, T, B / 2], [-Math.PI / 2, T, B / 2]]) { // Fachwerk mit Streben in den Eckfeldern
      const f = group(); f.rotation.y = k; g.add(f); const bk = (x, y, w2, h2, r = 0) => { const o = quader(w2, h2, .1, m.balken, x, y, ab + .02); o.rotation.z = r; o.castShadow = false; f.add(o); };
      for (let e = 0; e <= st; e++) bk(0, .48 + e * 2.75 - (e === st ? .15 : 0), br, .2);
      for (let e = 0; e < st; e++) { bk(0, 1.08 + e * 2.75, br, .13); bk(0, 2.72 + e * 2.75, br, .13); const c = k ? 4 : n; for (let i = 0; i <= c; i++) bk((i / c - .5) * (br - .2), 1.8 + e * 2.75, .18, 2.7); for (const s of [-1, 1]) bk(s * (br / 2 - .55), 1.85 + e * 2.75, .15, 2.6, s * .3); }
      if (k) { for (const y of [.9, 1.9]) if (y < dh) bk(0, H + y, br * (1 - y / dh), .14); bk(0, H + dh / 2 - .2, .16, dh - .5); }
    }
    if (gaube) for (const x of [-B / 4, B / 4]) { const f = group(quader(1.6, 1.5, 2.2, w, 0, -.1, 0)), z = T / 2 - 2.2, y = H + dh * 1.1 / (T / 2) + .72; const r = quader(1.95, .1, 2.5, d, 0, .75, .1, 2); r.rotation.x = .22; f.add(r); this.fenster(f, 0, .02, 1.11, { b: .85, h: .85 }); f.position.set(x, y, z); g.add(f); }
    return g;
  }
  schild(text, w, h, bg, fg, y, z, unter) { const t = canvasTex(1024, Math.round(1024 * h / w), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; let p = H * (unter ? .5 : .72); do c.font = `700 ${p}px "Barlow Condensed",sans-serif`; while (c.measureText(text).width > W * .92 && (p *= .94)); c.fillText(text, W / 2, H * (unter ? .38 : .54)); if (unter) { c.font = `600 ${H * .24}px "Barlow Condensed",sans-serif`; c.fillText(unter, W / 2, H * .8); } }); const o = mesh(new THREE.PlaneGeometry(w, h), std(0xffffff, t, { roughness: .5 }), [0, y, z]); o.castShadow = false; return o; }
  auto(farbe, dachfarbe = farbe) { // kleiner Zweitakt-Pkw
    const m = this.m, l = std(farbe, null, { roughness: .28 }), l2 = std(dachfarbe, null, { roughness: .28 }), g = group();
    g.add(prisma([[-1.7, .34], [-1.75, .6], [-1.7, .88], [-1.02, .94], [.72, .94], [1.55, .85], [1.7, .72], [1.7, .34]], 1.48, l, .05), prisma([[-1.2, .9], [-.8, 1.35], [.26, 1.38], [.8, .9]], 1.26, m.glas, .02), prisma([[-.86, 1.33], [-.76, 1.41], [.2, 1.44], [.32, 1.36]], 1.32, l2, .03));
    for (const s of [-1, 1]) {
      g.add(rod([.8, .93, s * .63], [.27, 1.37, s * .61], .028, l2, .028, 6), rod([-.12, .93, s * .645], [-.16, 1.37, s * .62], .032, l2, .032, 6), rod([-1.22, .93, s * .62], [-.82, 1.36, s * .6], .05, l2, .04, 6));
      for (const x of [-1.02, 1.06]) g.add(rod([x, .27, s * .56], [x, .27, s * .755], .27, m.gummi, .27, 20), rod([x, .27, s * .75], [x, .27, s * .765], .16, m.chrom, .15, 16), rod([x, .36, s * .7], [x, .36, s * .748], .34, m.schwarz, .34, 20));
      g.add(rod([1.68, .7, s * .54], [1.735, .7, s * .54], .1, m.lampe, .09, 18), quader(.03, .2, .1, m.rot, -1.755, .72, s * .6), quader(.12, .02, .02, m.chrom, -.35, .82, s * .75), quader(3.2, .02, .012, m.chrom, 0, .66, s * .745));
    }
    g.add(quader(.02, .16, .74, m.schwarz, 1.745, .68), quader(.09, .1, 1.5, m.chrom, 1.78, .42), quader(.09, .1, 1.5, m.chrom, -1.78, .42), quader(.01, .11, .5, m.weiss, -1.8, .56)); return g;
  }
  parkt(s, q, farbe, dach, dreh = 0) { const a = this.auto(farbe, dach); this.stell(a, s, q, { dreh: dreh + (q > 0 ? Math.PI : 0), y: Math.abs(q) < 4.7 && Math.abs(q) > 3 ? .1 : 0 }); }
  zaun(s, q, l, art) { // Zaun, Hecke oder Mauer vor dem Grundstück
    const m = this.m, g = group(); if (art === 0) { g.add(mesh(new THREE.PlaneGeometry(l, 1.05), m.latten, [0, .52, 0])); g.children[0].geometry.attributes.uv.array.forEach((x, i, a) => { if (i % 2 === 0) a[i] = x * l / 1.6; }); } else if (art === 1) g.add(quader(l, 1.15, .7, m.hecke, 0, .55, 0, 2)); else g.add(quader(l, .8, .25, m.klinker, 0, .4), quader(l + .06, .08, .33, m.beton, 0, .83));
    for (const x of [-l / 2, l / 2]) g.add(quader(.3, 1.2, .3, art === 1 ? m.holz : m.klinker, x, .6)); this.stell(g, s, q);
  }
  lampe(s, q) { const m = this.m; this.stell(group(rod([0, 0, 0], [0, 5.2, 0], .1, m.beton, .065, 10), rod([0, 5.1, 0], [0, 5.55, 1.3], .035, m.zink, .035, 8), quader(.24, .12, .62, m.zink, 0, 5.6, 1.5), quader(.18, .05, .5, m.lampe, 0, 5.52, 1.5)), s, q); }
  // Gehweg mit Bordstein, Laternen, Ortstafeln
  strasse(von, bis, name, naechstes) {
    const w = this.w, m = this.m, h = .1;
    const kante = std(0xb4b1a8), seite = std(0x96938b), geh = m.gehweg();
    for (const s of [-1, 1]) { // an Einmündungen unterbrochen
      const l = w.auf.luecken.filter(([j, q]) => q === s && j > von - 12 && j < bis + 12).map(q => q[0]).sort((a, b) => a - b), t = [von, ...l.flatMap(j => [j - 11, j + 11]), bis];
      for (let i = 0; i < t.length; i += 2) { const o = { von: t[i], bis: t[i + 1], h, schritt: 1 }; if (o.bis - o.von < 2) continue; w.band(s * 3.05, s * 3.2, kante, o); w.wand(s * 3.05, o.von, o.bis, h, seite, 1); w.band(s * 3.2, s * 4.75, geh, { ...o, u: 1.55 / 1.6, v: 1.6 }); for (const e of [o.von, o.bis]) w.stueck([w.ort(e, s * 3.05), w.ort(e, s * 4.75)], h, seite); }
    }
    for (let s = von + 8, i = 0; s < bis; s += 28, i++) if (!w.auf.offen(s, i % 2 ? 1 : -1, 9)) this.lampe(s, i % 2 ? 4.95 : -4.95);
    const vorn = canvasTex(512, 256, (c, W, H) => { c.fillStyle = '#f2c200'; c.fillRect(0, 0, W, H); c.strokeStyle = '#111'; c.lineWidth = 8; c.strokeRect(10, 10, W - 20, H - 20); c.fillStyle = '#111'; c.textAlign = 'center'; c.font = '700 74px "Barlow Condensed",sans-serif'; c.fillText(name, W / 2, 118); c.font = '600 40px "Barlow Condensed",sans-serif'; c.fillText('Kreis Rasselbock', W / 2, 188); });
    const hinten = canvasTex(512, 256, (c, W, H) => { c.fillStyle = '#f2c200'; c.fillRect(0, 0, W, H); c.strokeStyle = '#111'; c.lineWidth = 8; c.strokeRect(10, 10, W - 20, H - 20); c.beginPath(); c.moveTo(10, H / 2); c.lineTo(W - 10, H / 2); c.stroke(); c.fillStyle = '#111'; c.textAlign = 'center'; c.font = '700 62px "Barlow Condensed",sans-serif'; c.fillText(`${naechstes}  1 km`, W / 2, 88); c.fillText(name, W / 2, 212); c.strokeStyle = '#c4161c'; c.lineWidth = 14; c.beginPath(); c.moveTo(20, H - 18); c.lineTo(W - 20, H / 2 + 12); c.stroke(); });
    for (const [s, q, r] of [[von - 14, 4.6, -1], [bis + 14, -4.6, 1]]) { const g = group(), t = x => std(0xffffff, x, { roughness: .5 }); g.add(mesh(new THREE.PlaneGeometry(1.5, .75), t(vorn), [0, 2.1, .04]), mesh(new THREE.PlaneGeometry(1.5, .75), t(hinten), [0, 2.1, -.04], [0, Math.PI, 0])); for (const x of [-.55, .55]) g.add(rod([x, 0, 0], [x, 2.5, 0], .03, m.zink, .03, 8)); g.position.copy(w.ort(s, q)); g.rotation.y = -w.winkel(s) + r * Math.PI / 2; this.g.add(g); }
  }
  // Dorfweg mit Häusern auf beiden Seiten
  gasse(weg, arten, von = 18, bis = weg.n - 18) { const alt = this.w.auf; this.w.auf = weg; this.reihe(von, bis, [], i => arten[i % arten.length], 1.6); for (let s = von + 14; s < bis; s += 46) if (!weg.offen(s, 1, 9)) this.lampe(s, 4.9); this.w.auf = alt; }
  reihe(von, bis, frei, art, weg = 0) { // füllt freie Grundstücke
    let i = 0; for (const seite of [-1, 1]) for (let s = von + 10; s < bis - 4; s += 18.5) {
      if (frei.some(([a, b, q]) => q === seite && s > a - 7 && s < b + 7)) continue;
      const o = art(i++), t = (o.T || 8) / 2; if (!this.stell(this.haus(o), s, seite * (8.2 + weg + (i % 3) * .7 + t), { r: 7.5 })) continue;
      this.zaun(s - 2, seite * (5.3 + weg), 9, i % 3); this.w.auf.garten.push([s + 7.8, seite * (12 + rnd() * 3)], [s + (rnd() - .5) * 8, seite * (22 + rnd() * 7)]);
      if (i % 3 === 0) { const c = group(quader(3.2, 2.5, 5.5, this.m.wand[4], 0, 1.25), quader(2.6, 2.1, .06, this.m.holz, 0, 1.05, 2.78), quader(3.6, .12, 5.9, this.m.schiefer, 0, 2.56, 0, 2)); this.stell(c, s + 8, seite * 14, { r: 4 }); }
    }
  }

  // ---------- Dorf 1 ----------
  zweitakthausen(von, bis) {
    this.w.auf.kahl.push([873, 887, -12, 0]);
    const m = this.m; this.strasse(von, bis, 'Zweitakthausen', 'Kolbenrode');
    { // Feldsteinkirche mit Turm
      const g = group(quader(17, 6.4, 9, m.wand[4], 3, 3.2), quader(17.2, .7, 9.2, m.sockel, 3, .35)), dh = 6.2, gi = prisma([[-4.5, 0], [4.5, 0], [0, dh]], 17, m.wand[4]); gi.rotation.y = Math.PI / 2; gi.position.set(3, 6.4, 0); g.add(gi);
      const L = Math.hypot(4.5, dh) + .5, a = Math.atan2(dh, 4.5); for (const s of [-1, 1]) { const e = quader(17.6, .16, L, m.dach[0], 3, 6.4 + dh - Math.sin(a) * L / 2 + .1, s * Math.cos(a) * L / 2, 2); e.rotation.x = s * a; g.add(e); }
      g.add(quader(5.6, 15, 5.6, m.wand[4], -8, 7.5), quader(5.9, .3, 5.9, m.beton, -8, 15), quader(5.8, .9, 5.8, m.sockel, -8, .45)); const kegel = new THREE.ConeGeometry(4.15, 9.5, 4); kegel.attributes.uv.array.forEach((x, i, a) => (a[i] = x * (i % 2 ? 6 : 12))); const helm = mesh(kegel, m.schiefer, [-8, 19.9, 0], [0, Math.PI / 4, 0]); g.add(helm, rod([-8, 24.5, 0], [-8, 26.4, 0], .05, m.chrom, .05, 8), quader(.9, .08, .08, m.chrom, -8, 25.9), mesh(new THREE.SphereGeometry(.24, 14, 10), m.chrom, [-8, 24.7, 0]));
      const bogen = (x, y, z, b, h, mat, r = 0) => { const s = new THREE.Shape(); s.moveTo(-b / 2, 0); s.lineTo(b / 2, 0); s.lineTo(b / 2, h - b / 2); s.absarc(0, h - b / 2, b / 2, 0, Math.PI); g.add(mesh(new THREE.ShapeGeometry(s), mat, [x, y, z], [0, r, 0])); };
      for (const z of [-1, 1]) for (const x of [-2.5, 1.2, 4.9, 8.6]) { bogen(x, 1.9, z * 4.52, 1.5, 3.6, m.rahmen, z < 0 ? Math.PI : 0); bogen(x, 2, z * 4.54, 1.25, 3.35, m.glas, z < 0 ? Math.PI : 0); }
      bogen(-8, .1, 2.83, 2.2, 3.6, m.rahmen); bogen(-8, .1, 2.86, 1.9, 3.3, m.tuer[0]);
      const uhr = canvasTex(256, 256, (c, w) => { c.fillStyle = '#17191c'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); c.strokeStyle = '#e8c65a'; c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 112, 0, 7); c.stroke(); for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.fillStyle = '#e8c65a'; c.fillRect(-5, -100, 10, 24); } for (const [r, l, b] of [[2.1, 88, 8], [-.9, 60, 11]]) { c.save(); c.rotate(r); c.fillRect(-b / 2, -l, b, l); c.restore(); } });
      const um = std(0xffffff, uhr, { roughness: .5 }); for (let i = 0; i < 4; i++) { const f = group(mesh(new THREE.CircleGeometry(1.05, 32), um, [0, 13, 2.84])); f.rotation.y = i * Math.PI / 2; f.position.x = -8; g.add(f); const h = group(); h.rotation.y = i * Math.PI / 2; h.position.x = -8; for (const x of [-.8, .8]) h.add(quader(.9, 1.7, .08, m.holz, x, 10.2, 2.82)); g.add(h); }
      this.stell(g, 806, -24, { r: 17 }); this.zaun(806, -10, 30, 2);
    }
    { // Dorfteich mit Bank
      this.w.see(...TEICH); const b = group(quader(1.7, .06, .42, m.holz, 0, .45), quader(1.7, .4, .05, m.holz, 0, .75, -.2)); for (const x of [-.7, .7]) b.add(quader(.1, .45, .4, m.beton, x, .22)); this.stell(b, 768, 7.6, { dreh: Math.PI }); this.w.auf.garten.push([757, 24], [781, 25], [760, 9.5]);
    }
    { // Feuerwehr
      const g = this.haus({ B: 13, T: 9, st: 1, wand: 5, dach: 0, laeden: true, dh: 3.4 }), tor = x => { g.add(quader(3.5, 2.75, .1, m.rahmen, x, 1.4, 4.5), quader(3.2, 2.6, .12, m.rot, x, 1.3, 4.52)); for (const y of [.7, 1.4]) g.add(quader(3.2, .05, .14, m.weiss, x, y, 4.53)); for (const q of [-1, -.33, .33, 1]) g.add(quader(.62, .45, .14, m.glas, x + q * 1.15, 2.1, 4.54)); };
      tor(-3.4); tor(1.4); const t = this.schild('FREIWILLIGE FEUERWEHR', 7, .55, '#b5170f', '#ffffff', 2.98, 4.6); t.position.x = -1; g.add(t); g.add(quader(2.8, 9, 2.8, m.klinker, 8, 4.5, -1), mesh(new THREE.ConeGeometry(2.3, 1.7, 4), m.dach[0], [8, 9.85, -1], [0, Math.PI / 4, 0])); this.stell(g, 880, -15, { r: 9 });
      const hof = quader(12, .02, 7, m.beton, 0, 0, 0); this.stell(hof, 880, -7.6, { y: -.02 });
    }
    { const g = this.haus({ B: 12, T: 9, st: 2, wand: 1, dach: 1, laeden: true }); for (const x of [-3.6, 1.6]) g.add(quader(3.9, 1.9, .1, m.rahmen, x, 1.6, 4.5), quader(3.6, 1.65, .12, m.glas, x, 1.6, 4.52)); g.add(quader(1.1, 2.2, .1, m.tuer[2], 4.8, 1.5, 4.52), quader(10.6, .08, 1.3, m.rot, -.2, 2.72, 5.1), this.schild('DORFLADEN', 5, .62, '#f1efe8', '#b5170f', 3.15, 4.56)); this.stell(g, 858, 13.5, { r: 9 }); }
    { // Bushaltestelle
      const g = group(quader(3.4, .1, 1.7, m.beton, 0, .05), quader(3.4, 2.2, .1, m.holz, 0, 1.2, -.8), quader(.1, 2.2, 1.6, m.holz, -1.65, 1.2), quader(.1, 2.2, 1.6, m.holz, 1.65, 1.2), quader(3.9, .1, 2.2, m.schiefer, 0, 2.4, .1, 2), quader(2.8, .06, .4, m.holz, 0, .55, -.5));
      const h = canvasTex(128, 128, (c, w) => { c.fillStyle = '#f2c200'; c.fillRect(0, 0, w, w); c.fillStyle = '#0f7a3d'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.fillStyle = '#f2c200'; c.beginPath(); c.arc(64, 64, 50, 0, 7); c.fill(); c.fillStyle = '#0f7a3d'; c.textAlign = 'center'; c.font = '700 84px Barlow,sans-serif'; c.fillText('H', 64, 94); }), t = std(0xffffff, h, { roughness: .5, ...DOPPEL }); g.add(rod([2.4, 0, .9], [2.4, 2.7, .9], .03, m.zink, .03, 8), mesh(new THREE.CircleGeometry(.25, 28), t, [2.4, 2.5, .94], [0, Math.PI / 2, 0])); this.stell(g, 742, -6.1);
    }
    const G = [{ wand: 0, laden: 0 }, { wand: 3, dach: 1 }, { wand: 2, gaube: true }, { wand: 6, st: 2, dach: 1 }, { wand: 5, klinker: true }, { wand: 1 }]; this.gasse(STRASSEN.muehle, G, 18, 150); this.gasse(STRASSEN.hinter, G.slice(1));
    const H = [{ wand: 0, laden: 0, B: 11 }, { klinker: true, st: 2, dach: 1, T: 8.5 }, { wand: 6, gaube: true, laden: 2, B: 11 }, { wand: 3, st: 2, tuer: 2 }, { wand: 1, dach: 1, laden: 1, tuer: 2, B: 9 }, { wand: 4, st: 2, laden: 0, B: 9 }, { wand: 2, dach: 1, B: 12, gaube: true }];
    this.reihe(von, bis, [[790, 824, -1], [754, 782, 1], [870, 892, -1], [850, 866, 1], [738, 746, -1]], i => H[i % H.length]);
    this.parkt(720, 3.95, 0x9fc3cf, 0xeeece4); this.parkt(850, -3.95, 0xe3dcc0); this.parkt(862, 5.9, 0x7fa58c, 0xeeece4); this.parkt(925, 3.95, 0xb8542e); this.parkt(884, -8.2, 0xe9e6da, 0xb5170f, Math.PI / 2);
  }

  // ---------- Dorf 2 ----------
  kolbenrode(von, bis) {
    this.w.auf.kahl.push([1252, 1272, -25, 0], [1387, 1423, -14.5, -6.5]);
    const m = this.m; this.strasse(von, bis, 'Kolbenrode', 'Zweitakthausen');
    const pf = this.pf = m.stein(); Object.assign(pf, { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); this.w.band(-3.05, 3.05, pf, { von, bis, h: .004, u: 2, v: 3, schritt: 1 }); this.w.auf.pflaster = [von, bis];
    { // Tankstelle
      const g = group(quader(17, .02, 13, m.beton, 0, 0, 3), quader(8, 3.1, 5, m.wand[4], 0, 1.55, -4), quader(8.4, .3, 5.4, m.rot, 0, 3.2, -4)); g.add(quader(4.2, 1.6, .1, m.glas, -1.3, 1.6, -1.48), quader(1, 2.2, .1, m.tuer[3], 2.6, 1.15, -1.48));
      g.add(quader(11, .4, 5.6, m.weiss, 0, 4.1, 3.2), quader(11.06, .16, 5.66, m.rot, 0, 4.1, 3.2)); for (const x of [-3.6, 3.6]) g.add(rod([x, 0, 3.2], [x, 3.95, 3.2], .13, m.weiss, .13, 14), quader(1.9, .16, 1, m.beton, x, .08, 3.2));
      for (const x of [-3, 4.2]) { g.add(quader(.6, 1.45, .45, m.rot, x, .86, 3.2), quader(.5, .4, .47, m.weiss, x, 1.28, 3.2), rod([x + .33, .5, 3.2], [x + .33, 1.3, 3.2], .025, m.gummi, .025, 8)); }
      const s = this.schild('GEMISCH 1:50', 5, .6, '#b5170f', '#ffffff', 2.75, -1.44); g.add(s); const mast = group(rod([0, 0, 0], [0, 5.4, 0], .07, m.weiss, .07, 10)); for (const r of [1, -1]) { const t = this.schild('TANKE', 1.8, 1.1, '#f1efe8', '#b5170f', 4.7, 0, 'Benzin · Öl'); t.rotation.y = r * Math.PI / 2; t.position.set(r * .08, 4.8, 0); mast.add(t); } mast.position.set(-7.6, 0, 8); g.add(mast);
      this.stell(g, 1262, -14.3, { y: -.02, r: 10 });
    }
    { const g = this.haus({ B: 14, T: 9.5, st: 2, wand: 4, dach: 0, fach: true, gaube: true, tuer: 2, dh: 4.6 }), t = this.schild('GASTHOF ZUR KURBELWELLE', 7.5, .5, '#26190f', '#e8c65a', 3.18, 4.88); t.position.x = 3; g.add(t); for (const x of [-5, -2.6]) g.add(quader(1.7, .07, .8, m.holz, x, .75, 6), quader(1.7, .06, .28, m.holz, x, .45, 6.65), quader(1.7, .06, .28, m.holz, x, .45, 5.35), quader(.1, .75, .7, m.holz, x - .6, .37, 6), quader(.1, .75, .7, m.holz, x + .6, .37, 6)); this.stell(g, 1303, 14.5, { r: 10 }); }
    { const g = this.haus({ B: 10, T: 8.5, st: 2, wand: 3, dach: 0, laeden: true, laden: 1 }); g.add(quader(3.8, 1.8, .1, m.rahmen, -2.2, 1.6, 4.25), quader(3.5, 1.55, .12, m.glas, -2.2, 1.6, 4.27), quader(1.1, 2.2, .1, m.tuer[0], 1.6, 1.5, 4.27), quader(4.2, .08, 1.3, m.laden[0], -2.2, 2.62, 4.9), this.schild('BÄCKEREI', 4, .6, '#7a3b2a', '#f4e7c4', 3.05, 4.32)); this.stell(g, 1318, -12.8, { r: 8 }); }
    { // Plattenbau, drei Geschosse mit Balkonen
      const g = group(quader(33, 9, 10, m.platte, 0, 4.5), quader(33.4, .35, 10.4, m.beton, 0, 9.1), quader(33.1, .5, 10.1, m.sockel, 0, .25)); for (const r of [0, Math.PI]) { const f = group(); f.rotation.y = r; g.add(f); for (let e = 0; e < 3; e++) for (let i = 0; i < 11; i++) { const x = (i - 5) * 3, y = 1.75 + e * 3; if (!r && i % 4 === 1) { if (!e) f.add(quader(1.6, 2.3, .1, m.tuer[3], x, 1.2, 5.02), quader(2.4, .12, 1.4, m.beton, x, 2.55, 5.6)); else this.fenster(f, x, y - 1.2, 5.02, { b: 1.1, h: 1.1 }); } else { this.fenster(f, x, y, 5.02, { b: 1.5 }); if (r === 0 && i % 4 === 3) f.add(quader(2.8, .14, 1.4, m.beton, x, y - 1.25, 5.7), quader(2.8, .95, .06, [m.laden[2], m.tuer[2], m.laden[0]][e], x, y - .72, 6.4)); } } } this.stell(g, 1405, -24, { r: 19 }); for (const [s, f, d] of [[1392, 0x9fc3cf, 0xeeece4], [1400, 0xe3dcc0], [1412, 0x5f7f9a]]) this.parkt(s, -10.5, f, d, Math.PI / 2);
      this.stell(quader(34, .02, 6.5, std(0x77756f), 0, 0, 0, 2.5), 1405, -10.4, { y: -.02 });
    }
    { // Scheune mit Silos
      const g = group(quader(20, 5.2, 11, m.holz, 0, 2.6, 0, 3.4), quader(20.2, .8, 11.2, m.klinker, 0, .4)), dh = 4.2, gi = prisma([[-5.5, 0], [5.5, 0], [0, dh]], 20, m.holz); gi.rotation.y = Math.PI / 2; gi.position.y = 5.2; g.add(gi, quader(4.6, 4.1, .14, m.laden[0], 1, 2.05, 5.56)); const L = Math.hypot(5.5, dh) + .5, a = Math.atan2(dh, 5.5); for (const s of [-1, 1]) { const e = quader(20.8, .14, L, m.dach[1], 0, 5.2 + dh - Math.sin(a) * L / 2 + .1, s * Math.cos(a) * L / 2, 2); e.rotation.x = s * a; g.add(e); }
      for (const x of [12.6, 16.4]) { g.add(rod([x, 0, -1], [x, 9, -1], 1.65, m.zink, 1.65, 26), mesh(new THREE.ConeGeometry(1.7, 1, 26), m.zink, [x, 9.5, -1])); for (let y = 1.5; y < 9; y += 1.5) g.add(rod([x, y, -1], [x, y + .08, -1], 1.7, m.zink, 1.7, 26)); } this.stell(g, 1446, 20, { r: 14 });
    }
    const G = [{ fach: true, wand: 4, dach: 0 }, { wand: 0, dach: 1, laden: 1 }, { wand: 2, dach: 0 }, { fach: true, wand: 0, dach: 1, st: 2 }]; this.gasse(STRASSEN.muehle, G, 370, STRASSEN.muehle.n - 18); this.gasse(STRASSEN.platte, [{ klinker: true, dach: 1 }, G[1], { wand: 5, dach: 0, laden: 2, B: 9 }, G[2]]);
    const H = [{ fach: true, wand: 4, st: 2, dach: 0, B: 9.5 }, { wand: 5, dach: 1, laden: 0, B: 11 }, { fach: true, wand: 1, dach: 1, B: 11, gaube: true }, { klinker: true, st: 2, dach: 0 }, { fach: true, wand: 0, st: 2, dach: 1, tuer: 2 }, { wand: 6, dach: 0, laden: 2, gaube: true, B: 11 }];
    this.reihe(von, bis, [[1250, 1274, -1], [1294, 1312, 1], [1312, 1325, -1], [1386, 1424, -1], [1432, 1466, 1]], i => H[i % H.length]);
    this.parkt(1286, -3.95, 0xb8542e, 0xeeece4); this.parkt(1334, 3.95, 0x7fa58c); this.parkt(1259, -11, 0xe9e6da); this.parkt(1436, -3.95, 0x5f7f9a, 0xeeece4);
  }

  // ---------- Dorf 3: Werkstatt, Kulturhaus, Bolzplatz und gepflasterte Altstadtgasse ----------
  auspuffingen(von, bis) {
    const m = this.m, w = this.w; w.auf.kahl.push([478, 496, -15, 0], [571, 601, 0, 12]); this.strasse(von, bis, 'Auspuffingen', 'Zweitakthausen');
    { const alt = w.auf; w.auf = STRASSEN.gasse; w.band(-3.05, 3.05, this.pf, { von: 12, bis: w.auf.n - 12, h: .004, u: 2, v: 3, schritt: 1 }); w.auf = alt; }
    { // Moped-Werkstatt mit offenem Tor
      const g = this.haus({ B: 15, T: 9, st: 1, wand: 6, dach: 1, laeden: true, dh: 3.2 }), t = this.schild('MOPED-WERKSTATT KRÜMMER', 9, .62, '#17191c', '#f2c200', 2.98, 4.6); g.add(t);
      g.add(quader(4.2, 2.7, .1, m.rahmen, -4, 1.4, 4.5), quader(3.9, 2.5, .12, m.schwarz, -4, 1.3, 4.52), quader(3.9, .5, .2, m.zink, -4, 2.4, 4.56), quader(3.4, 2.1, .1, m.rahmen, 1, 1.7, 4.5), quader(3.1, 1.85, .12, m.glas, 1, 1.7, 4.52), quader(1.1, 2.2, .1, m.tuer[2], 5, 1.5, 4.52));
      for (const [x, z] of [[4.2, 6.4], [4.8, 6.6], [4.5, 6.5]]) g.add(mesh(new THREE.TorusGeometry(.24, .06, 8, 22), m.gummi, [x, x === 4.5 ? .42 : .07 + (x - 4.2) * .02, z], [Math.PI / 2 - (x === 4.5 ? .35 : 0), 0, 0])); for (const x of [6.4, 7]) g.add(rod([x, 0, 5.6], [x, .88, 5.6], .29, x > 6.5 ? m.laden[2] : m.rot, .29, 18));
      this.stell(g, 487, -15, { r: 9 }); this.stell(quader(14, .02, 7, m.beton, 0, 0, 0), 487, -7.2, { y: -.02 });
    }
    { // Kulturhaus mit Säulen
      const g = group(quader(22, 6.4, 11, m.wand[1], 0, 3.2), quader(22.3, .6, 11.3, m.sockel, 0, .3), quader(22.8, .4, 11.8, m.beton, 0, 6.5), quader(9.4, .4, 3.2, m.beton, 0, 5.4, 6.9), quader(9.4, .3, 3.6, m.beton, 0, .15, 7)), dh = 3, gi = prisma([[-5.5, 0], [5.5, 0], [0, dh]], 22, m.wand[1]); gi.rotation.y = Math.PI / 2; gi.position.y = 6.6; g.add(gi);
      const L = Math.hypot(5.5, dh) + .5, a = Math.atan2(dh, 5.5); for (const s of [-1, 1]) { const e = quader(22.8, .14, L, m.dach[0], 0, 6.6 + dh - Math.sin(a) * L / 2 + .1, s * Math.cos(a) * L / 2, 2); e.rotation.x = s * a; g.add(e); }
      for (const x of [-4.1, -1.4, 1.4, 4.1]) g.add(rod([x, .3, 8.1], [x, 5.2, 8.1], .24, m.weiss, .2, 18)); for (const x of [-2.6, 0, 2.6]) g.add(quader(1.7, 2.9, .1, m.tuer[0], x, 1.8, 5.53), quader(1.1, 1, .12, m.glas, x, 2.4, 5.54)); for (const x of [-8.7, -6.3, 6.3, 8.7]) { this.fenster(g, x, 2.9, 5.53, { b: 1.3, h: 3.2 }); this.fenster(g, x, 2.9, -5.53, { b: 1.3, h: 3.2 }); } g.add(this.schild('KULTURHAUS ZUR LANGEN ÜBERSETZUNG', 9, .55, '#efe3c4', '#5a2a1c', 5.42, 8.53));
      this.stell(g, 586, 21, { r: 12 }); this.stell(quader(24, .02, 11, m.beton, 0, 0, 0), 586, 9.2, { y: -.02 }); this.parkt(577, 11, 0xb8542e, 0xeeece4, Math.PI / 2); this.parkt(596, 11, 0x9fc3cf, 0x9fc3cf, Math.PI / 2);
    }
    { // Bolzplatz hinter der Gasse
      const p = w.ort(540, -43), a = w.winkel(540), g = group(), platz = canvasTex(1024, 640, (c, W, H) => { c.fillStyle = '#5f7d38'; c.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#668640' : '#587433'; c.fillRect(i * W / 8, 0, W / 8, H); } streu(c, W, H, 9000, ['#4b632b55', '#7d9a4a55'], 3, 5); c.strokeStyle = '#eef0e8'; c.lineWidth = 6; c.strokeRect(24, 24, W - 48, H - 48); c.strokeRect(24, H / 2 - 150, 130, 300); c.strokeRect(W - 154, H / 2 - 150, 130, 300); c.beginPath(); c.moveTo(W / 2, 24); c.lineTo(W / 2, H - 24); c.stroke(); c.beginPath(); c.arc(W / 2, H / 2, 80, 0, 7); c.stroke(); });
      const f = mesh(new THREE.PlaneGeometry(44, 27), std(0xffffff, platz, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), [0, -.03, 0], [-Math.PI / 2, 0, 0]); f.castShadow = false; g.add(f);
      for (const s of [-1, 1]) for (const [u, v] of [[[0, -2.5], [2.1, -2.5]], [[0, 2.5], [2.1, 2.5]], [[2.1, -2.5], [2.1, 2.5]]]) g.add(rod([s * 21, u[0], u[1]], [s * 21, v[0], v[1]], .06, m.weiss, .06, 8)); g.position.copy(p); g.rotation.y = -a; this.g.add(g); w.sperr.push([p.x, p.z, 15]); for (const e of [-13, 13]) w.sperr.push([p.x + Math.cos(a) * e, p.z + Math.sin(a) * e, 15]);
    }
    this.gasse(STRASSEN.gasse, [{ fach: true, wand: 4, dach: 0, B: 9 }, { fach: true, wand: 1, dach: 1, st: 2, B: 8.5 }, { klinker: true, dach: 0, B: 10 }, { fach: true, wand: 0, dach: 0, B: 10, gaube: true }, { wand: 3, dach: 1, laden: 0, B: 9 }]);
    const H = [{ wand: 5, dach: 0, laden: 1, B: 11, gaube: true }, { wand: 2, st: 2, dach: 1 }, { klinker: true, dach: 0, B: 11 }, { fach: true, wand: 4, st: 2, dach: 0, B: 9.5 }, { wand: 0, laden: 2, dach: 1 }, { wand: 6, st: 2, dach: 0, tuer: 2, laden: 0 }];
    this.reihe(von, bis, [[476, 498, -1], [570, 602, 1]], i => H[i % H.length]);
    this.parkt(455, 3.95, 0x7fa58c, 0xeeece4); this.parkt(530, -3.95, 0xe3dcc0); this.parkt(620, 3.95, 0x5f7f9a); this.parkt(492, -8.4, 0xb5170f, 0xeeece4, Math.PI / 2);
  }

  // ---------- Weiler am See: Holländermühle und ein paar Höfe ----------
  waldsee() {
    const m = this.m, g = group(), turm = (y0, y1, r0, r1, mat) => g.add(rod([0, y0, 0], [0, y1, 0], r0, mat, r1, 8));
    turm(0, 2.6, 4.3, 4, m.klinker); turm(2.6, 11, 3.7, 2.35, m.holz); turm(2.5, 2.75, 5.3, 5.3, m.balken); g.add(mesh(new THREE.SphereGeometry(2.55, 20, 10, 0, 6.2832, 0, 1.5708), m.schiefer, [0, 11, 0]), quader(1.2, 2.1, .3, m.tuer[1], 0, 1.05, 4)); for (let i = 0; i < 16; i++) { const a = i * .3927; g.add(rod([Math.cos(a) * 5.1, 2.7, Math.sin(a) * 5.1], [Math.cos(a) * 5.1, 3.7, Math.sin(a) * 5.1], .05, m.weiss, .05, 6)); }
    for (const y of [5, 8]) this.fenster(g, 0, y, y === 5 ? 3.25 : 2.75, { b: .8, h: 1 }); this.stell(g, 236, -17, { r: 8, dreh: .35 });
    const kreuz = group(rod([-.4, 0, 0], [.4, 0, 0], .3, m.holz, .3, 12)); for (let i = 0; i < 4; i++) { const f = group(quader(.12, 8.2, .2, m.holz, 0, 4.1), quader(.05, 6.6, 1.5, m.latten, .05, 4.9, .6)); f.rotation.x = i * Math.PI / 2; kreuz.add(f); }
    const nabe = group(kreuz), h = group(nabe); nabe.rotation.y = -Math.PI / 2; nabe.position.set(0, 11.3, 3.1); h.position.copy(g.position); h.rotation.copy(g.rotation); this.w.scene.add(h); this.w.rotoren.push(kreuz); // die Flügel drehen sich
    const H = [{ klinker: true, dach: 0, B: 12 }, { fach: true, wand: 4, dach: 1, B: 11 }, { wand: 0, dach: 0, laden: 0, gaube: true, B: 11 }]; this.gasse(this.w.auf, H, 172, 246); this.gasse(this.w.auf, H, 288, 350); this.gasse(STRASSEN.see2, H, 24, 80);
  }
}
