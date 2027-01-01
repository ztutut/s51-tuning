// Start: node deal-bot/test.mjs (ohne Internet)
import assert from 'node:assert/strict';
import { lies, passt, marktwert, bewerte, kaufBis, runde, Sperre } from './bot.mjs';

const html = (id, text) => `<img src="https://images1.vinted.net/t/a/310x430/b.webp?s=1&amp;x=2" alt="${text}" class="c" data-testid="product-item-id-${id}--image--img"/><a href="/items/${id}-jacke?referrer=catalog">`;
const [a] = lies(html(7, 'Barbour &quot;Bedale&quot;, grün, marke: Barbour, zustand: Neu, mit Etikett, größe: EU 40, 54.99\u00a0€, 58.44\u00a0€') + html(8, 'ohne Preis'));
assert.deepEqual(a, { id: '7', titel: 'Barbour "Bedale", grün', marke: 'Barbour', zustand: 'Neu, mit Etikett', groesse: 'EU 40', preis: 54.99, mitSchutz: 58.44,
  bild: 'https://images1.vinted.net/t/a/310x430/b.webp?s=1&x=2', link: 'https://www.vinted.de/items/7-jacke' });
assert.equal(lies(html(9, 'Nur Titel, 5.00 €, 5.95 €'))[0].marke, '');

const s = { name: 'Barbour', art: 'Jacken', suche: 'x', marke: /barbour/, muss: /bedale/, tipp: 't' };
const anzeige = (id, preis, mehr) => ({ id, titel: 'Barbour Bedale', marke: 'Barbour', groesse: 'M', preis, mitSchutz: preis * 1.05 + 0.7, ...mehr });
assert.ok(passt(a, s));
for (const mehr of [{ titel: 'Barbour Bedale Kinder' }, { titel: 'Wachsjacke Bedale' }, { marke: 'Zara' }, { groesse: '12 Jahre / 152' }, { groesse: 'XXS' }, { groesse: '34.5' }])
  assert.ok(!passt(anzeige('1', 1, mehr), s), JSON.stringify(mehr));
for (const groesse of ['L', 'EU 36', '42.5', 'W32 | DE 48']) assert.ok(passt(anzeige('1', 1, { groesse }), s), groesse);

const markt = Array.from({ length: 30 }, (_, i) => anzeige(`m${i}`, i < 4 ? 60 : 100));
const m = marktwert(markt);
assert.deepEqual(m, { wert: 100, tief: 60, anzahl: 30 });
assert.ok(kaufBis(marktwert(markt.slice(0, 19))) <= 0); // zu wenige Vergleiche: nichts suchen
assert.ok(bewerte(anzeige('1', 30), m).lohnt && !bewerte(anzeige('1', 30), { ...m, tief: 20 }).lohnt && !bewerte(anzeige('1', 55), m).lohnt);
assert.ok(bewerte(anzeige('1', 15), m).verdacht);

let abrufe = 0;
const holen = async (_, mehr) => { abrufe++; return mehr.length ? [anzeige('billig', 15), anzeige('gut', 30), anzeige('geht', 40), anzeige('teuer', 55)] : markt; };
const eins = await runde({}, { holen, jetzt: 1000, suchen: [s] });
assert.deepEqual(eins.deals.map(d => d.id), ['gut', 'geht', 'billig']); // Verdächtiges ans Ende
const zwei = await runde(eins, { holen, jetzt: 2000, suchen: [s] });
assert.equal(abrufe, 3); // Marktwert nur einmal am Tag holen
assert.equal(zwei.deals[0].seit, 1000);

const zu = await runde(zwei, { holen: async () => { abrufe++; throw new Sperre('403'); }, jetzt: 3000, suchen: [s, { ...s, name: 'Zwei' }] });
assert.ok(abrufe === 4 && zu.sperre === 3000 && zu.stand === 2000 && zu.deals.length === 3); // sofort aufhören, alte Funde behalten
assert.equal(await runde(zu, { holen, jetzt: 4000, suchen: [s] }), zu); // und Pause machen
const weiter = await runde(zu, { holen, jetzt: 3000 + 7 * 36e5, suchen: [s] });
assert.ok(!weiter.sperre && weiter.deals.length === 3);
console.log('ok');
