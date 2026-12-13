# Fangtagebuch – iPhone-App (Expo)

Die echte iPhone-App zum Fangtagebuch, gebaut mit Expo (React Native).
Läuft ohne Mac: Getestet wird mit der App **Expo Go**, gebaut wird später in der Cloud.

## Was die App kann (Version 1.0)

- Fang erfassen: Fischart, Länge, Gewicht, Köder, Methode, Gewässer, Zeitpunkt, Notiz, zurückgesetzt
- Fotos mit der Kamera oder aus der Mediathek (GPS-Daten werden aus den Fotos entfernt)
- Standort automatisch per GPS
- Wetter automatisch: Temperatur, Wind (km/h, Beaufort, Richtung), Böen, Luftdruck mit 3-Stunden-Trend, Bewölkung, Niederschlag
- Offline: Fang wird sofort gespeichert, Wetter wird beim nächsten Öffnen der App nachgeladen
- Liste, Detailansicht, Karte (Apple Karten), Statistik, Rekorde
- Sicherung exportieren/importieren, auch Sicherungen aus der Web-App

## Teil 1: Auf deinem iPhone testen (kostenlos)

Einmalig einrichten:

1. **Node.js** installieren: <https://nodejs.org> → „LTS“ herunterladen und installieren (alles mit „Weiter“ bestätigen)
2. **Expo Go** auf dem iPhone aus dem App Store installieren
3. Den Code herunterladen: Auf <https://github.com/tb6pk5fhwm-eng/fangtagebuch> auf den grünen Knopf
   **Code → Download ZIP** klicken und die Zip-Datei entpacken (Rechtsklick → „Alle extrahieren“)

Die App starten:

4. Im entpackten Ordner den Unterordner **`app`** öffnen
5. Oben in die Adresszeile des Explorers klicken, `cmd` eintippen und Enter drücken.
   Es öffnet sich ein schwarzes Fenster in genau diesem Ordner.
6. Einmalig eintippen und Enter (dauert ein paar Minuten):
   ```
   npm install
   ```
7. Danach (und jedes Mal, wenn du testen willst):
   ```
   npx expo start
   ```
   Fragt Windows nach der Firewall, auf „Zugriff zulassen“ klicken.
8. Es erscheint ein QR-Code. Mit der normalen **iPhone-Kamera** scannen und auf „In Expo Go öffnen“ tippen.

iPhone und Computer müssen im **gleichen WLAN** sein. Klappt es nicht, stattdessen
`npx expo start --tunnel` verwenden.

Solange das schwarze Fenster offen ist, läuft die App auf dem iPhone. Fehlermeldungen
erscheinen dort und auf dem iPhone. Schick sie einfach an Claude.

Wichtig: In Expo Go gespeicherte Fänge sind Testdaten. Für echte Nutzung kommt Teil 2.

## Teil 2: Als echte App auf dein iPhone und das deiner Freunde (später)

Dafür braucht es das **Apple Developer Program** (99 € pro Jahr, <https://developer.apple.com/programs/>)
und ein kostenloses Konto bei <https://expo.dev>. Dann:

```
npx eas-cli@latest login
npx eas-cli@latest build --platform ios
npx eas-cli@latest submit --platform ios
```

Expo baut die App in der Cloud und lädt sie zu **TestFlight** hoch. Darüber lädst du deine
Freunde ein. Von dort ist es auch der Weg in den App Store.

## Hinweise

- Wetterdaten von Open-Meteo sind nur für private, nicht-kommerzielle Nutzung kostenlos.
  Vor einem Verkauf muss ein bezahlter Wetterdienst eingebaut werden (`src/lib/wetter.ts`).
- Die Bundle-ID `de.fangtagebuch.app` in `app.json` ist ein Platzhalter. Vor dem ersten
  Cloud-Build durch eine eigene ersetzen.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `src/app/(tabs)/index.tsx` | Liste aller Fänge |
| `src/app/(tabs)/karte.tsx` | Karte mit allen Fängen |
| `src/app/(tabs)/mehr.tsx` | Statistik, Sicherung, Infos |
| `src/app/neu.tsx` | Formular „Neuer Fang“ |
| `src/app/fang/[id].tsx` | Detailansicht eines Fangs |
| `src/lib/speicher.ts` | Lokale Datenbank (SQLite) und Fotoordner |
| `src/lib/wetter.ts` | Wetterabruf und Luftdruck-Trend |
| `src/lib/fotos.ts` | Kamera, Mediathek, Fotos ohne GPS-Daten |
| `src/lib/sicherung.ts` | Export und Import |
