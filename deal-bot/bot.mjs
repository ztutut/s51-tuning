/* Sucht auf den öffentlichen Vinted-Seiten nach günstigen Sneakern, vergleicht sie mit ähnlichen Angeboten,
   prüft die Qualität anhand der Anzeige und schreibt die besten Funde in eine JSON-Datei.
   Start: node deal-bot/bot.mjs deals.json
   Ohne Login, ohne Kauf, langsam, und bei einer Sperre hört er auf. */
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const VERSION = 2;                      // Aufbau der JSON-Datei, ältere werden verworfen
const MIN_GEWINN = 15, AUFSCHLAG = 0.4; // mindestens 15 € und 40 % auf die Kosten
const ABSCHLAG = 0.2;                   // verkauft wird meist unter dem Angebotspreis
const VERSAND = 5.5;                    // nur bis der echte Versandpreis aus der Anzeige bekannt ist
const MIN_VERGLEICHE = 15;
const SELTEN = 0.15;                    // nur die billigsten 15 %: Was viele so anbieten, ist der normale Preis und kein Deal
const MAX_TAGE = 30;                    // steht es länger online, wollte es zu dem Preis niemand
const MIN_QUALITAET = 4;
const PRO_SUCHE = 8, NEU_GEPRUEFT = 4;  // Funde je Modell, und wie viele Anzeigen davon pro Lauf neu geöffnet werden
const PAUSE = 2000, TAG = 864e5, SPERRPAUSE = 6 * 36e5;

const TIPPS = {
  Nike: 'Foto vom Etikett innen mit Modellnummer verlangen und die Nummer mit Bildern im Netz vergleichen.',
  Jordan: 'Wird sehr oft gefälscht. Fotos vom Etikett innen, vom Karton und der Sohle verlangen.',
  adidas: 'Foto vom Etikett an der Zunge verlangen: Linker und rechter Schuh haben verschiedene Nummern.',
  'New Balance': 'Foto vom Etikett an der Zunge und der Sohle verlangen.',
  Asics: 'Foto vom Etikett an der Zunge verlangen und das Gel an der Ferse genau ansehen.',
  Salomon: 'Profil und Ferse innen zeigen lassen.',
  Weitere: 'Fotos von Sohle, Ferse innen und Etikett verlangen.',
};
// marke muss im Markenfeld stehen, modell im Titel: Vinted mischt viel Fremdes unter
const NIKE = /nike/, JORDAN = /jordan|nike/, ADIDAS = /adidas/, NB = /new balance/, ASICS = /asics/;
export const SUCHEN = [
  ['Nike', 'Nike Dunk Low', NIKE, /dunk.*low|low.*dunk/, /\bsb\b/],
  ['Nike', 'Nike SB Dunk', NIKE, /\bsb\b.*dunk|dunk.*\bsb\b/],
  ['Nike', 'Nike Air Max 1', NIKE, /air ?max ?1\b/],
  ['Nike', 'Nike Air Max 90', NIKE, /air ?max ?90/],
  ['Nike', 'Nike Air Max 95', NIKE, /air ?max ?95/],
  ['Nike', 'Nike Air Max 97', NIKE, /air ?max ?97/],
  ['Nike', 'Nike Air Max Plus TN', NIKE, /air ?max ?plus|\btn\b/],
  ['Nike', 'Nike Zoom Vomero 5', NIKE, /vomero ?5/],
  ['Nike', 'Nike P-6000', NIKE, /p.?6000/],
  ['Nike', 'Nike Shox TL', NIKE, /shox/],
  ['Jordan', 'Air Jordan 1 High', JORDAN, /jordan ?1\b.*(high|\bog\b)|(high|\bog\b).*jordan ?1\b/, /\blow\b|\bmid\b/],
  ['Jordan', 'Air Jordan 1 Low', JORDAN, /jordan ?1\b.*low|low.*jordan ?1\b/],
  ['Jordan', 'Air Jordan 3', JORDAN, /jordan ?(retro ?)?3\b/],
  ['Jordan', 'Air Jordan 4', JORDAN, /jordan ?(retro ?)?4\b/],
  ['adidas', 'adidas Samba OG', ADIDAS, /samba/],
  ['adidas', 'adidas Gazelle Indoor', ADIDAS, /gazelle/],
  ['adidas', 'adidas Handball Spezial', ADIDAS, /spezial/],
  ['adidas', 'adidas Campus 00s', ADIDAS, /campus/],
  ['adidas', 'adidas Yeezy Boost 350', /adidas|yeezy/, /350/],
  ['New Balance', 'New Balance 550', NB, /\b550\b/],
  ['New Balance', 'New Balance 2002R', NB, /2002 ?r/],
  ['New Balance', 'New Balance 1906R', NB, /1906/],
  ['New Balance', 'New Balance 9060', NB, /9060/],
  ['New Balance', 'New Balance 990', NB, /\b990/],
  ['Asics', 'Asics Gel Kayano 14', ASICS, /kayano ?14/],
  ['Asics', 'Asics Gel 1130', ASICS, /1130/],
  ['Asics', 'Asics GT 2160', ASICS, /2160/],
  ['Asics', 'Asics Gel NYC', ASICS, /\bnyc\b/],
  ['Salomon', 'Salomon XT-6', /salomon/, /xt.?6/],
  ['Salomon', 'Salomon ACS Pro', /salomon/, /\bacs\b/],
  ['Weitere', 'Onitsuka Tiger Mexico 66', /onitsuka|asics/, /mexico ?66/],
  ['Weitere', 'Puma Speedcat', /puma/, /speed ?cat/],
  ['Weitere', 'Autry Medalist', /autry/, /medalist/],
  ['Weitere', 'Golden Goose Superstar', /golden goose/, /super ?star/],
  ['Weitere', 'Common Projects Achilles', /common projects/, /achilles/],
].map(([art, name, marke, modell, nicht]) => ({ art, name, marke, modell, nicht, tipp: TIPPS[art] }));

const schlicht = s => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’´`]/g, '\'').toLowerCase();
const klartext = s => s.replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(n))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

/* ---- Suchseite ---- */

/** Anzeigen aus einer Suchseite. Alles Wichtige steht im Bildtext: Titel, marke, zustand, größe, Preis, Preis mit Käuferschutz. */
export function lies(html) {
  const links = new Map([...html.matchAll(/href="(\/items\/(\d+)[\w-]*)/g)].map(m => [m[2], m[1]]));
  return [...html.matchAll(/<img src="(https:\/\/images\d*\.vinted\.net\/[^"]+)" alt="([^"]*)"[^>]*data-testid="product-item-id-(\d+)--image--img"/g)].flatMap(([, bild, alt, id]) => {
    const t = klartext(alt).match(/^(.*?)(?:, marke: (.*?))?(?:, zustand: (.*?))?(?:, größe: (.*?))?, (\d+\.\d\d)\s€, (\d+\.\d\d)\s€$/s);
    if (!t || !links.has(id)) return [];
    return [{ id, titel: t[1], marke: t[2] ?? '', zustand: t[3] ?? '', groesse: t[4] ?? '', preis: +t[5], mitSchutz: +t[6], bild: klartext(bild), link: 'https://www.vinted.de' + links.get(id) }];
  });
}

const KINDER = /kinder|\bkids?\b|enfant|garcon|fille\b|bambin|junior|\bboys?\b|\bgirls?\b|toddler|\bbaby|\b(gs|td|ps)\b/;
const ANDERES = /poster|anhanger|porte.?cles|\blego\b|schnursenkel|\blaces\b|lacets|lacci|einlegesohle|insole|nur (der )?karton|box only|only box|scatola vuota|golf|cleat|custom|\blot\b/;
const FALSCH = /repli[ck]|\brep\b|\breps\b|\bfakes?\b|\b1 ?: ?1\b|inspired|kopie|\bcopy\b|mirror quality|\bua\b/;

/** Passt die Anzeige zum gesuchten Modell, und ist es ein Paar in Erwachsenengröße? */
export function passt(a, s) {
  const titel = schlicht(a.titel), groesse = Number(a.groesse.replace(',', '.'));
  return s.marke.test(schlicht(a.marke)) && s.modell.test(titel) && !s.nicht?.test(titel) && groesse >= 36 && groesse <= 49
    && ![KINDER, ANDERES, FALSCH, KAPUTT].some(r => r.test(titel));
}

/* ---- Vergleich mit anderen Angeboten ---- */

export const klasse = a => a.zustand.startsWith('Neu') ? 'neu' : 'gut'; // neue Paare kosten deutlich mehr als getragene

/** wert = mittlerer Angebotspreis, tief = Grenze zu den billigsten. proben braucht die Seite für den Preisvergleich. */
export function marktwert(anzeigen) {
  const proben = anzeigen.map(a => [a.preis, a.groesse, a.id]).sort((a, b) => a[0] - b[0]), n = proben.length;
  return n < MIN_VERGLEICHE ? { wert: 0, tief: 0, proben } : { wert: proben[n >> 1][0], tief: proben[Math.floor(n * SELTEN)][0], proben };
}

export function bewerte(a, { wert, tief }, versand = VERSAND) {
  const vk = wert * (1 - ABSCHLAG), kosten = a.mitSchutz + versand, gewinn = vk - kosten;
  return { vk, kosten, gewinn, lohnt: a.preis <= tief && gewinn >= Math.max(MIN_GEWINN, kosten * AUFSCHLAG) };
}

/** Höchster Anzeigenpreis, der sich lohnen kann: nur Filter für die Suche, genau rechnet bewerte(). */
export const kaufBis = ({ wert, tief }) => {
  const vk = wert * (1 - ABSCHLAG);
  return Math.floor(Math.min(tief, (Math.min(vk - MIN_GEWINN, vk / (1 + AUFSCHLAG)) - 0.7 - VERSAND) / 1.05));
};

/* ---- Qualität aus der einzelnen Anzeige ---- */

const TAGE = { Sek: 0, Min: 0, h: 0, Tag: 1, Woche: 7, Monat: 30, Jahr: 365 };

export function liesAnzeige(html) {
  let produkt = {};
  for (const [, j] of html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)) {
    try { const o = JSON.parse(j); if (o['@type'] === 'Product') produkt = o; } catch { /* anderes Skript */ }
  }
  const alter = html.match(/itemProp="upload_date"><span[^>]*>([^<]+)</)?.[1] ?? '';
  const einheit = Object.keys(TAGE).find(e => new RegExp(`(^|\\s)${e}`).test(alter)); // "35 Min.", "3 h", "7 Wochen"
  const [, sterne, rest] = html.match(/aria-label="Mitglied mit ([\d.]+) von 5 Sternen bewertet"(.{0,9000})/s) ?? [];
  return {
    da: produkt.offers?.availability === 'InStock',
    text: produkt.description ?? '',
    fotos: new Set([...html.matchAll(/data-testid="item-photo-(\d+)"/g)].map(m => m[1])).size,
    tage: einheit ? (parseInt(alter) || 1) * TAGE[einheit] : null,
    versand: Number(html.match(/item-shipping-banner-price">\D*(\d+,\d\d)/)?.[1].replace(',', '.')) || null,
    sterne: sterne ? Number(sterne) : null,
    bewertungen: Number(rest?.match(/>(\d+)</)?.[1] ?? 0),
  };
}

// Beschreibungen kommen auf Deutsch, Englisch, Französisch, Italienisch, Niederländisch und Spanisch
const VERNEINT = /\b(kein\w*|ohne|nicht|no|not|non|without|sans|aucun\w*|pas|senza|nessun\w*|zonder|geen|niet|sin|ningun\w*)\b[^.,;:!?\n]*/g;
const KAUM = /\b(kaum|presque|quasi|barely|hardly|nauwelijks|apenas)\b[^.,;:!?\n]*/g;
const KAPUTT = /\bloch\b|locher|\btrou(s|e|es)?\b|\bbuc(o|hi)\b|\bholes?\b|\brisse?\b|gerissen|dechir|strappat|\btorn\b|ripped|lost sich|ablos|decoll|scollat|sole separat|kaputt|defekt|\bcasse|\brott[oaie]\b|\bbroken|einzelner schuh|single shoe|geklebt|recoll|reglued|geruch|\bsmell|beschadig|damage/;
const MAENGEL = [
  [1, 'Gebrauchsspuren', /gebrauchsspur|tragespur|signs? of (wear|use)|traces? d.?(usure|utilisation|usage)|segni d.{0,4}(usura|utilizzo|uso)|gebruikssporen|draagsporen|signos de uso|senales de uso/],
  [2, 'Abgelaufen', /abgelaufen|abgenutzt|abrieb|consumat|usurat|worn (out|down)|heel drag|versleten|desgast/],
  [2, 'Vergilbt', /vergilb|gelbstich|gelblich|\bjauni|yellow(ing|ed)|ingiallit|vergeeld|amarillent/],
  [2, 'Kleine Fehler', /defect|difett|defaut|imperfect|schonheitsfehler/],
  [2, 'Flecken', /fleck|\btaches?\b|macchi|\bstain|\bvlek|manchas?\b/],
  [1, 'Knicke im Material', /\bknick|\bfalten|creas|\bplis\b|pieghe|vouwen/],
  [1, 'Farbe verblasst', /verfarb|ausgeblichen|decolor|scolorit|faded|verkleur/],
];
const PLUS = [
  ['Mit Originalkarton', /\bovp\b|karton|\bbox\b|\bboite|scatola|\bdoos\b|\bcaja\b/],
  ['Mit Kaufbeleg', /rechnung|kassenbon|quittung|kaufbeleg|facture|ticket de caisse|receipt|invoice|scontrino|fattura|bonnetje|factura/],
  ['Kaum getragen', /\b(1|2|ein|zwei) ?(x|mal) .{0,12}getragen|kaum getragen|nur einmal|ungetragen|nie getragen|wie neu|jamais port|port\w* (1|2|une|deux) fois|comme neu|\bmai (usat|indossat|mess)|come nuov|(never|barely|hardly) worn|worn (once|twice)|like new|brand new|deadstock|nooit gedragen|als nieuw|como nuev/],
];

/** Punkte von 1 bis 10 mit Gründen. raus = Grund, warum die Anzeige gar nicht gezeigt wird. Fotos ansehen kann der Bot nicht. */
export function qualitaet(zustand, d) {
  const roh = schlicht(d.text), text = roh.replace(VERNEINT, ' ');
  const raus = !d.da ? 'verkauft' : d.tage > MAX_TAGE ? 'steht zu lange' : d.sterne !== null && d.sterne < 4.5 ? 'Verkäufer schlecht bewertet'
    : FALSCH.test(text) || /(nicht|keine?|not|non|pas|geen) (das |die |un )?(original|authenti|echt)/.test(roh) ? 'Fälschung' : KAPUTT.test(text) ? 'kaputt' : null;
  let punkte = zustand === 'Neu, mit Etikett' ? 7 : zustand.startsWith('Neu') ? 6 : 5;
  const gut = [], schlecht = [];
  for (const [name, r] of PLUS) if (r.test(text)) { punkte++; gut.push(name); }
  const maengel = text.replace(KAUM, ' ');
  for (const [minus, name, r] of MAENGEL) if (r.test(maengel)) { punkte -= minus; schlecht.push(name); }
  if (d.fotos >= 5) { punkte++; gut.push('Viele Fotos'); } else if (d.fotos <= 2) { punkte--; schlecht.push('Kaum Fotos'); }
  if (roh.trim().length < 20) { punkte--; schlecht.push('Kaum beschrieben'); }
  if (d.sterne >= 4.8 && d.bewertungen >= 20) { punkte++; gut.push('Verkäufer sehr gut bewertet'); } else if (d.sterne === null) { punkte--; schlecht.push('Verkäufer ohne Bewertungen'); }
  punkte = Math.max(1, Math.min(10, punkte));
  return { raus: raus ?? (punkte < MIN_QUALITAET ? 'Qualität zu schlecht' : null), punkte, gut, schlecht };
}

/* ---- Ablauf ---- */

export class Sperre extends Error {}
async function hole(url) {
  await new Promise(r => setTimeout(r, PAUSE));
  const r = await fetch(url, { headers: { 'user-agent': 'deal-finder/1.0', 'accept-language': 'de' }, signal: AbortSignal.timeout(30000) });
  if (r.status === 403 || r.status === 429) throw new Sperre(`Vinted lehnt ab (${r.status})`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}
const STATUS = { neu: [6, 1], gut: [2] }; // neu mit und ohne Etikett, sehr gut
const suchLink = (name, klassen, mehr = []) => 'https://www.vinted.de/catalog?' + new URLSearchParams([['search_text', name], ['currency', 'EUR'],
  ...klassen.flatMap(k => STATUS[k]).map(n => ['status_ids[]', n]), ...mehr]);

const rang = d => d.gewinn * (d.qualitaet?.punkte ?? 10);

export async function runde(alt, { holen = hole, jetzt = Date.now(), suchen = SUCHEN } = {}) {
  if (alt.version !== VERSION) alt = {};
  if (alt.sperre && jetzt - alt.sperre < SPERRPAUSE) return alt;
  const markt = {}, anzeigen = {}, deals = [], fertig = new Set(), vorher = new Map((alt.deals ?? []).map(d => [d.id, d.seit]));
  let geprueft = 0, geoeffnet = 0, sperre;
  for (const s of suchen) {
    markt[s.name] = alt.markt?.[s.name];
    if (sperre) continue;
    try {
      if (!(jetzt - markt[s.name]?.zeit < TAG)) {
        const m = { zeit: jetzt };
        for (const k of ['neu', 'gut']) m[k] = marktwert(lies(await holen(suchLink(s.name, [k]))).filter(a => passt(a, s)));
        markt[s.name] = m;
      }
      const m = markt[s.name], bis = Math.max(kaufBis(m.neu), kaufBis(m.gut));
      const neu = bis > 0 ? lies(await holen(suchLink(s.name, ['neu', 'gut'], [['price_to', bis], ['order', 'newest_first']]))) : [];
      geprueft += neu.length;
      const kandidaten = neu.filter(a => passt(a, s)).map(a => ({ ...a, ...bewerte(a, m[klasse(a)]) })).filter(a => a.lohnt).sort((a, b) => rang(b) - rang(a));
      let funde = 0, offen = NEU_GEPRUEFT;
      for (const a of kandidaten) {
        if (funde >= PRO_SUCHE) break;
        let d = alt.anzeigen?.[a.id];
        if (!d) {
          if (!offen) continue;
          offen--; geoeffnet++;
          try { const { tage, ...x } = liesAnzeige(await holen(a.link)); d = { ...x, online: tage === null ? null : jetzt - tage * TAG }; }
          catch (e) { if (e instanceof Sperre) throw e; console.log(`${a.link}: ${e.message}`); continue; }
        }
        anzeigen[a.id] = d;
        const q = qualitaet(a.zustand, { ...d, tage: d.online === null ? null : (jetzt - d.online) / TAG }), b = bewerte(a, m[klasse(a)], d.versand ?? VERSAND);
        if (q.raus || !b.lohnt || deals.some(x => x.id === a.id)) continue;
        funde++;
        deals.push({ ...a, ...b, name: s.name, art: s.art, tipp: s.tipp, klasse: klasse(a), qualitaet: q, sterne: d.sterne, bewertungen: d.bewertungen,
          verdacht: a.preis < m[klasse(a)].wert * 0.25, online: d.online, seit: vorher.get(a.id) ?? jetzt });
      }
      fertig.add(s.name);
    } catch (e) {
      console.log(`${s.name}: ${e.message}`);
      if (e instanceof Sperre) sperre = jetzt;
    }
  }
  // Was diesmal nicht durchsucht werden konnte, bleibt vom letzten Mal stehen
  for (const d of alt.deals ?? []) {
    if (suchen.some(s => s.name === d.name) && !fertig.has(d.name) && !deals.some(n => n.id === d.id)) { deals.push(d); anzeigen[d.id] = alt.anzeigen[d.id]; }
  }
  // 0 Anzeigen insgesamt heißt: Vinted hat die Seite umgebaut, nicht: es gibt nichts
  const stand = geprueft ? jetzt : alt.stand;
  return { version: VERSION, stand, sperre, geprueft, geoeffnet, suchen: fertig.size, markt, anzeigen, deals: deals.sort((a, b) => a.verdacht - b.verdacht || rang(b) - rang(a)) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const datei = process.argv[2] ?? 'deals.json';
  let alt = {};
  try { alt = JSON.parse(await readFile(datei, 'utf8')); } catch { /* erster Lauf */ }
  if (process.env.GITHUB_EVENT_NAME === 'schedule' && Date.now() - alt.stand < 25 * 6e4) {
    console.log('Letzte Suche ist noch keine 25 Minuten her, übersprungen');
    process.exit();
  }
  const neu = await runde(alt);
  await writeFile(datei, JSON.stringify(neu));
  console.log(`${neu.suchen} von ${SUCHEN.length} Suchen, ${neu.geprueft} Anzeigen verglichen, ${neu.geoeffnet} geöffnet, ${neu.deals.length} Deals${neu.sperre ? ', gesperrt' : ''}`);
}
