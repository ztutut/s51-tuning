/* Sucht auf den öffentlichen Vinted-Suchseiten nach günstiger Markenkleidung und schreibt die besten Funde in eine JSON-Datei.
   Start: node deal-bot/bot.mjs deals.json
   Ohne Login, ohne Kauf, langsam, und bei einer Sperre hört er auf. */
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const MIN_GEWINN = 15, AUFSCHLAG = 0.4; // mindestens 15 € und 40 % auf die Kosten
const ABSCHLAG = 0.2;                   // verkauft wird meist unter dem Angebotspreis
const VERSAND = 3.5, MIN_VERGLEICHE = 20;
const SELTEN = 0.1;                     // nur das billigste Zehntel: Was viele so anbieten, ist der normale Preis und kein Deal
const PRO_SUCHE = 5;                    // nur die besten Funde je Suche
const PAUSE = 2500, TAG = 864e5, SPERRPAUSE = 6 * 36e5;

const WESTE = /weste|\bvest\b|gilet|sans manche|smanicato|bodywarmer|mouwloos|chaleco/;
// marke muss in Markenfeld und Titel stehen, muss im Titel: Vinted mischt viel Fremdes unter
export const SUCHEN = [
  ['Jacken', 'Arc\'teryx Beta und Alpha', 'Arcteryx Beta Jacke', /arc.?teryx/, /\b(beta|alpha)\b/, 'Wird oft gefälscht. Fotos der Nähte innen verlangen: Löst sich das Tape, ist sie nicht mehr dicht.'],
  ['Jacken', 'The North Face Nuptse', 'The North Face Nuptse 700', /north face/, /nuptse/, 'Wird sehr oft gefälscht. Fotos der Etiketten innen verlangen.', WESTE],
  ['Jacken', 'Woolrich Arctic Parka', 'Woolrich Arctic Parka', /woolrich/, /arctic|parka/, 'Reißverschluss, Fellkragen und Daunen zeigen lassen.'],
  ['Jacken', 'Carhartt Detroit Jacket', 'Carhartt Detroit Jacket', /carhartt/, /detroit/, 'Wird oft gefälscht oder umgenäht. Fotos von Etikett und Cordkragen verlangen.'],
  ['Jacken', 'Carhartt Active Jacket', 'Carhartt Active Jacket', /carhartt/, /active/, 'Bündchen und Reißverschluss müssen heil sein.', WESTE],
  ['Jacken', 'Barbour Wachsjacke', 'Barbour Wachsjacke', /barbour/, /wax|wachs|beaufort|bedale|ashby|ceree?\b|ciree|cerata/, 'Nach Rissen und Geruch fragen. Trockenes Wachs lässt sich erneuern, Risse nicht.', WESTE],
  ['Jacken', 'Patagonia Retro-X', 'Patagonia Retro X', /patagonia/, /retro/, 'Der Fleece darf nicht verfilzt sein.', WESTE],
  ['Jacken', 'Fjällräven Jacke G-1000', 'Fjällräven Jacke G-1000', /fjall ?raven/, /g.?1000|greenland|skogso|\bkeb\b/, 'Ellenbogen und Kragen auf dünne Stellen prüfen.', /weste|\bvest\b|gilet|hose|trouser|pantal|broek|byxor|rucksack/],
  ['Jacken', 'Napapijri Rainforest', 'Napapijri Rainforest', /napapijri/, /rainforest/, 'Reißverschluss und Bündchen zeigen lassen.'],
  ['Jacken', 'Levi\'s Trucker Jacke', 'Levis Trucker Jacke', /levi/, /trucker/, 'Alle Knöpfe da? Dunkle Waschungen gehen schneller weg.'],
  ['Pullover', 'Stone Island Sweatshirt', 'Stone Island Sweatshirt', /stone island/, /sweat|crewneck|pull|felpa|hood/, 'Wird sehr oft gefälscht. Foto von Aufnäher und Echtheitscode verlangen.'],
  ['Pullover', 'Arc\'teryx Fleece', 'Arcteryx Fleece', /arc.?teryx/, /fleece|covert|kyanite|delta|polaire|pile/, 'Knötchen und ausgeleierte Bündchen drücken den Preis.'],
  ['Pullover', 'Dale of Norway', 'Dale of Norway Pullover', /dale of norway/, /pullover|sweater|cardigan|strickjacke|jacke|pull\b|maglione|trui|vest\b|gilet/, 'Reine Wolle. Nach Mottenlöchern fragen und ob er zu heiß gewaschen wurde.', /mutze|hat\b|bonnet|stirnband|socke/],
  ['Pullover', 'Patagonia Better Sweater', 'Patagonia Better Sweater', /patagonia/, /better/, 'Knötchen an Ärmeln und Seiten drücken den Preis.', WESTE],
  ['Pullover', 'Ralph Lauren Zopfstrick', 'Ralph Lauren Zopfstrick Pullover', /ralph lauren/, /zopf|cable|torsad|trecc/, 'Reiter sauber gestickt? Bündchen dürfen nicht ausgeleiert sein.'],
  ['Pullover', 'Carhartt Hoodie', 'Carhartt Hoodie', /carhartt/, /hood|kapuz|capuche|cappuccio/, 'Auf Flecken und ausgeleierte Bündchen achten.'],
  ['Hosen', 'Carhartt Double Knee', 'Carhartt Double Knee', /carhartt/, /double.?knee|\bb0?1\b/, 'Getragener Look ist gefragt, Löcher im Schritt nicht. Maße in cm erfragen.', /short/],
  ['Hosen', 'Fjällräven Vidda Pro', 'Fjällräven Vidda Pro', /fjall ?raven/, /vidda/, 'Knie und Gesäß auf dünne Stellen prüfen.', /short/],
  ['Hosen', 'Arc\'teryx Gamma Hose', 'Arcteryx Gamma Pant', /arc.?teryx/, /gamma.*(pant|hose|broek)|(pant|hose|broek).*gamma/, 'Knie und Beinenden zeigen lassen.'],
  ['Hosen', 'Levi\'s 501', 'Levis 501 Jeans', /levi/, /501/, 'Alte Größen fallen klein aus. Maße in cm erfragen.', /short|rock|skirt|jupe/],
  ['Hemden', 'Ralph Lauren Oxford Hemd', 'Ralph Lauren Oxford Hemd', /ralph lauren/, /oxford/, 'Kragen und Manschetten auf Gelbstich und Abrieb prüfen.'],
  ['Schuhe', 'Red Wing Moc Toe', 'Red Wing Moc Toe', /red wing/, /moc|\b875\b/, 'Sohle und Ferse zeigen lassen. Rissiges Leder lässt sich nicht retten.'],
  ['Schuhe', 'Paraboot Michael und Chambord', 'Paraboot Michael', /paraboot/, /micha?el|chambord/, 'Sohle und Ferse zeigen lassen, sie lassen sich neu besohlen.'],
  ['Schuhe', 'New Balance 991v2', 'New Balance 991v2', /new balance/, /991 ?v2/, 'Wird gefälscht. Foto vom Etikett unter der Zunge verlangen.'],
  ['Schuhe', 'Salomon XT-6', 'Salomon XT-6', /salomon/, /xt.?6/, 'Profil und Ferse innen ansehen.'],
  ['Schuhe', 'Dr. Martens Made in England', 'Dr Martens Made in England', /martens/, /1460|1461|chelsea/, 'Prägung „Made in England“ auf der Sohle zeigen lassen.'],
  ['Schuhe', 'Birkenstock Boston', 'Birkenstock Boston', /birkenstock/, /boston/, 'Foto vom Fußbett verlangen: Tiefe Abdrücke drücken den Preis.', /\beva\b/],
].map(([art, name, suche, marke, muss, tipp, nicht]) => ({ art, name, suche, marke, muss, tipp, nicht }));

const SCHROTT = /\bstyle\b|rework|upcycl|inspired|repli[ck]|\brep\b|kopie|\bfake\b|defekt|kaputt|beschadigt|bastler|kinder|\bkids?\b|enfant|bambin|junior|\bboys?\b|\bgirls?\b|jungen|madchen|\d ?(jahre|ans|years|yrs|anni)\b|k rainforest|difett|defaut|defect|flecken|\btach|\btrous?\b|locher|macchi|\bstain|damage|beschadig|drop ?\d|patchwork|t(ee)?-?shirt|retouch|\bhut\b|\bhat\b|cappello|mutze|bonnet|schnursenkel|lacci|lacets|porte.?cles|poncho|anknopf|\blot/;
// Kindergrößen und sehr kleine Größen wird man schlecht wieder los
const KLEIN = /Jahre|Monate|\bX+S\b|^(1\d|2\d|3[0-5])([.,]\d)?$/;
const schlicht = s => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’´`]/g, '\'').toLowerCase();
const klartext = s => s.replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

/** Anzeigen aus einer Suchseite. Alles Wichtige steht im Bildtext: Titel, marke, zustand, größe, Preis, Preis mit Käuferschutz. */
export function lies(html) {
  const links = new Map([...html.matchAll(/href="(\/items\/(\d+)[\w-]*)/g)].map(m => [m[2], m[1]]));
  return [...html.matchAll(/<img src="(https:\/\/images\d*\.vinted\.net\/[^"]+)" alt="([^"]*)"[^>]*data-testid="product-item-id-(\d+)--image--img"/g)].flatMap(([, bild, alt, id]) => {
    const t = klartext(alt).match(/^(.*?)(?:, marke: (.*?))?(?:, zustand: (.*?))?(?:, größe: (.*?))?, (\d+\.\d\d)\s€, (\d+\.\d\d)\s€$/s);
    if (!t || !links.has(id)) return [];
    return [{ id, titel: t[1], marke: t[2] ?? '', zustand: t[3] ?? '', groesse: t[4] ?? '', preis: +t[5], mitSchutz: +t[6], bild: klartext(bild), link: 'https://www.vinted.de' + links.get(id) }];
  });
}

export function passt(a, s) {
  const titel = schlicht(a.titel);
  return s.marke.test(schlicht(a.marke)) && s.marke.test(titel) && s.muss.test(titel) && !s.nicht?.test(titel) && !SCHROTT.test(titel) && !KLEIN.test(a.groesse);
}

/** wert = mittlerer Angebotspreis, tief = Grenze zum billigsten Zehntel. Zu wenige Vergleiche: beides 0, also keine Deals. */
export function marktwert(anzeigen) {
  const p = anzeigen.map(a => a.preis).sort((a, b) => a - b), n = p.length;
  return n < MIN_VERGLEICHE ? { wert: 0, tief: 0, anzahl: n } : { wert: p[n >> 1], tief: p[Math.floor(n * SELTEN)], anzahl: n };
}

export function bewerte(a, { wert, tief }) {
  const vk = wert * (1 - ABSCHLAG), kosten = a.mitSchutz + VERSAND, gewinn = vk - kosten;
  return { vk, kosten, gewinn, lohnt: a.preis <= tief && gewinn >= Math.max(MIN_GEWINN, kosten * AUFSCHLAG), verdacht: a.preis < wert * 0.2 };
}

/** Höchster Anzeigenpreis, der sich lohnen kann: nur Filter für die Suche, genau rechnet bewerte(). */
export const kaufBis = ({ wert, tief }) => {
  const vk = wert * (1 - ABSCHLAG);
  return Math.floor(Math.min(tief, (Math.min(vk - MIN_GEWINN, vk / (1 + AUFSCHLAG)) - 0.7 - VERSAND) / 1.05));
};

const beste = (a, b) => a.verdacht - b.verdacht || b.gewinn - a.gewinn;

export class Sperre extends Error {}
export async function hole(suche, mehr) {
  await new Promise(r => setTimeout(r, PAUSE));
  const url = 'https://www.vinted.de/catalog?' + new URLSearchParams([['search_text', suche], ['currency', 'EUR'],
    ['status_ids[]', 6], ['status_ids[]', 1], ['status_ids[]', 2], ...mehr]); // nur neu (6, 1) und sehr gut (2)
  const r = await fetch(url, { headers: { 'user-agent': 'deal-finder/1.0', 'accept-language': 'de' }, signal: AbortSignal.timeout(30000) });
  if (r.status === 403 || r.status === 429) throw new Sperre(`Vinted lehnt ab (${r.status})`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return lies(await r.text());
}

export async function runde(alt, { holen = hole, jetzt = Date.now(), suchen = SUCHEN } = {}) {
  if (alt.sperre && jetzt - alt.sperre < SPERRPAUSE) return alt;
  const markt = { ...alt.markt }, deals = [], fertig = new Set(), seit = new Map((alt.deals ?? []).map(d => [d.id, d.seit]));
  let geprueft = 0, sperre;
  for (const s of suchen) {
    try {
      if (!(jetzt - markt[s.name]?.zeit < TAG)) {
        markt[s.name] = { ...marktwert((await holen(s.suche, [])).filter(a => passt(a, s))), zeit: jetzt };
      }
      const m = markt[s.name], bis = kaufBis(m);
      if (bis > 0) {
        const neu = await holen(s.suche, [['price_to', bis], ['order', 'newest_first']]);
        geprueft += neu.length;
        deals.push(...neu.filter(a => passt(a, s) && !deals.some(d => d.id === a.id)).map(a => ({ ...a, ...bewerte(a, m),
          name: s.name, art: s.art, tipp: s.tipp, wert: m.wert, anzahl: m.anzahl, seit: seit.get(a.id) ?? jetzt })).filter(d => d.lohnt).sort(beste).slice(0, PRO_SUCHE));
      }
      fertig.add(s.name);
    } catch (e) {
      console.log(`${s.name}: ${e.message}`);
      if (e instanceof Sperre) { sperre = jetzt; break; }
    }
  }
  // Was diesmal nicht durchsucht werden konnte, bleibt vom letzten Mal stehen
  deals.push(...(alt.deals ?? []).filter(d => suchen.some(s => s.name === d.name) && !fertig.has(d.name) && !deals.some(n => n.id === d.id)));
  // 0 Anzeigen insgesamt heißt: Vinted hat die Seite umgebaut, nicht: es gibt nichts
  const stand = geprueft ? jetzt : alt.stand;
  return { stand, sperre, geprueft, suchen: fertig.size, markt, deals: deals.sort(beste) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const datei = process.argv[2] ?? 'deals.json';
  let alt = {};
  try { alt = JSON.parse(await readFile(datei, 'utf8')); } catch { /* erster Lauf */ }
  const neu = await runde(alt);
  await writeFile(datei, JSON.stringify(neu));
  console.log(`${neu.suchen} von ${SUCHEN.length} Suchen, ${neu.geprueft} Anzeigen geprüft, ${neu.deals.length} Deals${neu.sperre ? ', gesperrt' : ''}`);
}
