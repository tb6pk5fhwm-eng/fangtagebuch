import { useSyncExternalStore } from 'react';
import { Directory, File, Paths } from 'expo-file-system';
import { neueId } from './typen';

/*
 * Tiefenkarten aus Fish-Deeper-Daten.
 *
 * Export in der Fish Deeper App: Scan-Verlauf → ⋯ beim Scan → „Export scan data as CSV“
 * oder auf maps.fishdeeper.com → Karte → ⋯ → „Download“ (Datei Bathymetry.csv).
 * Spalten: Breitengrad, Längengrad, Tiefe (m), Zeit (Unix-ms), Wassertemperatur (°C).
 * Nur Scans im Boot-, Futterboot- oder Ufer-Modus haben GPS-Daten.
 *
 * Die Messpunkte werden beim Import auf ein feines Raster (3 m) gemittelt und als
 * kleine JSON-Datei gespeichert. Alles bleibt auf dem iPhone.
 */

/** Rasterzelle: [Breitengrad, Längengrad, Tiefe in m, Wassertemperatur °C oder null] */
export type Zelle = [number, number, number, number | null];

export type Tiefenkarte = {
  id: string;
  name: string;
  importiert: string;
  messpunkte: number;
  maxTiefe: number;
  zellen: Zelle[];
};

const RASTER_METER = 3;
const MAX_ZELLEN = 40_000;

const ordner = new Directory(Paths.document, 'tiefenkarten');
if (!ordner.exists) ordner.create({ intermediates: true });

// --- Speicher mit Benachrichtigung ---
let karten: Tiefenkarte[] = laden();
const zuhoerer = new Set<() => void>();

function laden(): Tiefenkarte[] {
  return ordner
    .list()
    .filter((e): e is File => e instanceof File && e.name.endsWith('.json'))
    .map((d) => {
      try { return JSON.parse(d.textSync()) as Tiefenkarte; } catch { return null; }
    })
    .filter((k): k is Tiefenkarte => k != null)
    .sort((a, b) => b.importiert.localeCompare(a.importiert));
}

function geaendert() {
  karten = laden();
  zuhoerer.forEach((z) => z());
}

export function useTiefenkarten(): Tiefenkarte[] {
  return useSyncExternalStore(
    (z) => { zuhoerer.add(z); return () => { zuhoerer.delete(z); }; },
    () => karten,
  );
}

export function loescheTiefenkarte(id: string) {
  const datei = new File(ordner, `${id}.json`);
  if (datei.exists) datei.delete();
  geaendert();
}

// --- Import ---

/** CSV-Datei auswählen, einlesen und als Tiefenkarte speichern. null = abgebrochen. */
export async function deeperImportieren(): Promise<Tiefenkarte | null> {
  const auswahl = await File.pickFileAsync({ mimeTypes: ['text/csv', 'text/comma-separated-values', 'text/plain', 'public.comma-separated-values-text'] });
  if (auswahl.canceled || !auswahl.result) return null;
  const text = await auswahl.result.text();
  const name = auswahl.result.name.replace(/\.csv$/i, '');
  const karte = csvZuKarte(text, name);
  const datei = new File(ordner, `${karte.id}.json`);
  datei.create();
  datei.write(JSON.stringify(karte));
  geaendert();
  return karte;
}

export function csvZuKarte(text: string, name: string): Tiefenkarte {
  const zeilen = text.split(/\r?\n/).filter((z) => z.trim().length > 0);
  if (zeilen.length === 0) throw new Error('Die Datei ist leer.');
  const trenner = zeilen[0].includes(';') && !zeilen[0].includes(',') ? ';' : ',';

  // Spalten erkennen: per Überschrift, sonst Deeper-Reihenfolge (lat, lon, depth, time, temp)
  let spalte = { lat: 0, lon: 1, tiefe: 2, temp: 4 };
  let start = 0;
  const kopf = zeilen[0].toLowerCase().split(trenner).map((s) => s.trim().replace(/"/g, ''));
  if (kopf.some((k) => Number.isNaN(parseFloat(k)))) {
    const finde = (...namen: string[]) => kopf.findIndex((k) => namen.some((n) => k.includes(n)));
    spalte = {
      lat: finde('lat', 'breite'),
      lon: finde('lon', 'lng', 'länge', 'laenge'),
      tiefe: finde('depth', 'tiefe'),
      temp: finde('temp'),
    };
    start = 1;
    if (spalte.lat < 0 || spalte.lon < 0 || spalte.tiefe < 0) {
      throw new Error('Spalten für Breite, Länge und Tiefe nicht gefunden. Ist das die Datei Bathymetry.csv aus Fish Deeper?');
    }
  }

  // Punkte auf ein 3-m-Raster mitteln
  const raster = new Map<string, { lat: number; lon: number; tiefe: number; temp: number; tempN: number; n: number }>();
  let messpunkte = 0;
  let refLat = 0;
  for (let i = start; i < zeilen.length; i++) {
    const t = zeilen[i].split(trenner);
    const lat = parseFloat(t[spalte.lat]);
    const lon = parseFloat(t[spalte.lon]);
    const tiefe = parseFloat(t[spalte.tiefe]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(tiefe)) continue;
    if (lat === 0 && lon === 0) continue; // Deeper schreibt 0, wenn kein GPS-Wert vorlag
    if (tiefe <= 0 || tiefe > 400) continue;
    if (refLat === 0) refLat = lat;
    const dLat = RASTER_METER / 111_320;
    const dLon = RASTER_METER / (111_320 * Math.cos((refLat * Math.PI) / 180));
    const schluessel = `${Math.round(lat / dLat)}:${Math.round(lon / dLon)}`;
    const temp = spalte.temp >= 0 ? parseFloat(t[spalte.temp]) : NaN;
    const z = raster.get(schluessel) ?? { lat: 0, lon: 0, tiefe: 0, temp: 0, tempN: 0, n: 0 };
    z.lat += lat; z.lon += lon; z.tiefe += tiefe; z.n++;
    if (Number.isFinite(temp)) { z.temp += temp; z.tempN++; }
    raster.set(schluessel, z);
    messpunkte++;
  }
  if (raster.size === 0) {
    throw new Error('Keine Messpunkte mit GPS gefunden. Nur Scans im Boot-, Futterboot- oder Ufer-Modus enthalten Positionen.');
  }

  let zellen: Zelle[] = [...raster.values()].map((z) => [
    runden(z.lat / z.n, 6), runden(z.lon / z.n, 6), runden(z.tiefe / z.n, 2), z.tempN ? runden(z.temp / z.tempN, 1) : null,
  ]);
  if (zellen.length > MAX_ZELLEN) {
    const schritt = zellen.length / MAX_ZELLEN;
    zellen = Array.from({ length: MAX_ZELLEN }, (_, i) => zellen[Math.floor(i * schritt)]);
  }

  return {
    id: neueId(),
    name,
    importiert: new Date().toISOString(),
    messpunkte,
    maxTiefe: Math.max(...zellen.map((z) => z[2])),
    zellen,
  };
}

function runden(x: number, stellen: number) {
  const f = 10 ** stellen;
  return Math.round(x * f) / f;
}

// --- Anzeige ---

export type Bereich = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };

/** Ein Quadrat für die Karte: Mittelpunkt, halbe Kantenlänge in Grad, Tiefe */
export type Kachel = { lat: number; lon: number; hLat: number; hLon: number; tiefe: number };

/**
 * Fasst die Zellen im sichtbaren Bereich zu höchstens `max` Kacheln zusammen,
 * damit die Karte auch bei großen Scans flüssig bleibt.
 */
export function kachelnFuerBereich(alle: Tiefenkarte[], bereich: Bereich, max = 1200): Kachel[] {
  const latMin = bereich.latitude - bereich.latitudeDelta / 2;
  const latMax = bereich.latitude + bereich.latitudeDelta / 2;
  const lonMin = bereich.longitude - bereich.longitudeDelta / 2;
  const lonMax = bereich.longitude + bereich.longitudeDelta / 2;
  const sichtbar: Zelle[] = [];
  for (const k of alle) for (const z of k.zellen) {
    if (z[0] >= latMin && z[0] <= latMax && z[1] >= lonMin && z[1] <= lonMax) sichtbar.push(z);
  }
  if (sichtbar.length === 0) return [];

  const cos = Math.cos((bereich.latitude * Math.PI) / 180);
  // Kantenlänge so wählen, dass höchstens `max` Kacheln entstehen
  let meter = RASTER_METER;
  for (;;) {
    const dLat = meter / 111_320;
    const dLon = meter / (111_320 * cos);
    const gruppen = new Map<string, { tiefe: number; n: number; i: number; j: number }>();
    for (const z of sichtbar) {
      const i = Math.floor(z[0] / dLat);
      const j = Math.floor(z[1] / dLon);
      const key = `${i}:${j}`;
      const g = gruppen.get(key) ?? { tiefe: 0, n: 0, i, j };
      g.tiefe += z[2]; g.n++;
      gruppen.set(key, g);
    }
    if (gruppen.size <= max) {
      return [...gruppen.values()].map((g) => ({
        lat: (g.i + 0.5) * dLat,
        lon: (g.j + 0.5) * dLon,
        hLat: dLat / 2,
        hLon: dLon / 2,
        tiefe: g.tiefe / g.n,
      }));
    }
    meter *= 1.6;
  }
}

/** Nächste gemessene Tiefe zu einem Punkt (höchstens `radiusMeter` entfernt) */
export function tiefeAn(alle: Tiefenkarte[], lat: number, lon: number, radiusMeter = 20): { tiefe: number; temp: number | null } | null {
  const cos = Math.cos((lat * Math.PI) / 180);
  let beste: Zelle | null = null;
  let besteDist = radiusMeter;
  for (const k of alle) for (const z of k.zellen) {
    const dy = (z[0] - lat) * 111_320;
    const dx = (z[1] - lon) * 111_320 * cos;
    const d = Math.hypot(dx, dy);
    if (d < besteDist) { besteDist = d; beste = z; }
  }
  return beste ? { tiefe: beste[2], temp: beste[3] } : null;
}

/** Farbe nach Tiefe: flach = gelb, mittel = orange, tief = rot */
export function tiefenFarbe(tiefe: number, maxTiefe: number, alpha = 0.7): string {
  const t = Math.max(0, Math.min(1, tiefe / Math.max(1, maxTiefe)));
  const stufen = [
    [255, 235, 59], // gelb
    [255, 152, 0], // orange
    [211, 47, 47], // rot
  ];
  const pos = t * (stufen.length - 1);
  const i = Math.min(stufen.length - 2, Math.floor(pos));
  const f = pos - i;
  const c = stufen[i].map((v, k) => Math.round(v + (stufen[i + 1][k] - v) * f));
  return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}
