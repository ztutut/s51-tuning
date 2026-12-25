// Ein Freund auf der Straße: eigenes Fahrzeug mit seinen Teilen, Fahrer und Namensschild. Zwischen den Nachrichten wird weitergerechnet
import * as THREE from 'three';
import { group, canvasTex } from './geo.js';
import { Fahrer } from './fahrer.js';
import { belag } from './wege.js';

const HELM = [0x1f6fd0, 0xe85a0c, 0x1f9a3a, 0xf0b800, 0x8a3fc4], WEIT = 260;
export class Mitfahrer {
  constructor(nr) { this.nick = group(); this.neigung = group(this.nick); this.lage = group(this.neigung); this.lage.visible = false; this.fahrer = new Fahrer(); this.farbe = HELM[nr % HELM.length]; this.fahrer.kopf.traverse(o => { if (o.material?.color?.getHex() === 0xf2f2ee) o.material.color.set(this.farbe); }); }
  // Fahrzeug anziehen; bau(id) liefert ein neues Fahrzeug
  zieh(kleid, bau) {
    if (this.art !== kleid.bike) { if (this.bike) this.nick.remove(this.bike.root); this.bike = bau(kleid.bike); this.bike.legs.visible = false; this.nick.add(this.bike.root); this.art = kleid.bike; }
    const b = this.bike; b.text = kleid.text; b.apply(kleid); b.root.position.set(0, -b.R, 0); this.nick.position.y = b.R; this.fahrer.setz(b, kleid.bike);
  }
  nenne(name) {
    if (name === this.name) return; this.name = name; if (this.schild) { this.schild.material.map.dispose(); this.lage.remove(this.schild); }
    const t = canvasTex(512, 96, (c, w, h) => { c.font = '700 60px "Barlow Condensed",sans-serif'; const b = Math.min(w, c.measureText(name).width + 50); c.fillStyle = 'rgba(13,20,24,.72)'; c.beginPath(); c.roundRect((w - b) / 2, 6, b, h - 12, 24); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, w / 2, h / 2 + 4); });
    this.schild = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, fog: false })); this.schild.position.y = 2.15; this.lage.add(this.schild);
  }
  // p = letzter bekannter Zustand des Freundes, auge = Kamera
  tick(p, dt, jetzt, auge) {
    const f = p.stand, alt = (jetzt - p.seit) / 1000, L = this.lage; if (!f || !this.bike || alt > 5) { L.visible = false; return; }
    const s = f.v * Math.min(alt, .6), x = f.x + Math.cos(f.w) * s, z = f.z + Math.sin(f.w) * s, o = new THREE.Vector3(x, belag(x, z).y, z), y = -f.w, k = !L.visible || L.position.distanceTo(o) > 12 ? 1 : 1 - Math.exp(-dt * 9);
    L.position.lerp(o, k); L.rotation.y += Math.atan2(Math.sin(y - L.rotation.y), Math.cos(y - L.rotation.y)) * k; L.visible = auge.distanceTo(L.position) < WEIT; if (!L.visible) return;
    const um = Math.min(1, Math.max(0, (f.sturz - .3) / .5)); this.neigung.rotation.x += (f.lean + um * 1.32 - this.neigung.rotation.x) * k; this.nick.rotation.z += (f.th * (1 - um * .95) - this.nick.rotation.z) * k;
    const b = this.bike; b.spin(f.v * dt / b.R); b.slots.vr.rotation.z -= f.v * dt / b.R; this.fahrer.haltung(f.rueck, this.nick.rotation.z, f.v);
    const d = auge.distanceTo(L.position), g = Math.min(4, Math.max(1.3, d * .075)); this.schild.scale.set(g, g * 96 / 512, 1); this.schild.position.y = 2 + g * .12;
  }
  weg() { this.lage.removeFromParent(); this.schild?.material.map.dispose(); }
}
