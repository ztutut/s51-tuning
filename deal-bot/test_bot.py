"""Start: python3 test_bot.py (braucht weder Internet noch Zugangsdaten)"""
import json
import tempfile
from pathlib import Path

import bot

CFG = json.loads((bot.ORDNER / "config.json").read_text(encoding="utf-8"))
CFG.update(min_gewinn=15, min_marge=0.4, abschlag=0.2, min_vergleiche=8, min_verkaeufer_prozent=97,
           versand_falls_unbekannt=6, suchen=[{"begriff": "Jacke", "max_preis": 60}])


def artikel(id_, preis, titel="Jacke", prozent="99.5", **mehr):
    return {"itemId": id_, "title": titel, "price": {"value": str(preis), "currency": "EUR"},
            "seller": {"feedbackPercentage": prozent}, "itemWebUrl": "https://example.com", **mehr}


# Rechenbeispiel: 20 + 1,70 + 3,50 = 25,20 Kosten, bei 40 Verkauf knapp kein Deal
kosten, gewinn, marge = bot.rechne(20, 3.5, 40, 1.7)
assert round(kosten, 2) == 25.20 and round(gewinn, 2) == 14.80
assert not bot.lohnt(gewinn, marge, CFG)

vergleich = [artikel(f"v{i}", 100) for i in range(8)]  # Marktwert 80
assert bot.marktwert(vergleich, CFG) == 80
assert bot.marktwert(vergleich[:7], CFG) is None

angebote = [
    artikel("gut", 30),
    artikel("besser", 20, shippingOptions=[{"shippingCost": {"value": "0.00"}}]),
    artikel("teuer", 60),
    artikel("kaputt", 10, titel="Jacke DEFEKT"),
    artikel("unserioes", 10, prozent="80.0"),
]
bot.ebay_token = lambda: "t"
bot.ebay_suche = lambda token, begriff, max_preis=None: angebote if max_preis else vergleich
bot.GESEHEN = Path(tempfile.mkdtemp()) / "gesehen.json"


def telegram_kaputt(text):
    raise OSError("weg")


bot.melde = telegram_kaputt
bot.runde(CFG)
assert not bot.GESEHEN.exists()  # nicht gemeldet, also spaeter erneut versuchen

gemeldet = []
bot.melde = gemeldet.append
bot.runde(CFG)
assert json.loads(bot.GESEHEN.read_text()) == ["besser", "gut"]
assert "60.00 €" in gemeldet[0]  # bester Deal zuerst
bot.runde(CFG)
assert len(gemeldet) == 2  # keine Doppelmeldung
print("ok")
