// Web Audio: Motor (echte Aufnahmen aus klang-daten.js) und Werkstattgeräusche
let ctx, master, eng, nass, muted = false, halle = .22;
export const setMuted = m => { muted = m; if (master) master.gain.value = m ? 0 : .8; };

export function init() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : .8;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -8; comp.ratio.value = 8; comp.attack.value = .002; master.connect(comp); comp.connect(ctx.destination);
  // Nachhall der Werkstatt
  const hall = ctx.createConvolver(), b = ctx.createBuffer(2, ctx.sampleRate * .45, ctx.sampleRate); nass = ctx.createGain(); nass.gain.value = halle;
  for (const c of [0, 1]) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < d.length; i++) { y += (Math.random() * 2 - 1 - y) * .45; d[i] = y * Math.exp(-i / ctx.sampleRate / .085); } }
  hall.buffer = b; master.connect(hall); hall.connect(nass); nass.connect(comp);
}
export const setHalle = h => { halle = h ? .22 : .03; if (nass) nass.gain.value = halle; }; // draußen kaum Nachhall
export const ruhe = () => ctx?.suspend();
const noiseBuf = s => { const b = ctx.createBuffer(1, ctx.sampleRate * s, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };

// ---------- Motor: Schleifen aus echten Zweitakt-Aufnahmen (klang-daten.js), nach Drehzahl und Gas überblendet ----------
// Serienauspuff klingt nach dem gedämpften Einzylinder, Resonanzauspuff nach der offenen Rennmaschine
let art = 'serie', farbe = {}, start = 0, daten;
export function enginePrepare({ ccm = 50, sport = 0, look = {} } = {}) {
  art = look.type === 'reso' ? 'reso' : 'serie';
  // tief: großer Hubraum nimmt die Schleife einer höheren Drehzahl und spielt sie langsamer ab, das macht den Ton voller
  farbe = { tief: (ccm / 50) ** .16, hell: look.type === 'serie' || !look.type ? 5200 : look.type === 'aoa' ? 8500 : 15000, schaerfe: sport * 3 };
  if (ctx) holen().catch(() => { daten = null; }); // beim nächsten Start neuer Versuch
}
const holen = () => (daten ??= import('./klang-daten.js').then(async ({ KLANG }) => ({ ...KLANG, buf: await ctx.decodeAudioData(Uint8Array.from(atob(KLANG.flac), c => c.charCodeAt(0)).buffer) })));
// Alle Schleifen starten zugleich am selben Punkt der Umdrehung, darum liegen die Schläge beim Überblenden aufeinander
export async function engineStart(o) {
  if (!ctx || eng) return;
  enginePrepare(o); const nr = ++start; let q; try { q = await holen(); } catch { daten = null; return; }
  if (nr !== start || eng) return; // inzwischen wieder aus
  const t = ctx.currentTime + .02, g = ctx.createGain(), lp = ctx.createBiquadFilter(), pk = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = .3; lp.frequency.value = farbe.hell; pk.type = 'peaking'; pk.frequency.value = 1500; pk.Q.value = .7; pk.gain.value = 0;
  g.gain.value = 0; g.gain.setTargetAtTime(1, t, .05); lp.connect(pk); pk.connect(g); g.connect(master);
  eng = { g, pk, lp, v: q[art].map(k => { const src = ctx.createBufferSource(), h = ctx.createGain(); src.buffer = q.buf; src.loop = true; src.loopStart = k.von; src.loopEnd = k.von + k.dauer; h.gain.value = 0; src.connect(h); h.connect(lp); src.playbackRate.value = soll.rpm / k.rpm; src.start(t, k.von); return { k, src, h }; }) };
  engineSet(soll.rpm, soll.load, soll.reso);
}
// Anteil einer Schleife: linear zwischen den Nachbarn auf der logarithmischen Drehzahlachse
export function anteil(liste, i, rpm) {
  const x = Math.log(rpm), l = liste.map(Math.log), a = l[i];
  if (x < a) return i ? Math.max(0, (x - l[i - 1]) / (a - l[i - 1])) : 1;
  return i < l.length - 1 ? Math.max(0, 1 - (x - a) / (l[i + 1] - a)) : 1;
}
let soll = { rpm: 900, load: 0, reso: 0 };
export function engineSet(rpm, load, reso = 0) {
  soll = { rpm, load, reso }; if (!eng) return;
  const t = ctx.currentTime;
  for (const l of [0, 1]) {
    const v = eng.v.filter(q => q.k.load === l), r = v.map(q => q.k.bei ?? q.k.rpm), da = l ? load : 1 - load;
    v.forEach((q, i) => { q.src.playbackRate.setTargetAtTime(rpm / q.k.rpm, t, .02); q.h.gain.setTargetAtTime((anteil(r, i, rpm * farbe.tief) * da) ** .7 * (1 + .25 * reso), t, .05); });
  }
  eng.pk.gain.setTargetAtTime(farbe.schaerfe * load + reso * 3, t, .06); // auf Resonanz schreit er
  eng.lp.frequency.setTargetAtTime(farbe.hell * (.6 + .4 * load), t, .08); // Gas zu: dumpfer
}
export function engineStop() { start++; soll = { rpm: 900, load: 0, reso: 0 }; if (!eng) return; const e = eng, t = ctx.currentTime; eng = null; e.g.gain.setTargetAtTime(0, t + .12, .12); for (const v of e.v) { v.src.playbackRate.setTargetAtTime(150 / v.k.rpm, t, .16); v.src.stop(t + .9); } }

function burst(at, dur, freq, q, vol, type = 'bandpass') {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf(dur); f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + dur); s.connect(f); f.connect(g); g.connect(master); s.start(at);
}
function ping(at, f0, dur, vol, type = 'triangle') { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f0; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + dur); o.connect(g); g.connect(master); o.start(at); o.stop(at + dur); }
export function sfx(k) {
  if (!ctx) return; const t = ctx.currentTime + .01;
  if (k === 'ratchet') for (let i = 0; i < 6; i++) burst(t + i * .045, .03, 3200, 6, .5);
  if (k === 'clank') { burst(t, .12, 1500, 3, .5); ping(t, 640, .25, .12); ping(t, 1730, .18, .07); }
  if (k === 'cash') { ping(t, 1320, .12, .14); ping(t + .08, 1760, .25, .14); }
  if (k === 'goal') [660, 880, 1100, 1320].forEach((f, i) => ping(t + i * .09, f, .3, .13));
  if (k === 'kick') { for (let i = 0; i < 9; i++) burst(t + i * .026, .02, 1900 + i * 90, 5, .2); burst(t + .08, .1, 210, 1, .8, 'lowpass'); burst(t + .2, .12, 260, 1, .9, 'lowpass'); }
  if (k === 'spray') burst(t, .5, 5200, .7, .22, 'highpass');
  if (k === 'seize') { burst(t, .5, 700, 4, .9); burst(t, .35, 2300, 9, .7); }
}
