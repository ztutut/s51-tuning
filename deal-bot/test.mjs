// Start: node deal-bot/test.mjs
import assert from 'node:assert/strict';
import { TEILE, kaufBis, pruefe, vintedLink } from './deals.js';
const e = { gewinn: 15, versand: 3.5 };
const r = pruefe(20, 40, e); // 20 + 1,70 + 3,50 = 25,20
assert.equal(r.kosten.toFixed(2), '25.20');
assert.equal(r.lohnt, false); // 14,80 Gewinn, knapp zu wenig
for (const t of TEILE) { // Höchstpreis und Prüfung müssen dieselbe Grenze ziehen
  const bis = kaufBis(t.vk, e);
  assert.ok(bis > 0 && pruefe(bis, t.vk, e).lohnt && !pruefe(bis + 1, t.vk, e).lohnt, t.name);
}
assert.equal(kaufBis(10, e), 0);
assert.equal(new Set(TEILE.map(t => t.name)).size, TEILE.length); // Name ist der Speicherschlüssel
assert.deepEqual(new URL(vintedLink("Levi's 501", 20)).searchParams.getAll('status_ids[]'), ['6', '1', '2']);
console.log('ok');
