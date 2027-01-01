"""Deal-Bot: findet guenstige eBay-Angebote und rechnet Vinted-Funde durch. Siehe README.md."""
import argparse
import base64
import json
import os
import statistics
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ORDNER = Path(__file__).parent
GESEHEN = ORDNER / "gesehen.json"
EBAY = "https://api.ebay.com"


def hole(url, daten=None, kopf=None):
    anfrage = urllib.request.Request(url, data=daten, headers=kopf or {})
    with urllib.request.urlopen(anfrage, timeout=30) as antwort:
        return json.load(antwort)


def ebay_token():
    zugang = f"{os.environ['EBAY_CLIENT_ID']}:{os.environ['EBAY_CLIENT_SECRET']}"
    daten = urllib.parse.urlencode(
        {"grant_type": "client_credentials", "scope": f"{EBAY}/oauth/api_scope"}
    ).encode()
    kopf = {"Authorization": "Basic " + base64.b64encode(zugang.encode()).decode()}
    return hole(f"{EBAY}/identity/v1/oauth2/token", daten, kopf)["access_token"]


def ebay_suche(token, begriff, max_preis=None):
    """Mit max_preis: neueste Angebote bis zu diesem Preis. Ohne: Vergleichsangebote."""
    filter_ = "buyingOptions:{FIXED_PRICE},deliveryCountry:DE"
    parameter = {"q": begriff, "limit": 200}
    if max_preis is not None:
        filter_ += f",price:[..{max_preis}],priceCurrency:EUR"
        parameter["sort"] = "newlyListed"
    parameter["filter"] = filter_
    kopf = {"Authorization": f"Bearer {token}", "X-EBAY-C-MARKETPLACE-ID": "EBAY_DE"}
    url = f"{EBAY}/buy/browse/v1/item_summary/search?{urllib.parse.urlencode(parameter)}"
    return hole(url, kopf=kopf).get("itemSummaries", [])


def titel_ok(artikel, cfg):
    titel = artikel["title"].lower()
    return not any(wort in titel for wort in cfg["ausschluss"])


def verkaeufer_ok(artikel, cfg):
    prozent = artikel.get("seller", {}).get("feedbackPercentage")
    return prozent is not None and float(prozent) >= cfg["min_verkaeufer_prozent"]


def marktwert(artikel, cfg):
    """Median der Angebotspreise minus Abschlag, None bei zu wenigen Vergleichen."""
    preise = [float(a["price"]["value"]) for a in artikel
              if titel_ok(a, cfg) and a.get("price", {}).get("currency") == "EUR"]
    if len(preise) < cfg["min_vergleiche"]:
        return None
    return statistics.median(preise) * (1 - cfg["abschlag"])


def versandkosten(artikel, cfg):
    for option in artikel.get("shippingOptions", []):
        if "shippingCost" in option:
            return float(option["shippingCost"]["value"])
    return cfg["versand_falls_unbekannt"]


def rechne(preis, versand, wert, kaeuferschutz=0.0):
    """Gibt (Gesamtkosten, Gewinn, Marge auf die Kosten) zurueck."""
    kosten = preis + versand + kaeuferschutz
    gewinn = wert - kosten
    return kosten, gewinn, gewinn / kosten if kosten else 0.0


def lohnt(gewinn, marge, cfg):
    return gewinn >= cfg["min_gewinn"] and marge >= cfg["min_marge"]


def finde_deals(token, suche, cfg, gesehen):
    wert = marktwert(ebay_suche(token, suche["begriff"]), cfg)
    if wert is None:
        print(f"{suche['begriff']}: zu wenige Vergleichsangebote, übersprungen")
        return []
    deals = []
    for a in ebay_suche(token, suche["begriff"], suche["max_preis"]):
        if (a["itemId"] in gesehen or not titel_ok(a, cfg) or not verkaeufer_ok(a, cfg)
                or a.get("price", {}).get("currency") != "EUR"):
            continue
        kosten, gewinn, marge = rechne(float(a["price"]["value"]), versandkosten(a, cfg), wert)
        if lohnt(gewinn, marge, cfg):
            text = (f"{a['title']}\nKosten {kosten:.2f} €, Marktwert ca. {wert:.2f} €\n"
                    f"Gewinn ca. {gewinn:.2f} € ({marge:.0%})\n{a['itemWebUrl']}")
            deals.append((gewinn, a["itemId"], text))
    return sorted(deals, reverse=True)


def melde(text):
    daten = urllib.parse.urlencode({"chat_id": os.environ["TELEGRAM_CHAT_ID"], "text": text}).encode()
    hole(f"https://api.telegram.org/bot{os.environ['TELEGRAM_TOKEN']}/sendMessage", daten)
    time.sleep(1)  # Telegram erlaubt etwa eine Nachricht pro Sekunde und Chat


def runde(cfg):
    gesehen = set(json.loads(GESEHEN.read_text())) if GESEHEN.exists() else set()
    token = ebay_token()
    for suche in cfg["suchen"]:
        try:
            deals = finde_deals(token, suche, cfg, gesehen)
            for _, artikel_id, text in deals:
                melde(text)
                gesehen.add(artikel_id)
                GESEHEN.write_text(json.dumps(sorted(gesehen)))
            print(f"{suche['begriff']}: {len(deals)} neue Deals")
        except OSError as fehler:
            print(f"{suche['begriff']}: Fehler: {fehler}")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    befehle = p.add_subparsers(dest="befehl", required=True)
    s = befehle.add_parser("suche", help="eBay durchsuchen und Deals per Telegram melden")
    s.add_argument("--einmal", action="store_true", help="nur eine Runde statt Dauerbetrieb")
    v = befehle.add_parser("vinted", help="Gewinn für einen Vinted-Fund ausrechnen")
    v.add_argument("artikel")
    v.add_argument("preis", type=float)
    v.add_argument("versand", type=float)
    v.add_argument("--marktwert", type=float, help="eigener Verkaufspreis statt eBay-Vergleich")
    args = p.parse_args()
    cfg = json.loads((ORDNER / "config.json").read_text(encoding="utf-8"))

    noetig = []
    if args.befehl == "suche":
        noetig = ["EBAY_CLIENT_ID", "EBAY_CLIENT_SECRET", "TELEGRAM_TOKEN", "TELEGRAM_CHAT_ID"]
    elif args.marktwert is None:
        noetig = ["EBAY_CLIENT_ID", "EBAY_CLIENT_SECRET"]
    fehlt = [name for name in noetig if not os.environ.get(name)]
    if fehlt:
        p.error("Umgebungsvariablen fehlen: " + ", ".join(fehlt))

    if args.befehl == "vinted":
        wert = args.marktwert
        if wert is None:
            wert = marktwert(ebay_suche(ebay_token(), args.artikel), cfg)
        if wert is None:
            p.exit(1, "Zu wenige Vergleichsangebote. Nutze --marktwert.\n")
        schutz = 0.70 + 0.05 * args.preis  # ca. Vinted-Käuferschutz, im Checkout prüfen
        kosten, gewinn, marge = rechne(args.preis, args.versand, wert, schutz)
        print(f"Kosten {kosten:.2f} €, Marktwert ca. {wert:.2f} €, "
              f"Gewinn ca. {gewinn:.2f} € ({marge:.0%})")
        print("Lohnt sich" if lohnt(gewinn, marge, cfg) else "Lohnt sich nicht")
        return

    while True:
        try:
            runde(cfg)
        except urllib.error.HTTPError as fehler:
            if fehler.code in (400, 401):
                p.exit(1, f"eBay lehnt die Zugangsdaten ab: {fehler}\n")
            print(f"Runde abgebrochen: {fehler}")
        except OSError as fehler:
            print(f"Runde abgebrochen: {fehler}")
        if args.einmal:
            return
        time.sleep(cfg["intervall_minuten"] * 60)


if __name__ == "__main__":
    main()
