// Zusammen fahren: tauscht Name, Fahrzeug und Fahrzustand mit den Freunden aus. Zwei Wege: Raum der Claude-Seite oder direkte Verbindung über Einladungscodes.
// Alles, was von anderen kommt, wird hier geprüft, bevor das Spiel es benutzt.
import { PARTS, SLOTS, OPTIK, FRESH, forBike } from './catalog.js';
import { WEGE } from './wege.js';

const FASSUNG = 1, MAX = 5; // Fassung hochzählen, wenn sich Straßennetz oder Nachrichten ändern; höchstens fünf Mitfahrer
const zahl = (x, a, b, d = 0) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d);
export const pruefName = x => (typeof x === 'string' ? x.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 14) : '') || 'Mitfahrer';

// Fahrzeug eines anderen: nur Teile, die es gibt und die an dieses Fahrzeug passen, sonst Serie
export function pruefKleid(o) {
  if (!o || typeof o !== 'object' || !Object.hasOwn(FRESH, o.bike)) return null;
  const f = structuredClone(FRESH[o.bike]), da = (id, slot) => typeof id === 'string' && Object.hasOwn(PARTS, id) && (!slot || PARTS[id].slot === slot) && forBike(PARTS[id], o.bike), build = { ...f.build }, optik = { ...f.optik }, farbe = {};
  for (const { id } of SLOTS) if (da(o.build?.[id], id)) build[id] = o.build[id];
  const wahl = OPTIK.filter(c => forBike(c, o.bike)), belegt = new Set(); for (const { id, multi, ex } of wahl) if (!multi && !ex && da(o.optik?.[id], id)) optik[id] = o.optik[id];
  const anbau = Array.isArray(o.anbau) ? [...new Set(o.anbau.slice(0, 40))].filter(id => { const c = da(id) && wahl.find(c => c.id === PARTS[id].slot); if (!c || !(c.multi || c.ex) || belegt.has(c.id)) return false; if (c.ex) belegt.add(c.id); return true; }) : f.anbau; // je Kategorie mit ex nur ein Teil
  for (const [id, v] of Object.entries(o.farbe || {}).slice(0, 60)) if (da(id) && Number.isInteger(v) && v >= 0 && v <= 0xffffff) farbe[id] = v;
  return { bike: o.bike, build, optik, anbau, farbe, text: typeof o.text === 'string' ? o.text.slice(0, 14) : '' };
}
// Fahrzustand: [Weg, s, n, psi, Schräglage, Wheelie, Tempo, Körper zurück, Sturz]
export const packe = f => [f.auf.id, f.s, f.n, f.psi, f.lean, f.th, f.v, f.rueck, f.sturz].map(x => Math.round(x * 1000) / 1000);
export function pruefStand(a) {
  if (!Array.isArray(a) || !Number.isInteger(a[0]) || !WEGE[a[0]]) return null; const auf = WEGE[a[0]];
  return { auf, s: zahl(a[1], 0, auf.n), n: zahl(a[2], -6, 6), psi: zahl(a[3], -.8, .8), lean: zahl(a[4], -1.2, 1.2), th: zahl(a[5], 0, 1.7), v: zahl(a[6], 0, 60), rueck: zahl(a[7], 0, 1), sturz: zahl(a[8], 0, 3) };
}

// Einladungscode: gepackte Verbindungsdaten als Text, den man verschicken kann
const strom = async (b, S, art) => { const teile = []; let n = 0; for await (const t of leser(new Blob([b]).stream().pipeThrough(new S(art)))) { if ((n += t.length) > 40000) throw new Error('zu lang'); teile.push(t); } return new Uint8Array(await new Blob(teile).arrayBuffer()); };
async function* leser(s) { const r = s.getReader(); for (let t; !(t = await r.read()).done;) yield t.value; }
export async function code(o) { const b = await strom(new TextEncoder().encode(JSON.stringify(o)), CompressionStream, 'deflate-raw'); return 'S51-' + btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '-S51'; }
export async function lies(t, art) {
  const m = /S51-([\w-]{20,12000})-S51/.exec(String(t).replace(/\s+/g, '')); if (!m) throw new Error('Das ist kein vollständiger Code. Bitte den ganzen Text kopieren.');
  let o; try { o = JSON.parse(new TextDecoder().decode(await strom(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), DecompressionStream, 'deflate-raw'))); } catch { throw new Error('Der Code ist beschädigt. Bitte noch einmal kopieren.'); }
  if (o?.f !== FASSUNG) throw new Error('Ihr habt verschiedene Spielversionen. Bitte beide die neueste nehmen.');
  if (o.art !== art) throw new Error(art === 'einladung' ? 'Das ist eine Antwort. Hier gehört die Einladung hinein.' : 'Das ist eine Einladung. Hier gehört die Antwort deines Freundes hinein.');
  if (typeof o.sdp !== 'string' || typeof o.id !== 'string') throw new Error('Der Code ist beschädigt. Bitte noch einmal kopieren.');
  return o;
}

export class Netz {
  constructor({ ich, neu }) { this.ich = ich; this.neu = neu; this.leute = new Map(); this.kanaele = new Map(); this.offen = new Map(); this.raum = null; this.nr = 0; this.zuletzt = 0; } // ich() liefert { name, kleid, stand }; neu() meldet, dass sich die Runde geändert hat
  get an() { return !!this.raum || this.kanaele.size > 0; }

  // Eingehende Nachricht. Teile, die fehlen, bleiben wie zuvor
  nimm(id, o) {
    if (!o || o.f !== FASSUNG) return; let p = this.leute.get(id);
    if (!p) { if (this.leute.size >= MAX) return; this.leute.set(id, p = { id, name: 'Mitfahrer', kleid: null, stand: null, seit: performance.now(), rate: 0 }); }
    let anders = false; if (o.name !== undefined) { const n = pruefName(o.name); anders = n !== p.name; p.name = n; }
    if (o.kleid !== undefined) { const roh = JSON.stringify(o.kleid); if (roh.length < 4000 && roh !== p.roh && performance.now() > p.rate) { p.roh = roh; p.rate = performance.now() + 700; p.kleid = pruefKleid(o.kleid) || p.kleid; p.stoff = JSON.stringify(p.kleid); anders = true; } } // höchstens alle 0,7 s umbauen
    if (o.stand !== undefined) { const s = o.stand && pruefStand(o.stand); if (!s !== !p.stand) anders = true; p.stand = s; p.seit = performance.now(); }
    if (anders) this.neu(p);
  }
  weg(id) { const p = this.leute.get(id); if (this.leute.delete(id)) this.neu(p, true); }

  // Eigener Zustand an alle, höchstens zwölfmal je Sekunde; Name und Fahrzeug nur bei Änderung und alle 3 s
  sende(jetzt = false) {
    const t = performance.now(); if (!this.an || (!jetzt && t - this.zuletzt < 83)) return; this.zuletzt = t;
    if (!this.raum) for (const p of [...this.leute.values()]) if (t - p.seit > 20000) this.weg(p.id); // lange nichts gehört; meldet er sich wieder, ist er wieder da
    const { name, kleid, stand } = this.ich(), o = { f: FASSUNG, stand }, voll = JSON.stringify([name, kleid]);
    if (voll !== this.voll || t - (this.vollT || -1e9) > 3000) { this.voll = voll; this.vollT = t; o.name = name; o.kleid = kleid; }
    if (this.raum) try { this.raum.presence(o); } catch { /* Raum gerade weg, der nächste Versuch kommt */ }
    const s = JSON.stringify(o); for (const k of this.kanaele.values()) this.schick(k, s);
  }
  schick(k, s) { if (k.readyState === 'open' && k.bufferedAmount < 60000) k.send(s); }

  // ---------- Raum auf der Claude-Seite ----------
  async raumDa() { try { return this.dienst ??= await window.claude?.use('room') ?? null; } catch { return null; } }
  async betrete(name) {
    this.raum?.leave?.(); for (const id of [...this.leute.keys()]) this.weg(id);
    const r = await (await this.raumDa()).join(name); this.raum = r; this.voll = null;
    const alle = l => {
      const da = new Map(l.filter(p => !p.sameTab && p.presence?.f).map(p => ['r' + p.peer, p])); for (const id of [...this.leute.keys()]) if (!da.has(id)) this.weg(id);
      for (const [id, p] of da) if (this.leute.get(id)?.marke !== p.updatedAt || !p.updatedAt) { this.nimm(id, p.presence); const q = this.leute.get(id); if (q) q.marke = p.updatedAt; }
    };
    r.onPeers(({ peers }) => this.raum === r && alle(peers), () => { if (this.raum === r) { this.raum = null; for (const id of [...this.leute.keys()]) this.weg(id); this.neu(); } });
    this.sende(true); this.neu();
  }

  // ---------- Direkte Verbindung: wer einlädt, reicht die Nachrichten der anderen weiter ----------
  leitung() { return new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }); } // shortcut: ohne Umleitungsserver, in manchen Mobilfunk- und Firmennetzen klappt es nicht; dann einen TURN-Server eintragen
  gesammelt(pc) { return new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 4000); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); }); }
  verkable(k, id, pc) {
    let fenster = 0, n = 0;
    k.onopen = () => { this.kanaele.set(id, k); this.offen.delete(id); this.voll = null; this.sende(true); for (const p of this.leute.values()) if (this.gastgeber && p.id !== id) this.schick(k, JSON.stringify({ f: FASSUNG, von: p.id, name: p.name, kleid: p.kleid, stand: null })); this.neu(); };
    k.onmessage = e => {
      const t = performance.now(); if (t - fenster > 1000) { fenster = t; n = 0; } if (++n > 150 || typeof e.data !== 'string' || e.data.length > 6000) return;
      let o; try { o = JSON.parse(e.data); } catch { return; } if (!o || typeof o !== 'object') return;
      if (this.gastgeber) { this.nimm(id, o); if (this.leute.has(id)) { const s = JSON.stringify({ ...o, von: id }); for (const [j, q] of this.kanaele) if (j !== id) this.schick(q, s); } }
      else { const von = typeof o.von === 'string' ? 'x' + o.von.slice(0, 12) : id; o.ende ? this.weg(von) : this.nimm(von, o); }
    };
    k.onclose = () => { this.kanaele.delete(id); pc.close(); if (this.gastgeber) { this.weg(id); for (const q of this.kanaele.values()) this.schick(q, JSON.stringify({ f: FASSUNG, von: id, ende: 1 })); } else for (const j of [...this.leute.keys()]) this.weg(j); this.neu(); };
    pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed' && k.readyState === 'open') k.close(); });
  }
  async einladen() {
    if (this.kanaele.size >= MAX) throw new Error(`Mehr als ${MAX} Mitfahrer gehen nicht.`); if (this.kanaele.size && !this.gastgeber) throw new Error('Du fährst schon bei jemandem mit. Nur wer die Runde eröffnet hat, kann weitere Freunde einladen.');
    this.gastgeber = true; const pc = this.leitung(), id = 'g' + ++this.nr; this.verkable(pc.createDataChannel('s51'), id, pc); this.offen.set(id, pc);
    await pc.setLocalDescription(await pc.createOffer()); await this.gesammelt(pc); return code({ f: FASSUNG, art: 'einladung', id, sdp: pc.localDescription.sdp });
  }
  async antwort(text) { const o = await lies(text, 'antwort'), pc = this.offen.get(o.id); if (!pc || pc.signalingState !== 'have-local-offer') throw new Error('Diese Antwort gehört zu einer älteren Einladung. Bitte neu einladen.'); await pc.setRemoteDescription({ type: 'answer', sdp: o.sdp }); }
  async annehmen(text) {
    const o = await lies(text, 'einladung'); if (this.kanaele.size) throw new Error('Du bist schon verbunden.');
    this.gastgeber = false; for (const pc of this.offen.values()) pc.close(); this.offen.clear(); const pc = this.leitung(); this.offen.set('h', pc); pc.ondatachannel = e => this.verkable(e.channel, 'h', pc);
    await pc.setRemoteDescription({ type: 'offer', sdp: o.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await this.gesammelt(pc);
    return code({ f: FASSUNG, art: 'antwort', id: o.id, sdp: pc.localDescription.sdp });
  }
  trenne() { this.raum?.leave?.(); this.raum = null; for (const k of [...this.kanaele.values()]) k.close(); for (const pc of this.offen.values()) pc.close(); this.offen.clear(); for (const id of [...this.leute.keys()]) this.weg(id); this.neu(); }
}
