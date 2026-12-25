// Preise und Produktnamen: Shop-Recherche Dezember 2026. `est: true` = Preis bzw. Artikel nicht belegt, für das Spiel geschätzt.
// Physikwerte (nm, rpm, cap, ...) sind Spielwerte, geeicht an den Herstellerangaben in `info`.

import * as X from './teile-aerox.js';
import * as Z from './teile-zip.js';
import * as W from './teile-vespa.js';
import * as SF from './teile-sfera.js';
import * as BE from './teile-beta.js';
export const SLOTS = [
  { id: 'zylinder', name: 'Zylinder' },
  { id: 'kolben', name: 'Kolben', simson: 1 },
  { id: 'kopf', name: 'Zylinderkopf' },
  { id: 'vergaser', name: 'Vergaser' },
  { id: 'auspuff', name: 'Auspuff' },
  { id: 'filter', name: 'Luftfilter' },
  { id: 'stutzen', name: 'Ansaugstutzen' },
  { id: 'zuendung', name: 'Zündung' },
  { id: 'vario', nur: 'aerox zip sfera', name: 'Variomatik' },
  { id: 'kupplung', name: 'Kupplung' },
  { id: 'getriebe', nur: 'aerox zip vespa sfera beta', name: 'Übersetzung' },
];

// Zylinder: nm = Spitzendrehmoment bei passendem Umfeld, rpm = Nenndrehzahl, sport 0..1 = spitze Auslegung
const zylinder = [
  { id: 'z50s', brand: 'Simson', name: 'Serienzylinder 50 ccm', price: 0, ccm: 50, nm: 5.2, rpm: 5500, sport: 0, look: { w: .118, col: 0x8d9092 }, info: 'Der originale M541-Zylinder. 3,7 PS, unkaputtbar.' },
  { id: 'lt50rs', brand: 'LangTuning', name: 'LT50RS Zylinderkit', price: 350, ccm: 50, nm: 7.0, rpm: 9400, sport: .75, look: { w: .124, col: 0xb9bcbe }, info: 'Renn-Fuffziger. Lebt nur von der Drehzahl.' },
  { id: 'zt60n', brand: 'ZT Tuning', name: 'ZT60N Stage 1', price: 249.95, ccm: 60, nm: 9.3, rpm: 8100, sport: .3, look: { w: .124, col: 0xb4b7ba }, info: 'Gutmütiger Alu-Sechziger für jeden Tag.' },
  { id: 'pz60', brand: 'PZ Tuning', name: 'Allday 60', price: 239, est: true, ccm: 60, nm: 9.0, rpm: 7600, sport: .18, look: { w: .122, col: 0x9fa3a6 }, info: 'Auf Alltag ausgelegt: breites Band, läuft auch mit kleinem Vergaser.' },
  { id: 'rs604', brand: 'RZT', name: 'RS604 SP', price: 256.99, ccm: 60, nm: 9.8, rpm: 8700, sport: .45, look: { w: .126, col: 0xaeb1b3 }, info: '4-Kanal mit Barikit-Kolben. Rund 12 PS bei etwa 9000 U/min.' },
  { id: 'lt60d', brand: 'LangTuning', name: 'LT60 Super D', price: 299.95, ccm: 60, nm: 9.6, rpm: 7900, sport: .25, look: { w: .126, col: 0xbfc2c4 }, info: 'Drehmoment-Sechziger. Hersteller: 10,7 PS und 9,2 Nm mit LT-Reso.' },
  { id: 'lt60evo', brand: 'LangTuning', name: 'LT60 EVO', price: 399.95, ccm: 60, nm: 9.9, rpm: 9600, sport: .7, look: { w: .128, col: 0xc6c9cb }, info: 'Der scharfe Sechziger. Will Drehzahl und einen großen Vergaser.' },
  { id: 'jw65', brand: 'JW Sport', name: 'G65 ’18', price: 329, ccm: 65, nm: 11.2, rpm: 8800, sport: .45, look: { w: .128, col: 0xa7abae }, info: 'Der große Sechziger von JW, Baustand 2018.' },
  { id: 'zt70n', brand: 'ZT Tuning', name: 'ZT70N Stage 1', price: 249.95, ccm: 70, nm: 11.4, rpm: 8400, sport: .4, look: { w: .128, col: 0xb4b7ba }, info: 'Laut Händler 11 bis 14 PS, je nach Anbauteilen.' },
  { id: 'rs704', brand: 'RZT', name: 'RS704 SP', price: 264.99, ccm: 70, nm: 11.8, rpm: 8600, sport: .45, look: { w: .128, col: 0xaeb1b3 }, info: 'Gut 12 PS mit SP-Auspuff und 20er Vergaser, bis 14 PS möglich.' },
  { id: 'lt70st', brand: 'LangTuning', name: 'LT70 ST', price: 319.95, ccm: 70, nm: 12.4, rpm: 7800, sport: .22, look: { w: .13, col: 0xbfc2c4 }, info: 'Tourenabstimmung mit 1-Ring-Kolben. Zieht von unten.' },
  { id: 'lt85s', brand: 'LangTuning', name: 'LT85 Sport', price: 274.95, ccm: 85, nm: 14.2, rpm: 7900, sport: .35, look: { w: .134, col: 0xbfc2c4 }, info: 'Hubraum statt Drehzahl, fairer Preis.' },
  { id: 'jw85', brand: 'JW Sport', name: 'Stock 85', price: 439, ccm: 85, nm: 15.4, rpm: 8300, sport: .4, look: { w: .134, col: 0xa7abae }, info: 'Stand 2024. Standfeste Basis mit viel Druck in der Mitte.' },
  { id: 'lt85evo', brand: 'LangTuning', name: 'LT85 EVO', price: 475.95, ccm: 85, nm: 16.6, rpm: 9200, sport: .65, look: { w: .136, col: 0xc6c9cb }, info: 'Sportzylinder für Leute mit guter Kupplung.' },
  { id: 'jw85rs', brand: 'JW Sport', name: '85 RS', price: 589, ccm: 85, nm: 19.0, rpm: 10200, sport: .85, look: { w: .14, col: 0xd0d3d5 }, info: 'Rennzylinder. Der Hersteller empfiehlt PWK 28 mit Hauptdüse um 145.' },
  { id: 'jw85rm', brand: 'JW Sport', name: '85RM-VL17', price: 649, ccm: 85, nm: 20.6, rpm: 10400, sport: .75, look: { w: .142, col: 0xd0d3d5, reed: 1 }, info: '85er Rennzylinder mit Membraneinlass und drehbarem Ansaugstutzen.' },
  { id: 'zt90n1', brand: 'ZT Tuning', name: 'ZT90N Stage 1', price: 249.95, ccm: 90, nm: 14.3, rpm: 7600, sport: .28, look: { w: .134, col: 0xb4b7ba }, info: 'Viel Hubraum fürs Geld, zahme Steuerzeiten.' },
  { id: 'rs904', brand: 'RZT', name: 'RS904 SP', price: 294.99, ccm: 90, nm: 16.5, rpm: 8100, sport: .42, look: { w: .136, col: 0xaeb1b3 }, info: 'Doppelauslass. Über 15 PS mit SP-Auspuff und 21er Vergaser.' },
  { id: 'zt90n3', brand: 'ZT Tuning', name: 'ZT90N Stage 3', price: 299.98, ccm: 90, nm: 17.4, rpm: 8700, sport: .6, look: { w: .138, col: 0xc3c6c8 }, info: '17 PS mit ZT-Reso 2019, 19,5 PS mit ZT-Reso Spezial und 24er Vergaser.' },
  { id: 'lt90evo', brand: 'LangTuning', name: 'LT90N EVO', price: 399.95, ccm: 90, nm: 15.5, rpm: 8300, sport: .5, look: { w: .138, col: 0xc6c9cb }, info: '15,5 PS mit LT-Reso, 17,2 PS mit LTM85 und VM24.' },
  { id: 'lt90m', brand: 'LangTuning', name: 'LT90N Membran', price: 493.95, ccm: 90, nm: 19.4, rpm: 8900, sport: .5, look: { w: .14, col: 0xc6c9cb, reed: 1 }, info: 'Membraneinlass: mehr Druck von unten und oben.' },
  { id: 'jw100', brand: 'JW Sport', name: '100 Pro-GSO 50', price: 339, ccm: 100, nm: 19.2, rpm: 8300, sport: .4, look: { w: .144, col: 0xa7abae }, info: 'Hundert Kubik mit Kolbensteuerung.' },
  { id: 'mtx130', brand: 'Athena', name: 'MTX 130', price: 209.9, ccm: 130, nm: 22, rpm: 8300, sport: .35, look: { w: .15, col: 0xc9ccce, reed: 1, mtx: 1 }, info: 'Honda-MTX-Zylinder: Vollalu, Nikasil, 57 mm Bohrung. Als Rohzylinder laut Tuner bis 23 PS und 18 Nm am Hinterrad.' },
  { id: 'mtx130r', brand: 'Athena', name: 'MTX 130 bearbeitet', price: 549, est: true, ccm: 130, nm: 27.5, rpm: 9600, sport: .6, look: { w: .15, col: 0xdadcde, reed: 1, mtx: 1 }, info: 'Kanäle und Membran bearbeitet. Komplette Kits werden mit 35 PS angegeben.' },
];

const ALL = [50, 60, 65, 70, 85, 90, 100, 130];
// Kolben: gain = Leistungsfaktor, rev = Drehzahlfaktor, cool = Klemmreserve
const kolben = [
  { id: 'k0', brand: 'Serie', name: 'Kolben aus dem Kit', price: 0, fit: ALL, gain: 1, rev: 1, cool: 0, look: { rings: 2 }, info: 'Der Kolben, der zum Zylinder gehört.' },
  { id: 'klt1', brand: 'LangTuning', name: '1-Ring-Kolben', price: 45, est: true, fit: ALL, gain: 1.015, rev: 1.025, cool: -.03, look: { rings: 1 }, info: 'Weniger Reibung, dreht freier.' },
  { id: 'klta', brand: 'LangTuning', name: 'LTP-A 2-Ring-Kolben', price: 89, est: true, fit: [60, 65, 70, 85, 90, 100], gain: 1.02, rev: 1, cool: .12, look: { rings: 2 }, info: 'Hohe Klemmreserve. Gut für magere Abstimmung.' },
  { id: 'kbar', brand: 'RZT', name: 'Barikit 1-Ring-Kolben', price: 59, est: true, fit: [60, 70, 90], gain: 1.025, rev: 1.03, cool: .02, look: { rings: 1 }, info: 'Leichter Rennkolben, wie er in den RS-SP-Kits steckt.' },
];

// Kopf: comp = Drehmomentfaktor, cool = Kühlung, tmg = Verschiebung des besten Zündzeitpunkts (mm)
const kopf = [
  { id: 'h0', brand: 'Serie', name: 'Serienkopf', price: 0, fit: ALL, comp: 1, cool: 0, tmg: 0, look: { type: 'serie' }, info: 'Gusskopf mit Längsrippen und mittiger Kerze.' },
  { id: 'halm', brand: 'Almot', name: 'Zylinderkopf 60 ccm', price: 31.9, fit: [60], comp: 1.02, cool: .02, tmg: -.1, look: { type: 'serie' }, info: '41er Bohrung, Serienoptik mit etwas mehr Verdichtung.' },
  { id: 'hjwf', brand: 'JW Sport', name: 'Fächerkopf', price: 65, est: true, fit: [50, 60, 65, 70, 85, 90, 100], comp: 1.025, cool: .1, tmg: -.1, look: { type: 'fan' }, info: 'Die klassische Fächeroptik. Kühlt sehr gut.' },
  { id: 'hrd60', brand: 'Schmitt', name: 'RD Style 60 ccm', price: 79.95, fit: [60], comp: 1.045, cool: .09, tmg: -.2, look: { type: 'rd' }, info: 'Großer Kopf mit Zentralkerze im Yamaha-RD-Stil.' },
  { id: 'hrd70', brand: 'Schmitt', name: 'RD Style 70–110 ccm', price: 79.95, fit: [70, 85, 90, 100], comp: 1.045, cool: .09, tmg: -.2, look: { type: 'rd' }, info: 'Großer Kopf mit Zentralkerze im Yamaha-RD-Stil.' },
  { id: 'hzt90', brand: 'ZT Tuning', name: 'Zylinderkopf ZT90N mit Halterung', price: 74.95, fit: [90], comp: 1.05, cool: .06, tmg: -.2, look: { type: 'serie' }, info: 'Angepasster Brennraum für den ZT90N.' },
  { id: 'hlt90', brand: 'LangTuning', name: 'LT Zylinderkopf 85/90', price: 69, fit: [85, 90], comp: 1.055, cool: .05, tmg: -.25, look: { type: 'cnc' }, info: 'Aus dem Vollen gedreht, hohe Verdichtung, saubere Quetschkante.' },
  { id: 'hath', brand: 'Athena', name: 'MTX Zylinderkopf 130', price: 49.98, fit: [130], comp: 1.02, cool: .06, tmg: -.1, look: { type: 'mtx' }, info: 'Der luftgekühlte Kopf zum MTX-Zylinder.' },
  { id: 'hpk', brand: 'PK Tuning', name: 'Zylinderkopf MTX 130', price: 79.95, fit: [130], comp: 1.045, cool: .08, tmg: -.2, look: { type: 'mtx', dark: 1 }, info: 'Mit passender Brennraumgeometrie für 130 ccm.' },
];

const vergaser = [
  { id: 'v16', brand: 'BVF', name: '16N1-11', price: 0, d: 16, k: 1, look: { type: 'bvf', col: 0xa3a6a8 }, info: 'Der Originalvergaser mit 16 mm.' },
  { id: 'vzt16', brand: 'ZT Tuning', name: 'ZT16N1-11 Gen2', price: 44.95, d: 16, k: 1.05, look: { type: 'bvf', col: 0xbfc3c6 }, info: 'Serienoptik, geschlossenes Umluftsystem.' },
  { id: 'vpz16', brand: 'PZ Tuning', name: 'PZVM16', price: 87, d: 16, k: 1.12, look: { type: 'vm', col: 0xc4c7ca }, info: 'Mikuni-Technik in BVF-Optik.' },
  { id: 'vzt19', brand: 'ZT Tuning', name: '19N1-11 Gen2', price: 49.95, est: true, d: 19, k: 1, look: { type: 'bvf', col: 0xbfc3c6 }, info: 'Die sinnvolle Stufe für milde Sechziger.' },
  { id: 'vzt20', brand: 'ZT Tuning', name: 'Rennvergaser VM20', price: 69, est: true, d: 20, k: 1.04, look: { type: 'vm', col: 0x3b3d40 }, info: 'Rundschieber, spricht sauber an.' },
  { id: 'vzt21', brand: 'ZT Tuning', name: '21N1-11 Gen2', price: 54.95, est: true, d: 21, k: 1, look: { type: 'bvf', col: 0xbfc3c6 }, info: 'Bewährt auf 60 bis 90 ccm.' },
  { id: 'vpz22', brand: 'PZ Tuning', name: 'PZ-VM22', price: 87, d: 22, k: 1.04, look: { type: 'vm', col: 0xc4c7ca }, info: 'Voreingestellt. Braucht mindestens 20 mm Einlass.' },
  { id: 'vvm24', brand: 'Mikuni', name: 'VM24', price: 119, est: true, d: 24, k: 1.03, look: { type: 'vm', col: 0x9a9da0 }, info: 'Standard auf starken Neunzigern.' },
  { id: 'vpwk28', brand: 'Keihin', name: 'PWK 28', price: 149, est: true, d: 28, k: 1, look: { type: 'pwk', col: 0x25272a }, info: 'Flachschieber für Rennzylinder. Für Kleine viel zu groß.' },
  { id: 'vpwk35', brand: 'Keihin', name: 'PWK 35', price: 169, est: true, d: 35, k: .95, look: { type: 'pwk', col: 0x8f9396 }, info: 'Für 130er mit Membran. Tuner empfehlen dort 32 bis 35 mm.' },
];

// Auspuff: cap = Durchlass in PS, gain = Resonanzaufladung, shift = Einfluss auf Resonanzdrehzahl, band = Breite
const auspuff = [
  { id: 'a0', brand: 'Simson', name: 'Serienauspuff 28 mm', price: 0, cap: 7.4, gain: 0, shift: .95, band: .5, look: { type: 'serie', mat: 'chrome' }, info: 'Leise, zuverlässig, zugeschnürt.' },
  { id: 'aed', brand: 'AKF', name: 'Edelstahl Standard', price: 130, cap: 7.6, gain: 0, shift: .95, band: .5, look: { type: 'serie', mat: 'steel' }, info: 'Serienform, die nie rostet.' },
  { id: 'aen', nur: 's51', brand: 'AKF', name: 'Enduro hoch, Chrom', price: 81.26, cap: 7.6, gain: 0, shift: .95, band: .5, look: { type: 'enduro', high: 1 }, info: 'Hochgelegt wie an der S51 E. Optik, keine Mehrleistung.' },
  { id: 'aeng', nur: 's51', brand: 'KultMopeds', name: 'Enduro hoch mit Gitter', price: 84.99, cap: 7.6, gain: 0, shift: .95, band: .5, look: { type: 'enduro', high: 1, guard: 1 }, info: 'Mit Krümmer und schwarzem Lochblech gegen heiße Waden.' },
  { id: 'aaoa1', brand: 'ZT Tuning', name: 'AOA 1/2', price: 92.28, cap: 10.5, gain: .1, shift: .96, band: .34, look: { type: 'aoa', mat: 'chrome' }, info: 'Außen Serie, innen Reso. Krümmer 28 mm.' },
  { id: 'aaoa3', brand: 'ZT Tuning', name: 'AOA3 Gen2', price: 119.95, cap: 14, gain: .14, shift: .98, band: .3, look: { type: 'aoa', mat: 'chrome', fat: 1 }, info: 'Originaloptik mit richtig Dampf.' },
  { id: 'apz28', brand: 'PZ Tuning', name: 'Resonanz 28 mm Chrom', price: 70.6, cap: 12.5, gain: .13, shift: 1, band: .25, look: { type: 'reso', mat: 'chrome', belly: .044, end: 'chrome' }, info: 'Günstiger Einstieg. Nur für die Rennstrecke.' },
  { id: 'apz28s', brand: 'PZ Tuning', name: 'Resonanz 28 mm Chrom/Schwarz', price: 118.7, cap: 13, gain: .15, shift: 1, band: .25, look: { type: 'reso', mat: 'chrome', belly: .046 }, info: 'Chrom mit schwarzem Endschalldämpfer.' },
  { id: 'avd', brand: 'KultMopeds', name: 'Vario D 28 mm', price: 129.99, cap: 13.5, gain: .16, shift: .99, band: .26, look: { type: 'reso', mat: 'chrome', belly: .048, end: 'chrome' }, info: 'Verchromter Sportauspuff für 50 bis 70 ccm.' },
  { id: 'avde', nur: 's51', brand: 'KultMopeds', name: 'Vario D 28 mm Enduro', price: 129.99, cap: 13.5, gain: .16, shift: .99, band: .26, look: { type: 'reso', mat: 'chrome', belly: .044, end: 'chrome', high: 1 }, info: 'Der Vario D in hochgelegter Ausführung.' },
  { id: 'azt19', brand: 'ZT Tuning', name: 'ZT-Reso 2019', price: 123.06, cap: 19, gain: .2, shift: 1, band: .23, look: { type: 'reso', mat: 'raw', belly: .052 }, info: 'Gegenkonus verstellbar, 70 bis 110 ccm. Der Preistipp.' },
  { id: 'azthy', brand: 'ZT Tuning', name: 'ZT-Reso Hybrid', price: 149.95, cap: 15, gain: .22, shift: .96, band: .27, look: { type: 'reso', mat: 'black', belly: .047 }, info: 'Für 50 bis 70 ccm, breites Band.' },
  { id: 'arzt', brand: 'RZT', name: 'Rennauspuff SP 32 mm', price: 139.99, cap: 17.5, gain: .19, shift: 1.01, band: .24, look: { type: 'reso', mat: 'black', belly: .05 }, info: 'Gehört zu den RS-SP-Zylindern.' },
  { id: 'akf32', nur: 's51', brand: 'AKF', name: 'Tuning 32 mm Enduro-Set', price: 168, est: true, cap: 18, gain: .2, shift: 1, band: .25, look: { type: 'reso', mat: 'black', belly: .047, high: 1 }, info: 'Hochgelegter Reso mit Krümmer, stark ab 70 ccm.' },
  { id: 'akf32k', nur: 'schwalbe', brand: 'AKF', name: 'Tuning 32 mm, Originaloptik', price: 177.57, cap: 16, gain: .17, shift: .98, band: .28, look: { type: 'aoa', mat: 'chrome', fat: 1 }, info: 'Sieht aus wie Serie, hat aber innen einen Reso.' },
  { id: 'akfk', brand: 'AKF', name: 'Resonanz 60–85 mit Kalotte', price: 189.95, cap: 20, gain: .22, shift: 1, band: .27, look: { type: 'reso', mat: 'raw', belly: .054 }, info: 'Laut Hersteller nutzbar von 5.000 bis 10.500 U/min.' },
  { id: 'aztsp', brand: 'ZT Tuning', name: 'ZT-Reso Spezial Gen2', price: 219.95, cap: 27, gain: .27, shift: 1.02, band: .2, look: { type: 'reso', mat: 'steel', belly: .058 }, info: 'Mit Kalotte, 60 bis 110 ccm. Holt aus dem Stage 3 19,5 PS.' },
  { id: 'altr', brand: 'LangTuning', name: 'LT-Reso S60–S90', price: 219.95, cap: 18.5, gain: .21, shift: .97, band: .27, look: { type: 'reso', mat: 'raw', belly: .05 }, info: 'Edelstahlkrümmer. 10,7 PS und 9,2 Nm am Sechziger.' },
  { id: 'ajmp', brand: 'JMP', name: 'Classic 60–85 Edelstahl schwarz', price: 299, cap: 21.5, gain: .24, shift: 1.01, band: .23, look: { type: 'reso', mat: 'black', belly: .056, end: 'steel' }, info: 'Rennauspuff aus Edelstahl, schwarz, mit Endschalldämpfer.' },
  { id: 'altm', brand: 'LangTuning', name: 'LTM85 Edelstahl', price: 299.95, cap: 21.5, gain: .24, shift: 1.03, band: .21, look: { type: 'reso', mat: 'steel', belly: .06 }, info: 'Für starke Motoren wie LT60 EVO oder LT90N EVO.' },
  { id: 'apz', brand: 'PZ Tuning', name: 'Edelstahl Drehmoment 60/70', price: 379, cap: 20, gain: .27, shift: .93, band: .29, look: { type: 'reso', mat: 'steel', belly: .055 }, info: 'Schiebt die Leistung nach unten, enorm fahrbar.' },
  { id: 'ajwg', brand: 'JW Sport', name: 'G85 Sport Premium', price: 349, cap: 26, gain: .28, shift: .98, band: .25, look: { type: 'reso', mat: 'steel', belly: .059 }, info: 'Edelstahl, breites Band für 85er.' },
  { id: 'ajws', brand: 'JW Sport', name: 'ST85 Premium', price: 359, cap: 34, gain: .31, shift: 1.05, band: .18, look: { type: 'reso', mat: 'steel', belly: .064 }, info: 'Maximale Spitze. Unter Reso passiert wenig.' },
  { id: 'adpr', brand: 'DPR Performance', name: 'Racing MTX 130', price: 289, cap: 41, gain: .27, shift: .98, band: .24, look: { type: 'reso', mat: 'raw', belly: .069 }, info: 'Resonanzauspuff speziell für den 130er.' },
  { id: 'aplt', brand: 'Platek Racing', name: 'Edelstahl MTX 100–130', price: 355, cap: 46, gain: .3, shift: 1.02, band: .22, look: { type: 'reso', mat: 'steel', belly: .072 }, info: 'Edelstahl. Spitzenleistung laut Hersteller um 10.000 U/min.' },
];

const filter = [
  { id: 'f0', brand: 'Simson', name: 'Luftfilterkasten Serie', price: 0, flow: .94, jet: 1, look: { type: 'box' }, info: 'Leise und trocken im Herzkasten.' },
  { id: 'fjwv', brand: 'JW Sport', name: 'Luftfilterpatrone Vlies', price: 7.5, flow: .975, jet: 1.02, look: { type: 'box', tint: 1 }, info: 'Passt in den Serienkasten und atmet freier.' },
  { id: 'fjws', brand: 'JW Sport', name: 'Sportluftfilter S50/S51', price: 19, flow: 1.03, jet: 1.06, look: { type: 'cone', col: 0xb3251c }, info: 'Offener Filter. Lauter, braucht mehr Düse.' },
  { id: 'ftwin', brand: 'Twin Air', name: 'Schaumfilter 49 mm', price: 28, flow: 1.06, jet: 1.08, look: { type: 'foam', col: 0x2a62c9 }, info: 'Zweilagiger Schaum aus dem Cross-Sport.' },
];

const stutzen = [
  { id: 's0', brand: 'Simson', name: 'Ansaugstutzen Serie 16 mm', price: 0, d: 16.5, look: { r: .013 }, info: 'Mit Isolierflansch. Ab 19 mm Vergaser ein Flaschenhals.' },
  { id: 's19', brand: 'RZT', name: 'Ansaugstutzen 20 mm', price: 24, est: true, d: 20, look: { r: .015 }, info: 'Passend für 19er und 20er Vergaser.' },
  { id: 's22', brand: 'ZT Tuning', name: 'Ansaugstutzen 22 mm', price: 27, est: true, d: 22.5, look: { r: .017 }, info: 'Für 21er und 22er Vergaser.' },
  { id: 's24', brand: 'LangTuning', name: 'Ansaugstutzen 24 mm', price: 34, est: true, d: 25, look: { r: .019 }, info: 'Strömungsgünstig, für VM24.' },
  { id: 's28', brand: 'JW Sport', name: 'Aluminium-Ansaugstutzen 28 mm', price: 49, est: true, d: 29, look: { r: .022, col: 0xd5d8da }, info: 'Aus eigener Herstellung bei JW Sport.' },
  { id: 's35', brand: 'JW Sport', name: 'Membranstutzen 35 mm', price: 59, est: true, d: 36, look: { r: .025, col: 0x1a1b1c }, info: 'Für Membranzylinder und 35er Vergaser.' },
];

// Zündung: max = Drehzahl, ab der Zündaussetzer kommen, gain = Funkenqualität
const zuendung = [
  { id: 'i0', brand: 'Simson', name: 'Unterbrecherzündung', price: 0, max: 7600, gain: 1, tol: 0, look: { col: 0x8b7a4a }, info: 'Kontakte flattern bei hoher Drehzahl.' },
  { id: 'ivape', brand: 'VAPE', name: 'Zündanlage 12 V', price: 189, est: true, max: 11500, gain: 1.02, tol: .05, look: { col: 0x2f3338 }, info: 'Kontaktlos, heller Scheinwerfer, wartungsfrei.' },
  { id: 'id21', brand: 'RZT', name: 'Delta 21', price: 269, max: 12500, gain: 1.03, tol: .12, look: { col: 0xb3251c }, info: 'Verstellt den Zündzeitpunkt mit der Drehzahl.' },
  { id: 'id25', brand: 'RZT', name: 'Delta 25', price: 309, max: 14000, gain: 1.04, tol: .18, look: { col: 0x1f5fd0 }, info: 'Die Topversion mit leichtem Rotor.' },
];

const kupplung = [
  { id: 'c0', brand: 'Simson', name: 'Serienkupplung, 4 Lamellen', price: 0, cap: 9.6, look: { n: 4, col: 0x6b5a3c }, info: 'Hält bis knapp 10 Nm.' },
  { id: 'czt', brand: 'ZT Tuning', name: 'Verstärkte Kupplung', price: 69, est: true, cap: 14.2, look: { n: 5, col: 0x7a4a2c }, info: 'Härtere Tellerfeder, bis etwa 14 Nm.' },
  { id: 'clt', brand: 'LangTuning', name: '5-Lamellen-Kupplung', price: 109, est: true, cap: 18, look: { n: 5, col: 0x3a5c3a }, info: 'Für kräftige 85er und 90er.' },
  { id: 'cpz', brand: 'PZ Tuning', name: 'FR5 Racing', price: 155.54, cap: 32, look: { n: 6, col: 0xb3251c }, info: 'Rennkupplung. Da rutscht nichts mehr.' },
];

// ---------- Optik ----------
export const OPTIK = [
  { id: 'lack', name: 'Lack' },
  { id: 'rahmen', nur: 's51', name: 'Rahmen' },
  { id: 'dekor', nur: 's51', name: 'Dekor' },
  { id: 'esd', simson: 1, name: 'Endschalldämpfer', ex: true },
  { id: 'felgen', simson: 1, name: 'Felgen', tint: true },
  { id: 'reifen', simson: 1, name: 'Reifen' },
  { id: 'lenker', nur: 's51', name: 'Lenker', tint: true },
  // ex: genau ein Teil je Kategorie, gespeichert in anbau; ohne Eintrag gilt Serie (bzw. ohne)
  { id: 'griffe', simson: 1, name: 'Griffe', ex: true },
  { id: 'hebel', simson: 1, name: 'Hebel', ex: true },
  { id: 'spiegel', simson: 1, name: 'Spiegel', ex: true },
  { id: 'bruecke', nur: 's51', name: 'Gabelbrücke', ex: true },
  { id: 'licht', nur: 's51', name: 'Scheinwerfer', ex: true },
  { id: 'blinker', nur: 's51', name: 'Blinker', ex: true },
  { id: 'heck', nur: 's51', name: 'Rücklicht', ex: true },
  { id: 'streben', nur: 's51', name: 'Endurostreben', ex: true },
  { id: 'daempfer', nur: 's51', name: 'Stoßdämpfer', ex: true },
  { id: 'deckel', nur: 's51', name: 'Tankdeckel', ex: true },
  { id: 'sitz', nur: 's51', name: 'Sitzbank', tint: true },
  { id: 'blech', nur: 's51', name: 'Schutzbleche' },
  { id: 'kmotor', nur: 'schwalbe', name: 'Motorabdeckung', ex: true },
  { id: 'kschild', nur: 'schwalbe', name: 'Knieblech', ex: true },
  { id: 'klenker', nur: 'schwalbe', name: 'Lenker', tint: true },
  { id: 'kvorn', nur: 'schwalbe', name: 'Tieferlegung vorn', ex: true },
  { id: 'khinten', nur: 'schwalbe', name: 'Tieferlegung hinten', ex: true },
  { id: 'ksitz', nur: 'schwalbe', name: 'Sitzbank', tint: true },
  { id: 'kblinker', nur: 'schwalbe', name: 'Blinker', ex: true },
  { id: 'kheck', nur: 'schwalbe', name: 'Rücklicht', ex: true },
  { id: 'ktraeger', nur: 'schwalbe', name: 'Gepäckträger', ex: true },
  ...X.kategorien.map(k => ({ ...k, nur: ['aerox', Z.mit.includes(k.id) && 'zip', W.mit.includes(k.id) && 'vespa', SF.mit.includes(k.id) && 'sfera', BE.mit.includes(k.id) && 'beta'].filter(Boolean).join(' ') })),
  ...Z.kategorien.map(k => ({ ...k, nur: W.mit.includes(k.id) ? 'zip vespa sfera' : 'zip sfera' })),
  ...W.kategorien.map(k => ({ ...k, nur: 'vespa' })),
  ...BE.kategorien.map(k => ({ ...k, nur: 'beta' })),
  { id: 'anbau', name: 'Anbauteile', multi: true },
];
const L = (id, name, col, price, metal = 0) => ({ id, name, col, price, metal, swatch: 1 });
const optik = {
  lack: [
    L('l0', 'Flammrot', 0xdd3a0b, 0), L('l1', 'Olympiablau', 0x0d4fae, 45), L('l2', 'Billardgrün', 0x0c5a36, 45),
    L('l3', 'Saharabraun', 0xa5713a, 45), L('l4', 'Biberbraun', 0x4b2c1c, 45), L('l5', 'Rapsgelb', 0xe5a80a, 45),
    L('l6', 'Tundragrau', 0x7e817b, 45), L('l7', 'Alabasterweiß', 0xe6e2d6, 45), L('l8', 'Tiefschwarz', 0x0b0b0c, 45),
    L('l9', 'Silber metallic', 0xa9adb2, 75, 1), L('l10', 'Petrol metallic', 0x0a5b66, 75, 1), L('l11', 'Kupfer metallic', 0xa3481c, 75, 1),
  ],
  rahmen: [L('r0', 'Schwarz', 0x101112, 0), L('r1', 'Silbergrau', 0x9a9da0, 40), L('r2', 'Weiß', 0xdcdcd8, 40), L('r3', 'Rot', 0xa3150e, 40)],
  dekor: [
    { id: 'd0', name: 'Ohne', price: 0, look: 'none' }, { id: 'd1', name: 'S51 Schriftzug', price: 0, look: 'serie' },
    { id: 'd2', name: 'Doppelstreifen', price: 18, look: 'stripes' }, { id: 'd3', name: 'Startnummer 51', price: 15, look: 'number' },
    { id: 'd4', name: 'Zielflagge', price: 22, look: 'checker' }, { id: 'd5', name: 'Retro-Bänder', price: 24, look: 'retro' },
    { id: 'd6', name: 'Eigener Schriftzug', price: 12, look: 'text' },
  ],
  felgen: [
    { id: 'w0', name: 'Speichenrad Serie', price: 0, look: { rim: 0xc3c6c8, spoke: 0xd0d3d5, hub: 0x9da0a2 } },
    { id: 'w1', brand: 'AKF', name: 'Alufelge schwarz, Edelstahl-Speichen', price: 171.56, look: { rim: 0x101112, spoke: 0xd0d3d5, hub: 0x1a1b1c } },
    { id: 'w5', brand: 'AKF', name: 'Alufelge schwarz, Nabe rot', price: 199.72, look: { rim: 0x101112, spoke: 0x17181a, hub: 0xb0120c } },
    { id: 'w6', brand: 'AKF', name: 'Alufelge komplett schwarz', price: 199, est: true, look: { rim: 0x101112, spoke: 0x17181a, hub: 0x141516 } },
    { id: 'w7', brand: 'AKF', name: 'Alufelge poliert, Speichen schwarz', price: 189, est: true, look: { rim: 0xe4e7e9, spoke: 0x17181a, hub: 0x9da0a2 } },
    // breit: Maulweite in Zoll; Preise für zwei Räder
    { id: 'w8', brand: 'KultMopeds', name: 'Breit 1,85 x 16 (Paar)', price: 97.98, look: { breit: 1.85, rim: 0xc4140e, spoke: 0xd0d3d5, hub: 0x9da0a2 } },
    { id: 'w9', brand: 'KultMopeds', name: 'Breit 2,15 x 16 (Paar)', price: 99.98, look: { breit: 2.15, rim: 0x1450c8, spoke: 0xd0d3d5, hub: 0x9da0a2 } },
    { id: 'w10', brand: 'KultMopeds', name: 'Extrabreit 2,50 x 16 (Paar)', price: 179.98, look: { breit: 2.5, rim: 0x101112, spoke: 0xd0d3d5, hub: 0x1a1b1c } },
    { id: 'w2', name: 'Alufelge gold eloxiert', price: 159, est: true, look: { rim: 0xc08a22, spoke: 0x222325, hub: 0x1a1b1c } },
    { id: 'w3', name: 'Alu-Gussrad, 5 Stern', price: 249, est: true, look: { cast: 1, rim: 0xc9ccce, hub: 0x9da0a2 } },
    { id: 'w4', name: 'Gussrad anthrazit', price: 259, est: true, look: { cast: 1, rim: 0x2b2d30, hub: 0x2b2d30 } },
  ],
  reifen: [
    { id: 't0', brand: 'Heidenau', name: 'K35', price: 0, look: { tread: 'road', w: .036 }, info: 'Klassisches Straßenprofil' },
    { id: 't1', brand: 'Heidenau', name: 'K55', price: 84, est: true, look: { tread: 'sport', w: .039 }, info: 'Sportprofil, weichere Mischung' },
    { id: 't2', brand: 'Vee Rubber', name: 'VRM 094', price: 58, est: true, look: { tread: 'wide', w: .042 }, info: 'Breiter Straßenreifen' },
    { id: 't3', brand: 'Heidenau', name: 'K42 Enduro', price: 79, est: true, look: { tread: 'knob', w: .038 }, info: 'Grobe Stollen' },
    { id: 't4', brand: 'Heidenau', name: 'K35 Weißwand', price: 92, est: true, look: { tread: 'road', w: .036, white: 1 }, info: 'Für die Eisdiele' },
  ],
  lenker: [
    { id: 'b0', name: 'Serienlenker hoch', price: 0, look: 'serie' }, { id: 'b1', name: 'Flachlenker', price: 29, est: true, look: 'flach' },
    { id: 'b2', name: 'Enduro mit Querstrebe', price: 45, est: true, look: 'enduro' }, { id: 'b3', name: 'M-Lenker', price: 39, est: true, look: 'm' },
    { id: 'b4', brand: 'ZT', name: 'Crosslenker schwarz/titan', price: 62.95, look: 'cross', bar: { col: 0x1a1b1d, brace: 0x7d8087 } },
    { id: 'b5', brand: 'ProTaper', name: 'Crosslenker mit Polster', price: 74.95, look: 'cross', bar: { col: 0x1a1b1d, brace: 0x1a1b1d, pad: 'PRO TAPER' } },
    { id: 'b6', brand: 'Tommaselli', name: 'Lenker breit, schwarz', price: 64.99, look: 'breit', bar: { col: 0x1a1b1d } },
    { id: 'b7', brand: 'PZ', name: 'CNC Alu-Lenker', price: 69, look: 'sport', bar: { col: 0x1a1b1d, brace: 0x1a1b1d } },
    { id: 'b8', name: 'Stummellenker', price: 59, est: true, look: 'stummel', bar: { col: 0x1a1b1d } },
  ],
  sitz: [
    { id: 'q0', name: 'Sitzbank Serie', price: 0, look: { col: 0x141517 } }, { id: 'q1', name: 'Glatt, braun', price: 69, est: true, look: { col: 0x6a3c1f } },
    { id: 'q2', name: 'Höckersitzbank', price: 119, est: true, look: { col: 0x17181a, hump: 1 } }, { id: 'q3', name: 'Kurze Sitzbank', price: 79, est: true, look: { col: 0x17181a, rib: 1, short: 1 } },
    { id: 'q4', name: 'Sportbezug rot', price: 75, est: true, look: { col: 0x8e1812, rib: 1 } },
    { id: 'q5', brand: 'AKF', name: 'Strukturiert, schwarz/rot', price: 98.64, look: { col: 0x17181a, rib: 1, side: 0xb0120c } },
    { id: 'q6', brand: 'KultMopeds', name: 'Comfort gesteppt', price: 72.44, look: { col: 0x17181a, form: 'comfort', step: 'quer', stitch: 0x3a3c40, logo: 1 } },
    { id: 'q7', brand: 'KultMopeds', name: 'Enduro schwarz/gelb', price: 94.99, look: { col: 0x17181a, form: 'comfort', step: 'quer', stitch: 0x3a3c40, side: 0xf0b800, logo: 1 } },
    { id: 'q8', brand: 'KultMopeds', name: 'Honigwabe, Naht orange', price: 109.99, look: { col: 0x17181a, step: 'wabe', stitch: 0xf06a10 } },
    { id: 'q9', brand: 'KultMopeds', name: 'Premium flach, Karo mit Keder', price: 149.9, look: { col: 0x17181a, form: 'flach', step: 'karo', stitch: 0x2a6cf0, keder: 1 } },
    { id: 'q10', brand: 'PZ', name: 'Flach mit Querstreifen', price: 119, look: { col: 0x17181a, form: 'flach', step: 'quer', stitch: 0x3a3c40 } },
    { id: 'q11', brand: 'AKF', name: 'Diamond, schwarz/rot', price: 119, look: { col: 0x17181a, form: 'spitz', step: 'karo', stitch: 0xc4140e, side: 0xb0120c } },
    { id: 'q12', brand: 'Schmitt', name: 'Raute, schwarz/grau', price: 142.24, look: { col: 0x17181a, step: 'karo', stitch: 0x9a9da2, side: 0x7b7f85 } },
    { id: 'q13', brand: 'KultMopeds', name: 'Strukturiert, weiß', price: 49.99, look: { col: 0xe9e9e4, rib: 1 } },
    { id: 'q14', brand: 'KultMopeds', name: 'Strukturiert, beige', price: 41.95, look: { col: 0xd8cba6, rib: 1 } },
  ],
  blech: [
    { id: 'g0', name: 'Serie, silber', price: 0, look: { mat: 'silver' } }, { id: 'g1', name: 'In Wagenfarbe', price: 49, look: { mat: 'paint' } },
    { id: 'g2', name: 'Chrom', price: 99, est: true, look: { mat: 'chrome' } }, { id: 'g3', name: 'Enduro, hochgesetzt', price: 55, est: true, look: { mat: 'black', high: 1 } },
    { id: 'g4', name: 'Gekürzt, schwarz', price: 45, est: true, look: { mat: 'black', short: 1 } },
  ],
  anbau: [
    { id: 'kennzeichen', name: 'Kennzeichen', price: 0 },
    { id: 'balg', nur: 's51', name: 'Faltenbälge', price: 14.9, est: true }, { id: 'traeger', nur: 's51', name: 'Haltebügel mit Träger', price: 0 },
    { id: 'buegel', nur: 's51', name: 'Sturzbügel', price: 55, est: true }, { id: 'maske', nur: 's51', name: 'Lampenmaske', price: 64, est: true },
    { id: 'gitter', nur: 's51', name: 'Lampengitter', price: 19, est: true },
    { id: 'kleisten', nur: 'schwalbe', brand: 'AKF', name: 'Scheuerleisten Chrom', price: 26.66 },
  ],
  griffe: [
    { id: 'gr0', name: 'Gummigriffe Serie', price: 0 },
    { id: 'gr1', brand: 'KultMopeds', name: 'Alugriffe schwarz', price: 19.99, look: 0x1a1b1d }, { id: 'gr2', brand: 'KultMopeds', name: 'Alugriffe chrom', price: 15.99, look: 0xf2f4f5 },
  ],
  hebel: [
    { id: 'hb0', name: 'Hebel Serie', price: 0 },
{ id: 'hb1', brand: 'ZT', name: 'CNC-Handhebel', price: 79.94, look: { col: 0xc4140e } },
    { id: 'hb7', brand: 'PZ', name: 'CNC Flex-Hebel', price: 79.95, look: { col: 0x1450c8, flex: 1 } },
    { id: 'hb8', brand: 'Schmitt', name: 'CNC-Hebel Handanker', price: 69.99, look: { col: 0xc4140e, short: 1 } },
    { id: 'hb9', brand: 'AKF', name: 'Hebel Alu massiv', price: 29.55, look: { col: 0xb9bcbf, solid: 1 } },
    { id: 'hb10', brand: 'AKF', name: 'CNC-Hebel schwarz/gold', price: 19.95, look: { col: 0x1a1b1d, screw: 0xd19a1e } },
  ],
  spiegel: [
    { id: 'spx', name: 'Ohne', price: 0 }, { id: 'spiegel', name: 'Spiegel Serie', price: 0 },
    { id: 'sp1', nur: 's51', brand: 'KultMopeds', name: 'CNC Lenkerenden-Spiegel', price: 44.99 },
  ],
  bruecke: [
    { id: 'br0', name: 'Gabelbrücke Serie', price: 0 },
    { id: 'br1', brand: 'PZ', name: 'CNC Lenkerklemme', price: 49.99, look: { clamp: 0x1450c8 } },
    { id: 'br3', brand: 'SH', name: 'CNC Gabelbrücke Gen2 Blau', price: 299.95, look: { clamp: 0x1450c8, yoke: 0x1450c8 } },
    { id: 'br4', brand: 'KultMopeds', name: 'CNC Gabelbrücke Gen2 Rot', price: 299.99, look: { clamp: 0xc4140e, yoke: 0xc4140e } },
  ],
  licht: [
    { id: 'li0', name: 'Scheinwerfer Serie', price: 0 },
    { id: 'li1', brand: 'SH', name: 'H4 Klarglas', price: 64.9, look: 'klar' },
    { id: 'li2', brand: 'PZ', name: 'LED-Einsatz Black', price: 79.99, look: 'led', dark: 1 }, { id: 'li3', brand: 'PZ', name: 'LED-Einsatz mit Standlicht', price: 89.95, look: 'led' },
  ],
  blinker: [
    { id: 'blx', name: 'Ohne', price: 0 }, { id: 'blinker', name: 'Blinker Serie', price: 0 },
    { id: 'bl1', brand: 'AKF', name: 'Rund mit Weißglas', price: 39, est: true, look: 'klar' },
    { id: 'bl2', brand: 'KultMopeds', name: 'LED Mini verchromt', price: 69.95, look: 'mini' }, { id: 'bl3', brand: 'KultMopeds', name: 'LED Mini schwarz', price: 29.98, look: 'mini', dark: 1 },
  ],
  heck: [
    { id: 'he0', name: 'Rücklicht Serie', price: 0 },
    { id: 'he1', brand: 'AKF', name: 'LED Rücklicht rund', price: 39, est: true, look: 'rund' }, { id: 'he2', brand: 'Highsider', name: 'LED Rücklicht schwarz', price: 34.96, look: 'schmal' },
    { id: 'he3', brand: 'SIMADE', name: 'Heckträger mit LED Rücklicht', price: 82.45, look: 'traeger' },
  ],
  streben: [
    { id: 'st0', name: 'Ohne', price: 0 },
    { id: 'st1', brand: 'KultMopeds', name: 'Endurostreben einfach', price: 15.99, look: { r: .0085 } },
    { id: 'st2', brand: 'PZ', name: 'Endurostreben Set', price: 33.15, look: { r: .011 } },
    { id: 'st3', brand: 'PZ', name: 'Streben mit Lenkanschlag', price: 57.95, look: { r: .011, stop: 1 } },
  ],
  // Teile nur für die Schwalbe
  kmotor: [{ id: 'km0', name: 'Abdeckung montiert', price: 0 }, { id: 'km1', name: 'Abgenommen', price: 0, look: 'ab', fix: 1 }],
  kschild: [{ id: 'ks0', name: 'Mit Schriftzug', price: 0 }, { id: 'ks1', name: 'Glatt, ohne Schriftzug', price: 0, look: 'glatt' }],
  klenker: [
    { id: 'kl0', name: 'Serie mit Lenkerschale', price: 0, look: 'kr' },
    { id: 'kl1', brand: 'AKF', name: 'Klemmlenker schwarz', price: 49, est: true, look: 'flach', bar: { col: 0x1a1b1d } },
    { id: 'kl2', brand: 'PZ', name: 'Lenker 22 mm, Chrom', price: 24, look: 'serie', bar: {} },
    { id: 'kl3', name: 'Hochlenker mit Querstrebe', price: 45, est: true, look: 'enduro', bar: {} },
    { id: 'kl4', brand: 'ZT', name: 'Crosslenker schwarz/titan', price: 62.95, look: 'cross', bar: { col: 0x1a1b1d, brace: 0x7d8087 } },
    { id: 'kl5', brand: 'ProTaper', name: 'Crosslenker mit Polster', price: 74.95, look: 'cross', bar: { col: 0x1a1b1d, brace: 0x1a1b1d, pad: 'PRO TAPER' } },
    { id: 'kl6', name: 'M-Lenker', price: 39, est: true, look: 'm', bar: {} },
  ],
  // look.mm = wie weit der Aufbau über dem Rad absinkt
  kvorn: [
    { id: 'kv0', name: 'Federbeine Serie', price: 0 },
    { id: 'kv1', brand: 'KultMopeds', name: '320 mm, 2 cm tiefer', price: 34.99, look: { mm: 20 } }, { id: 'kv2', brand: 'KultMopeds', name: '280 mm, 4 cm tiefer', price: 39.99, look: { mm: 40 } },
    { id: 'kv3', brand: 'KultMopeds', name: '260 mm, 5 cm tiefer', price: 34.99, look: { mm: 50 } }, { id: 'kv4', brand: 'KultMopeds', name: '240 mm, 7 cm tiefer', price: 34.99, look: { mm: 70 } },
  ],
  khinten: [
    { id: 'kf0', name: 'Federbeine Serie, 340 mm', price: 0 },
    { id: 'kf1', brand: 'KultMopeds', name: '320 mm, 2 cm tiefer', price: 34.99, look: { mm: 20 } }, { id: 'kf2', brand: 'KultMopeds', name: '310 mm, 3 cm tiefer', price: 59.99, look: { mm: 30 } },
  ],
  ksitz: [
    { id: 'kq0', name: 'Sitzbank Serie', price: 0, look: { col: 0x141517 } },
    { id: 'kq1', brand: 'AKF', name: 'Tuning „Original Optik“', price: 169, look: { col: 0x141517, rib: 1 } },
    { id: 'kq2', brand: 'AKF', name: 'Tuning „Retro Optik“, Raute', price: 169, look: { col: 0x2a1c14, top: 0x6b4022, step: 'karo', stitch: 0x15110e, short: 1 } },
    { id: 'kq3', brand: 'PZ', name: 'Kurz, flach abfallend', price: 89, look: { col: 0x141517, short: 1 } },
    { id: 'kq4', brand: 'PZ', name: 'Comfort-Line', price: 225.97, look: { col: 0x141517, step: 'quer', stitch: 0x3a3c40, fat: 1 } },
    { id: 'kq5', brand: 'KultMopeds', name: 'Bezug strukturiert, weiß', price: 14.99, look: { col: 0xe9e9e4, rib: 1 } },
    { id: 'kq6', brand: 'KultMopeds', name: 'Bezug strukturiert, beige', price: 9.99, look: { col: 0xd8cba6, rib: 1 } },
  ],
  kblinker: [
    { id: 'kb0', name: 'Ochsenaugen Serie', price: 0 }, { id: 'kbx', name: 'Ohne', price: 0 },
    { id: 'kb1', brand: 'KultMopeds', name: 'LED-Ochsenaugen, Klarglas', price: 27.79, look: 'klar' },
  ],
  kheck: [{ id: 'kh0', name: 'Rücklicht Serie', price: 0 }, { id: 'kh1', brand: 'AKF', name: 'LED Rücklicht rund', price: 28.16, look: 'rund' }],
  ktraeger: [
    { id: 'kt1', name: 'Schwarz/Chrom', price: 0 }, { id: 'kt0', name: 'Ohne', price: 0 },
    { id: 'kt2', brand: 'KultMopeds', name: 'Beige', price: 20.95, look: { col: 0xd8cba6 } }, { id: 'kt3', brand: 'KultMopeds', name: 'Grau mit Haltband', price: 21.99, look: { col: 0x8a8d90 } },
    { id: 'kt4', brand: 'KultMopeds', name: 'Satz XL mit Aufbockgriff', price: 39.99, look: { xl: 1 } },
  ],
  // Nur an Resonanzauspuffen: die Serienform hat keinen abnehmbaren Endschalldämpfer
  esd: [
    { id: 'esd0', name: 'Wie am Auspuff', price: 0 },
    { id: 'esd9', brand: 'Om-Tuning', name: '2-Punkt Rainbow', price: 23.49, look: { huelse: 'regenbogen', form: 'trompete' } },
    { id: 'esd6', brand: 'SH Tuning', name: 'Basic Siebrohr Violett', price: 24.99, est: true, look: { huelse: 0x6a2bb0, form: 'basic', l: .27 } },
    { id: 'esd8', brand: 'Om-Tuning', name: '2-Punkt Carbon-Look', price: 27.69, look: { huelse: 'carbon', form: 'trompete' } },
    { id: 'esd1', brand: 'ZT Tuning', name: 'Alu poliert', price: 29.95, look: { huelse: 0xd5d8da, form: 'mx' } },
    { id: 'esd2', brand: 'ZT Tuning', name: 'Schwarz, MX schräg', price: 29.95, look: { huelse: 0x1a1b1d, form: 'mx' } },
    { id: 'esd7', brand: 'Jack Motors', name: 'Edelstahl lang', price: 29.95, look: { huelse: 'steel', form: 'basic', l: .28 } },
    { id: 'esd11', brand: 'DPR', name: 'Alu schwarz', price: 39, look: { huelse: 0x1a1b1d, form: 'trompete' } },
    { id: 'esd4', brand: 'ZT Tuning', name: 'Anlassfarben, MX schräg', price: 39.95, look: { huelse: 'neo', form: 'mx' } },
    { id: 'esd5', brand: 'SH Tuning', name: 'Titanfarbe, MX schräg', price: 39.95, est: true, look: { huelse: 0x77787c, form: 'mx' } },
    { id: 'esd14', brand: 'ZT Tuning', name: 'Alu gerade', price: 54.95, look: { huelse: 'alu', form: 'trompete', logo: 'zt' } },
    { id: 'esd10', brand: 'PK Tuning', name: 'Racing silber', price: 54.89, look: { huelse: 'alu', form: 'trompete' } },
    { id: 'esd3', brand: 'ZT Tuning', name: 'Racing Echt-Carbon', price: 69.95, look: { huelse: 'carbon', form: 'trompete' } },
    { id: 'esd12', brand: 'VOCA', name: 'CNC', price: 89.95, look: { huelse: 0x1a1b1d, kappe: 0xc4140e, form: 'cnc', logo: 'voca', gravur: 'VOCA' } },
    { id: 'esd13', brand: 'Radical Racing', name: 'Sport Carbon', price: 139.9, look: { huelse: 'carbon', kappe: 0x1a1b1d, form: 'krm' } },
  ],
  daempfer: [
    { id: 'fe0', name: 'Federbeine Serie', price: 0 },
    { id: 'fe1', brand: 'KultMopeds', name: 'Federbeine chrom/schwarz', price: 34.99, look: 'chrom' }, { id: 'fe2', brand: 'KultMopeds', name: 'Mit langer Chromhülse', price: 64.99, look: 'huelse' },
    { id: 'fe3', brand: 'KultMopeds', name: 'Premium Gasdruck', price: 110.95, look: 'gas' },
  ],
  deckel: [
    { id: 'td0', name: 'Tankdeckel Serie', price: 0 },
    { id: 'td1', brand: 'KultMopeds', name: 'CNC Racing Titan', price: 24.99, look: 0x6d7076 },
    { id: 'td2', brand: 'AKF', name: 'CNC Sport Optik', price: 29.95, look: 0xd19a1e },
    { id: 'td5', brand: 'PZ', name: 'CNC Predator schwarz', price: 44.99, look: 0x1a1b1d },
  ],
};

export const PARTS = {};
const motor = { zylinder, kolben, kopf, vergaser, auspuff, filter, stutzen, zuendung, kupplung };
// Simson-Teile passen nur an Simson; Aerox, Zip, Sfera und Vespa haben eigene Listen und teilen sich die universellen Teile
const teil = (slot, p, extra) => (PARTS[p.id] = { ...p, slot, motor: slot in motor || slot in X.motor, ...extra });
for (const [slot, list] of [...Object.entries(motor), ...Object.entries(optik)]) for (const p of list) teil(slot, p, { simson: 1 });
for (const [slot, list] of [...Object.entries(X.motor), ...Object.entries(X.optik)]) for (const p of list) teil(slot, p, { nur: slot === 'xesd' ? 'aerox zip vespa sfera beta' : (Z.gemeinsam.has(p.id) || (slot === 'xneon' && p.price) ? 'aerox zip sfera' : 'aerox') + (BE.gemeinsam.has(p.id) ? ' beta' : '') });
for (const [slot, list] of [...Object.entries(Z.motor), ...Object.entries(Z.optik)]) for (const p of list) teil(slot, p, { nur: SF.nicht.has(p.id) ? 'zip' : 'zip sfera' });
for (const [slot, list] of Object.entries(SF.teile)) for (const p of list) teil(slot, p, { nur: 'sfera' });
for (const [slot, list] of [...Object.entries(W.motor), ...Object.entries(W.optik)]) for (const p of list) teil(slot, p, { nur: 'vespa' });
for (const [slot, list] of [...Object.entries(BE.motor), ...Object.entries(BE.optik)]) for (const p of list) teil(slot, p, { nur: 'beta' });
// Frühere Einzelfarben sind jetzt ein Teil mit wählbarer Farbe: [neues Teil, Farbe]
export const MERGED = { hb2: ['hb1', 0x1450c8], hb3: ['hb1', 0xd19a1e], hb4: ['hb1', 0xe85a0c], hb5: ['hb1', 0x1f9a3a], hb6: ['hb1', 0x6a2bb0], br2: ['br1', 0xc4140e], td3: ['td2', 0x1f9a3a], td4: ['td2', 0x6a2bb0] };
export const migrate = o => {
  const farbe = { ...o.farbe }, map = (l, paint) => [...new Set((l || []).map(id => { const m = MERGED[id]; if (m && paint) farbe[m[0]] = m[1]; return m ? m[0] : id; }))].filter(id => PARTS[id]);
  return { ...o, ...(o.anbau && { anbau: map(o.anbau, 1) }), ...(o.owned && { owned: map(o.owned) }), farbe };
};
export const FARBEN = [['Schwarz', 0x1a1b1d], ['Silber', 0xb9bcbf], ['Weiß', 0xe9e9e4], ['Rot', 0xc4140e], ['Orange', 0xe85a0c], ['Gelb', 0xf0b800], ['Gold', 0xd19a1e], ['Grün', 0x1f9a3a], ['Blau', 0x1450c8], ['Violett', 0x6a2bb0]];
export const tintable = p => { const c = OPTIK.find(c => c.id === p.slot); return !!(c?.ex || c?.multi || c?.tint) && !p.fix && !['xdekor', 'xring', 'xreifen', 'xlicht', 'xblinker', 'xglas', 'xheck', 'xneon', 'xhoch', 'xluft'].includes(p.slot) && !['esd0', 'xes0', 'xkz', 'xgr0', 'xva0', 'zpgr0', 'zpva0', 'kennzeichen', 'blx', 'spx', 'st0', 'kbx', 'kt0', 'kleisten'].includes(p.id); };
export const bySlot = s => Object.values(PARTS).filter(p => p.slot === s);
// Serienteil einer Rollerkategorie: das eigene, sonst das der Zip bzw. das gemeinsame
export const serie = (slot, art) => { const l = Object.values(PARTS).filter(p => p.slot === slot && p.nur?.includes(art)); return l.find(p => !p.price && p.nur === art) || l.find(p => !p.price && p.nur.startsWith(art === 'sfera' ? 'zip' : art)) || l[0]; };
// Kolben und Köpfe passen nur zu bestimmten Hubräumen
export const fits = (p, build) => !p.fit || p.fit.includes(PARTS[build.zylinder].ccm);

export const START = {
  money: 600,
  build: { zylinder: 'z50s', kolben: 'k0', kopf: 'h0', vergaser: 'v16', auspuff: 'a0', filter: 'f0', stutzen: 's0', zuendung: 'i0', kupplung: 'c0' },
  optik: { lack: 'l0', rahmen: 'r0', dekor: 'd1', felgen: 'w0', reifen: 't0', lenker: 'b0', sitz: 'q0', blech: 'g0' },
  anbau: ['spiegel', 'blinker', 'kennzeichen', 'traeger'],
  tune: { jet: 70, timing: 1.8, ritzel: 15 },
  bike: 's51', garage: {}, farbe: {}, text: 'SIMSON', best: 0, goals: [], runs: [], owned: [], damaged: false, wheelie: 0, hand: true,
};

// Fahrzeuge in der Garage: jedes hat seine eigenen Teile und Werte, Geld und Ziele gelten gemeinsam.
export const BIKES = [{ id: 's51', name: 'Simson S51' }, { id: 'schwalbe', name: 'Schwalbe KR51/2' }, { id: 'aerox', name: 'Yamaha Aerox' }, { id: 'zip', name: 'Piaggio Zip' }, { id: 'sfera', name: 'Piaggio Sfera 50' }, { id: 'vespa', name: 'Vespa 50 Special' }, { id: 'beta', name: 'Beta RR 50' }];
export const ROLLER = ['aerox', 'zip', 'sfera', 'vespa', 'beta']; // mit Teilen von Scooter Attack statt der Simson-Teile
export const forBike = (x, bike) => (x.nur ? x.nur.includes(bike) : !x.simson || !ROLLER.includes(bike));
const EIGEN = ['build', 'optik', 'anbau', 'tune', 'farbe', 'owned', 'best', 'runs', 'damaged'];
const own = o => Object.fromEntries(EIGEN.filter(k => k in o).map(k => [k, o[k]]));
export const FRESH = { s51: own(START), schwalbe: { ...own(START), optik: { lack: 'l1', felgen: 'w0', reifen: 't0', ksitz: 'kq0', klenker: 'kl0' }, anbau: ['spiegel', 'kennzeichen'], owned: ['l1'] }, aerox: { ...own(START), ...X.FRISCH }, zip: { ...own(START), ...Z.FRISCH }, sfera: { ...own(START), ...SF.FRISCH }, vespa: { ...own(START), ...W.FRISCH }, beta: { ...own(START), ...BE.FRISCH } };
const revive = (id, o = {}) => { const f = structuredClone(FRESH[id]); return { ...f, ...own(migrate(o)), build: { ...f.build, ...o.build }, optik: { ...f.optik, ...o.optik }, tune: { ...f.tune, ...o.tune } }; };
// Alte Aerox-Spielstände: Teile, die es an der Aerox nicht mehr gibt, fliegen raus; Gekauftes wird erstattet
const passt = id => PARTS[id]?.nur?.includes('aerox'), nurAerox = o => Object.fromEntries(Object.entries(o || {}).filter(([, id]) => passt(id)));
const raeumen = o => {
  const weg = [...new Set((o.owned || []).filter(id => !passt(id)))];
  return [{ ...o, build: nurAerox(o.build), optik: nurAerox(o.optik), ...(o.anbau && { anbau: o.anbau.filter(passt) }), ...(o.owned && { owned: o.owned.filter(passt) }) }, weg.reduce((n, id) => n + (X.WEG[id] ?? PARTS[id]?.price ?? 0), 0)];
};
export const loadSave = o => {
  const bike = FRESH[o.bike] ? o.bike : 's51', garage = { ...o.garage }; let zurueck = 0;
  if (bike === 'aerox') [o, zurueck] = raeumen(o); else if (garage.aerox) [garage.aerox, zurueck] = raeumen(garage.aerox);
  return { ...structuredClone(START), ...o, money: Math.round(((o.money ?? START.money) + zurueck) * 100) / 100, bike, garage, ...revive(bike, o) };
};
export const swapBike = (S, id) => (S.bike === id ? S : { ...S, garage: { ...S.garage, [S.bike]: own(S) }, bike: id, ...revive(id, S.garage[id]) });

// Lohn je Messfahrt: wächst mit der Leistung
export const messlohn = ps => Math.round(10 + 5 * ps);

// t(result, state) => erreicht?
export const GOALS = [
  { id: 'first', name: 'Erste Messung', text: 'Miss dein Moped im Serienzustand.', pay: 60, t: r => r.ps > 0 },
  { id: 'p5', name: 'Mehr als Serie', text: 'Miss mindestens 5 PS.', pay: 100, t: r => r.ps >= 5 },
  { id: 'p8', name: 'Kleinkraftrad', text: 'Miss mindestens 8 PS.', pay: 140, t: r => r.ps >= 8 },
  { id: 'jet', name: 'Rehbraune Kerze', text: 'Triff die Hauptdüse bei mindestens 6 PS perfekt.', pay: 90, t: r => r.ps >= 6 && Math.abs(r.lambda - .88) < .015 },
  { id: 'p10', name: 'Zweistellig', text: 'Miss mindestens 10 PS.', pay: 180, t: r => r.ps >= 10 },
  { id: 'f50', name: 'Echter Fuffziger', text: 'Miss 7 PS mit nur 50 ccm.', pay: 220, t: r => r.ps >= 7 && r.ccm === 50 },
  { id: 'vogel', name: 'Schneller Vogel', text: 'Miss die Schwalbe mit mindestens 8 PS.', pay: 200, t: (r, S) => r.ps >= 8 && S.bike === 'schwalbe' },
  { id: 'offen', name: 'Entdrosselt', text: 'Miss die Aerox mit mindestens 4 PS.', pay: 120, t: (r, S) => r.ps >= 4 && S.bike === 'aerox' },
  { id: 'x12', name: 'Rollerkönig', text: 'Miss die Aerox mit mindestens 12 PS.', pay: 220, t: (r, S) => r.ps >= 12 && S.bike === 'aerox' },
  { id: 'x20', name: 'Volle Drehzahl', text: 'Miss die Aerox mit 20 PS aus 70 ccm.', pay: 450, t: (r, S) => r.ps >= 20 && r.ccm === 70 && S.bike === 'aerox' },
  { id: 'zip9', name: 'Kleiner Renner', text: 'Miss die Zip mit mindestens 9 PS.', pay: 200, t: (r, S) => r.ps >= 9 && S.bike === 'zip' },
  { id: 'sfera7', name: 'Runde Sache', text: 'Miss die Sfera mit mindestens 7 PS.', pay: 180, t: (r, S) => r.ps >= 7 && S.bike === 'sfera' },
  { id: 'vespa8', name: 'Wespenstich', text: 'Miss die Vespa mit mindestens 8 PS.', pay: 200, t: (r, S) => r.ps >= 8 && S.bike === 'vespa' },
  { id: 'beta15', name: 'Sechs Gänge', text: 'Miss die Beta mit mindestens 15 PS.', pay: 260, t: (r, S) => r.ps >= 15 && S.bike === 'beta' },
  { id: 'n14', name: 'Drehmomentwalze', text: 'Miss mindestens 14 Nm.', pay: 200, t: r => r.nm >= 14 },
  { id: 'p13', name: 'Sechziger am Limit', text: 'Miss 12 PS mit 60 ccm.', pay: 220, t: r => r.ps >= 12 && r.ccm === 60 },
  { id: 'p15', name: 'Fünfzehn', text: 'Miss mindestens 15 PS.', pay: 250, t: r => r.ps >= 15 },
  { id: 'v110', name: 'Hundertzehn', text: 'Erreiche rechnerisch 110 km/h. Übersetzung beachten.', pay: 220, t: r => r.vmax >= 110 },
  { id: 'p20', name: 'Zwanzig', text: 'Miss mindestens 20 PS.', pay: 350, t: r => r.ps >= 20 },
  { id: 'p25', name: 'Prüfstandskönig', text: 'Miss mindestens 25 PS.', pay: 500, t: r => r.ps >= 25 },
  { id: 'c130', name: 'Honda-Herz', text: 'Miss den MTX 130 mit mindestens 20 PS.', pay: 300, t: (r, S) => r.ps >= 20 && r.ccm === 130 && !ROLLER.includes(S.bike) },
  { id: 'w5', name: 'Vorderrad hoch', text: 'Fahr einen Wheelie von 5 Metern und lande sicher.', pay: 80, t: r => r.wheelie >= 5 },
  { id: 'w50', name: 'Auf dem Hinterrad', text: 'Fahr einen Wheelie von 50 Metern und lande sicher.', pay: 200, t: r => r.wheelie >= 50 },
  { id: 'w200', name: 'Einradfahrer', text: 'Fahr einen Wheelie von 200 Metern und lande sicher.', pay: 500, t: r => r.wheelie >= 200 },
  { id: 't80', name: 'Freie Landstraße', text: 'Fahr auf der Straße 80 km/h.', pay: 150, t: r => r.tempo >= 80 },
  { id: 'p35', name: 'Wahnsinn auf 16 Zoll', text: 'Miss mindestens 35 PS.', pay: 800, t: r => r.ps >= 35 },
];
