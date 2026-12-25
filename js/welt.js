// Gemeinsames Handwerkszeug für Strecke und Dörfer
import * as THREE from 'three';
export const std = (color, map = null, extra) => new THREE.MeshStandardMaterial({ color, map, roughness: 1, metalness: 0, ...extra });
// Blätter, Halme und Bänder: beide Seiten gleich hell, die Normale wird nicht umgedreht
export const blatt = m => { m.side = THREE.DoubleSide; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'); }; return m; };
let s0 = 7; export const rnd = () => ((s0 = (s0 * 1664525 + 1013904223) >>> 0) / 4294967296); // fester Zufall: die Strecke sieht immer gleich aus
