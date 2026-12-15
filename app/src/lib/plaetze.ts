import type { Angelplatz, Fang, Schneidertag } from './typen';
import { fangquote, type Quote } from './statistik';

/** Fänge und Schneidertage in diesem Umkreis (Meter) zählen zu einem Angelplatz. */
export const PLATZ_RADIUS_M = 300;

/** Entfernung zwischen zwei Punkten in Metern (Haversine) */
export function entfernungM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(a));
}

export function entfernungText(m: number): string {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })} km`;
}

/** Der nächstgelegene Platz im Radius, oder undefined */
export function platzFuer(plaetze: Angelplatz[], lat: number | null, lon: number | null): Angelplatz | undefined {
  if (lat == null || lon == null) return undefined;
  let bester: Angelplatz | undefined;
  let min = PLATZ_RADIUS_M;
  for (const p of plaetze) {
    const d = entfernungM(lat, lon, p.lat, p.lon);
    if (d <= min) { min = d; bester = p; }
  }
  return bester;
}

export type PlatzStatistik = {
  faenge: Fang[];
  schneider: Schneidertag[];
  quote: Quote;
  arten: [string, number][];
  koeder: [string, number][];
};

/** Alle Fänge und Schneidertage, die zu diesem Platz gehören (nächster Platz im Umkreis) */
export function platzStatistik(platz: Angelplatz, plaetze: Angelplatz[], faenge: Fang[], schneider: Schneidertag[]): PlatzStatistik {
  const hier = <T extends { lat: number | null; lon: number | null }>(e: T) => platzFuer(plaetze, e.lat, e.lon)?.id === platz.id;
  const f = faenge.filter(hier);
  const s = schneider.filter(hier);
  const zaehlen = (werte: string[]) => {
    const z = new Map<string, number>();
    werte.forEach((w) => { if (w) z.set(w, (z.get(w) ?? 0) + 1); });
    return [...z.entries()].sort((a, b) => b[1] - a[1]);
  };
  return {
    faenge: f,
    schneider: s,
    quote: fangquote(f, s),
    arten: zaehlen(f.map((x) => x.fischart)),
    koeder: zaehlen(f.map((x) => x.koeder)),
  };
}
