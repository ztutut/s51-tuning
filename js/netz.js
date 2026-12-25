// Zusammen fahren: tauscht Name, Fahrzeug und Fahrzustand mit den Freunden aus. Alle geben denselben Raum-Code ein. Zwei Wege: Raum der Claude-Seite oder direkte Verbindung, bei der PeerJS nur die Verbindungsdaten vermittelt.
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

// Raum-Code: fünf Zeichen ohne verwechselbare wie 0/O oder 1/I/L
const ZEICHEN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', LAENGE = 5;
export const neuerCode = () => { let c = ''; while (c.length < LAENGE) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 248) c += ZEICHEN[b % 31]; } return c; };
export function pruefCode(t) {
  const c = String(t).toUpperCase().replace(/[\s-]/g, ''); if (c.length !== LAENGE || [...c].some(z => !ZEICHEN.includes(z))) throw new Error('Der Raum-Code hat fünf Zeichen, zum Beispiel K7M4Q. Bitte noch einmal prüfen.');
  return c;
}
const DIENST = 'wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.5', ID = c => 's51-tuning-' + c, zufall = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(36)).join('');
const EIS = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }]; // öffentliche Zugangsdaten aus der PeerJS-Bibliothek, für Mobilfunknetze ohne direkten Weg
const WARUM = { voll: `Der Raum ist voll. Mehr als ${MAX + 1} Leute gehen nicht.`, fassung: 'Ihr habt verschiedene Spielversionen. Bitte beide die neueste nehmen.', leer: 'Diesen Raum gibt es gerade nicht. Stimmt der Code? Wer den Raum erstellt hat, muss das Spiel offen haben.', dienst: 'Der Vermittlungsdienst antwortet nicht. Prüfe dein Internet und versuche es noch einmal.', netz: 'Der Raum ist da, aber die Verbindung klappt nicht. Am besten beide ins WLAN gehen und noch einmal beitreten.' };
const fehler = w => Object.assign(new Error(WARUM[w] || WARUM.dienst), { warum: w });
// Leitung zum Vermittler; bei(o) bekommt alle Nachrichten nach der Anmeldung
const melde = (id, marke, bei, wieder) => new Promise((ok, nein) => {
  const w = new WebSocket(`${DIENST}&id=${id}&token=${marke}`), puls = setInterval(() => w.readyState === 1 && w.send('{"type":"HEARTBEAT"}'), 5000), aus = setTimeout(() => { w.close(); nein(fehler('dienst')); }, 12000);
  w.addEventListener('close', () => { clearInterval(puls); clearTimeout(aus); nein(fehler('dienst')); });
  if (wieder) w.onopen = () => setTimeout(() => { clearTimeout(aus); ok(w); }, 1500); // ist die alte Leitung dort noch gemeldet, kommt kein OPEN
  w.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch { return; } if (o?.type === 'OPEN') { clearTimeout(aus); ok(w); } else if (o?.type === 'ID-TAKEN') { nein(fehler('belegt')); w.close(); } else if (o) bei(o, w); };
});
const sdpDa = (p, art) => p?.sdp?.type === art && typeof p.sdp.sdp === 'string' && p.sdp.sdp.length < 20000;
// Der Dienst reicht nur vollständige Angebote und Antworten im PeerJS-Format weiter
const brief = (type, dst, pc, connectionId) => JSON.stringify({ type, dst, payload: { sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp }, type: 'data', connectionId, metadata: { f: FASSUNG }, label: connectionId, reliable: true, serialization: 'raw' } });

export class Netz {
  constructor({ ich, neu }) { this.ich = ich; this.neu = neu; this.leute = new Map(); this.kanaele = new Map(); this.offen = new Map(); this.raum = null; this.code = null; this.lauf = 0; this.nr = 0; this.zuletzt = 0; } // ich() liefert { name, kleid, stand }; neu() meldet, dass sich die Runde geändert hat
  get an() { return !!this.code; }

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
  async betrete(code) {
    this.trenne(); const lauf = this.lauf, r = await (await this.raumDa()).join('fahrt-' + code.toLowerCase()); if (lauf !== this.lauf) return r.leave?.(); this.raum = r; this.code = code; this.voll = null;
    const alle = l => {
      const da = new Map(l.filter(p => !p.sameTab && p.presence?.f).map(p => ['r' + p.peer, p])); for (const id of [...this.leute.keys()]) if (!da.has(id)) this.weg(id);
      for (const [id, p] of da) if (this.leute.get(id)?.marke !== p.updatedAt || !p.updatedAt) { this.nimm(id, p.presence); const q = this.leute.get(id); if (q) q.marke = p.updatedAt; }
    };
    r.onPeers(({ peers }) => this.raum === r && alle(peers), () => { if (this.raum === r) this.trenne(); });
    this.sende(true); this.neu();
  }

  // ---------- Direkte Verbindung: wer den Raum erstellt, reicht die Nachrichten der anderen weiter ----------
  gesammelt(pc) { return new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 4000); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); }); }
  verkable(k, id, pc) {
    let fenster = 0, n = 0;
    k.onopen = () => { this.kanaele.set(id, k); this.offen.delete(id); this.voll = null; this.sende(true); for (const p of this.leute.values()) if (this.gastgeber && p.id !== id) this.schick(k, JSON.stringify({ f: FASSUNG, von: p.id, name: p.name, kleid: p.kleid, stand: null })); this.neu(); };
    k.onmessage = e => {
      if (this.kanaele.get(id) !== k) return; // nach dem Verlassen kann noch etwas ankommen
      const t = performance.now(); if (t - fenster > 1000) { fenster = t; n = 0; } if (++n > 150 || typeof e.data !== 'string' || e.data.length > 6000) return;
      let o; try { o = JSON.parse(e.data); } catch { return; } if (!o || typeof o !== 'object') return;
      if (this.gastgeber) { this.nimm(id, o); if (this.leute.has(id)) { const s = JSON.stringify({ ...o, von: id }); for (const [j, q] of this.kanaele) if (j !== id) this.schick(q, s); } }
      else { const von = typeof o.von === 'string' ? 'x' + o.von.slice(0, 12) : id; o.ende ? this.weg(von) : this.nimm(von, o); }
    };
    k.onclose = () => { pc.close(); if (this.kanaele.get(id) !== k) return; this.kanaele.delete(id); if (this.gastgeber) { this.weg(id); for (const q of this.kanaele.values()) this.schick(q, JSON.stringify({ f: FASSUNG, von: id, ende: 1 })); } else { this.trenne(); this.neu(null, false, 'Der Raum ist zu oder die Verbindung ist weg. Mit dem Code kannst du wieder beitreten.'); } this.neu(); };
    pc.addEventListener('connectionstatechange', () => { if (pc.connectionState === 'failed' && k.readyState === 'open') k.close(); });
  }
  async erstelle() {
    this.trenne(); const lauf = this.lauf, marke = zufall();
    for (let i = 0; ; i++) { const c = neuerCode(); try { await this.halte(c, marke, lauf); break; } catch (e) { if (e.warum !== 'belegt' || i > 4) throw e; } }
  }
  // Raum beim Vermittler offen halten. Handys kappen die Leitung, sobald man zum Verschicken in den Chat wechselt: dann mit derselben Marke neu anmelden
  async halte(c, marke, lauf, wieder) {
    const w = await melde(ID(c), marke, (o, w) => this.gast(o, w, lauf), wieder); if (lauf !== this.lauf) return w.close();
    this.gastgeber = true; this.code = c; this.draht = w; this.wach = () => { if (this.draht === w) { this.draht = null; w.close(); nochmal(); } };
    const nochmal = () => { if (lauf === this.lauf) this.halte(c, marke, lauf, true).catch(() => setTimeout(nochmal, 3000)); };
    w.addEventListener('close', () => { if (this.draht === w) { this.draht = null; setTimeout(nochmal, 1000); } }); if (w.readyState > 1) this.wach(); this.neu();
  }
  async gast(o, w, lauf) {
    if (o.type !== 'OFFER' || typeof o.src !== 'string' || lauf !== this.lauf || !sdpDa(o.payload, 'offer') || this.offen.size > 7) return;
    const warum = o.payload.metadata?.f !== FASSUNG ? 'fassung' : this.kanaele.size >= MAX ? 'voll' : null, pc = new RTCPeerConnection({ iceServers: EIS }), id = 'g' + ++this.nr; this.offen.set(id, pc);
    const zu = () => { if (this.offen.get(id) === pc) { this.offen.delete(id); pc.close(); } }; setTimeout(zu, 30000);
    pc.ondatachannel = ({ channel: k }) => { if (!warum) return this.verkable(k, id, pc); const nein = () => { k.send(JSON.stringify({ f: FASSUNG, warum })); setTimeout(zu, 2000); }; k.readyState === 'open' ? nein() : k.onopen = nein; };
    try { await pc.setRemoteDescription(o.payload.sdp); await pc.setLocalDescription(await pc.createAnswer()); await this.gesammelt(pc); if (w.readyState === 1) w.send(brief('ANSWER', o.src, pc, String(o.payload.connectionId))); } catch { zu(); }
  }
  async tritt(c) {
    this.trenne(); const lauf = this.lauf, pc = new RTCPeerConnection({ iceServers: EIS }); let uhr; this.gastgeber = false; this.offen.set('h', pc);
    try {
      const k = pc.createDataChannel('s51'), da = new Promise((ok, nein) => k.addEventListener('message', e => { let o; try { o = JSON.parse(e.data); } catch { /* zählt nicht */ } o?.warum ? nein(fehler(o.warum)) : ok(); })); da.catch(() => { /* wird unten behandelt */ }); this.verkable(k, 'h', pc);
      await pc.setLocalDescription(await pc.createOffer()); await this.gesammelt(pc); let sdp;
      for (let i = 0; !sdp; i++) { // der andere kann gerade im Chat sein und sich neu anmelden. Jedes Mal frisch, denn eine Wiederholung verschluckt der Dienst
        if (i > 2) throw fehler('leer'); if (i) await new Promise(r => setTimeout(r, 2500)); if (lauf !== this.lauf) return;
        let ok; const antwort = new Promise(r => { ok = r; }), w = await melde('s51-gast-' + zufall(), zufall(), o => { if (o.type === 'EXPIRE') ok(); else if (o.type === 'ANSWER' && o.src === ID(c) && sdpDa(o.payload, 'answer')) ok(o.payload.sdp); });
        w.send(brief('OFFER', ID(c), pc, 'dc_' + zufall())); uhr = setTimeout(ok, 9000); sdp = await antwort; clearTimeout(uhr); w.close();
      }
      if (lauf !== this.lauf) return; await pc.setRemoteDescription(sdp); await Promise.race([da, new Promise((_, nein) => { uhr = setTimeout(() => nein(fehler('netz')), 20000); })]); if (lauf === this.lauf) { this.code = c; this.neu(); }
    } catch (e) { pc.close(); if (lauf !== this.lauf) return; this.trenne(); throw e; } finally { clearTimeout(uhr); }
  }
  trenne() {
    this.lauf++; this.code = null; this.raum?.leave?.(); this.raum = null; const w = this.draht; this.draht = this.wach = null; w?.close();
    const l = [...this.kanaele.values()]; this.kanaele.clear(); for (const k of l) k.close(); for (const pc of this.offen.values()) pc.close(); this.offen.clear(); for (const id of [...this.leute.keys()]) this.weg(id); this.neu();
  }
}
