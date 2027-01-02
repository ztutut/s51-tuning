// Start: node deal-bot/test.mjs (ohne Internet)
import assert from 'node:assert/strict';
import { lies, passt, marktwert, bewerte, kaufBis, klasse, liesAnzeige, qualitaet, runde, Sperre, SUCHEN } from './bot.mjs';

/* Suchseite */
const karte = (id, text) => `<img src="https://images1.vinted.net/t/a/310x430/b.webp?s=1&amp;x=2" alt="${text}" class="c" data-testid="product-item-id-${id}--image--img"/><a href="/items/${id}-schuh?referrer=catalog">`;
const [a] = lies(karte(7, 'Nike &quot;Dunk&quot; Low, grün, marke: Nike, zustand: Neu, mit Etikett, größe: 42.5, 54.99\u00a0€, 58.44\u00a0€') + karte(8, 'ohne Preis'));
assert.deepEqual(a, { id: '7', titel: 'Nike "Dunk" Low, grün', marke: 'Nike', zustand: 'Neu, mit Etikett', groesse: '42.5', preis: 54.99, mitSchutz: 58.44,
  bild: 'https://images1.vinted.net/t/a/310x430/b.webp?s=1&x=2', link: 'https://www.vinted.de/items/7-schuh' });

const dunk = SUCHEN.find(s => s.name === 'Nike Dunk Low'), finde = n => SUCHEN.find(s => s.name === n);
const paar = (id, preis, mehr) => ({ id, titel: 'Nike Dunk Low Panda', marke: 'Nike', groesse: '42', zustand: 'Sehr gut', preis, mitSchutz: preis * 1.05 + 0.7, link: `/${id}`, ...mehr });
assert.ok(passt(a, dunk));
for (const mehr of [{ titel: 'Nike SB Dunk Low' }, { titel: 'Nike Dunk Low GS' }, { titel: 'Poster Nike Dunk Low' }, { titel: 'Nike Dunk Low Replica' }, { marke: 'Zara' }, { groesse: '28' }, { groesse: 'M' }, { groesse: '' }])
  assert.ok(!passt(paar('1', 1, mehr), dunk), JSON.stringify(mehr));
for (const [n, marke, ja, nein] of [['Nike Air Max 1', 'Nike', 'Nike Air Max 1 Premium', 'Nike Air Max 15'], ['Air Jordan 1 High', 'Jordan', 'Air Jordan 1 Retro High OG', 'Air Jordan 1 Low OG'], ['Air Jordan 4', 'Nike', 'Jordan Retro 4 Bred', 'Air Jordan 1 Gr. 44']]) {
  assert.ok(passt(paar('1', 1, { marke, titel: ja }), finde(n)), ja);
  assert.ok(!passt(paar('1', 1, { marke, titel: nein }), finde(n)), nein);
}
assert.equal(new Set(SUCHEN.map(s => s.name)).size, SUCHEN.length);

/* Vergleich */
const markt = Array.from({ length: 30 }, (_, i) => paar(`m${i}`, i < 6 ? 60 : 100)), m = marktwert(markt);
assert.deepEqual([m.wert, m.tief, m.proben.length, m.proben[0]], [100, 60, 30, [60, '42', 'm0']]);
assert.ok(kaufBis(marktwert(markt.slice(0, 14))) <= 0); // zu wenige Vergleiche: nichts suchen
assert.ok(bewerte(paar('1', 30), m).lohnt && !bewerte(paar('1', 30), { ...m, tief: 20 }).lohnt && !bewerte(paar('1', 55), m).lohnt);
assert.ok(!bewerte(paar('1', 45), m, 30).lohnt); // teurer Versand frisst den Gewinn
assert.deepEqual([klasse(a), klasse(paar('1', 1))], ['neu', 'gut']);

/* Einzelne Anzeige */
const seite = ({ text = 'Schöner Schuh in Größe 42, bei Fragen gern melden', fotos = 3, alter = '3 Tagen', da = true, kategorie = 'Herren Sneaker', sterne = '4.9', zahl = 50 } = {}) =>
  `<script type="application/ld+json">{"@type":"Product","category":"${kategorie}","description":${JSON.stringify(text)},"offers":{"availability":"${da ? 'InStock' : 'OutOfStock'}"}}</script>`
  + Array.from({ length: fotos }, (_, i) => `<div data-testid="item-photo-${i + 1}"><img data-testid="item-photo-${i + 1}--img"/></div>`).join('')
  + `<div itemProp="upload_date"><span class="x">${alter}</span></div><span data-testid="item-shipping-banner-price">ab 6,19 €</span>`
  + (sterne ? `<div aria-label="Mitglied mit ${sterne} von 5 Sternen bewertet"><span></span></div><span>${zahl}</span>` : '');
assert.deepEqual(liesAnzeige(seite()), { da: true, kategorie: 'Herren Sneaker', text: 'Schöner Schuh in Größe 42, bei Fragen gern melden', fotos: 3, tage: 3, versand: 6.19, sterne: 4.9, bewertungen: 50 });
for (const [alter, tage] of [['5 Monaten', 150], ['7 Wochen', 49], ['einem Tag', 1], ['3 h', 0], ['35 Min.', 0], ['1 Jahr', 365], ['', null]]) assert.equal(liesAnzeige(seite({ alter })).tage, tage, alter);
const q = (mehr, zustand = 'Sehr gut') => qualitaet(zustand, liesAnzeige(seite(mehr)));
assert.deepEqual(q(), { raus: null, punkte: 6, gut: ['Verkäufer sehr gut bewertet'], schlecht: [] });
assert.deepEqual(q({ text: 'Nur einmal getragen, mit OVP und Rechnung', fotos: 5 }, 'Neu, mit Etikett').punkte, 10);
for (const [text, grund] of [['Sohle löst sich vorne', 'kaputt'], ['petit trou sur le côté', 'kaputt'], ['Ist eine 1:1 Replica', 'Fälschung'], ['Achtung, nicht original!', 'Fälschung'], ['Starke Flecken, Sohle abgelaufen und vergilbt', 'Qualität zu schlecht']])
  assert.equal(q({ text }).raus, grund, text);
for (const text of ['Keine Flecken oder Löcher, kein Fake, 100 % original', 'Senza difetti, mai usate, originali', 'No stains, no holes, never worn', 'Colour: yellow and white, authentic', 'Sohlen kaum abgelaufen, sehen neu aus']) {
  assert.equal(q({ text }).raus, null, text); assert.deepEqual(q({ text }).schlecht, [], text);
}
assert.deepEqual(q({ text: 'Petit défaut sur la semelle, voir photo' }).schlecht, ['Kleine Fehler']);
assert.ok(!q({ text: 'Senza scatola, ottime condizioni' }).gut.includes('Mit Originalkarton'));
assert.equal(q({ alter: '2 Monaten' }).raus, 'steht zu lange');
assert.equal(q({ da: false }).raus, 'verkauft');
assert.equal(q({ sterne: '3.9' }).raus, 'Verkäufer schlecht bewertet');
assert.deepEqual(q({ sterne: null }).schlecht, ['Verkäufer ohne Bewertungen']);

/* Uhren */
const prx = finde('Tissot PRX Quarz'), uhr = (titel, mehr) => paar('1', 1, { titel, marke: 'Tissot', groesse: '39–42 mm', ...mehr });
for (const t of ['Tissot PRX', 'Montre Tissot PRX bracelet acier', 'Tissot PRX mit Lederarmband und Box', 'Montre homme Tissot PRX montre bracelet']) assert.ok(passt(uhr(t), prx), t);
for (const t of ['Tissot PRX Armband', 'Bracelet Tissot PRX', 'Scatola Tissot PRX', 'Tissot PRX custom mod', 'Tissot PRX defekt', 'Tissot PRX läuft nicht', 'Maglia Tissot PRX', 'Quadrante originale Tissot PRX', 'Protection de verre Tissot PRX', 'Tissot PRX Armband schwarz', 'Manuel d’instruction Tissot PRX', 'Tissot PRX Damenuhr', 'Tissot PRX Powermatic 80']) assert.ok(!passt(uhr(t), prx), t);
assert.ok(passt(uhr('Orient Bambino 38mm', { marke: 'ORIENT' }), finde('Orient Bambino')) && !passt(uhr('Tissot PRX', { groesse: 'Bis 30 mm' }), prx));
assert.ok(passt(uhr('Tissot PRX', { groesse: '' }), prx) && !passt(uhr('Tissot PRX', { groesse: 'M' }), prx));
const u = text => qualitaet('Sehr gut', liesAnzeige(seite({ text, kategorie: 'Herren Uhren' })), 'Uhren');
assert.deepEqual(u('Full Set mit Box und Papieren, Rechnung vorhanden, läuft einwandfrei').gut, ['Mit Box', 'Mit Papieren', 'Mit Kaufbeleg', 'Verkäufer sehr gut bewertet']);
assert.deepEqual(u('Kleine Kratzer am Gehäuse, Batterie leer, sonst top').schlecht, ['Kratzer', 'Batterie leer']);
assert.deepEqual(u('Keine Kratzer, neue Batterie, läuft super').schlecht, []);
for (const t of ['Die Uhr läuft leider nicht', 'Ne fonctionne plus, pour pièces', 'Orologio non funziona', 'Not working, for parts']) assert.equal(u(t).raus, 'kaputt', t);
assert.deepEqual([u('Schöne Uhr, Armband ist nicht original').raus, u('Schöne Uhr, Armband ist nicht original').schlecht], [null, ['Band nicht original']]);
for (const t of ['Ich verkaufe das Armband für die Moonswatch', 'Verkaufe ein originales Edelstahlarmband von Tissot', 'Verkaufe neues Ersatzband für die GA 2100', 'Je vends un manuel d’instruction']) assert.equal(u(t).raus, 'nur Zubehör', t);
for (const t of ['Ich verkaufe meine Tissot PRX Armbanduhr mit Ersatzgliedern für das Armband', 'Je vends ma montre avec bracelet acier et boîte']) assert.equal(u(t).raus, null, t);
assert.deepEqual(marktwert([...Array(20)].map((_, i) => paar(String(i), i < 4 ? 10 : 200)), 0.3).proben.length, 16);
assert.equal(u('Ist nicht original, gute Kopie').raus, 'Fälschung');
assert.equal(qualitaet('Sehr gut', liesAnzeige(seite({ kategorie: 'Elektronik Ersatzbänder' })), 'Uhren').raus, 'falsche Kategorie');
assert.equal(qualitaet('Sehr gut', liesAnzeige(seite({ kategorie: 'Kinder Sneaker zum Schnüren' }))).raus, 'falsche Kategorie');

/* Ganze Runde */
const alt2 = p => `Nike Dunk Low Panda, marke: Nike, zustand: Sehr gut, größe: 42, ${p.toFixed(2)}\u00a0€, ${(p * 1.05 + 0.7).toFixed(2)}\u00a0€`;
const aufrufe = [];
const holen = async url => {
  aufrufe.push(url);
  if (url.includes('/items/')) return seite(url.includes('/12-') ? { text: 'Hat ein Loch' } : {});
  if (url.includes('price_to')) return karte(11, alt2(30)) + karte(12, alt2(28)) + karte(13, alt2(15)) + karte(14, alt2(90));
  return markt.map((x, i) => karte(100 + i, alt2(x.preis))).join('');
};
const eins = await runde({ version: 1, sperre: 999, deals: [{ name: 'Nike Dunk Low' }] }, { holen, jetzt: 1000, suchen: [dunk] });
assert.deepEqual(eins.deals.map(d => [d.id, d.verdacht]), [['11', false], ['13', true]]); // Kaputtes raus, Verdächtiges ans Ende
assert.equal(aufrufe.length, 6); // 2 Vergleiche, 1 Suche, 3 Anzeigen
const zwei = await runde(eins, { holen, jetzt: 2000, suchen: [dunk] });
assert.equal(aufrufe.length, 7); // Vergleich nur täglich, Anzeigen nur einmal öffnen
assert.deepEqual([zwei.deals.length, zwei.deals[0].seit], [2, 1000]);
let gesperrt = 0;
const zu = await runde(zwei, { holen: async () => { gesperrt++; throw new Sperre('403'); }, jetzt: 3000, suchen: [dunk, { ...dunk, name: 'Zwei' }] });
assert.deepEqual([gesperrt, zu.sperre, zu.stand, zu.deals.length, Object.keys(zu.anzeigen).length], [1, 3000, 2000, 2, 2]); // sofort aufhören, alte Funde behalten
assert.equal(await runde(zu, { holen, jetzt: 4000, suchen: [dunk] }), zu); // und Pause machen
assert.equal((await runde(zu, { holen, jetzt: 3000 + 7 * 36e5, suchen: [dunk] })).deals.length, 2);
const uhrText = p => `Tissot PRX, marke: Tissot, zustand: Sehr gut, größe: 39–42 mm, ${p.toFixed(2)}\u00a0€, ${(p * 1.05 + 0.7).toFixed(2)}\u00a0€`;
const uhren = await runde({}, { jetzt: 1000, suchen: [prx], holen: async url => url.includes('/items/') ? seite({ kategorie: 'Herren Uhren' })
  : url.includes('price_to') ? karte(1, uhrText(50)) + karte(2, uhrText(90)) : [...Array(20)].map((_, i) => karte(100 + i, uhrText(200 + i))).join('') });
assert.deepEqual(uhren.deals.map(d => [d.id, d.bereich, d.art]), [['2', 'Uhren', 'Tissot']]); // 50 € ist zu billig für eine ganze Uhr
console.log('ok');
