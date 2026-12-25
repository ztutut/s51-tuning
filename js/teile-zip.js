// Piaggio Zip Typ 1 (Zip Base / Fast Rider / RST, 1992 bis 2000, luftgekühlt): Motor- und Optikteile.
// Alle Zubehörteile gibt es bei Scooter Attack; die Zahl in der id ist die Artikelnummer. Aufgenommen ist nur, was der Shop für die Zip vor 1999/2000 führt oder was universell passt.
// Preise brutto, Stand Dezember 2026. Leistungswerte sind Spielwerte.
const F = [50, 70], U = 1.3; // U: Radumfang der 10-Zöller in m

export const motor = {
  zylinder: [
    { id: 'zpz0', brand: 'Piaggio', name: 'Serienzylinder 50 AC', price: 0, ccm: 50, nm: 5.1, rpm: 7000, sport: .05, look: { w: .118, col: 0x54575a, guss: 1 }, info: 'Grauguss mit Gebläsekühlung. Offen gut für gut 4 PS.' },
    { id: 'sa18073', brand: 'Airsal', name: 'Alu Sport 50', price: 85, ccm: 50, nm: 5.75, rpm: 9200, sport: 0.4, look: { w: .118, col: 0xb9bcbe }, info: 'Alu-Fuffziger. Laut Händler 7 bis 8 PS.' },
    { id: 'sa78973', brand: 'DR', name: '50 Grauguss', price: 89.5, ccm: 50, nm: 5.3, rpm: 7600, sport: 0.1, look: { w: .118, col: 0x3a3c3f, guss: 1 }, info: 'Etwas mehr Druck als Serie, robust.' },
    { id: 'sa77194', brand: 'Stage6', name: 'Streetrace 50 Grauguss', price: 123, ccm: 50, nm: 5.6, rpm: 8600, sport: 0.35, look: { w: .118, col: 0x35373a, guss: 1 }, info: 'Sportlicher Fuffziger. Laut Händler bis zu 7 PS.' },
    { id: 'sa20285', brand: 'Malossi', name: 'Sport 50', price: 149, ccm: 50, nm: 5.7, rpm: 8800, sport: 0.35, look: { w: .118, col: 0xb4b7ba }, info: 'Saubere Mitte aus Drehmoment und Drehzahl.' },
    { id: 'sa20767', brand: 'Polini', name: 'Sport 50 Grauguss', price: 154, ccm: 50, nm: 5.6, rpm: 8700, sport: 0.32, look: { w: .118, col: 0x3b3d41, guss: 1 }, info: 'Der italienische Klassiker mit 50 ccm.' },
    { id: 'sa199320', brand: 'MotoForce Racing', name: '70 Grauguss', price: 75.51, ccm: 70, nm: 6.7, rpm: 8400, sport: 0.2, look: { w: .118, col: 0x34363a, guss: 1 }, info: 'Günstiger Einstieg. Laut Händler 6 bis 9 PS.' },
    { id: 'sa19871', brand: 'Airsal', name: 'Alu Sport 70', price: 92, ccm: 70, nm: 6.9, rpm: 9200, sport: 0.3, look: { w: .118, col: 0xb4b7ba }, info: 'Leichter Alu-Zylinder. Laut Händler 8 bis 10 PS.' },
    { id: 'sa18074', brand: 'Airsal', name: 'T6 Racing 70', price: 126, ccm: 70, nm: 7.7, rpm: 10800, sport: 0.45, look: { w: .118, col: 0xc6c9cb }, info: 'Sechs Überströmer. Laut Händler 10 bis 13 PS.' },
    { id: 'sa21973', brand: 'DR', name: 'Evolution 70', price: 127, ccm: 70, nm: 6.8, rpm: 9000, sport: 0.22, look: { w: .118, col: 0x34363a, guss: 1 }, info: 'Robust und gutmütig. Laut Händler 7 bis 10 PS.' },
    { id: 'sa42662', brand: 'Stage6', name: 'Sport Pro 70 MK2', price: 154, ccm: 70, nm: 9.6, rpm: 11200, sport: 0.45, look: { w: .118, col: 0xc3c6c8 }, info: 'Viel Leistung fürs Geld. Laut Händler 14 bis 17 PS.' },
    { id: 'sa20263', brand: 'Malossi', name: 'Sport 70 Grauguss', price: 159, ccm: 70, nm: 6.7, rpm: 8600, sport: 0.2, look: { w: .118, col: 0x3b3d41, guss: 1 }, info: 'Zieht früh. Laut Händler 7 bis 9 PS.' },
    { id: 'sa225792', brand: 'Stage6', name: 'Streetrace 70', price: 175, ccm: 70, nm: 7.2, rpm: 9300, sport: 0.28, look: { w: .118, col: 0x35373a, guss: 1 }, info: 'Für Alltag und Stadt. Laut Händler rund 10 PS.' },
    { id: 'sa20761', brand: 'Polini', name: 'Sport 70', price: 185, ccm: 70, nm: 6.6, rpm: 8700, sport: 0.2, look: { w: .118, col: 0x3b3d41, guss: 1 }, info: 'Gutmütig und haltbar. Laut Händler rund 8 PS.' },
    { id: 'sa20762', brand: 'Polini', name: 'Corsa 70', price: 238, ccm: 70, nm: 8.2, rpm: 10700, sport: 0.45, look: { w: .118, col: 0xbfc2c4 }, info: 'Laut Händler bis zu 13 PS.' },
    { id: 'sa41790', brand: 'Stage6', name: 'Racing 70 MK2', price: 269, ccm: 70, nm: 10.4, rpm: 12300, sport: 0.68, look: { w: .118, col: 0xcdd0d2 }, info: 'Der stärkste Zylinder für die alte Zip. Laut Händler 17 bis 19 PS.' },
    { id: 'sa37937', brand: 'Polini', name: 'For Race 70', price: 303, ccm: 70, nm: 8.0, rpm: 11400, sport: 0.6, look: { w: .118, col: 0xcfd2d4 }, info: 'Für die Rennstrecke. Laut Händler 10 bis 14 PS.' },
    { id: 'sa20282', brand: 'Malossi', name: 'MHR Replica 70', price: 320, ccm: 70, nm: 7.8, rpm: 11300, sport: 0.55, look: { w: .118, col: 0xcfd2d4 }, info: 'Laut Händler 10 bis 13 PS.' },
    { id: 'sa20274', brand: 'Malossi', name: 'MHR Racing 70', price: 331, ccm: 70, nm: 8.6, rpm: 12600, sport: 0.7, look: { w: .118, col: 0xd5d8da }, info: 'Malossis stärkster Zylinder für luftgekühlte Piaggio.' },
  ],
  kopf: [
    { id: 'zph0', brand: 'Serie', name: 'Kopf aus dem Kit', price: 0, fit: F, comp: 1, cool: 0, tmg: 0, look: { type: 'serie' }, info: 'Verrippter Kopf, der zum Zylinder gehört.' },
    { id: 'sa33183', brand: 'Airsal', name: 'Kopf Racing Alu 50', price: 21.5, fit: [50], comp: 1.03, cool: .02, tmg: -.05, look: { type: 'rd' }, info: 'Mehr Verdichtung für Fuffziger.' },
    { id: 'sa80793', brand: 'Stage6', name: 'Kopf Streetrace 50', price: 55, fit: [50], comp: 1.02, cool: .03, tmg: -.05, look: { type: 'serie' }, info: 'Kopf zum Streetrace-Fuffziger.' },
    { id: 'sa23058', brand: 'Airsal', name: 'Kopf T6 Racing 70', price: 25, fit: [70], comp: 1.02, cool: .03, tmg: -.05, look: { type: 'rd' }, info: 'Kopf zum T6.' },
    { id: 'sa65100', brand: 'Top Performances', name: 'Black Trophy 70', price: 35, fit: [70], comp: 1.02, cool: .04, tmg: -.05, look: { type: 'fan', dark: 1 }, info: 'Schwarz, mit hohen Kühlrippen.' },
    { id: 'sa45129', brand: 'Stage6', name: 'Kopf Sport Pro / Racing MK2', price: 37.5, fit: [70], comp: 1.03, cool: .06, tmg: -.08, look: { type: 'fan' }, info: 'Große Rippen, passt zu den Siebzigern von Stage6.' },
    { id: 'sa79778', brand: 'Malossi', name: 'Kopf 70', price: 43.49, fit: [70], comp: 1.025, cool: .05, tmg: -.05, look: { type: 'fan' }, info: 'Kopf zu den Malossi-Siebzigern.' },
  ],
  vergaser: [
    { id: 'zpv12', brand: 'Dellorto', name: 'PHVA 12 Serie', price: 0, d: 12, k: 1, look: { type: 'vm', col: 0x9a9da0 }, info: 'Mit E-Choke. Reicht für 50 ccm.' },
    { id: 'sa21674', brand: 'Dellorto', name: 'PHVA 14 QD', price: 84, d: 14, k: 1.01, look: { type: 'vm', col: 0xc4c7ca }, info: 'Kleiner Schritt, bleibt unauffällig.' },
    { id: 'sa69630', brand: 'MotoForce', name: '17,5 mm mit E-Choke', price: 27, d: 17.5, k: .99, look: { type: 'vm', col: 0xb4b7ba }, info: 'Viel Durchlass für wenig Geld.' },
    { id: 'sa21693', brand: 'Dellorto', name: 'PHVA 17,5 ED', price: 62, d: 17.5, k: 1.02, look: { type: 'vm', col: 0xc4c7ca }, info: 'Der Standard auf der Zip mit E-Choke.' },
  ],
  auspuff: [
    { id: 'zpa0', brand: 'Piaggio', name: 'Serienauspuff gedrosselt', price: 0, cap: 3.0, gain: 0, shift: .94, band: .5, look: { type: 'serie', topf: 'zip' }, info: 'Mit Drossel im Krümmer. Damit bleibt es bei knapp 3 PS.' },
    { id: 'sa28230', brand: 'MotoForce', name: 'Auspuff schwarz', price: 53.5, cap: 5.6, gain: .02, shift: .97, band: .5, look: { type: 'serie', topf: 'eco', schrift: '' }, info: 'Schlichter Ersatz, aber ohne Drossel.' },
    { id: 'sa21275', brand: 'Tecnigas', name: 'Silent Pro', price: 93, cap: 8, gain: 0.08, shift: 0.98, band: 0.4, look: { type: 'serie', topf: 'street' }, info: 'Unauffälliger Topf mit Sportkern.' },
    { id: 'sa21096', brand: 'Sito', name: 'Sito Plus mit Endschalldämpfer', price: 109.24, cap: 8.5, gain: .1, shift: .98, band: .38, look: { type: 'serie', topf: 'sitobauch' }, info: 'Dicker Resonanzbauch, silberner Hitzeschild und fester Endtopf. Eigentlich für Runner und NRG, passt laut Händler auch an die Zip.' },
    { id: 'sa23519', brand: 'Stage6', name: 'Street', price: 125, cap: 8, gain: 0.08, shift: 0.98, band: 0.4, look: { type: 'serie', topf: 'street' }, info: 'Schwarzer Topf mit Stahlblende. Gut für offene Fuffziger.' },
    { id: 'sa295587', brand: 'Polini', name: 'Original 2', price: 140, cap: 8.5, gain: 0.09, shift: 0.98, band: 0.4, look: { type: 'serie', topf: 'eco', schrift: 'POLINI' }, info: 'Sieht aus wie Serie, zieht deutlich besser.' },
    { id: 'sa46008', brand: 'Sito', name: 'Sito Plus', price: 147.9, cap: 6.6, gain: .04, shift: .97, band: .48, look: { type: 'serie', topf: 'sitoplus' }, info: 'Mattschwarz mit Hitzeschild. Leise, sieht aus wie Serie und zieht unten etwas besser.' },
    { id: 'sa61797', brand: 'Polini', name: 'Original', price: 171, cap: 8.5, gain: 0.09, shift: 0.98, band: 0.4, look: { type: 'serie', topf: 'eco', schrift: 'POLINI' }, info: 'Mit Straßenzulassung.' },
    { id: 'sa66096', brand: 'Malossi', name: 'Wild Lion', price: 186, cap: 9.5, gain: 0.11, shift: 0.98, band: 0.36, look: { type: 'serie', topf: 'sito', schrift: 'MALOSSI' }, info: 'Kräftige Mitte in Serienform.' },
    { id: 'sa21550', brand: 'Tecnigas', name: 'Next R schwarz', price: 124, cap: 11, gain: 0.14, shift: 0.98, band: 0.3, look: { type: 'reso', mat: 'raw', belly: .05, esd: { huelse: 0x1a1b1d, logo: 'tecnigas', kappe: 'alu', ring: .012 } }, info: 'Schwarzer Sportauspuff für Einsteiger.' },
    { id: 'sa27033', brand: 'Tecnigas', name: 'Next R chrom', price: 131, cap: 11, gain: 0.14, shift: 0.98, band: 0.3, look: { type: 'reso', mat: 'steel', belly: .05, esd: { huelse: 0x55585c, logo: 'tecnigas' } }, info: 'Gleiche Leistung, verchromt.' },
    { id: 'sa23190', brand: 'LeoVince', name: 'Handmade TT', price: 131, cap: 10, gain: 0.13, shift: 0.98, band: 0.3, look: { type: 'reso', mat: 'raw', belly: .05, esd: { huelse: 'alu', logo: 'tt', ring: .012 } }, info: 'Blanke Bleche, breites Band.' },
    { id: 'sa26936', brand: 'Doppler', name: 'S3R New Type', price: 185, cap: 13, gain: 0.18, shift: 1, band: 0.26, look: { type: 'reso', mat: 'raw', belly: .054, esd: { huelse: 'chrome', logo: 'doppler' } }, info: 'Bewährt auf Sport-Siebzigern.' },
    { id: 'sa68062', brand: 'Doppler', name: 'S3R Evolution Carbon', price: 214, cap: 14, gain: 0.19, shift: 1, band: 0.26, look: { type: 'reso', mat: 'raw', belly: .055, esd: { huelse: 'carbon', logo: 'dopplerHell' } }, info: 'Der S3R mit Carbon-Endtopf.' },
    { id: 'sa29291', brand: 'Doppler', name: 'RR7 Alu', price: 229, cap: 16, gain: 0.21, shift: 1.01, band: 0.24, look: { type: 'reso', mat: 'raw', belly: .058, esd: { huelse: 'alu', logo: 'doppler' }, seg: 1 }, info: 'Für stark gemachte Siebziger.' },
    { id: 'sa86275', brand: 'Stage6', name: 'Pro Replica MK2 Alu', price: 199, cap: 14.5, gain: 0.19, shift: 1, band: 0.25, look: { type: 'reso', mat: 'raw', belly: .056, esd: { huelse: 'alu', logo: 'stage6schwarz' } }, info: 'Mit entnehmbaren Drosseln, danach voll offen.' },
    { id: 'sa86277', brand: 'Stage6', name: 'Pro Replica MK2 Schwarz', price: 205, cap: 14.5, gain: 0.19, shift: 1, band: 0.25, look: { type: 'reso', mat: 'raw', belly: .056, esd: { huelse: 0x1a1b1d, logo: 'stage6mk2' } }, info: 'Gleiche Leistung, Endtopf in Schwarz.' },
    { id: 'sa86279', brand: 'Stage6', name: 'Pro Replica MK2 Rot', price: 205, cap: 14.5, gain: 0.19, shift: 1, band: 0.25, look: { type: 'reso', mat: 'raw', belly: .056, esd: { huelse: 0xb01810, logo: 'stage6mk2' } }, info: 'Gleiche Leistung, Endtopf in Rot.' },
    { id: 'sa86281', brand: 'Stage6', name: 'Pro Replica MK2 Orange', price: 205, cap: 14.5, gain: 0.19, shift: 1, band: 0.25, look: { type: 'reso', mat: 'raw', belly: .056, esd: { huelse: 0xe0670c, logo: 'stage6mk2' } }, info: 'Gleiche Leistung, Endtopf in Orange.' },
    { id: 'sa86283', brand: 'Stage6', name: 'Pro Replica MK2 Blau', price: 205, cap: 14.5, gain: 0.19, shift: 1, band: 0.25, look: { type: 'reso', mat: 'raw', belly: .056, esd: { huelse: 0x1450b8, logo: 'stage6mk2' } }, info: 'Gleiche Leistung, Endtopf in Blau.' },
    { id: 'sa80713', brand: 'LeoVince', name: 'GP Evo 3', price: 231, cap: 17, gain: 0.22, shift: 1.01, band: 0.24, look: { type: 'reso', mat: 'raw', belly: .058, esd: { huelse: 'steel', logo: 'gpevo', kappe: 'carbon', form: 'krm', r: .036 } }, info: 'Für stark gemachte Siebziger.' },
    { id: 'sa302498', brand: 'Polini', name: 'For Race 5', price: 299, cap: 20, gain: 0.25, shift: 1.02, band: 0.22, look: { type: 'reso', mat: 'raw', belly: .061, esd: { huelse: 0x1a1b1d, logo: 'polini' }, seg: 1 }, info: 'Rennauspuff, erst oben richtig wach.' },
    { id: 'sa81119', brand: 'Stage6', name: 'R1400 MK2', price: 425, cap: 25, gain: 0.28, shift: 1.02, band: 0.21, look: { type: 'reso', mat: 'raw', belly: .064, esd: { huelse: 'carbon', logo: 'stage6weiss' }, seg: 1 }, info: 'Große Birne für Rennzylinder.' },
    { id: 'sa287526', brand: 'Malossi', name: 'MHR Team 3', price: 459.99, cap: 27, gain: 0.29, shift: 1.02, band: 0.2, look: { type: 'reso', mat: 'steel', belly: .065, esd: { huelse: 0x1a1b1d, logo: 'malossi', kappe: 'alu', ring: .013 }, seg: 1 }, info: 'Rennauspuff für hohe Drehzahlen.' },
  ],
  filter: [
    { id: 'zpf0', brand: 'Piaggio', name: 'Airbox Serie', price: 0, flow: .94, jet: 1, look: { type: 'box' }, info: 'Leise Ansaugung über dem Variodeckel.' },
  ],
  stutzen: [
    { id: 'zps0', brand: 'Piaggio', name: 'Membranblock Serie', price: 0, d: 13, look: { r: .0115 }, info: 'Stahlplättchen und enger Gummistutzen.' },
    { id: 'sa24585', brand: 'Stage6', name: 'Ansaugstutzen Viton 24 mm', price: 24, d: 18.5, look: { r: .015 }, info: 'Kurz und gerade, für 17,5er bis 19er.' },
    { id: 'sa40724', brand: 'Barikit', name: 'Ansaugstutzen 24 mm', price: 25, d: 19, look: { r: .015 }, info: 'Günstig und ohne Querschnittssprünge.' },
    { id: 'sa30566', brand: 'Stage6 R/T', name: 'Membranblock Viton', price: 39, d: 22, look: { r: .017, carbon: 1 }, info: 'Beschichteter Block mit Carbon-Plättchen.' },
    { id: 'sa306493', brand: 'Malossi', name: 'Ansaugstutzen 360° 24 mm', price: 51, d: 22, look: { r: .0165 }, info: 'Drehbar, für 19er und 21er Vergaser.' },
    { id: 'sa20225', brand: 'Malossi', name: 'Membranblock VL11', price: 53.5, d: 23, look: { r: .017, carbon: 1 }, info: 'Carbon-Plättchen öffnen schneller.' },
    { id: 'sa20228', brand: 'Malossi', name: 'Membranblock VL13', price: 61, d: 25, look: { r: .019, carbon: 1 }, info: 'Für Flachschieber mit 24 mm.' },
    { id: 'sa22943', brand: 'Malossi', name: 'Membranblock MHR VL16', price: 69.5, d: 27, look: { r: .02, carbon: 1 }, info: 'Für Rennmotoren.' },
    { id: 'sa20923', brand: 'Polini', name: 'Membranblock vulkanisiert', price: 79, d: 27, look: { r: .02, carbon: 1 }, info: 'Gummierte Dichtkanten, ruhige Plättchen.' },
    { id: 'sa30849', brand: 'Stage6', name: 'Membranblock VForce 3', price: 58, d: 29, look: { r: .021, carbon: 1 }, info: 'Doppelte Membranfläche für 24er und 28er Vergaser.' },
  ],
  zuendung: [
    { id: 'zpi0', brand: 'Piaggio', name: 'CDI Serie mit Begrenzer', price: 0, max: 7300, gain: 1, tol: 0, look: { col: 0x6a6d70 }, info: 'Regelt oben ab.' },
    { id: 'sa69020', brand: 'MotoForce', name: 'CDI offen', price: 21.5, max: 11200, gain: 1, tol: .02, look: { col: 0x6a6d70 }, info: 'Anstecken, fertig: kein Begrenzer mehr.' },
    { id: 'sa65108', brand: 'Top Performances', name: 'CDI mit variabler Zündkurve', price: 96, max: 12500, gain: 1.01, tol: .05, look: { col: 0x6a6d70 }, info: 'Nimmt die Zündung oben zurück.' },
    { id: 'sa22135', brand: 'MVT', name: 'Millenium', price: 206, max: 14500, gain: 1.025, tol: .08, look: { col: 0x25272a, inner: 1 }, info: 'Innenrotor für den Rennbetrieb.' },
    { id: 'sa29271', brand: 'MVT', name: 'Premium mit Licht', price: 206, max: 13500, gain: 1.02, tol: .06, look: { col: 0x1f4fa8, inner: 1 }, info: 'Innenrotor mit Lichtspule, also straßentauglich.' },
    { id: 'sa80703', brand: 'Malossi', name: 'MHR Team 2 Innenrotor', price: 570, max: 16000, gain: 1.035, tol: .12, look: { col: 0xb3251c, inner: 1 }, info: 'Rennzündung für sehr hohe Drehzahlen.' },
  ],
  vario: [
    { id: 'zpm0', brand: 'Piaggio', name: 'Serie mit Distanzring', price: 0, k: 1, eta: .97, top: 1.12, look: { col: 0x8f9396 }, info: 'Der Ring hält den Riemen unten. Schluss bei Tacho 50.' },
    { id: 'sa24768', brand: 'Stage6', name: 'Sport Pro', price: 44.49, k: 1.08, eta: 0.995, top: 0.78, look: { col: 0x1a1b1d }, info: 'Der einfache Weg zu vollem Riemenweg.' },
    { id: 'sa58427', brand: 'Top Performances', name: 'TPR', price: 62, k: 1.08, eta: 0.997, top: 0.78, look: { col: 0xb3251c }, info: 'Mit leichten Gewichten geliefert.' },
    { id: 'sa66956', brand: 'MotoForce', name: 'Kit mit Keilriemen', price: 67.87, k: 1.06, eta: 0.99, top: 0.79, look: { col: 0x3a3c3f }, info: 'Vario und Riemen in einem Paket.' },
    { id: 'sa303482', brand: 'MotoForce Racing', name: 'Racing Kit', price: 70.27, k: 1.1, eta: 1, top: 0.77, look: { col: 0x3a3c3f }, info: 'Passt zu mittleren Siebzigern.' },
    { id: 'sa76602', brand: 'Polini', name: 'Hi-Speed Evolution 12,5°', price: 77, k: 1.12, eta: 1.003, top: 0.77, look: { col: 0xc9ccce }, info: 'Gleichmäßige Kennlinie, hohes Endtempo.' },
    { id: 'sa258206', brand: 'Stage6', name: 'Sport Pro MK2', price: 86.5, k: 1.14, eta: 1.005, top: 0.76, look: { col: 0x1a1b1d }, info: 'Für kräftige Siebziger.' },
    { id: 'sa79681', brand: 'Polini', name: 'Hi-Speed Evolution', price: 87, k: 1.12, eta: 1.004, top: 0.765, look: { col: 0xc9ccce }, info: 'Laufruhig, mit genau geführten Rollen.' },
    { id: 'sa25853', brand: 'Polini', name: 'Hi-Speed Kit', price: 112, k: 1.15, eta: 1.006, top: 0.76, look: { col: 0xd5d8da }, info: 'Komplett mit Riemen und Feder.' },
    { id: 'sa42347', brand: 'Stage6 R/T', name: 'Oversize', price: 129, k: 1.22, eta: 1.014, top: 0.73, look: { col: 0xe0670c, big: 1 }, info: 'Größere Scheiben, mehr Endtempo.' },
    { id: 'sa306709', brand: 'Malossi', name: 'MHR Overrange', price: 316, k: 1.26, eta: 1.02, top: 0.7, look: { col: 0xb3251c, big: 1 }, info: 'Kompletter Antrieb für Rennzylinder.' },
  ],
  kupplung: [
    { id: 'zpc0', brand: 'Piaggio', name: 'Serienkupplung', price: 0, cap: 6.6, look: { col: 0x6b5a3c, bell: 0x6a6d70 }, info: 'Drei kleine Backen. Schleift ab 70 ccm.' },
    { id: 'sa19509', brand: 'Polini', name: 'Speed Clutch 3G For Race', price: 71.99, cap: 14, look: { col: 0x1f4fa8, bell: 0x6a6d70 }, info: 'Einstellbar, für Rennzylinder mit 70 ccm.' },
    { id: 'sa31152', brand: 'Stage6', name: 'Torque Control MK2', price: 95, cap: 18, look: { col: 0xe0670c, bell: 0x6a6d70 }, info: 'Fein einstellbar, hält jeden Siebziger.' },
  ],
  getriebe: [
    { id: 'zpg0', brand: 'Piaggio', name: 'Serie', price: 0, i: 10.7, look: { col: 0x9a9da0 }, info: 'Kurz übersetzt, guter Antritt.' },
    { id: 'sa38647', brand: 'Polini', name: 'Sekundär 16/47', price: 82, i: 9.7, look: { col: 0xb8bbbe }, info: 'Der kleine Schritt zu mehr Endtempo.' },
    { id: 'sa58625', brand: 'Polini', name: 'Primär 15/38', price: 85, i: 8.7, look: { col: 0xb8bbbe }, info: 'Laut Händler 22,9 % länger als Serie.' },
    { id: 'sa23196', brand: 'Stage6', name: 'Primär 15/38', price: 95, i: 8.65, look: { col: 0xb8bbbe }, info: 'Für Motoren ab etwa 10 PS.' },
    { id: 'sa20829', brand: 'Polini', name: 'Sekundär 16/37', price: 79.5, i: 8.1, look: { col: 0xb8bbbe }, info: 'Sehr lang. Braucht richtig Leistung.' },
  ].map(g => ({ ...g, u: U })),
};

// Rollerkategorien der Aerox, die es auch an der Zip gibt, und eigene
export const mit = ['xesd', 'xdekor', 'xfelgen', 'xring', 'xreifen', 'xlenker', 'xvorbau', 'xgriffe', 'xspiegel', 'xlicht', 'xblinker', 'xfender', 'xbremse', 'xdaempfer', 'xsitz', 'xvd', 'xneon'];
export const kategorien = [
  { id: 'xhoch', name: 'Höherlegung', ex: true },
  { id: 'xluft', name: 'Lüfterabdeckung', ex: true },
  { id: 'xkick', name: 'Kickstarter', ex: true },
];
// Universelle Teile, die schon in der Aerox-Liste stehen
export const gemeinsam = new Set(`sa27604 sa281171 sa60128 sa281174 sa115551 sa282745 sa281530 sa282751 sa48033 sa21748 sa25069 sa20171 sa287355 sa20166 sa28561
  sa63495 sa63498 sa63492 sa54045 sa54082 sa54086 sa63488 sa26586 sa26585 sa26592 sa26587 sa26591 sa26595 sa26588 sa69587 sa69591 sa24014 sa32124 sa65777 sa31810 sa31813 sa19467 sa19470
  xspx sa80179 sa80185 sa295749 sa80131 xkz`.split(/\s+/));

export const optik = {
  lack: [{ id: 'zpl0', name: 'Rot', col: 0xc4131c, price: 0, metal: 0, swatch: 1 }],
  xdekor: [
    { id: 'zpd0', name: 'Zip Fast Rider', price: 0, look: 'fast' },
    { id: 'zpd1', name: 'Zip Schriftzug', price: 0, look: 'zip' },
    { id: 'zpd2', name: 'Ohne Aufkleber', price: 0, look: 'none' },
  ],
  xfelgen: [{ id: 'zpw0', name: 'Gussrad Serie', price: 0, look: { n: 5, col: 0xb4b7ba } }],
  xring: [
    { id: 'zpr0', name: 'Ohne Randaufkleber', price: 0 },
    { id: 'sa280391', brand: 'Stage6', name: 'Randaufkleber 10 Zoll Schwarz', price: 22, look: 0x131416, fix: 1 },
    { id: 'sa225897', brand: 'Stage6', name: 'Randaufkleber 10 Zoll Rot', price: 22, look: 0xd01a1a, fix: 1 },
    { id: 'sa225903', brand: 'Stage6', name: 'Randaufkleber 10 Zoll Grün', price: 22, look: 0x1fa03a, fix: 1 },
    { id: 'sa225906', brand: 'Stage6', name: 'Randaufkleber 10 Zoll Rosa', price: 22, look: 0xf0309a, fix: 1 },
    { id: 'sa225900', brand: 'Stage6', name: 'Randaufkleber 10 Zoll Blau', price: 28, look: 0x1a5ad0, fix: 1 },
    { id: 'sa225912', brand: 'Stage6', name: 'Randaufkleber 10 Zoll Gelb', price: 29, look: 0xf4d000, fix: 1 },
    { id: 'sa225915', brand: 'Stage6', name: 'Randaufkleber 10 Zoll Orange', price: 29, look: 0xf0701a, fix: 1 },
  ],
  xreifen: [
    { id: 'zpt0', name: 'Serie 100/80-10', price: 0, look: { tread: 'road' } },
    { id: 'sa53209', brand: 'Michelin', name: 'S1 100/80-10', price: 38, look: { tread: 'sport' } },
    { id: 'sa62908', brand: 'Continental', name: 'Twist', price: 46.01, look: { tread: 'road' } },
    { id: 'sa78745', brand: 'Mitas', name: 'Racing 100/90-10', price: 89, look: { tread: 'sport' } },
    { id: 'sa226845', brand: 'PMT', name: 'Slick 120/80-10 hinten', price: 123, look: { tread: 'slick', hinten: 1 } },
  ],
  xlenker: [{ id: 'zpb0', name: 'Serie mit Verkleidung', price: 0, fix: 1 }],
  xvorbau: [
    { id: 'zpva0', name: 'Vorbau schlicht schwarz', price: 0 },
    { id: 'sa32526', brand: 'STR8', name: 'Lenkeraufnahme Piaggio Alu', price: 32.5, look: { col: 0xb4b8bc, gerade: 1 } },
    { id: 'sa30977', brand: 'STR8', name: 'Lenkeraufnahme Piaggio Carbon-Look', price: 33, look: { carbon: 1, gerade: 1 }, fix: 1 },
    { id: 'sa28636', brand: 'STR8', name: 'Lenkeraufnahme Piaggio weiß', price: 37, look: { col: 0xf0f0ea, gerade: 1 } },
    { id: 'sa28633', brand: 'STR8', name: 'Lenkeraufnahme Piaggio schwarz', price: 38.5, look: { col: 0x1a1b1d, gerade: 1 } },
  ],
  xgriffe: [{ id: 'zpgr0', name: 'Griffe Serie', price: 0 }],
  xspiegel: [{ id: 'zpsp0', name: 'Spiegel Serie', price: 0 }],
  xlicht: [
    { id: 'zpj0', name: 'Scheinwerfer Fast Rider', price: 0 },
    { id: 'sa304597', name: 'Scheinwerfer Zip bis 2000', price: 26, look: 'alt', fix: 1 },
  ],
  xblinker: [{ id: 'zpk0', name: 'Blinker Serie', price: 0 }, { id: 'zpk1', name: 'Ohne Blinker', price: 0, look: 'none' }],
  xfender: [{ id: 'zpe0', name: 'Kotflügel Serie', price: 0 }, { id: 'zpe1', name: 'Ohne Kotflügel', price: 0, look: 'none', fix: 1 }],
  xbremse: [
    { id: 'zpo0', name: 'Scheibe Serie 155 mm', price: 0, look: { r: .0775 }, fix: 1 },
    { id: 'sa63823', name: 'Bremsscheibe 155 mm', price: 20.5, look: { r: .0775, loch: 1 }, fix: 1 },
    { id: 'sa65698', brand: 'Galfer', name: 'Wave-Scheibe 155 mm', price: 34, look: { r: .0775, wave: 1 }, fix: 1 },
    { id: 'sa79678', brand: 'Polini', name: 'Wave-Scheibe 155 mm', price: 57, look: { r: .0775, wave: 1, floating: 1 }, fix: 1 },
  ],
  xdaempfer: [
    { id: 'zpx0', name: 'Federbein Serie', price: 0 },
    { id: 'sa64448', brand: 'Forsa', name: '340 mm schwarz', price: 26, look: { col: 0x17181a, mm: -5 } },
    { id: 'sa77148', brand: 'Artek', name: 'K1 300 mm', price: 101, look: { col: 0x17181a, kopf: 0xc4140e, gas: 1, mm: 30 } },
    { id: 'sa80823', brand: 'Stage6 R/T', name: 'MK2 Upside Down', price: 455, look: { col: 0x2b2624, kopf: 0xf07810 } },
    { id: 'sa296418', brand: 'Stage6 R/T', name: 'Limited Edition 335 mm', price: 537, look: { col: 0x2b2624, kopf: 0xf07810, gas: 1 } },
  ],
  xhoch: [
    { id: 'zphl0', name: 'Ohne Höherlegung', price: 0 },
    { id: 'sa67792', name: 'Höherlegungssatz schwarz', price: 21, look: { col: 0x1a1b1d } },
    { id: 'sa67791', brand: 'Tun’R', name: 'Höherlegungssatz Alu', price: 25, look: { col: 0xb9bcbf } },
    { id: 'sa293079', brand: 'STR8', name: 'Höherlegungssatz CNC', price: 30, look: { col: 0x1a1b1d, logo: 1 } },
  ],
  xsitz: [
    { id: 'zpu0', name: 'Sitzbank Serie', price: 0, look: { col: 0x141517 } },
    { id: 'sa80559', name: 'Sitzbezug RST schwarz', price: 17.01, look: { col: 0x141517, riemen: 1 } },
    { id: 'sa80561', name: 'Sitzbezug Carbon-Look', price: 23, look: { col: 0x1b1c1e, carbon: 1 }, fix: 1 },
  ],
  xvd: [
    { id: 'zpn0', name: 'Variodeckel Serie', price: 0 },
    { id: 'sa284728', brand: 'Polini', name: 'Evolution schwarz', price: 157, look: { col: 0x17181a, cut: 1, logo: 'polini' } },
  ],
  xluft: [
    { id: 'zplu0', name: 'Lüfterabdeckung Serie', price: 0 },
    { id: 'sa77544', name: 'Sport mit Lufthutze', price: 7, look: 'sport' },
  ],
  xkick: [
    { id: 'zpki0', name: 'Kickstarter Serie', price: 0, fix: 1 },
    { id: 'sa64312', brand: 'RMS', name: 'Kickstarter chrom', price: 28, look: 0xf2f4f5, fix: 1 },
  ],
  xneon: [{ id: 'zpne0', name: 'Ohne LED-Streifen', price: 0 }],
  anbau: [{ id: 'zpbg', name: 'Haltebügel hinten', price: 0 }],
};
export const FRISCH = {
  build: { zylinder: 'zpz0', kopf: 'zph0', vergaser: 'zpv12', auspuff: 'zpa0', filter: 'zpf0', stutzen: 'zps0', zuendung: 'zpi0', vario: 'zpm0', kupplung: 'zpc0', getriebe: 'zpg0' },
  optik: { lack: 'zpl0' }, anbau: ['xkz', 'zpbg'], tune: { jet: 48, timing: 1.8, gewicht: 8.5 },
};
