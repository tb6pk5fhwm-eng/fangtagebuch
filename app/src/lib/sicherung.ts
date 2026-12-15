import * as Sharing from 'expo-sharing';
import { Directory, File, Paths } from 'expo-file-system';
import { alleFaenge, allePlaetze, alleSchneidertage, fotoDatei, speichereViele, speichereVielePlaetze, speichereVieleSchneidertage } from './speicher';
import type { Angelplatz, Fang, Schneidertag } from './typen';

/*
 * Sicherung im selben Format wie die Web-App:
 * { app: 'fangtagebuch', version: 1, faenge: Fang[], fotos: { id, fangId, daten: 'data:image/jpeg;base64,...' }[] }
 * So lassen sich Fänge aus der Web-App in die App übernehmen und umgekehrt.
 */

type Sicherung = {
  app: string;
  version: number;
  erstellt?: string;
  faenge: Fang[];
  schneidertage?: Schneidertag[];
  angelplaetze?: Angelplatz[];
  fotos?: { id: string; fangId: string; daten: string }[];
};

/** Erstellt die komplette Sicherung (Fänge, Schneidertage, Fotos) als JSON-Text */
async function sicherungErstellen(): Promise<string> {
  const faenge = alleFaenge();
  const fotos: Sicherung['fotos'] = [];
  for (const fang of faenge) {
    for (const id of fang.fotoIds) {
      const datei = fotoDatei(id);
      if (datei.exists) {
        fotos.push({ id, fangId: fang.id, daten: `data:image/jpeg;base64,${await datei.base64()}` });
      }
    }
  }
  const daten: Sicherung = {
    app: 'fangtagebuch', version: 1, erstellt: new Date().toISOString(), faenge, schneidertage: alleSchneidertage(), angelplaetze: allePlaetze(), fotos,
  };
  return JSON.stringify(daten);
}

export async function sicherungExportieren() {
  const datei = new File(Paths.cache, `fangtagebuch-${new Date().toISOString().slice(0, 10)}.json`);
  if (datei.exists) datei.delete();
  datei.create();
  datei.write(await sicherungErstellen());
  await Sharing.shareAsync(datei.uri, { mimeType: 'application/json', dialogTitle: 'Fangtagebuch-Sicherung', UTI: 'public.json' });
}

/** Gibt die Anzahl der importierten Fänge zurück, oder null wenn abgebrochen. */
export async function sicherungImportieren(): Promise<number | null> {
  const auswahl = await File.pickFileAsync({ mimeTypes: ['application/json'] });
  if (auswahl.canceled || !auswahl.result) return null;
  return sicherungEinspielen(await auswahl.result.text());
}

/** Spielt eine Sicherung ein. Vorhandene Einträge mit gleicher ID werden überschrieben, nichts wird gelöscht. */
export function sicherungEinspielen(text: string): number {
  const daten = JSON.parse(text) as Sicherung;
  if (daten.app !== 'fangtagebuch') throw new Error('Das ist keine Fangtagebuch-Sicherung.');

  for (const foto of daten.fotos ?? []) {
    // Web-App-Fotos haben keine Endung; einheitlich als .jpg speichern
    const base64 = foto.daten.slice(foto.daten.indexOf(',') + 1);
    const datei = fotoDatei(neuerFotoName(foto.id));
    if (!datei.exists) {
      datei.create();
      datei.write(base64, { encoding: 'base64' });
    }
  }
  const faenge = daten.faenge.map((f) => ({ ...f, fotoIds: (f.fotoIds ?? []).map(neuerFotoName) }));
  speichereViele(faenge);
  if (daten.schneidertage?.length) speichereVieleSchneidertage(daten.schneidertage);
  if (daten.angelplaetze?.length) speichereVielePlaetze(daten.angelplaetze);
  return faenge.length;
}

function neuerFotoName(id: string): string {
  return id.endsWith('.jpg') ? id : `${id}.jpg`;
}

// --- Automatische tägliche Sicherung ---
// Einmal pro Tag beim Öffnen der App, im App-Ordner, die letzten 7 bleiben erhalten.

const autoOrdner = new Directory(Paths.document, 'sicherungen');
const BEHALTEN = 7;

export type AutoSicherung = { datei: File; datum: string; groesseKb: number };

export function autoSicherungen(): AutoSicherung[] {
  if (!autoOrdner.exists) return [];
  return autoOrdner
    .list()
    .filter((e): e is File => e instanceof File && /^auto-\d{4}-\d{2}-\d{2}\.json$/.test(e.name))
    .map((d) => ({ datei: d, datum: d.name.slice(5, 15), groesseKb: Math.round(d.size / 1024) }))
    .sort((a, b) => b.datum.localeCompare(a.datum));
}

function heute(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Legt die heutige Sicherung an, falls es noch keine gibt. Gibt true zurück, wenn gesichert wurde. */
export async function autoSicherung(): Promise<boolean> {
  if (alleFaenge().length === 0 && alleSchneidertage().length === 0) return false;
  if (!autoOrdner.exists) autoOrdner.create({ intermediates: true });
  const name = `auto-${heute()}.json`;
  const datei = new File(autoOrdner, name);
  if (datei.exists) return false;
  datei.create();
  datei.write(await sicherungErstellen());
  autoSicherungen().slice(BEHALTEN).forEach((a) => a.datei.delete());
  return true;
}

export async function autoSicherungTeilen(a: AutoSicherung) {
  await Sharing.shareAsync(a.datei.uri, { mimeType: 'application/json', dialogTitle: 'Fangtagebuch-Sicherung', UTI: 'public.json' });
}

export async function autoSicherungEinspielen(a: AutoSicherung): Promise<number> {
  return sicherungEinspielen(await a.datei.text());
}
