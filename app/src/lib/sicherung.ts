import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { alleFaenge, alleSchneidertage, fotoDatei, speichereViele, speichereVieleSchneidertage } from './speicher';
import type { Fang, Schneidertag } from './typen';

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
  fotos?: { id: string; fangId: string; daten: string }[];
};

export async function sicherungExportieren() {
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
    app: 'fangtagebuch', version: 1, erstellt: new Date().toISOString(), faenge, schneidertage: alleSchneidertage(), fotos,
  };
  const datei = new File(Paths.cache, `fangtagebuch-${new Date().toISOString().slice(0, 10)}.json`);
  if (datei.exists) datei.delete();
  datei.create();
  datei.write(JSON.stringify(daten));
  await Sharing.shareAsync(datei.uri, { mimeType: 'application/json', dialogTitle: 'Fangtagebuch-Sicherung', UTI: 'public.json' });
}

/** Gibt die Anzahl der importierten Fänge zurück, oder null wenn abgebrochen. */
export async function sicherungImportieren(): Promise<number | null> {
  const auswahl = await File.pickFileAsync({ mimeTypes: ['application/json'] });
  if (auswahl.canceled || !auswahl.result) return null;
  const daten = JSON.parse(await auswahl.result.text()) as Sicherung;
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
  return faenge.length;
}

function neuerFotoName(id: string): string {
  return id.endsWith('.jpg') ? id : `${id}.jpg`;
}
