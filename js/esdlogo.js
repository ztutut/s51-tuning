import { canvasTex } from './geo.js';
// Schriftzüge der Endschalldämpfer, nach den Produktfotos der Shops nachgezeichnet.
// je Logo: Leinwand W×H, Breite b in Metern, x = Mitte zwischen Einlass (0) und Endstück (1), a = Winkel nach oben, m/r = Metallglanz
const P = s => new Path2D(s);
// Text auf Breite w ab x (Grundlinie y), s = schräg, f = Fettung, kontur = nur Umriss
const T = (c, t, x, y, w, h, { s = 0, f = 0, kontur, font = '600 100px Barlow, sans-serif', voll } = {}) => {
  c.save(); c.translate(x, y); c.transform(1, 0, -s, 1, 0, 0); c.font = font; c.lineJoin = 'miter'; c.miterLimit = 3; c.lineWidth = kontur || f;
  // Buchstabe für Buchstabe: die Fettung darf nicht in den Nachbarn laufen
  const gl = f ? [...t] : [t], g = gl.map(z => c.measureText(z)), W = g.reduce((n, q) => n + q.width + f * .8, 0), H = c.measureText(t).actualBoundingBoxAscent + f / 2;
  c.scale(w / W, h / H); let u = f / 2;
  gl.forEach((z, i) => { if (kontur || f) c.strokeText(z, u, -f / 2); if (kontur && voll) c.fillStyle = voll; if (!kontur || voll) c.fillText(z, u, -f / 2); u += g[i].width + f * .8; });
  c.restore();
};
const stern = (c, x, y, r, dreh = 0) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = dreh - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .4 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };
const weg = (c, f) => { c.save(); c.globalCompositeOperation = 'destination-out'; f(); c.restore(); };
const farbe = (c, f) => { c.fillStyle = c.strokeStyle = f; };

const VOCA = P('M140,70 205,70 455,385 455,445 402,445 380,415 148,100Z M358,70 415,70 448,200 450,318 385,235Z M470,70 697,70 662,145 520,145 537,322 497,405 474,425 476,300 453,100Z M715,105 740,230 745,372 722,445 490,445 570,326 685,326 675,186Z M782,72 970,72 978,105 962,143 828,143 807,185 815,275 765,375 765,205 745,145Z M820,322 988,322 1013,365 1015,445 742,445Z M1000,72 1045,72 1272,370 1272,445 1250,445 1075,185 1085,270 1112,270 1168,362 1088,362 1088,445 1036,445 1035,300 1020,190Z');
const RAUM = P('M1088,76 1395,76 1560,250 1572,372 1640,445 1290,445 1272,355Z');
const PANTHER = P('M1300,150 Q1296,105 1318,72 L1396,74 Q1424,84 1410,112 Q1396,142 1362,138 Q1335,132 1328,104 Q1322,140 1328,162 L1420,180 Q1452,196 1452,222 Q1486,226 1500,202 L1516,206 Q1514,244 1452,236 Q1530,284 1548,352 L1566,378 Q1572,310 1558,240 L1600,300 1690,445 1625,445 1622,345 Q1600,420 1540,445 L1470,445 1472,402 Q1444,352 1398,345 L1382,400 1366,312 1388,308 1452,332 Q1400,244 1330,236 Q1282,236 1272,276 L1258,268 1244,206 1228,184 Q1226,150 1252,132 L1274,150 Q1276,176 1262,184 L1250,146 Q1236,166 1246,186 Q1286,186 1300,150Z M1272,318 1318,290 1340,310 1354,402 1326,396 1306,356 1324,336 1312,318 1284,336Z');
const OHR = P('M1336,96 Q1366,76 1402,88 Q1400,122 1364,124 Q1340,120 1336,96Z');
// gelaserter Rahmen, Buchstaben in Hülsenfarbe – oder (Carbon) weiße Buchstaben auf schwarzem Feld
const voca = (zusatz, weiss) => ({ W: 1760, H: 540, b: .2, x: .5, a: zusatz ? .2 : .1, m: weiss ? .1 : .7, r: .35, f: c => {
  c.translate(0, 10); const rahmen = P('M38,40 1408,40 1748,475 392,475Z');
  if (weiss) { farbe(c, '#0c0d0e'); c.fill(rahmen); farbe(c, '#f3f3ef'); c.fill(VOCA); c.fill(PANTHER); weg(c, () => c.fill(OHR)); farbe(c, '#0c0d0e'); c.fill(OHR); }
  else { farbe(c, '#dedbd0'); c.fill(rahmen); weg(c, () => { c.fill(VOCA); c.fill(RAUM); }); c.fill(PANTHER); weg(c, () => c.fill(OHR)); }
  if (zusatz) { farbe(c, weiss ? '#f3f3ef' : '#e8e4d8'); T(c, zusatz, 1010, 524, 700, 34, { s: -.4 }); }
} });

const KOPF = P('M540,200 Q520,160 570,140 L650,100 Q690,90 760,92 L990,122 Q1070,140 1100,200 L1165,350 Q1180,400 1130,465 L1062,432 Q1125,410 1120,360 Q1100,295 1030,298 L670,322 Q640,330 655,355 Q670,365 690,362 L1040,340 Q1070,345 1070,360 Q1065,380 1040,380 L760,400 Q680,405 682,475 Q640,440 620,380 L600,310Z M740,460 Q860,430 950,447 Q1030,465 1090,507 L1000,595 Q940,640 890,600 L745,515Z');
const KRONE = P('M635,155 Q720,200 750,165 Q755,145 745,115 L790,130 Q860,175 915,160 L925,140 Q935,130 945,145 L945,260 Q935,268 928,260 L928,175 Q860,185 782,140 Q838,200 858,268 L780,272 Q700,190 635,155Z');
const krm = { W: 1760, H: 700, b: .148, x: .52, a: .12, m: .6, r: .4, f: c => {
  c.transform(1, .067, 0, 1, 20, -25); farbe(c, '#d8d4c6'); c.fill(KOPF); weg(c, () => c.fill(KRONE));
  c.lineCap = c.lineJoin = 'round'; c.lineWidth = 62; c.stroke(P('M102,382 143,580 M125,470 L320,459 Q430,445 543,355 M320,459 Q450,468 588,546 M1265,490 1225,312 1245,312 1470,470 1590,288 1605,288 1674,458'));
} };
const krmHolo = { W: 1080, H: 1080, b: .108, x: .68, a: .3, m: .85, r: .22, f: c => {
  const g = c.createLinearGradient(0, 100, 900, 1050); ['#d9d4c6', '#c9b7a4', '#f4f2ec', '#b7d3dc', '#e8d8e6', '#c7b49a', '#dfe6e4'].forEach((f, i) => g.addColorStop(i / 6, f)); farbe(c, g); c.lineCap = c.lineJoin = 'round';
  c.fill(P('M165,160 Q300,215 380,170 Q405,150 410,125 L480,130 Q580,250 620,420 L605,440 450,440 Q310,250 165,160Z')); c.lineWidth = 28; c.stroke(P('M480,142 Q620,212 790,205')); c.lineWidth = 44; c.stroke(P('M798,180 778,418'));
  c.lineWidth = 118; c.stroke(P('M177,602 L930,588 Q1018,600 1012,685 Q1005,765 900,768 L300,800 Q165,815 118,985 M690,790 Q820,820 945,905'));
} };

const yasuni = (c, i) => { farbe(c, i); c.lineWidth = 13; c.lineJoin = 'miter'; c.stroke(P('M38,36 H758 Q764,140 752,238 H42 Q30,140 38,36Z')); c.fill(P('M80,86 H122 L128,142 192,40 H242 L98,238 H46 L104,164Z')); T(c, 'ASUNI', 158, 194, 560, 108, { s: .17, f: 8 }); };
const doppler = i => ({ W: 900, H: 150, b: .128, x: .4, a: .18, m: .1, r: .4, f: c => {
  farbe(c, i); T(c, 'DOPPL', 40, 118, 560, 86, { s: .28, f: 10 }); T(c, 'R', 728, 118, 118, 86, { s: .28, f: 10 });
  c.save(); c.transform(1, 0, -.28, 1, 598, 118); for (const y of [-92, -57, -22]) c.fillRect(0, y, 116, 25); c.restore();
} });
const polini = race => ({ W: 760, H: 290, b: .086, x: race ? .22 : .35, a: .1, m: .1, r: .4, f: c => {
  farbe(c, '#f1f1ed'); c.lineWidth = 8; c.lineJoin = 'miter'; c.stroke(P('M36,136 190,34 176,78 24,180Z M40,186 178,96 164,140 28,230Z M62,236 200,146 188,186 50,276Z'));
  T(c, 'polini', 226, 196, 494, 176, { s: .04, kontur: 12 }); weg(c, () => T(c, 'polini', 226, 196, 494, 176, { s: .04 })); c.fillStyle = '#f1f1ed'; if (race) T(c, 'FOR RACE 5', 268, 252, 452, 32, { f: 7 });
} });
const malossi = i => ({ W: 900, H: 130, b: .104, x: .35, a: .2, m: .1, r: .4, f: c => { farbe(c, i); T(c, 'MALOSSI', 34, 100, 826, 68, { s: .12, f: 13 }); } });
// geschwungener Schriftzug: als roter Aufkleber oder einfarbig (hell = weiß auf Carbon, sonst schwarz auf Alu)
const stage6 = (rot, hell) => ({ W: 760, H: 210, b: rot ? .096 : .118, x: rot ? .27 : .36, a: .16, m: .15, r: .4, f: c => {
  const tinte = rot || hell ? '#f2f2ee' : '#15171a', innen = rot || hell ? '#101113' : '#c9cccd';
  if (rot) { farbe(c, '#101113'); c.beginPath(); c.roundRect(6, 6, 748, 198, 34); c.fill(); c.lineWidth = 4; farbe(c, '#c9ccce'); c.stroke(); }
  c.lineCap = c.lineJoin = 'round'; for (const [f, w] of [[tinte, 32], [innen, 17]]) { farbe(c, f); c.lineWidth = w; c.stroke(P('M206,50 Q160,28 112,54 Q80,80 122,100 Q172,122 150,150 Q112,184 52,164 Q36,150 60,142')); }
  farbe(c, tinte); T(c, 'tage', 184, 144, 176, 58, { s: .3, kontur: 17, voll: innen }); farbe(c, tinte); T(c, '6', 378, 152, 88, 112, { s: .06, kontur: 17, voll: innen });
  for (const x of [492, 612]) { c.save(); c.transform(1, 0, -.08, 1, x + 8, 46); farbe(c, rot ? '#d8352c' : tinte); c.beginPath(); c.roundRect(0, 0, 106, 110, 8); c.fill(); farbe(c, rot ? '#eceae4' : innen); stern(c, 53, 58, 46); c.fill(); c.restore(); }
} });
const parmakit = (c, i) => { farbe(c, i); T(c, 'parmakit', 60, 128, 640, 92, { s: .1, f: 10 }); stern(c, 668, 34, 24); c.fill(); };
const LOGO = {
  stage6: stage6(1), stage6weiss: stage6(0, 1), stage6schwarz: stage6(0),
  stage6mk2: { W: 900, H: 170, b: .094, x: .24, a: .2, m: .1, r: .4, f: c => {
    farbe(c, '#f1f1ed'); T(c, 'STAGE6', 34, 132, 535, 96, { s: .2, f: 9 }); c.lineWidth = 9;
    for (const x of [622, 746]) { c.save(); c.transform(1, 0, -.2, 1, x, 32); c.beginPath(); c.roundRect(0, 0, 108, 104, 14); c.stroke(); stern(c, 54, 56, 42); c.fill(); c.restore(); }
  } },
  doppler: doppler('#1d2023'), dopplerHell: doppler('#eceeec'),
  yasuni: { W: 800, H: 275, b: .086, x: .24, a: .12, m: .35, r: .4, f: c => yasuni(c, '#e9ebea') },
  yasuniSchild: { W: 800, H: 275, b: .086, x: .24, a: .12, m: .1, r: .35, f: c => { farbe(c, '#0b0c0d'); c.fillRect(8, 8, 784, 258); yasuni(c, '#f3f3ef'); } },
  yasuniGross: { W: 800, H: 275, b: .158, x: .38, a: 0, m: .1, r: .3, f: c => { farbe(c, '#0b0c0d'); c.fillRect(0, 0, 800, 275); yasuni(c, '#f3f3ef'); } },
  polini: polini(), polini5: polini(1), malossi: malossi('#f3f3f0'), malossiGravur: malossi('#40505c'),
  tecnigas: { W: 900, H: 210, b: .135, x: .42, a: .2, m: .3, r: .4, f: c => {
    farbe(c, '#c2c6c9'); T(c, 'tecnigas', 96, 142, 760, 112, { s: .1, f: 7 }); c.lineWidth = 9; c.lineCap = 'round'; c.stroke(P('M210,178 Q60,196 34,120 Q24,52 150,28')); c.lineWidth = 4; c.stroke(P('M250,186 Q80,206 48,136'));
  } },
  // LeoVince Handmade TT: runde Prägung mit rotem TT
  tt: { W: 420, H: 300, b: .062, x: .42, a: .12, m: .5, r: .4, f: c => {
    farbe(c, 'rgba(90,94,98,.55)'); c.beginPath(); c.ellipse(210, 150, 138, 138, 0, 0, 7); c.fill(); c.lineWidth = 5; farbe(c, '#5f6468'); c.stroke(); c.fillStyle = '#d6d9da'; T(c, 'HANDMADE', 118, 82, 184, 24, { f: 6 }); T(c, 'RACING', 140, 252, 140, 24, { f: 6 });
    for (const [f, w] of [['#eceeee', 46], ['#c0281e', 30]]) { farbe(c, f); c.lineWidth = w; c.lineJoin = 'miter'; c.stroke(P('M52,120 H208 M130,120 L112,216 M222,120 H378 M300,120 L282,216')); }
  } },
  gpevo: { W: 700, H: 260, b: .1, x: .5, a: .1, m: .4, r: .4, f: c => {
    farbe(c, '#3a3630'); c.lineWidth = 26; c.lineJoin = 'round'; c.stroke(P('M330,44 H130 Q50,48 40,130 Q36,204 110,206 H270 L286,126 H170 M372,216 L404,44 H560 Q640,50 624,110 Q612,150 560,150 H420')); T(c, 'EVO.3', 420, 226, 220, 50, { s: .15, f: 8 });
  } },
  s6rtKlein: { W: 900, H: 320, b: .108, x: .33, a: .12, m: .1, r: .35, f: c => {
    farbe(c, '#f4f4f1'); T(c, 'S6R', 40, 216, 500, 176, { f: 11 }); c.fill(P('M572,30 H610 L584,222 H546Z')); T(c, 'T', 616, 216, 150, 176, { f: 11 }); T(c, 'BREED OF SPEED', 44, 276, 560, 36, { f: 6 });
    c.lineWidth = 5; for (const x of [628, 678]) { c.strokeRect(x, 238, 40, 40); stern(c, x + 20, 260, 16); c.fill(); }
  } },
  parmakit: { W: 760, H: 200, b: .11, x: .42, a: .14, m: .1, r: .4, f: c => parmakit(c, '#f3f3f0') },
  parmakitOval: { W: 760, H: 200, b: .12, x: .42, a: .14, m: .1, r: .4, f: c => { farbe(c, '#f1f3f3'); c.beginPath(); c.ellipse(380, 100, 372, 96, 0, 0, 7); c.fill(); c.translate(76, 26); c.scale(.8, .8); parmakit(c, '#1a4f9c'); T(c, 'RACING PRODUCTION', 130, 166, 500, 24, { f: 5 }); } },
  readyToRace: { W: 900, H: 110, b: .1, x: .36, a: .1, m: .1, r: .4, f: c => { farbe(c, '#eef0ef'); T(c, 'READY TO RACE', 30, 84, 840, 56); } },
  // Sternfelder laufen in die Kappe hinein, Stern in Hülsenfarbe
  s6rt: { W: 1500, H: 290, b: .192, x: .58, a: .14, m: .1, r: .35, f: c => {
    farbe(c, '#f4f4f1'); for (const [x, w] of [[0, 205], [240, 335]]) { c.save(); c.transform(1, 0, .1, 1, x, 20); c.beginPath(); c.rect(0, 0, w, 250); c.clip(); c.fillRect(0, 0, w, 250); weg(c, () => { stern(c, w - 168, 138, 152, -.06); c.fill(); }); c.restore(); }
    T(c, 'S6R', 625, 262, 610, 218, { f: 11 }); c.fill(P('M1262,20 H1300 L1270,268 H1232Z')); T(c, 'T', 1316, 262, 160, 218, { f: 11 }); c.lineWidth = 4; c.beginPath(); c.arc(1484, 34, 11, 0, 7); c.stroke();
  } },
  zt: { W: 1000, H: 270, b: .118, x: .45, a: -.02, m: .1, r: .45, f: c => {
    farbe(c, '#15171a'); T(c, 'ZT-TUNING', 44, 146, 890, 112, { s: .26, f: 10 }); weg(c, () => c.fillRect(0, 96, 1000, 8));
    c.fillStyle = '#15171a'; T(c, 'Performance on the next level', 40, 222, 830, 50, { s: .1, font: 'italic 600 100px "Snell Roundhand","Monotype Corsiva","Lucida Calligraphy","Dancing Script",cursive' });
  } },
  voca: voca(), vocaCarbon: voca('CARBON EDITION', 1), vocaTitan: voca('TITANIUM EDITION'), krm, krmHolo,
};
const fertig = {};
export const esdLogo = n => { const l = LOGO[n]; return { ...l, h: l.b * l.H / l.W, tex: fertig[n] ||= canvasTex(Math.round(l.W * .7), Math.round(l.H * .7), c => { c.scale(.7, .7); l.f(c); }) }; };
// Kleine Gravur auf der CNC-Kappe
export const kappenText = t => fertig['k' + t] ||= canvasTex(256, 64, c => { farbe(c, '#f0efe8'); T(c, t, 14, 52, 224, 40, { f: 8 }); });
