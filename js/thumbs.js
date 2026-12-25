// Produktbilder: rendert die echten 3D-Teile des Spiels in kleine Bilder
import * as THREE from 'three';
import { PARTS, FRESH } from './catalog.js';
import { BUILD, Bike, esdTopf, makeWheel } from './bike.js';
import { Schwalbe } from './schwalbe.js';
import { Aerox, XBUILD, xrad } from './aerox.js';
import { Zip, ZBUILD } from './zip.js';
import { Vespa, VBUILD, vrad } from './vespa.js';
import { Sfera, SBUILD } from './sfera.js';
import { Beta, BBUILD, rad } from './beta.js';
import { group } from './geo.js';

const cache = {}, queue = new Set();
// Teile, die an mehrere Roller passen, werden am gewählten fotografiert
let roller; export const fuer = bike => { roller = bike; };
const key = id => (['zip', 'vespa', 'sfera', 'beta'].includes(roller) && PARTS[id].nur?.includes(' ') ? `${id}@${roller}` : id);
const minis = {}; let scene, cam, mini, holder;

// Kamera je Optik-Kategorie: [Ziel, Blickrichtung, Bildhöhe]
const OPT = {
  dekor: [[.65, .73, 0], [.2, .14, 1], .5], lenker: [[.84, .97, 0], [-1, .55, .3], .98], sitz: [[.1, .74, 0], [-.4, .5, 1], .68],
  blech: [[1.12, .42, 0], [.7, .3, 1], .75], spiegel: [[.88, 1.05, 0], [-1, .3, .5], .8], blinker: [[1.0, .79, 0], [1, .15, .6], .5],
  kennzeichen: [[-.3, .48, 0], [-1, .12, .4], .42], balg: [[1.02, .62, 0], [.7, .1, 1], .5], traeger: [[-.25, .74, 0], [-.7, .45, 1], .5],
  griffe: [[.72, .97, .36], [-.3, .5, 1], .3], hebel: [[.8, .96, .34], [.7, .8, .8], .34], bruecke: [[.93, .85, 0], [.8, .9, .55], .36], licht: [[1.05, .84, 0], [1, .1, .35], .22],
  streben: [[.66, .5, 0], [.35, .05, 1], .62], heck: [[-.32, .55, 0], [-1, .15, .45], .34], daempfer: [[.1, .46, .12], [-.25, .1, 1], .42], deckel: [[.7, .85, 0], [.4, .8, 1], .16], blx: [[1.0, .79, 0], [1, .15, .6], .5],
  buegel: [[.76, .45, 0], [.9, .2, .7], .65], maske: [[1.0, .87, 0], [1, .2, .7], .45], gitter: [[1.06, .84, 0], [1, .1, .55], .3],
};
// Schwalbe-Teile: am eigenen Modell fotografiert
const KR = {
  klenker: [[.84, .97, 0], [-1, .55, .3], .98], kvorn: [[1.06, .4, 0], [.4, .08, 1], .72], khinten: [[.05, .38, 0], [-.3, .05, 1], .6],
  kmotor: [[.62, .42, 0], [.3, .25, 1], .8], kschild: [[.93, .66, -.06], [1, .2, -.8], .66], ksitz: [[.18, .81, 0], [-.4, .5, 1], .78], kblinker: [[.7, 1.04, .33], [.8, .2, .8], .26], kheck: [[-.38, .48, 0], [-1, .15, .5], .36], ktraeger: [[-.27, .7, 0], [-.8, .5, 1], .5], anbau: [[.71, .33, .1], [.3, .5, 1], .5],
};

// Aerox-Teile, ebenfalls am eigenen Modell
const AX = {
  xdekor: [[.75, .68, 0], [.55, .2, 1], 1.35], xplaste: [[.68, .45, 0], [.35, .12, 1], 1], xlenker: [[.9, 1.1, 0], [1, .3, .7], .85], xverkl: [[.98, 1.09, 0], [1, .15, .6], .46], xvorbau: [[.9, 1.02, 0], [1, .15, .55], .36], xgriffe: [[.84, 1.085, .28], [-.4, .5, 1], .24], xspiegel: [[.9, 1.16, .1], [-1, .25, .45], .95], xglas: [[.95, 1.05, .1], [1, .1, .8], .34], xneon: [[.62, .3, 0], [.3, .12, 1], 1.7], xlicht: [[1.27, .69, 0], [1, .1, .4], .3],
  xblinker: [[.95, 1.05, .1], [1, .1, .8], .34], xheck: [[-.14, .86, 0], [-1, .1, .35], .34], xgabel: [[1.22, .36, 0], [.45, .08, 1], .62], xfender: [[1.27, .4, 0], [.7, .3, 1], .6], xbremse: [[1.25, .25, -.07], [-.25, .05, -1], .42], xdaempfer: [[.04, .47, -.12], [-.35, .12, -1], .36],
  xsitz: [[.42, .77, 0], [-.4, .5, 1], .74], xvd: [[.18, .345, -.17], [.1, .12, -1], .56], xtritt: [[.6, .46, .1], [.3, .8, 1], .62], xkz: [[-.21, .6, 0], [-1, .12, .4], .42],
};

// Zip-Teile, wo die Aerox-Ansicht nicht passt
const ZI = {
  xdekor: [[.1, .55, 0], [-.1, .2, 1], .85], xlenker: [[.84, 1.06, 0], [1, .3, .7], .85], xvorbau: [[.84, .98, 0], [1, .15, .55], .36], xgriffe: [[.74, 1.045, .28], [-.4, .5, 1], .24], xspiegel: [[.82, 1.13, .1], [-1, .25, .45], .95], xneon: [[.6, .26, 0], [.3, .12, 1], 1.6], xlicht: [[.95, 1.01, 0], [1, .1, .4], .34],
  xblinker: [[1.1, .65, .1], [1, .1, .8], .4], xfender: [[1.22, .4, 0], [.7, .3, 1], .56], xbremse: [[1.2, .21, -.07], [-.25, .05, -1], .36], xdaempfer: [[.02, .44, -.12], [-.35, .12, -1], .36], xhoch: [[-.03, .34, -.12], [-.5, .15, -1], .2],
  xsitz: [[.28, .78, 0], [-.4, .5, 1], .72], xvd: [[.18, .303, -.17], [.1, .12, -1], .56], xluft: [[.3, .28, .1], [.35, .1, 1], .3], xkick: [[.02, .3, -.2], [-.1, .15, -1], .4], xkz: [[-.2, .5, 0], [-1, .12, .4], .42], zpbg: [[-.05, .76, 0], [-.8, .55, 1], .56],
};

const VE = {
  xgriffe: [[.81, .966, .25], [-.4, .5, 1], .24], xfender: [[1.14, .4, 0], [.7, .3, 1], .62], xdaempfer: [[-.07, .36, .06], [-.4, .1, 1], .42], xsitz: [[.25, .73, 0], [-.5, .4, 1], .72], xluft: [[.06, .3, .15], [.35, .12, 1], .34],
  vkask: [[1.03, .7, 0], [1, .2, .6], .42], vhebel: [[.84, .966, .24], [.6, .6, .8], .28], vtacho: [[.85, 1.0, 0], [-.6, 1, .25], .2], vleist: [[.68, .3, .1], [.4, .6, 1], .5], vstand: [[.66, .12, 0], [.5, .15, 1], .46], vemb: [[.98, .79, .1], [1, .1, .5], .24],
  sa78780: [[1.08, .72, 0], [.9, .4, .8], .6], sa59610: [[.68, .31, 0], [-.1, .9, .7], .42], vskz: [[-.25, .37, 0], [-1, .12, .4], .36],
};

// Sfera, wo die Zip-Ansicht nicht passt
const SFE = {
  xdekor: [[.08, .58, 0], [-.1, .2, 1], .9], xlenker: [[.92, 1.06, 0], [1, .3, .7], .9], xvorbau: [[.92, .98, 0], [1, .15, .55], .36], xgriffe: [[.82, 1.045, .28], [-.4, .5, 1], .24], xspiegel: [[.92, 1.14, .1], [-1, .25, .45], 1.05],
  xblinker: [[1.24, .66, .1], [1, .12, .75], .44], xfender: [[1.3, .4, 0], [.7, .3, 1], .62], xsitz: [[.28, .79, 0], [-.4, .5, 1], .84],
};

const BET = {
  xdekor: [[.56, .78, 0], [.2, .14, 1], 1.1], xlenker: [[1.0, 1.17, 0], [-1, .55, .3], 1], xgriffe: [[.9, 1.18, .33], [-.3, .5, 1], .3], xspiegel: [[.98, 1.25, 0], [-1, .3, .5], 1.1], xlicht: [[1.13, 1.05, 0], [1, .1, .45], .42], xblinker: [[1.12, 1.05, 0], [1, .15, .4], .55], xkz: [[-.28, .83, 0], [-1, .12, .4], .36],
  bsitz: [[.5, .88, 0], [-.3, .5, 1], .9], bhebel: [[1.0, 1.18, .3], [.7, .8, .8], .36], bhand: [[1.0, 1.17, .3], [1, .3, .7], .42], bspeich: [[1.428, .338, 0], [.4, .1, 1], .8], brast: [[.55, .345, .15], [.4, .7, 1], .2], bdeckel: [[.68, .424, .1], [.25, .1, 1], .28], bschlauch: [[.86, .6, -.07], [.1, .1, -1], .42], bkschutz: [[.24, .385, -.09], [-.1, .15, -1], .62],
};

function draw(R, env, k) {
  const [id, an] = k.split('@');
  if (!scene) {
    scene = new THREE.Scene(); scene.background = new THREE.Color(0xdfe3e5); scene.environment = env; scene.environmentIntensity = .9;
    const l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(1, 2, 1.6); scene.add(l, new THREE.HemisphereLight(0xffffff, 0x999999, .8));
    cam = new THREE.PerspectiveCamera(24, 1, .01, 20); holder = group(); scene.add(holder);
  }
  const p = PARTS[id]; let target, dir, size, obj;
  if (p.motor || ['esd', 'xesd', 'felgen', 'reifen', 'xfelgen', 'xring', 'xreifen'].includes(p.slot)) {
    const be = p.nur === 'beta' || an === 'beta', ve = p.nur === 'vespa' || an === 'vespa', x = p.nur?.includes('aerox'), sf = p.nur === 'sfera' || an === 'sfera', z = sf || p.nur === 'zip' || an === 'zip', B = be ? BBUILD : ve ? VBUILD : sf ? SBUILD : z ? ZBUILD : x ? XBUILD : BUILD, zw = l => ({ ...l, zoll: 10 });
    obj = p.slot.endsWith('esd') ? p.look ? esdTopf([.13, 0, 0], [-.13, 0, 0], p.look) : B.auspuff(PARTS[be ? 'sa298818' : x ? 'sa35594' : 'apz28s']) : p.motor ? B[p.slot](p) : be ? rad(p.look, true) : ve ? vrad(p.slot === 'xfelgen' ? p.look : PARTS.vsw0.look, p.slot === 'xreifen' ? p.look : PARTS.vst0.look) : z ? xrad(zw(p.slot === 'xfelgen' ? { ...p.look, ...(sf && { n: 5, stern: 1 }) } : { ...PARTS[sf ? 'sfw0' : 'zpw0'].look, ring: p.slot === 'xring' ? p.look : null }), p.slot === 'xreifen' ? p.look : PARTS.zpt0.look) : x ? xrad(p.slot === 'xfelgen' ? p.look : { ...PARTS.xw0.look, ring: p.slot === 'xring' ? p.look : null }, p.slot === 'xreifen' ? p.look : PARTS.xt0.look) : makeWheel(p.slot === 'felgen' ? p.look : PARTS.w0.look, p.slot === 'reifen' ? p.look : PARTS.t0.look);
    holder.add(obj);
    const b = new THREE.Box3().setFromObject(obj), s = b.getSize(new THREE.Vector3());
    target = b.getCenter(new THREE.Vector3()); size = Math.max(s.x, s.y, s.z) * (p.slot === 'auspuff' || p.slot.endsWith('esd') ? (p.nur ? 1.2 : 1.05) : 1.5);
    dir = { auspuff: [.35, .25, 1], esd: [-.75, .4, 1], xesd: [-.75, .4, 1], kupplung: [.6, .35, -1], vario: [.6, .35, -1], getriebe: [.6, .25, -1], zuendung: [.6, .35, 1], felgen: [.8, .15, 1], xfelgen: [.35, .12, 1], xring: [.35, .12, 1] }[p.slot] || [.75, .55, 1];
    if (p.slot.endsWith('reifen')) { target.set(.0, .16, 0); size = .42; if (z || ve) target.y = .12; dir = [.5, .8, .75]; }
  } else {
    const kr = p.nur === 'schwalbe' || p.slot[0] === 'k' && p.slot in KR, be = p.nur === 'beta' || an === 'beta', ve = p.nur === 'vespa' || an === 'vespa', sf = p.nur === 'sfera' || an === 'sfera', zi = sf || p.nur?.startsWith('zip') || an === 'zip', ax = p.nur?.includes('aerox'), ro = be || ve || zi || ax, art = be ? 'be' : ve ? 've' : sf ? 'sf' : zi ? 'zi' : ax ? 'ax' : kr; mini = minis[art];
    if (!mini) { mini = minis[art] = new (be ? Beta : ve ? Vespa : sf ? Sfera : zi ? Zip : ax ? Aerox : kr ? Schwalbe : Bike)(); mini.text = 'DEIN TEXT'; for (const [s, t] of Object.entries(be ? FRESH.beta.build : ve ? { zylinder: 'vsz0', kopf: 'vsh0', auspuff: 'vsa0', vergaser: 'vsv10', filter: 'vsf0' } : zi ? { zylinder: 'zpz0', kopf: 'zph0', auspuff: 'zpa0', vergaser: 'zpv12', filter: 'zpf0' } : ax ? { zylinder: 'xz0', kopf: 'xh0', auspuff: 'xa0', vergaser: 'xv12', filter: 'xf0' } : { zylinder: 'z50s', kopf: 'h0', auspuff: 'a0', vergaser: 'v16' })) mini.setPart(s, t); }
    const o = { lack: 'l0', rahmen: 'r0', dekor: 'd1', felgen: 'w0', reifen: 't0', lenker: 'b0', sitz: 'q0', blech: 'g0', ksitz: 'kq0', klenker: 'kl0' };
    if (be) mini.style({ lack: 'bel0' }, ['xkz', 'xspx', id].filter(x => x !== 'xspx' || p.slot !== 'xspiegel')); else if (ve) { mini.style({ lack: 'vsl1' }, ['vskz', id]); mini.lid.visible = p.slot !== 'xdaempfer'; } else if (ro) mini.style({ lack: sf ? 'sfl0' : zi ? 'zpl0' : 'xl0' }, id === 'xkz' ? [id] : ['xkz', ...(zi && !sf && id !== 'zpbg' ? ['zpbg'] : []), id, ...(p.slot === 'xvorbau' ? ['sa26586'] : [])]); else if (!(p.slot in o)) mini.style(o, [id]); else mini.style({ ...o, [p.slot]: id }, kr ? ['kt0'] : []);
    holder.add(mini.root); obj = mini.root;
    [target, dir, size] = be ? BET[id] || BET[p.slot] : ve ? VE[id] || VE[p.slot] : sf && SFE[p.slot] ? SFE[p.slot] : zi ? ZI[id] || ZI[p.slot] : ax ? AX[id] || AX[p.slot] : kr ? KR[p.slot] : OPT[id] || OPT[p.slot]; target = new THREE.Vector3(...target);
  }
  cam.position.set(...dir).normalize().multiplyScalar(size / 2 / Math.tan(cam.fov * Math.PI / 360)).add(target); cam.lookAt(target);
  const n = 256, pr = R.getPixelRatio(), c = document.createElement('canvas'); c.width = c.height = n;
  R.setScissorTest(true); R.setViewport(0, 0, n / pr, n / pr); R.setScissor(0, 0, n / pr, n / pr);
  R.render(scene, cam);
  c.getContext('2d').drawImage(R.domElement, 0, R.domElement.height - n, n, n, 0, 0, n, n);
  R.setScissorTest(false); R.setViewport(0, 0, R.domElement.width / pr, R.domElement.height / pr);
  if (obj !== mini?.root) obj.traverse(m => m.geometry?.dispose());
  holder.clear();
  return c.toDataURL('image/webp', .85);
}

export const img = id => `<img class="pic" alt="" data-th="${key(id)}" ${cache[key(id)] ? `src="${cache[key(id)]}"` : 'src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="'}>`;
export function request(root) { for (const i of root.querySelectorAll('[data-th]')) if (!cache[i.dataset.th]) queue.add(i.dataset.th); }
// Höchstens ein Bild pro Frame, damit nichts ruckelt
export function work(R, env) {
  const id = queue.values().next().value; if (!id) return;
  queue.delete(id); cache[id] = draw(R, env, id);
  for (const i of document.querySelectorAll(`[data-th="${id}"]`)) i.src = cache[id];
}
