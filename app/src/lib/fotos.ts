import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File } from 'expo-file-system';
import { fotoDatei } from './speicher';
import { neueId } from './typen';

/**
 * Verkleinert ein Bild, speichert es neu als JPEG im App-Ordner und gibt den Dateinamen zurück.
 * Durch das Neu-Speichern gehen alle Metadaten (auch GPS) verloren, damit Hotspots privat bleiben.
 */
async function fotoUebernehmen(uri: string, breite: number): Promise<string> {
  const kontext = ImageManipulator.manipulate(uri);
  if (breite > 1600) kontext.resize({ width: 1600 });
  const bild = await kontext.renderAsync();
  const ergebnis = await bild.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
  const id = `${neueId()}.jpg`;
  new File(ergebnis.uri).moveSync(fotoDatei(id));
  return id;
}

export async function fotoAufnehmen(): Promise<string[]> {
  const erlaubnis = await ImagePicker.requestCameraPermissionsAsync();
  if (!erlaubnis.granted) throw new Error('Kein Zugriff auf die Kamera. Bitte in den Einstellungen erlauben.');
  const ergebnis = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1, exif: false });
  if (ergebnis.canceled) return [];
  return Promise.all(ergebnis.assets.map((a) => fotoUebernehmen(a.uri, a.width)));
}

export async function fotosWaehlen(): Promise<string[]> {
  const ergebnis = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 10,
    quality: 1,
    exif: false,
  });
  if (ergebnis.canceled) return [];
  return Promise.all(ergebnis.assets.map((a) => fotoUebernehmen(a.uri, a.width)));
}
