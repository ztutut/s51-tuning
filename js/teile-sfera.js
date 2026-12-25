// Piaggio Sfera 50 der ersten Serie (NSL, 1991 bis 1995, luftgekühlt): gleicher Motor wie die Zip, deshalb teilt sie sich deren Liste.
// Scooter Attack führt die Teile der Zip auch für „Sfera 1. Serie 50cc AC“; was dort nicht für die Sfera steht, nennt `nicht`.
export const nicht = new Set(`zpl0 zpd0 zpd1 zpd2 zpw0 zpt0 zpj0 zpo0 zpa0 zpbg
  sa45129 sa23058 sa21275 sa66096 sa21550 sa27033 sa29271 sa38647 sa62908 sa78745 sa226845 sa304597 sa63823 sa65698 sa79678 sa80559 sa80561`.split(/\s+/));
// Optik-Kategorien von Aerox und Zip, die es auch an der Sfera gibt
export const mit = ['xesd', 'xdekor', 'xfelgen', 'xring', 'xreifen', 'xlenker', 'xvorbau', 'xgriffe', 'xspiegel', 'xblinker', 'xfender', 'xdaempfer', 'xsitz', 'xvd', 'xneon', 'xhoch', 'xluft', 'xkick'];

export const teile = {
  auspuff: [{ id: 'sfa0', brand: 'Piaggio', name: 'Serienauspuff gedrosselt', price: 0, cap: 3.3, gain: 0, shift: .94, band: .5, look: { type: 'serie', topf: 'sfera' }, info: 'Runder Topf mit Lochblech. Mit Drossel bleibt es bei gut 3 PS.' }],
  lack: [
    { id: 'sfl0', name: 'Weinrot metallic', col: 0x7a1022, price: 0, metal: 1, swatch: 1 },
    { id: 'sfl1', name: 'Petrol metallic', col: 0x067a80, price: 0, metal: 1, swatch: 1 },
    { id: 'sfl2', name: 'Silber metallic', col: 0xb4b9bf, price: 0, metal: 1, swatch: 1 },
    { id: 'sfl3', name: 'Hellblau metallic', col: 0x7fa3bd, price: 0, metal: 1, swatch: 1 },
  ],
  xdekor: [{ id: 'sfd0', name: 'Sfera Schriftzug', price: 0, look: 'sfera' }, { id: 'sfd1', name: 'Ohne Schriftzug', price: 0, look: 'none' }],
  xfelgen: [{ id: 'sfw0', name: 'Sternrad Serie', price: 0, look: { n: 5, stern: 1, col: 0xa9adb1 } }],
  xreifen: [{ id: 'sft0', name: 'Serie 90/90-10', price: 0, look: { tread: 'road' } }],
  xbremse: [{ id: 'sfo0', name: 'Trommelbremse Serie', price: 0, look: { trommel: 1 }, fix: 1 }],
};
export const FRISCH = {
  build: { zylinder: 'zpz0', kopf: 'zph0', vergaser: 'zpv12', auspuff: 'sfa0', filter: 'zpf0', stutzen: 'zps0', zuendung: 'zpi0', vario: 'zpm0', kupplung: 'zpc0', getriebe: 'zpg0' },
  optik: { lack: 'sfl0' }, anbau: ['xkz'], tune: { jet: 48, timing: 1.8, gewicht: 8.5 },
};
