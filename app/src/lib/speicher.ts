import { useSyncExternalStore } from 'react';
import * as SQLite from 'expo-sqlite';
import { Directory, File, Paths } from 'expo-file-system';
import type { Fang } from './typen';

/*
 * Lokaler Speicher: Fänge als JSON in SQLite, Fotos als JPEG-Dateien im App-Ordner.
 * Alles bleibt auf dem iPhone und funktioniert offline.
 */

const db = SQLite.openDatabaseSync('fangtagebuch.db');
db.execSync(`CREATE TABLE IF NOT EXISTS faenge (id TEXT PRIMARY KEY NOT NULL, datum TEXT NOT NULL, daten TEXT NOT NULL);`);

export const fotoOrdner = new Directory(Paths.document, 'fotos');
if (!fotoOrdner.exists) fotoOrdner.create({ intermediates: true });

export function fotoDatei(fotoId: string): File {
  return new File(fotoOrdner, fotoId);
}

// --- kleiner Speicher mit Benachrichtigung, damit sich alle Ansichten aktualisieren ---
let cache: Fang[] = laden();
const zuhoerer = new Set<() => void>();

function laden(): Fang[] {
  const zeilen = db.getAllSync<{ daten: string }>('SELECT daten FROM faenge ORDER BY datum DESC');
  return zeilen.map((z) => JSON.parse(z.daten) as Fang);
}

function geaendert() {
  cache = laden();
  zuhoerer.forEach((z) => z());
}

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
  return useSyncExternalStore(
    (z) => {
      zuhoerer.add(z);
      return () => zuhoerer.delete(z);
    },
    () => cache,
  );
}
