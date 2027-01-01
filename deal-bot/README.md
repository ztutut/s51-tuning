# Deal-Bot

Durchsucht eBay über die offizielle Schnittstelle, schätzt den Gewinn und meldet Deals per Telegram.
Vinted-Funde gibst du selbst ein, der Bot rechnet sie durch. Gekauft wird immer von Hand.
Braucht nur Python 3, keine weiteren Pakete.

## Einrichten

1. **eBay:** Auf developer.ebay.com registrieren und ein Keyset für **Production** anlegen. Du brauchst App ID (Client ID) und Cert ID (Client Secret).
2. **Telegram:** `@BotFather` anschreiben, `/newbot`, Token kopieren. Dann deinem neuen Bot eine Nachricht schicken und
   `https://api.telegram.org/bot<TOKEN>/getUpdates` öffnen. Die Zahl bei `"chat":{"id":` ist deine Chat-ID.
3. Zugangsdaten setzen (nie in eine Datei im Repo schreiben):

   ```sh
   export EBAY_CLIENT_ID=... EBAY_CLIENT_SECRET=... TELEGRAM_TOKEN=... TELEGRAM_CHAT_ID=...
   ```

   Windows PowerShell: `$env:EBAY_CLIENT_ID="..."` und so weiter.

## Benutzen

```sh
python3 bot.py suche --einmal     # eine Runde zum Testen
python3 bot.py suche              # Dauerbetrieb, Abbruch mit Strg+C
python3 bot.py vinted "Carhartt Detroit Jacket" 20 3.50                 # Marktwert von eBay
python3 bot.py vinted "Carhartt Detroit Jacket" 20 3.50 --marktwert 40  # ohne eBay-Zugang
```

Suchen und Grenzwerte stehen in `config.json`. `abschlag` 0.20 heißt: 20 % unter dem mittleren Angebotspreis.

## Grenzen

- Der Marktwert kommt aus Angebotspreisen, nicht aus echten Verkäufen, und mischt Größen und Zustände. Vor dem Kauf die verkauften Artikel auf eBay ansehen.
- Verkaufsgebühren, Steuern und Verpackung sind nicht eingerechnet.
