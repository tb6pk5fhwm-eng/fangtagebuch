import type { Fang } from './typen';
import { mondphase } from './mond';
import { jahreszeit } from './prognose';

/*
 * Persönliche Erfolgsauswertung: Unter welchen Bedingungen hast DU gefangen?
 * Zählt die Fänge je Köder, Methode, Tageszeit, Luftdruck-Trend, Wind, Temperatur, Mond und Jahreszeit.
 */

export type Gruppe = { name: string; anzahl: number };
export type Kategorie = { titel: string; gruppen: Gruppe[]; ohneDaten: number };

function zaehlen(faenge: Fang[], schluessel: (f: Fang) => string | null, reihenfolge?: string[]): Kategorie & { titel: '' } {
  const z = new Map<string, number>();
  let ohne = 0;
  faenge.forEach((f) => {
    const k = schluessel(f);
    if (k == null || k === '') { ohne++; return; }
    z.set(k, (z.get(k) ?? 0) + 1);
  });
  let gruppen = [...z.entries()].map(([name, anzahl]) => ({ name, anzahl }));
  if (reihenfolge) gruppen = gruppen.sort((a, b) => reihenfolge.indexOf(a.name) - reihenfolge.indexOf(b.name));
  else gruppen = gruppen.sort((a, b) => b.anzahl - a.anzahl);
  return { titel: '', gruppen, ohneDaten: ohne };
}

const TAGESZEITEN = ['Früh (4–8 Uhr)', 'Vormittag (8–12)', 'Mittag (12–15)', 'Nachmittag (15–18)', 'Abend (18–22)', 'Nacht (22–4)'];
function tageszeit(f: Fang): string {
  const h = new Date(f.datum).getHours();
  if (h >= 4 && h < 8) return TAGESZEITEN[0];
  if (h < 12 && h >= 8) return TAGESZEITEN[1];
  if (h >= 12 && h < 15) return TAGESZEITEN[2];
  if (h >= 15 && h < 18) return TAGESZEITEN[3];
  if (h >= 18 && h < 22) return TAGESZEITEN[4];
  return TAGESZEITEN[5];
}

const DRUCK = ['Stark fallend', 'Fallend', 'Stabil', 'Steigend', 'Stark steigend'];
function druckTrend(f: Fang): string | null {
  const t = f.wetter?.luftdruckTrendHpa;
  if (t == null) return null;
  if (t <= -1.5) return DRUCK[0];
  if (t < -0.5) return DRUCK[1];
  if (t <= 0.5) return DRUCK[2];
  if (t < 1.5) return DRUCK[3];
  return DRUCK[4];
}

const WIND = ['Windstill (unter 6 km/h)', 'Leicht (6–19 km/h)', 'Mäßig (20–38 km/h)', 'Stark (ab 39 km/h)'];
function wind(f: Fang): string | null {
  const w = f.wetter?.windKmh;
  if (w == null) return null;
  return w < 6 ? WIND[0] : w < 20 ? WIND[1] : w < 39 ? WIND[2] : WIND[3];
}

const TEMP = ['Unter 0 °C', '0–9 °C', '10–19 °C', '20–29 °C', 'Ab 30 °C'];
function temperatur(f: Fang): string | null {
  const t = f.wetter?.temperaturC;
  if (t == null) return null;
  return t < 0 ? TEMP[0] : t < 10 ? TEMP[1] : t < 20 ? TEMP[2] : t < 30 ? TEMP[3] : TEMP[4];
}

const HIMMEL = ['Sonnig (bis 25 %)', 'Wechselnd (26–75 %)', 'Bedeckt (über 75 %)', 'Regen'];
function himmel(f: Fang): string | null {
  const w = f.wetter;
  if (!w) return null;
  if ((w.niederschlagMm ?? 0) >= 0.2) return HIMMEL[3];
  if (w.bewoelkungProzent == null) return null;
  return w.bewoelkungProzent <= 25 ? HIMMEL[0] : w.bewoelkungProzent <= 75 ? HIMMEL[1] : HIMMEL[2];
}

const MOND = ['Rund um Neumond', 'Zunehmend', 'Rund um Vollmond', 'Abnehmend'];
function mond(f: Fang): string {
  const a = mondphase(new Date(f.datum)).alter;
  if (a < 2.5 || a > 27) return MOND[0];
  if (a < 12.3) return MOND[1];
  if (a <= 17.3) return MOND[2];
  return MOND[3];
}

export function auswerten(faenge: Fang[]): Kategorie[] {
  const k = (titel: string, x: ReturnType<typeof zaehlen>): Kategorie => ({ ...x, titel });
  return [
    k('Köder', zaehlen(faenge, (f) => f.koeder.trim())),
    k('Methode', zaehlen(faenge, (f) => f.methode)),
    k('Tageszeit', zaehlen(faenge, tageszeit, TAGESZEITEN)),
    k('Luftdruck (3 Stunden vor dem Fang)', zaehlen(faenge, druckTrend, DRUCK)),
    k('Wind', zaehlen(faenge, wind, WIND)),
    k('Lufttemperatur', zaehlen(faenge, temperatur, TEMP)),
    k('Himmel', zaehlen(faenge, himmel, HIMMEL)),
    k('Mond', zaehlen(faenge, mond, MOND)),
    k('Jahreszeit', zaehlen(faenge, (f) => jahreszeit(new Date(f.datum)), ['Frühling', 'Sommer', 'Herbst', 'Winter'])),
  ];
}

/** Kurzes Erfolgsprofil: die stärkste Gruppe je Kategorie (nur wenn sie klar vorne liegt) */
export function erfolgsprofil(kategorien: Kategorie[]): string[] {
  const saetze: string[] = [];
  for (const k of kategorien) {
    const summe = k.gruppen.reduce((s, g) => s + g.anzahl, 0);
    if (summe < 3) continue;
    const top = [...k.gruppen].sort((a, b) => b.anzahl - a.anzahl)[0];
    const anteil = top.anzahl / summe;
    if (anteil < 0.4 && k.gruppen.length > 2) continue;
    saetze.push(`${k.titel.replace(/ \(.*\)$/, '')}: ${top.name.replace(/ \(.*\)$/, '')} (${Math.round(anteil * 100)} % deiner Fänge)`);
  }
  return saetze;
}
