// Geometrie-Helfer: Rohre, Drehteile, Strakkörper, Texturen
import * as THREE from 'three';
export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const v = a => (a.isVector3 ? a : V(...a));

export function mesh(geo, mat, pos, rot) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  return m;
}
export const group = (...c) => { const g = new THREE.Group(); for (const o of c) if (o) g.add(o); return g; };

const UP = V(0, 1, 0);
export function rod(a, b, r, mat, r2 = r, seg = 14) {
  a = v(a); b = v(b);
  const d = b.clone().sub(a), m = mesh(new THREE.CylinderGeometry(r2, r, d.length(), seg), mat);
  m.position.copy(a).addScaledVector(d, .5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}
export const curve = (pts, tension = .5) => new THREE.CatmullRomCurve3(pts.map(v), false, 'catmullrom', tension);
export const tube = (pts, r, mat, seg = 40, tension) => mesh(new THREE.TubeGeometry(curve(pts, tension), seg, r, 12), mat);

// Rohr mit veränderlichem Radius; radii = [[t, r], ...]. colorAt(t) färbt optional ein (Anlassfarben).
export function varTube(pts, radii, mat, seg = 90, colorAt, rs = 20) {
  const c = curve(pts), geo = new THREE.TubeGeometry(c, seg, 1, rs), p = geo.attributes.position, col = [];
  const rad = t => {
    for (let i = 1; i < radii.length; i++) if (t <= radii[i][0]) {
      const [t0, r0] = radii[i - 1], [t1, r1] = radii[i];
      return r0 + (r1 - r0) * ((t - t0) / (t1 - t0));
    }
    return radii.at(-1)[1];
  };
  const q = V(0, 0), tint = new THREE.Color();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, o = c.getPointAt(t), r = rad(t);
    if (colorAt) tint.set(colorAt(t));
    for (let j = 0; j <= rs; j++) {
      const k = i * (rs + 1) + j;
      q.fromBufferAttribute(p, k).sub(o).multiplyScalar(r).add(o);
      p.setXYZ(k, q.x, q.y, q.z);
      if (colorAt) col.push(tint.r, tint.g, tint.b);
    }
  }
  if (colorAt) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return mesh(geo, mat);
}

// Drehteil um die Z-Achse; profile = [[radius, z], ...]
export function latheZ(profile, mat, seg = 48) {
  const g = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(Math.max(r, 1e-4), z)), seg);
  g.rotateX(Math.PI / 2);
  return mesh(g, mat);
}

export function shape(pts, smooth) {
  const s = new THREE.Shape();
  if (smooth) { s.setFromPoints(new THREE.SplineCurve([...pts, pts[0]].map(p => new THREE.Vector2(...p))).getPoints(pts.length * 8)); }
  else s.setFromPoints(pts.map(p => new THREE.Vector2(...p)));
  return s;
}
// Extrudiert eine XY-Kontur entlang Z, mittig um z=0
export function plate(s, depth, mat, bevel = .004, seg = 3) {
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(depth - bevel * 2, .0004), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 12 });
  g.translate(0, 0, -depth / 2 + bevel);
  if (seg > 3) soften(g);
  return mesh(g, mat);
}
// Glättet Normalen über Kanten unter 45 Grad (ExtrudeGeometry liefert Facetten)
function soften(g) {
  const p = g.attributes.position, n = g.attributes.normal, map = new Map(), src = n.array.slice();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2e4)).join(); (map.get(k) || map.set(k, []).get(k)).push(i * 3); }
  for (const ids of map.values()) for (const i of ids) {
    let x = 0, y = 0, z = 0;
    for (const j of ids) if (src[i] * src[j] + src[i + 1] * src[j + 1] + src[i + 2] * src[j + 2] > .7) { x += src[j]; y += src[j + 1]; z += src[j + 2]; }
    const l = Math.hypot(x, y, z); n.setXYZ(i / 3, x / l, y / l, z / l);
  }
}
export function rrect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
export const box = (w, h, d, mat, pos, rot, r = .006) => {
  const m = plate(rrect(w, h, Math.min(r, w / 2.1, h / 2.1)), d, mat, Math.min(r * .6, d / 2.5));
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  return m;
};

// Strakkörper entlang X aus Superellipsen: secs = [x, yMitte, breite, höhe, exponent]
// UV: rechte Seite 0..0.5, linke Seite 0.5..1 (gespiegelt, damit Schrift lesbar bleibt)
export function loft(secs, mat, { nx = 48, nt = 48, taper = 0 } = {}) {
  const cs = [0, 1, 2, 3, 4].map(k => new THREE.CatmullRomCurve3(secs.map((s, i) => V(i, s[k] ?? 3)), false, 'catmullrom', .4));
  const at = t => cs.map(c => c.getPoint(t).y);
  const pos = [], uv = [], idx = [], half = nt / 2, row = nt + 2;
  const xs = secs.map(s => s[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const ys = secs.flatMap(s => [s[1] - s[3] / 2, s[1] + s[3] / 2]), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let i = 0; i <= nx; i++) {
    const [x, y, w, h, n] = at(i / nx);
    for (const side of [0, 1]) for (let j = 0; j <= half; j++) {
      const a = Math.PI * (j / half + side), s = Math.sin(a), c = Math.cos(a), e = 2 / n;
      const z = Math.sign(s) * Math.abs(s) ** e * w / 2 * (1 - taper * Math.max(0, -c) ** 1.5), yy = y + Math.sign(c) * Math.abs(c) ** e * h / 2;
      pos.push(x, yy, z);
      const u = (x - x0) / (x1 - x0);
      uv.push(side ? .5 + (1 - u) / 2 : u / 2, (yy - y0) / (y1 - y0));
    }
  }
  const dir = secs[0][0] > secs.at(-1)[0];
  for (let i = 0; i < nx; i++) for (let j = 0; j < row; j++) {
    if (j === half || j === row - 1) continue;
    const a = i * row + j, b = a + row;
    dir ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  for (const i of [0, nx]) { // Enden schließen, mit eigenem Rand, damit kein Muster verzerrt
    const [x, y] = at(i / nx), c = pos.length / 3; pos.push(x, y, 0); uv.push(.01, .5);
    for (let j = 0; j < row; j++) { pos.push(...pos.slice((i * row + j) * 3, (i * row + j) * 3 + 3)); uv.push(.01, .5); }
    for (let j = 0; j < row; j++) { const a = c + 1 + j, b = c + 1 + (j + 1) % row; (i === 0) === dir ? idx.push(c, a, b) : idx.push(c, b, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Naht oben und unten glätten
  const nrm = g.attributes.normal, A = V(0, 0), B = V(0, 0);
  for (let i = 0; i <= nx; i++) for (const [p, q] of [[0, row - 1], [half, half + 1]]) {
    A.fromBufferAttribute(nrm, i * row + p).add(B.fromBufferAttribute(nrm, i * row + q)).normalize();
    nrm.setXYZ(i * row + p, ...A); nrm.setXYZ(i * row + q, ...A);
  }
  return mesh(g, mat);
}

// Offene Blechhülle: Querschnitt wie ein umgedrehtes U. st = [x oben, y oben, x unten, y unten, breite], n = Kantigkeit
export function shell(st, mat, { nx = 60, nt = 36, n = 3, cap = false } = {}) {
  const cs = [0, 1, 2, 3, 4].map(k => new THREE.CatmullRomCurve3(st.map((s, i) => V(i, s[k])), false, 'catmullrom', .5)), pos = [], idx = [], row = nt + 1;
  for (let i = 0; i <= nx; i++) {
    const [xt, yt, xb, yb, w] = cs.map(c => c.getPoint(i / nx).y);
    for (let j = 0; j <= nt; j++) { const a = Math.PI * (j / nt - .5), s = Math.sin(a), c = Math.max(0, Math.cos(a)) ** (2 / n); pos.push(xb + (xt - xb) * c, yb + (yt - yb) * c, Math.sign(s) * Math.abs(s) ** (2 / n) * w / 2); }
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) { const a = i * row + j, b = a + row; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  if (cap) for (const i of [0, nx]) { const c = pos.length / 3, r = pos.slice(i * row * 3, (i + 1) * row * 3); pos.push((r[0] + r[nt / 2 * 3]) / 2, (r[1] + r[nt / 2 * 3 + 1]) / 2, 0, ...r); for (let j = 0; j < nt; j++) i ? idx.push(c, c + 2 + j, c + 1 + j) : idx.push(c, c + 1 + j, c + 2 + j); idx.push(...(i ? [c, c + 1, c + row] : [c, c + row, c + 1])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return mesh(g, mat);
}

// Stützpunkte [lauf, ...werte] glatt verbunden
export function bahn(st) {
  const m = st.map((s, i) => { const a = st[Math.max(0, i - 1)], b = st[Math.min(st.length - 1, i + 1)]; return s.map((_, j) => (b[j] - a[j]) / (b[0] - a[0])); });
  return t => {
    let i = 1; while (i < st.length - 1 && t > st[i][0]) i++;
    const a = st[i - 1], b = st[i], h = b[0] - a[0], k = Math.min(1, Math.max(0, (t - a[0]) / h)), q = k * k * (3 - 2 * k);
    return a.slice(1).map((v, j) => v + (b[j + 1] - v) * q + h * (m[i - 1][j + 1] * k * (1 - k) ** 2 - m[i][j + 1] * k * k * (1 - k)));
  };
}
// Blech über Querschnitten [lauf, x, y, z, x, y, z, ...] der rechten Seite; seite 0 = beide Hälften in einem Stück, sonst 1 oder -1
export function haut(st, seite = 0) {
  const b = bahn(st), c = {};
  return (u, v) => {
    const s = seite || (u < .5 ? -1 : 1), t = seite ? u : Math.abs(u * 2 - 1);
    const p = (c[t] ||= new THREE.CatmullRomCurve3(b(t).reduce((o, x, i, a) => (i % 3 ? o : [...o, V(x, a[i + 1], a[i + 2])]), []), false, 'catmullrom', .5)).getPoint(v);
    return [p.x, p.y, p.z * s];
  };
}
// Fläche über einem Gitter at(u, v); treffen sich Anfang und Ende, bleibt die Naht unsichtbar
export function net(at, nu, nv, mat) {
  const pos = [], idx = [], row = nu + 1;
  for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) pos.push(...at(j / nu, i / nv));
  for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = i * row + j, b = a + row; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, A = V(0, 0), B = V(0, 0);
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) < 1e-6) n.setXYZ(i, ...A.fromBufferAttribute(n, i).setZ(0).normalize()); // auf der Mittelebene schließt das Spiegelbild nahtlos an
  for (let i = 0; i <= nv; i++) {
    const a = i * row, b = a + nu; if (A.fromBufferAttribute(p, a).distanceTo(B.fromBufferAttribute(p, b)) > 1e-5) continue;
    A.fromBufferAttribute(n, a).add(B.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, ...A); n.setXYZ(b, ...A);
  }
  return mesh(g, mat);
}
// Setzt o mit +Y nach außen auf die Fläche at(u, v), d = Abstand
export function auf(o, at, u, v, d = 0) {
  const q = (a, b) => V(...at(a, b)), n = q(u + .004, v).sub(q(u - .004, v)).cross(q(u, v + .02).sub(q(u, v - .02))).normalize(); if (n.x < 0) n.negate();
  o.position.copy(q(u, v)).addScaledVector(n, d); o.quaternion.setFromUnitVectors(UP, n); return o;
}

// Schutzblech: gewölbter Streifen um (cx, cy), Winkel in Grad ab +X
export function guard(cx, cy, r, a0, a1, w, mat) {
  const na = 40, nw = 12, pos = [], idx = [];
  for (let i = 0; i <= na; i++) {
    const a = (a0 + (a1 - a0) * i / na) * Math.PI / 180;
    for (let j = 0; j <= nw; j++) {
      const b = (j / nw * 2 - 1), rr = r - .03 * Math.abs(b) ** 2.6;
      pos.push(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, b * w / 2);
    }
  }
  for (let i = 0; i < na; i++) for (let j = 0; j < nw; j++) {
    const k = i * (nw + 1) + j, l = k + nw + 1;
    idx.push(k, l, k + 1, l, l + 1, k + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return mesh(g, mat);
}

export function spring(a, b, r, turns, wire, mat) {
  a = v(a); b = v(b);
  const len = a.distanceTo(b), pts = [];
  for (let i = 0; i <= turns * 12; i++) { const t = i / (turns * 12), w = t * turns * Math.PI * 2; pts.push(V(Math.cos(w) * r, t * len, Math.sin(w) * r)); }
  const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 14, wire, 6), mat);
  m.position.copy(a); m.quaternion.setFromUnitVectors(UP, b.sub(a).normalize());
  return m;
}

export function inst(geo, mat, matrices) {
  const m = new THREE.InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((x, i) => m.setMatrixAt(i, x));
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function canvasTex(w, h, draw, { srgb = true, repeat } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 4;
  return t;
}

// Fasst alle Netze einer Gruppe je Material zu einem zusammen (wenige Zeichenaufrufe auf dem Handy).
// Objekte in keep und Instanzen bleiben eigenständig, weil sie sich bewegen.
export function bake(root, keep = []) {
  const by = new Map(), out = [];
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), mtx = new THREE.Matrix4(), nm = new THREE.Matrix3(), p = V(0, 0);
  const walk = o => {
    if (keep.includes(o)) return;
    for (const c of [...o.children]) walk(c);
    if (!o.isMesh || o.isInstancedMesh) return;
    const k = o.material.uuid + o.castShadow + o.receiveShadow + !!o.geometry.attributes.color;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(o);
  };
  walk(root);
  for (const list of by.values()) {
    if (list.length < 2) continue;
    const pos = [], nrm = [], uv = [], col = [], idx = [];
    for (const m of list) {
      const g = m.geometry, a = g.attributes, base = pos.length / 3; mtx.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(mtx);
      for (let i = 0; i < a.position.count; i++) {
        p.fromBufferAttribute(a.position, i).applyMatrix4(mtx); pos.push(p.x, p.y, p.z);
        p.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); nrm.push(p.x, p.y, p.z);
        uv.push(a.uv ? a.uv.getX(i) : 0, a.uv ? a.uv.getY(i) : 0);
        if (a.color) col.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i));
      }
      if (g.index) for (const i of g.index.array) idx.push(base + i); else for (let i = 0; i < a.position.count; i++) idx.push(base + i);
    }
    const g = new THREE.BufferGeometry(), f = (n, d, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(d, s));
    f('position', pos, 3); f('normal', nrm, 3); f('uv', uv, 2); if (col.length) f('color', col, 3); g.setIndex(idx);
    const m = new THREE.Mesh(g, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.userData.ownMat = list[0].userData.ownMat;
    for (const o of list) { o.geometry.dispose(); o.removeFromParent(); }
    out.push(m);
  }
  if (out.length) root.add(...out);
  return root;
}

export function dispose(o) {
  o.traverse(m => { m.geometry?.dispose(); if (m.userData.ownMat) { m.material.map?.dispose(); m.material.dispose(); } });
  o.removeFromParent();
}
