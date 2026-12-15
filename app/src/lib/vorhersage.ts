/*
 * Wettervorhersage für die nächsten 14 Tage von Open-Meteo (gleiche Quelle wie das Fang-Wetter).
 * Luftdruck auf Meereshöhe (pressure_msl), damit Werte zwischen Orten vergleichbar sind.
 */

export type Stunde = {
  zeit: Date;
  temperaturC: number | null;
  luftdruckHpa: number | null;
  windKmh: number | null;
  boeenKmh: number | null;
  windrichtungGrad: number | null;
  regenProzent: number | null;
  bewoelkungProzent: number | null;
};

export type Tageswetter = {
  stunden: Stunde[];
  tempMin: number | null;
  tempMax: number | null;
  druckMorgens: number | null;
  druckAbends: number | null;
  /** Änderung über den Tag (6 bis 21 Uhr) in hPa */
  druckAenderung: number | null;
  windMittel: number | null;
  boeenMax: number | null;
  windrichtungGrad: number | null;
  regenMax: number | null;
  /** −1 schlecht, 0 normal, +1 gut für Raubfische/Friedfische allgemein */
  bewertung: -1 | 0 | 1;
  hinweis: string;
};

type Antwort = {
  hourly?: {
    time: number[];
    temperature_2m: (number | null)[];
    pressure_msl: (number | null)[];
    wind_speed_10m: (number | null)[];
    wind_gusts_10m: (number | null)[];
    wind_direction_10m: (number | null)[];
    precipitation_probability: (number | null)[];
    cloud_cover: (number | null)[];
  };
};

const cache = new Map<string, { geladen: number; stunden: Stunde[] }>();

/** Stündliche Vorhersage für 14 Tage. Wird 30 Minuten zwischengespeichert. */
export async function ladeVorhersage(lat: number, lon: number): Promise<Stunde[]> {
  const schluessel = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const alt = cache.get(schluessel);
  if (alt && Date.now() - alt.geladen < 30 * 60_000) return alt.stunden;

  const parameter = new URLSearchParams({
    latitude: lat.toFixed(4),
    longitude: lon.toFixed(4),
    hourly: 'temperature_2m,pressure_msl,wind_speed_10m,wind_gusts_10m,wind_direction_10m,precipitation_probability,cloud_cover',
    forecast_days: '14',
    timezone: 'GMT',
    timeformat: 'unixtime',
    wind_speed_unit: 'kmh',
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${parameter.toString()}`);
  if (!res.ok) throw new Error('Vorhersage nicht verfügbar');
  const h = ((await res.json()) as Antwort).hourly;
  if (!h || h.time.length === 0) throw new Error('Keine Vorhersagedaten');
  const stunden: Stunde[] = h.time.map((t, i) => ({
    zeit: new Date(t * 1000),
    temperaturC: h.temperature_2m[i],
    luftdruckHpa: h.pressure_msl[i],
    windKmh: h.wind_speed_10m[i],
    boeenKmh: h.wind_gusts_10m[i],
    windrichtungGrad: h.wind_direction_10m[i],
    regenProzent: h.precipitation_probability[i],
    bewoelkungProzent: h.cloud_cover[i],
  }));
  cache.set(schluessel, { geladen: Date.now(), stunden });
  return stunden;
}

const zahlen = (werte: (number | null)[]) => werte.filter((w): w is number => w != null && Number.isFinite(w));

/** Fasst die Stunden eines Kalendertags (Ortszeit des iPhones) zusammen */
export function tageswetter(stunden: Stunde[], datum: Date): Tageswetter | null {
  const tag = stunden.filter((s) =>
    s.zeit.getFullYear() === datum.getFullYear() && s.zeit.getMonth() === datum.getMonth() && s.zeit.getDate() === datum.getDate());
  if (tag.length < 12) return null;
  const temp = zahlen(tag.map((s) => s.temperaturC));
  const wind = zahlen(tag.filter((s) => s.zeit.getHours() >= 6 && s.zeit.getHours() <= 21).map((s) => s.windKmh));
  const boeen = zahlen(tag.map((s) => s.boeenKmh));
  const regen = zahlen(tag.map((s) => s.regenProzent));
  const druckUm = (h: number) => tag.find((s) => s.zeit.getHours() === h)?.luftdruckHpa ?? null;
  const morgens = druckUm(6);
  const abends = druckUm(21);
  const aenderung = morgens != null && abends != null ? abends - morgens : null;
  const mittag = tag.find((s) => s.zeit.getHours() === 12);
  const windMittel = wind.length ? wind.reduce((a, b) => a + b, 0) / wind.length : null;
  const boeenMax = boeen.length ? Math.max(...boeen) : null;

  // Faustregeln: leicht fallender Luftdruck und etwas Wind sind gut, Sturm und stark steigender Druck eher schlecht
  let bewertung: -1 | 0 | 1 = 0;
  let hinweis = 'Normales Angelwetter.';
  if (boeenMax != null && boeenMax >= 60) {
    bewertung = -1; hinweis = 'Sturmböen erwartet. Vom Boot aus nicht angeln, am Ufer auf Bäume achten.';
  } else if (aenderung != null && aenderung >= 4) {
    bewertung = -1; hinweis = 'Luftdruck steigt stark (Hochdruck kommt). Fische oft träge, fein und langsam fischen.';
  } else if (aenderung != null && aenderung <= -4) {
    bewertung = 1; hinweis = 'Luftdruck fällt deutlich (Wetterwechsel). Raubfische beißen davor oft gut.';
  } else if (aenderung != null && aenderung <= -1) {
    bewertung = 1; hinweis = 'Luftdruck fällt leicht. Meist gutes Beißwetter, vor allem für Raubfische.';
  } else if (aenderung != null && Math.abs(aenderung) < 1 && windMittel != null && windMittel >= 8 && windMittel < 30) {
    bewertung = 1; hinweis = 'Stabiler Luftdruck und leichter Wind. Wind kräuselt das Wasser, das macht Fische mutiger.';
  } else if (windMittel != null && windMittel < 5 && (mittag?.bewoelkungProzent ?? 100) < 25) {
    hinweis = 'Windstill und sonnig. Am besten früh morgens und abends angeln.';
  }

  return {
    stunden: tag,
    tempMin: temp.length ? Math.min(...temp) : null,
    tempMax: temp.length ? Math.max(...temp) : null,
    druckMorgens: morgens,
    druckAbends: abends,
    druckAenderung: aenderung,
    windMittel,
    boeenMax,
    windrichtungGrad: mittag?.windrichtungGrad ?? null,
    regenMax: regen.length ? Math.max(...regen) : null,
    bewertung,
    hinweis,
  };
}
