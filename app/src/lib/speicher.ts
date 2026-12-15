import { useSyncExternalStore } from 'react';
import * as SQLite from 'expo-sqlite';
import { Directory, File, Paths } from 'expo-file-system';
import type { Angelplatz, Fang, Schneidertag } from './typen';

/*
 * Lokaler Speicher: Fänge als JSON in SQLite, Fotos als JPEG-Dateien im App-Ordner.
 * Alles bleibt auf dem iPhone und funktioniert offline.
 */

const db = SQLite.openDatabaseSync('fangtagebuch.db');
db.execSync(`CREATE TABLE IF NOT EXISTS faenge (id TEXT PRIMARY KEY NOT NULL, datum TEXT NOT NULL, daten TEXT NOT NULL);`);
db.execSync(`CREATE TABLE IF NOT EXISTS einstellungen (schluessel TEXT PRIMARY KEY NOT NULL, wert TEXT NOT NULL);`);
db.execSync(`CREATE TABLE IF NOT EXISTS angelplaetze (id TEXT PRIMARY KEY NOT NULL, daten TEXT NOT NULL);`);
db.execSync(`CREATE TABLE IF NOT EXISTS schneidertage (id TEXT PRIMARY KEY NOT NULL, datum TEXT NOT NULL, daten TEXT NOT NULL);`);

export const fotoOrdner = new Directory(Paths.document, 'fotos');
if (!fotoOrdner.exists) fotoOrdner.create({ intermediates: true });

export function fotoDatei(fotoId: string): File {
  return new File(fotoOrdner, fotoId);
}

// --- kleiner Speicher mit Benachrichtigung, damit sich alle Ansichten aktualisieren ---
let cache: Fang[] = laden();
let cacheSchneider: Schneidertag[] = ladeSchneidertage();
let cachePlaetze: Angelplatz[] = ladePlaetze();
const zuhoerer = new Set<() => void>();

function laden(): Fang[] {
  const zeilen = db.getAllSync<{ daten: string }>('SELECT daten FROM faenge ORDER BY datum DESC');
  return zeilen.map((z) => JSON.parse(z.daten) as Fang);
}

function ladeSchneidertage(): Schneidertag[] {
  const zeilen = db.getAllSync<{ daten: string }>('SELECT daten FROM schneidertage ORDER BY datum DESC');
  return zeilen.map((z) => JSON.parse(z.daten) as Schneidertag);
}

function ladePlaetze(): Angelplatz[] {
  const zeilen = db.getAllSync<{ daten: string }>('SELECT daten FROM angelplaetze');
  return zeilen.map((z) => JSON.parse(z.daten) as Angelplatz).sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

function geaendert() {
  cache = laden();
  cacheSchneider = ladeSchneidertage();
  cachePlaetze = ladePlaetze();
  zuhoerer.forEach((z) => z());
}

const abonnieren = (z: () => void) => {
  zuhoerer.add(z);
  return () => { zuhoerer.delete(z); };
};

export function alleFaenge(): Fang[] {
  return cache;
}

export function holeFang(id: string): Fang | undefined {
  return cache.find((f) => f.id === id);
}

export function speichereFang(fang: Fang) {
  db.runSync('INSERT OR REPLACE INTO faenge (id, datum, daten) VALUES (?, ?, ?)', fang.id, fang.datum, JSON.stringify(fang));
  geaendert();
}

export function speichereViele(faenge: Fang[]) {
  db.withTransactionSync(() => {
    for (const fang of faenge) {
      db.runSync('INSERT OR REPLACE INTO faenge (id, datum, daten) VALUES (?, ?, ?)', fang.id, fang.datum, JSON.stringify(fang));
    }
  });
  geaendert();
}

export function loescheFang(fang: Fang) {
  for (const id of fang.fotoIds) {
    const datei = fotoDatei(id);
    if (datei.exists) datei.delete();
  }
  db.runSync('DELETE FROM faenge WHERE id = ?', fang.id);
  geaendert();
}

export function useFaenge(): Fang[] {
  return useSyncExternalStore(abonnieren, () => cache);
}

// --- Schneidertage ---

export function alleSchneidertage(): Schneidertag[] {
  return cacheSchneider;
}

export function speichereSchneidertag(tag: Schneidertag) {
  db.runSync('INSERT OR REPLACE INTO schneidertage (id, datum, daten) VALUES (?, ?, ?)', tag.id, tag.datum, JSON.stringify(tag));
  geaendert();
}

export function speichereVieleSchneidertage(tage: Schneidertag[]) {
  db.withTransactionSync(() => {
    for (const tag of tage) {
      db.runSync('INSERT OR REPLACE INTO schneidertage (id, datum, daten) VALUES (?, ?, ?)', tag.id, tag.datum, JSON.stringify(tag));
    }
  });
  geaendert();
}

export function loescheSchneidertag(tag: Schneidertag) {
  db.runSync('DELETE FROM schneidertage WHERE id = ?', tag.id);
  geaendert();
}

export function useSchneidertage(): Schneidertag[] {
  return useSyncExternalStore(abonnieren, () => cacheSchneider);
}

// --- Angelplätze ---

export function allePlaetze(): Angelplatz[] {
  return cachePlaetze;
}

export function holePlatz(id: string): Angelplatz | undefined {
  return cachePlaetze.find((p) => p.id === id);
}

export function speicherePlatz(platz: Angelplatz) {
  db.runSync('INSERT OR REPLACE INTO angelplaetze (id, daten) VALUES (?, ?)', platz.id, JSON.stringify(platz));
  geaendert();
}

export function speichereVielePlaetze(plaetze: Angelplatz[]) {
  db.withTransactionSync(() => {
    for (const p of plaetze) db.runSync('INSERT OR REPLACE INTO angelplaetze (id, daten) VALUES (?, ?)', p.id, JSON.stringify(p));
  });
  geaendert();
}

export function loeschePlatz(platz: Angelplatz) {
  db.runSync('DELETE FROM angelplaetze WHERE id = ?', platz.id);
  geaendert();
}

export function usePlaetze(): Angelplatz[] {
  return useSyncExternalStore(abonnieren, () => cachePlaetze);
}

// --- Einstellungen (z. B. Bundesland) ---

let cacheEinstellungen: Record<string, string> = Object.fromEntries(
  db.getAllSync<{ schluessel: string; wert: string }>('SELECT schluessel, wert FROM einstellungen').map((z) => [z.schluessel, z.wert]),
);

export function einstellung(schluessel: string): string | null {
  return cacheEinstellungen[schluessel] ?? null;
}

export function setzeEinstellung(schluessel: string, wert: string) {
  db.runSync('INSERT OR REPLACE INTO einstellungen (schluessel, wert) VALUES (?, ?)', schluessel, wert);
  cacheEinstellungen = { ...cacheEinstellungen, [schluessel]: wert };
  zuhoerer.forEach((z) => z());
}

export function useEinstellung(schluessel: string): string | null {
  return useSyncExternalStore(abonnieren, () => cacheEinstellungen[schluessel] ?? null);
}
