# Fangtagebuch – Web-App fürs iPhone

> Die echte iPhone-App (Expo) liegt im Ordner [`app/`](app/README.md). Diese Seite beschreibt die Web-App.

Die App läuft im Safari-Browser und wird wie eine normale App auf den Home-Bildschirm gelegt.
Kein Mac, kein App Store, keine Kosten.

## Was sie kann (Version 1.0)

- Fang erfassen: Fischart, Länge, Gewicht, Köder, Methode, Gewässer, Zeitpunkt, Notiz, zurückgesetzt
- Mehrere Fotos pro Fang (Kamera oder Mediathek). GPS-Daten werden aus den Fotos entfernt.
- Standort automatisch per GPS
- Wetter automatisch: Temperatur, Wind (km/h, Beaufort, Richtung), Böen, Luftdruck mit 3-Stunden-Trend, Bewölkung, Niederschlag
- Offline nutzbar: Ohne Netz wird der Fang gespeichert, das Wetter später nachgeladen
- Liste, Detailansicht, Karte mit allen Fängen
- Kleine Statistik: häufigste Fischarten, beste Köder, Rekorde
- Sicherung exportieren/importieren (z. B. nach iCloud Drive)

## Online stellen (einmalig, ca. 5 Minuten, am Computer)

Am einfachsten mit **Netlify Drop** (kostenlos):

1. Die Zip-Datei entpacken, du hast dann einen Ordner `fangtagebuch-web`
2. Am Computer <https://app.netlify.com/drop> öffnen und kostenlos registrieren
3. Den Ordner `fangtagebuch-web` auf die Seite ziehen
4. Du bekommst einen Link wie `https://irgendwas.netlify.app`. Den Namen kannst du
   unter „Site configuration → Change site name“ ändern, z. B. `kevins-fangtagebuch`

Alternative: GitHub Pages. Das kann ich für dich einrichten, wenn du GitHub verbindest.

## Auf dem iPhone installieren

1. Den Link in **Safari** öffnen
2. Unten auf das Teilen-Symbol (Quadrat mit Pfeil) tippen
3. „Zum Home-Bildschirm“ wählen
4. Die App vom Home-Bildschirm starten und Standort + Kamera erlauben

Deine Freunde machen dasselbe mit dem gleichen Link. Jeder hat sein eigenes Tagebuch,
die Daten liegen nur auf dem jeweiligen iPhone.

## Wichtig

- **Regelmäßig sichern** (Tab „Mehr“ → „Sicherung exportieren“). Wird die App vom
  Home-Bildschirm gelöscht, sind die Fänge sonst weg.
- Die App immer über das Symbol auf dem Home-Bildschirm öffnen, nicht über Safari.
  Safari und die Home-Bildschirm-App haben getrennte Speicher.
- Wetterdaten von Open-Meteo sind nur für nicht-kommerzielle Nutzung kostenlos. Für den
  späteren Verkauf brauchen wir einen bezahlten Wetterdienst.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `index.html` | Aufbau der Seiten |
| `style.css` | Aussehen (hell/dunkel) |
| `app.js` | Logik: Speichern, GPS, Wetter, Karte, Sicherung |
| `sw.js` | Offline-Funktion |
| `manifest.webmanifest`, `icons/` | App-Name und Symbol |
| `lib/leaflet/` | Kartenbibliothek (Leaflet) |
