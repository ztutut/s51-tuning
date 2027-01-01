/* Was sich lohnt und wie gerechnet wird. vk = geschätzter Verkaufspreis gebraucht in sehr gutem Zustand, auf der Seite änderbar. */
export const TEILE = [
  ['Jacken', 'Arc\'teryx Beta Jacke', 180, 'Fotos der Nähte innen verlangen: Löst sich das Tape, ist sie nicht mehr dicht. Wird oft gefälscht.'],
  ['Jacken', 'The North Face Nuptse 700', 130, 'Daunen müssen gleichmäßig verteilt sein. Wird sehr oft gefälscht, Etiketten zeigen lassen.'],
  ['Jacken', 'Carhartt Detroit Jacket', 90, 'Cordkragen, Futter und Reißverschluss müssen heil sein. Leichte Gebrauchsspuren stören kaum.'],
  ['Jacken', 'Barbour Wachsjacke', 90, 'Nach Rissen und Geruch fragen. Trockenes Wachs lässt sich erneuern, Risse nicht.'],
  ['Jacken', 'Patagonia Retro-X', 85, 'Der Fleece darf nicht verfilzt sein. Bündchen und Brusttasche genau ansehen.'],
  ['Jacken', 'Fjällräven Jacke G-1000', 70, 'Ellenbogen und Kragen auf dünne Stellen prüfen.'],
  ['Jacken', 'Levi\'s Trucker Jacke', 40, 'Alle Knöpfe da? Dunkle Waschungen gehen schneller weg.'],
  ['Pullover', 'Stone Island Sweatshirt', 90, 'Foto vom Aufnäher und Echtheitscode verlangen. Wird sehr oft gefälscht.'],
  ['Pullover', 'Dale of Norway Pullover', 55, 'Reine Wolle. Nach Mottenlöchern fragen und ob er je zu heiß gewaschen wurde.'],
  ['Pullover', 'Patagonia Better Sweater', 45, 'Knötchen an Ärmeln und Seiten drücken den Preis.'],
  ['Pullover', 'Ralph Lauren Zopfstrick Pullover', 45, 'Reiter sauber gestickt? Kragen und Bündchen dürfen nicht ausgeleiert sein.'],
  ['Pullover', 'Kaschmir Pullover 100%', 40, 'Foto vom Materialetikett verlangen. „Kaschmir-Mix“ ist deutlich weniger wert.'],
  ['Pullover', 'Carhartt Hoodie', 40, 'Auf Flecken und ausgeleierte Bündchen achten.'],
  ['Hosen', 'Carhartt Double Knee', 65, 'Getragener Look ist gefragt, Löcher im Schritt nicht. Maße in cm erfragen.'],
  ['Hosen', 'Fjällräven Vidda Pro', 60, 'Knie und Gesäß auf dünne Stellen prüfen.'],
  ['Hosen', 'Levi\'s 501 Made in USA', 45, 'Etikett innen zeigen lassen. Alte Größen fallen klein aus, Maße in cm erfragen.'],
  ['Hemden', 'Pendleton Wollhemd', 45, 'Reine Wolle. Nach Mottenlöchern und Einlaufen fragen.'],
  ['Hemden', 'Ralph Lauren Oxford Hemd', 32, 'Kragen und Manschetten auf Gelbstich und Abrieb prüfen.'],
  ['Schuhe', 'Red Wing Moc Toe', 130, 'Sohle und Ferse zeigen lassen. Sie lassen sich neu besohlen, rissiges Leder nicht retten.'],
  ['Schuhe', 'Salomon XT-6', 80, 'Profil und Ferse innen ansehen. Ohne Karton ist kein Problem.'],
  ['Schuhe', 'Dr. Martens 1460 Made in England', 80, 'Prägung „Made in England“ auf der Sohle zeigen lassen.'],
  ['Schuhe', 'Birkenstock Boston', 65, 'Foto vom Fußbett: Tiefe Abdrücke drücken den Preis.'],
].map(([art, name, vk, tipp]) => ({ art, name, vk, tipp }));

const AUFSCHLAG = 0.4; // so viel Gewinn auf die Kosten muss mindestens drin sein
const kosten = (preis, versand) => preis + 0.7 + preis * 0.05 + versand; // ca. Käuferschutz auf Vinted

export function pruefe(preis, vk, { gewinn: min, versand }) {
  const k = kosten(preis, versand), gewinn = vk - k;
  return { kosten: k, gewinn, lohnt: gewinn >= Math.max(min, k * AUFSCHLAG), verdacht: preis < vk * 0.25 };
}

/** Höchster Kaufpreis in ganzen Euro, der sich noch lohnt (0 = lohnt nie). */
export const kaufBis = (vk, { gewinn, versand }) =>
  Math.max(0, Math.floor((Math.min(vk - gewinn, vk / (1 + AUFSCHLAG)) - 0.7 - versand) / 1.05));

/** Neueste Anzeigen bis zum Höchstpreis, nur neu (6, 1) oder sehr gut (2). */
export const vintedLink = (name, bis) => 'https://www.vinted.de/catalog?' + new URLSearchParams([
  ['search_text', name], ['price_to', bis], ['currency', 'EUR'], ['order', 'newest_first'],
  ['status_ids[]', 6], ['status_ids[]', 1], ['status_ids[]', 2]]);

export const ebayLink = name => 'https://www.ebay.de/sch/i.html?' + new URLSearchParams({ _nkw: name, LH_Sold: 1, LH_Complete: 1 });
