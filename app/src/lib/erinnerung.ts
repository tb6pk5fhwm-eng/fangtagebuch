import * as Notifications from 'expo-notifications';
import * as Location from 'expo-location';
import { alleFaenge, einstellung, setzeEinstellung } from './speicher';
import { BUNDESLAENDER, inSchonzeit, regelFuer } from './schonzeiten';
import { tagesprognose } from './prognose';
import { ladeVorhersage, tageswetter, type Stunde } from './vorhersage';

/*
 * Beißtag-Erinnerung: Die App rechnet für die nächsten 7 Tage die Prognose für deine Fischarten
 * (Jahreszeit, Mond, deine Fangzeiten und Wetter) und plant für jeden Top-Tag eine Mitteilung
 * am Vorabend um 19 Uhr. Das passiert lokal auf dem iPhone, jedes Mal wenn die App geöffnet wird.
 */

export const ERINNERUNG_UHRZEIT = 19;
const STANDARD_ARTEN = ['Hecht', 'Zander', 'Barsch'];

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export function erinnerungAn(): boolean {
  return einstellung('erinnerung') === 'an';
}

export function erinnerungArten(): string[] {
  const text = einstellung('erinnerungArten');
  if (!text) return STANDARD_ARTEN;
  try { return JSON.parse(text) as string[]; } catch { return STANDARD_ARTEN; }
}

export function setzeErinnerungArten(arten: string[]) {
  setzeEinstellung('erinnerungArten', JSON.stringify(arten));
}

/** Fragt nach der Erlaubnis für Mitteilungen. Gibt true zurück, wenn erlaubt. */
export async function erlaubnisAnfragen(): Promise<boolean> {
  const jetzt = await Notifications.getPermissionsAsync();
  if (jetzt.granted) return true;
  if (!jetzt.canAskAgain) return false;
  const neu = await Notifications.requestPermissionsAsync();
  return neu.granted;
}

async function ort(): Promise<{ lat: number; lon: number } | null> {
  try {
    const erlaubnis = await Location.getForegroundPermissionsAsync();
    if (erlaubnis.granted) {
      const pos = await Location.getLastKnownPositionAsync();
      if (pos) return { lat: pos.coords.latitude, lon: pos.coords.longitude };
    }
  } catch { /* weiter mit letztem Fang */ }
  const letzter = alleFaenge().find((f) => f.lat != null && f.lon != null);
  return letzter ? { lat: letzter.lat as number, lon: letzter.lon as number } : null;
}

export type Beisstag = { datum: Date; fischart: string; sterne: number; zeit: string | null; wetter: string | null };

/** Die Top-Tage der nächsten 7 Tage für die gewählten Fischarten (mind. 4 Sterne inkl. Wetter) */
export async function beisstageBerechnen(): Promise<Beisstag[]> {
  const o = await ort();
  if (!o) return [];
  const arten = erinnerungArten();
  const land = BUNDESLAENDER.find((l) => l.name === einstellung('bundesland'));
  let vorhersage: Stunde[] | null = null;
  try { vorhersage = await ladeVorhersage(o.lat, o.lon); } catch { /* ohne Wetter weiter */ }

  const tage: Beisstag[] = [];
  for (let i = 1; i <= 7; i++) {
    const datum = new Date();
    datum.setDate(datum.getDate() + i);
    datum.setHours(12, 0, 0, 0);
    const p = tagesprognose(datum, o.lat, o.lon, alleFaenge());
    const w = vorhersage ? tageswetter(vorhersage, datum) : null;
    let bester: Beisstag | null = null;
    for (const a of p.arten) {
      if (!arten.includes(a.fischart)) continue;
      const regel = land ? regelFuer(land, a.fischart) : undefined;
      if (regel && inSchonzeit(regel, datum)) continue;
      const sterne = Math.max(0, Math.min(5, a.sterne + (w?.bewertung ?? 0)));
      if (!bester || sterne > bester.sterne) {
        const z = a.eigeneZeit ?? (a.zeiten[0] ? `${a.zeiten[0].von}–${a.zeiten[0].bis}` : null);
        bester = { datum, fischart: a.fischart, sterne, zeit: z, wetter: w && w.bewertung !== 0 ? w.hinweis : null };
      }
    }
    if (bester && bester.sterne >= 4) tage.push(bester);
  }
  return tage;
}

/** Plant alle Erinnerungen neu. Gibt die Anzahl der geplanten Mitteilungen zurück. */
export async function erinnerungenPlanen(): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!erinnerungAn()) return 0;
  const erlaubnis = await Notifications.getPermissionsAsync();
  if (!erlaubnis.granted) return 0;

  const tage = await beisstageBerechnen();
  let anzahl = 0;
  for (const t of tage) {
    const wann = new Date(t.datum);
    wann.setDate(wann.getDate() - 1);
    wann.setHours(ERINNERUNG_UHRZEIT, 0, 0, 0);
    if (wann.getTime() <= Date.now()) continue;
    const wochentag = t.datum.toLocaleDateString('de-DE', { weekday: 'long' });
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `🎣 Morgen (${wochentag}) Top-Tag für ${t.fischart}`,
        body: [
          `${'★'.repeat(t.sterne)}${'☆'.repeat(5 - t.sterne)}`,
          t.zeit ? `beste Zeit ${t.zeit}` : null,
          t.wetter,
        ].filter(Boolean).join(' · '),
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: wann },
    });
    anzahl++;
  }
  return anzahl;
}
