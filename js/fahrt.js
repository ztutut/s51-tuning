// Fahrphysik: Antrieb aus dem Motormodell, Schaltung, freies Lenken über die Schräglage, Anstoßen, Wheelie als Drehung um die Hinterachse. Ohne Darstellung.
import { measured } from './engine.js';

export const STUFEN = [2.6, 1.7, 1.25, 1]; // shortcut: Gangstufen relativ zum 4. Gang sind genähert, bei Vorlage des Werkstatthandbuchs ersetzen
const SPREIZ = 2.6, M = 150, G = 9.81, J = 135; // Vario-Spreizung, Masse mit Fahrer (kg), Trägheit um den Aufstandspunkt (kg m²)
const X = .64, X_ZURUECK = .53, H = .67;       // Schwerpunkt: Abstand vor dem Hinterrad (normal, Fahrer zurückgelehnt) und Höhe (m)
export const BREITE = 3, RAND = 5.4;           // halbe Fahrbahn, Ende des Grünstreifens
export const ASPHALT = { art: 'strasse', haft: .78, roll: 0, rau: 0, y: 0 }; // Haftung quer (g), zusätzlicher Rollwiderstand (N), Holpern und Höhe (m)
export const KIPP = 1.2;                       // ab hier (69°) geht es nach hinten über
export const balance = () => Math.PI / 2 - Math.atan2(H, X_ZURUECK); // Winkel, bei dem sich alles die Waage hält
const zu = (a, b, d) => (a < b ? Math.min(b, a + d) : Math.max(b, a - d)), klemm = (x, a, b) => Math.min(b, Math.max(a, x));

export const start = () => ({ v: 0, rpm: 1500, gang: 0, pause: 0, gas: 0, x: 0, z: 0, w: 0, dreh: 0, lean: 0, th: 0, om: 0, zug: 0, zieh: false, rueck: 0, weg: 0, zeit: 0, max: 0, heiss: 0, aus: false, sturz: 0, hand: false, wunsch: 0, rat: 0, halt: 0, schub: 0, nass: 0 }); // x, z = Aufstandspunkt des Hinterrads in m, w = Fahrtrichtung (0 = +x, π/2 = +z); schub = mit den Füßen rückwärts

// Zugkraft am Hinterrad bei Vollgas und die Drehzahl dazu
export function zugkraft(e, f) {
  const vAt = rpm => e.kmh(rpm) / 3.6, kraft = (rpm, i) => measured(e, rpm) * rpm * Math.PI / 30 * .86 / vAt(rpm) * i;
  if (e.p.vario) {
    const regel = klemm(e.regel, 3500, e.limit), v0 = vAt(regel) / SPREIZ;
    const rpm = f.v < v0 ? regel * (.72 + .28 * f.v / v0) : Math.max(regel, f.v / vAt(1000) * 1000);
    return [rpm > e.limit ? 0 : kraft(rpm, klemm(vAt(rpm) / Math.max(f.v, .1), 1, SPREIZ)), rpm];
  }
  const i = STUFEN[f.gang], rad = f.v / vAt(1000) * 1000 * i;
  const rpm = Math.max(rad, f.hand && f.gang && f.zug <= 0 ? 2000 : e.rp * (f.zug > 0 ? .95 : .66)); // Kupplung schleift beim Anfahren, beim Hochziehen schnalzt sie auf Drehmoment. Von Hand im zu hohen Gang quält er sich aus dem Drehzahlkeller
  return [rad > e.limit ? 0 : kraft(Math.min(rpm, e.limit), i), rpm];
}

const roll = (f, d) => { f.x += Math.cos(f.w) * d; f.z += Math.sin(f.w) * d; };

// Ein Rechenschritt. ein = { gas, bremse, lenk (-1 links … 1 rechts), zieh }, boden wie ASPHALT.
// Meldet 'wheelie' (Vorderrad wieder unten), 'hart' (dabei harte Landung), 'sturz', 'klemmer', 'nass' (im Wasser stehen geblieben) oder 'zuviel' (Gang würde den Motor überdrehen).
// f.hand: von Hand schalten, f.wunsch: gewünschte Gangwechsel (+ hoch, - runter), f.rat: was die Automatik täte
export function schritt(e, f, ein, boden, dt) {
  if (f.sturz) { f.sturz += dt; f.v = Math.max(0, f.v - 7 * dt); roll(f, f.v * dt); if (f.th > 1) f.th = Math.min(1.65, f.th + dt * 2.2); // nach hinten überschlagen, sonst kippt es nur um
    f.rpm += (1500 - f.rpm) * dt * 3; return; }
  let ev;
  const oben = f.th > .02;
  f.gas = zu(f.gas, f.aus ? 0 : ein.gas ? 1 : 0, dt * (ein.gas ? 5 : 9));

  // Hochziehen: Körper nach hinten, Kupplung schnalzen lassen. Wirkt nur einmal je Druck
  if (ein.zieh && !f.zieh && f.th < .15 && f.v > 1.5 && !f.aus) f.zug = .42;
  f.zieh = !!ein.zieh; f.zug = f.om > 1.1 || f.th > .35 ? 0 : Math.max(0, f.zug - dt); // hat es Schwung, zieht der Fahrer nicht weiter
  f.rueck = zu(f.rueck, ein.zieh || oben ? 1 : 0, dt * 4);

  // Antrieb und Bremsen
  const [kraft, rpm] = zugkraft(e, f); f.pause = Math.max(0, f.pause - dt);
  let hinten = 0;
  if (f.pause <= 0) hinten = kraft * f.gas - (1 - f.gas) * (f.aus ? 110 : 38 * (e.p.vario ? 1.3 : STUFEN[f.gang])) * Math.min(1, f.v / 2);
  if (ein.bremse) hinten -= 420 * Math.min(1, f.v * 2);
  hinten = klemm(hinten, -500, .9 * M * G);
  const vorn = ein.bremse && !oben ? 480 * Math.min(1, f.v * 2) : 0, wind = .21 * f.v * f.v + 22 * Math.min(1, f.v * 2) + boden.roll * Math.min(1, f.v);
  f.v = Math.max(0, f.v + (hinten - vorn - wind) / M * dt);
  const soll = f.aus ? 0 : f.v < .5 && f.gas < .05 ? 1500 : f.gas < .05 ? Math.max(1500, e.p.vario ? Math.min(rpm, 1500 + f.v * 260) : f.v / (e.kmh(1000) / 3600) * STUFEN[f.gang]) : 1500 + (rpm - 1500) * Math.min(1, f.gas * 1.5);
  f.rpm += (Math.min(soll, e.limit) - f.rpm) * Math.min(1, dt * 16);

  // Schaltung; die Automatik lässt im Wheelie den Gang bis kurz vor dem Drehzahlende drin
  if (!e.p.vario && f.pause <= 0) {
    const rad = f.v / (e.kmh(1000) / 3600) * STUFEN[f.gang], hoch = Math.min(e.limit * .97, e.i.max, e.rp * (oben ? 1.2 : 1.07));
    const tiefer = f.gang ? rad / STUFEN[f.gang] * STUFEN[f.gang - 1] : 0; // Drehzahl einen Gang tiefer
    f.rat = rad > hoch && f.gang < 3 && f.gas > .5 ? 1 : f.gang && tiefer < e.rp * .88 ? -1 : 0;
    const w = f.hand ? Math.sign(f.wunsch) : f.rat; f.wunsch -= Math.sign(f.wunsch);
    if (w > 0 && f.gang < 3) { f.gang++; f.pause = .16; }
    else if (w < 0 && f.gang) { if (tiefer > e.limit * 1.03) { ev = 'zuviel'; f.wunsch = 0; } else { f.gang--; f.pause = .1; } }
  }

  // Nicken um den Aufstandspunkt des Hinterrads
  const x = X + (X_ZURUECK - X) * f.rueck, r = Math.hypot(x, H), w = Math.atan2(H, x) + f.th;
  const om = (hinten * r * Math.sin(w) - M * G * r * Math.cos(w) + (f.zug > 0 ? 920 : 0) - 480 * f.om - (f.th > .2 ? klemm((f.th - balance()) * 850, -320, 320) : 0)) / J; // letzter Teil: der Fahrer gleicht mit dem Körper aus
  const vorher = f.om; f.om += om * dt; f.th += f.om * dt;
  if (f.th <= 0) {
    if (f.weg > 0) { ev = vorher < -1.9 ? 'hart' : 'wheelie'; f.letzter = f.weg; }
    f.th = 0; f.om = Math.max(0, f.om); f.weg = f.zeit = f.max = 0;
  } else if (f.th > .1 || f.weg) { f.weg += f.v * dt; f.zeit += dt; f.max = Math.max(f.max, f.th); }
  if (f.th > KIPP) { f.sturz = dt; f.letzter = f.weg; return 'sturz'; }

  // Lenken: nur so weit, wie der Spieler lenkt. Die Schräglage baut sich auf, wer loslässt, fährt geradeaus weiter
  const quer = (oben ? .14 : boden.haft) * G, ziel = ein.lenk * Math.min(quer / Math.max(f.v, .1), f.v / 3);
  f.dreh += (ziel - f.dreh) * Math.min(1, dt * 6); f.w += f.dreh * dt; f.lean = Math.atan(f.v * f.dreh / G);
  // Im Stand die Bremse halten: mit den Füßen rückwärts schieben
  f.halt = ein.bremse && f.v < .1 ? f.halt + dt : 0; f.schub = zu(f.schub, f.halt > .35 ? 1.2 : 0, dt * 4);
  f.w -= ein.lenk * f.schub / 2.2 * dt; roll(f, (f.v - f.schub) * dt);
  f.nass = boden.art === 'wasser' ? f.nass + dt : 0; if (f.nass > 1.3) return 'nass';

  // Zu heiß: nach einigen Sekunden Volllast klemmt der Kolben
  f.heiss = e.heat > 1 && f.gas > .8 && f.rpm > e.rp * .86 ? f.heiss + dt : Math.max(0, f.heiss - dt);
  if (f.heiss > 4 && !f.aus) { f.aus = true; return 'klemmer'; }
  return ev;
}

// Anstoßen: feste Körper sind Kreise { x, z, r } oder gedrehte Kästen { x, z, r (Umkreis), a (Richtung), l, b (halbe Maße) }.
// Vorder- und Hinterrad werden herausgeschoben, schräg rutscht man daran entlang. Meldet 'aufprall', wenn es zu hart war
export function stoss(f, koerper) {
  if (f.sturz) return; const c = Math.cos(f.w), s = Math.sin(f.w), R = .28;
  for (const k of koerper) for (const vorn of [1.25, 0]) {
    const dx = f.x + c * vorn - k.x, dz = f.z + s * vorn - k.z; if (dx * dx + dz * dz > (k.r + R) ** 2) continue;
    let nx, nz, t; // Richtung nach außen und Eindringtiefe
    if (k.l == null) { const d = Math.hypot(dx, dz) || 1e-6; nx = dx / d; nz = dz / d; t = k.r + R - d; }
    else {
      const C = Math.cos(k.a), S = Math.sin(k.a), u = dx * C + dz * S, v = dz * C - dx * S, qu = klemm(u, -k.l, k.l), qv = klemm(v, -k.b, k.b); let nu = u - qu, nv = v - qv, d = Math.hypot(nu, nv); if (d >= R) continue;
      if (d) { nu /= d; nv /= d; t = R - d; } else if (k.l - Math.abs(u) < k.b - Math.abs(v)) { nu = Math.sign(u) || 1; nv = 0; t = k.l - Math.abs(u) + R; } else { nu = 0; nv = Math.sign(v) || 1; t = k.b - Math.abs(v) + R; }
      nx = nu * C - nv * S; nz = nu * S + nv * C;
    }
    f.x += nx * t; f.z += nz * t; const h = -(c * nx + s * nz); // 1 = genau frontal
    if (h <= 0 || f.v < .01) { if (f.schub && h < 0) f.schub = 0; continue; }
    if (f.v * h > 5.5) { f.v = Math.min(2, f.v * (1 - h)); f.sturz = 1e-3; f.th = Math.min(f.th, .2); f.zug = f.schub = 0; f.letzter = f.weg; return 'aufprall'; }
    f.v *= Math.sqrt(Math.max(0, 1 - h * h)) * .985; if (h < .85) f.w += Math.sign(c * nz - s * nx) * Math.min(.05, h * .2); // zur freien Seite drehen
  }
}
