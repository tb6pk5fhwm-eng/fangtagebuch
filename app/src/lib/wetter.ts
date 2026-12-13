import type { Fang, Schneidertag, Wetter } from './typen';
import { alleFaenge, alleSchneidertage, speichereFang, speichereSchneidertag } from './speicher';

/*
 * Wetter von Open-Meteo (https://open-meteo.com).
 * Kostenlos nur für nicht-kommerzielle Nutzung, kein API-Schlüssel, Daten unter CC BY 4.0.
 * Für einen Verkauf der App muss hier ein bezahlter Tarif oder ein anderer Dienst rein.
 */

type Antwort = {
  hourly?: {
    time: number[];
    temperature_2m: (number | null)[];
    surface_pressure: (number | null)[];
    wind_speed_10m: (number | null)[];
    wind_gusts_10m: (number | null)[];
    wind_direction_10m: (number | null)[];
    cloud_cover: (number | null)[];
    precipitation: (number | null)[];
  };
};

export async function ladeWetter(lat: number, lon: number, zeitpunkt: string): Promise<Wetter> {
  const zeit = new Date(zeitpunkt);
  const tage = (Date.now() - zeit.getTime()) / 86_400_000;
  const basis = tage > 60
    ? 'https://archive-api.open-meteo.com/v1/archive'
    : 'https://api.open-meteo.com/v1/forecast';
  const tag = (d: Date) => d.toISOString().slice(0, 10);
  const parameter = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    hourly: 'temperature_2m,surface_pressure,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,precipitation',
    start_date: tag(new Date(zeit.getTime() - 86_400_000)),
    end_date: tag(zeit),
    timezone: 'GMT',
    timeformat: 'unixtime',
    wind_speed_unit: 'kmh',
  });
  const res = await fetch(`${basis}?${parameter.toString()}`);
  if (!res.ok) throw new Error('Wetter nicht verfügbar');
  const h = ((await res.json()) as Antwort).hourly;
  if (!h || h.time.length === 0) throw new Error('Keine Wetterdaten');

  const ziel = zeit.getTime() / 1000;
  let i = 0;
  h.time.forEach((t, j) => {
    if (Math.abs(t - ziel) < Math.abs(h.time[i] - ziel)) i = j;
  });
  const druck = h.surface_pressure;
  const jetzt = druck[i];
  const vorher = i >= 3 ? druck[i - 3] : null;

  return {
    temperaturC: h.temperature_2m[i],
    windKmh: h.wind_speed_10m[i],
    boeenKmh: h.wind_gusts_10m[i],
    windrichtungGrad: h.wind_direction_10m[i],
    luftdruckHpa: jetzt,
    luftdruckTrendHpa: jetzt != null && vorher != null ? jetzt - vorher : null,
    bewoelkungProzent: h.cloud_cover[i],
    niederschlagMm: h.precipitation[i],
  };
}

/** Holt das Wetter für einen Fang und speichert es. Gibt true zurück, wenn es geklappt hat. */
export async function wetterFuerFang(fang: Fang): Promise<boolean> {
  if (fang.lat == null || fang.lon == null) return false;
  try {
    const wetter = await ladeWetter(fang.lat, fang.lon, fang.datum);
    speichereFang({ ...fang, wetter });
    return true;
  } catch {
    return false;
  }
}

/** Holt das Wetter für einen Schneidertag und speichert es. */
export async function wetterFuerSchneidertag(tag: Schneidertag): Promise<boolean> {
  if (tag.lat == null || tag.lon == null) return false;
  try {
    const wetter = await ladeWetter(tag.lat, tag.lon, tag.datum);
    speichereSchneidertag({ ...tag, wetter });
    return true;
  } catch {
    return false;
  }
}

/** Lädt für alle Fänge ohne Wetter das Wetter nach (z. B. wenn am Wasser kein Netz war). */
export async function fehlendesWetterNachladen(): Promise<number> {
  let anzahl = 0;
  for (const fang of alleFaenge()) {
    if (!fang.wetter && fang.lat != null) {
      if (await wetterFuerFang(fang)) anzahl++;
    }
  }
  for (const tag of alleSchneidertage()) {
    if (!tag.wetter && tag.lat != null) {
      if (await wetterFuerSchneidertag(tag)) anzahl++;
    }
  }
  return anzahl;
}

export function windrichtung(grad: number | null): string {
  if (grad == null) return '–';
  return ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'][Math.floor(((grad % 360) + 22.5) / 45) % 8];
}

export function beaufort(kmh: number | null): number | null {
  if (kmh == null) return null;
  const grenzen = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
  const i = grenzen.findIndex((g) => kmh < g);
  return i === -1 ? 12 : i;
}

export function trendText(hpa: number | null): string {
  if (hpa == null) return '–';
  const pfeil = hpa > 0.5 ? '↑ steigend' : hpa < -0.5 ? '↓ fallend' : '→ stabil';
  const wert = hpa.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `${pfeil} (${hpa > 0 ? '+' : ''}${wert} hPa/3 h)`;
}
