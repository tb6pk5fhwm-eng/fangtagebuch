export type Wetter = {
  temperaturC: number | null;
  windKmh: number | null;
  boeenKmh: number | null;
  windrichtungGrad: number | null;
  luftdruckHpa: number | null;
  /** Änderung des Luftdrucks in den 3 Stunden vor dem Fang (hPa) */
  luftdruckTrendHpa: number | null;
  bewoelkungProzent: number | null;
  niederschlagMm: number | null;
};

/** Ein Fang. Gleiches Format wie in der Web-App, damit Sicherungen austauschbar sind. */
export type Fang = {
  id: string;
  datum: string; // ISO-Zeit
  fischart: string;
  laengeCm: number | null;
  gewichtGramm: number | null;
  koeder: string;
  methode: string;
  gewaesser: string;
  notiz: string;
  zurueckgesetzt: boolean;
  lat: number | null;
  lon: number | null;
  /** Dateinamen der Fotos im App-Ordner */
  fotoIds: string[];
  wetter: Wetter | null;
};

/** Ein Angeltag ohne Fang. Zählt für die Fangquote. */
export type Schneidertag = {
  id: string;
  datum: string; // ISO-Zeit
  gewaesser: string;
  koeder: string;
  methode: string;
  stunden: number | null;
  notiz: string;
  lat: number | null;
  lon: number | null;
  wetter: Wetter | null;
};

/** Ein gespeicherter Angelplatz (Spot). Fänge im Umkreis werden ihm automatisch zugeordnet. */
export type Angelplatz = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  notiz: string;
  erstellt: string; // ISO-Zeit
};

export const FISCHARTEN = [
  'Hecht', 'Zander', 'Barsch', 'Karpfen', 'Schleie', 'Brasse', 'Rotauge', 'Aal', 'Wels',
  'Forelle', 'Bachforelle', 'Regenbogenforelle', 'Äsche', 'Döbel', 'Rapfen', 'Dorsch',
  'Meerforelle', 'Hornhecht',
];

export const METHODEN = [
  'Spinnfischen', 'Grundangeln', 'Posenangeln', 'Feedern', 'Fliegenfischen',
  'Schleppen', 'Vertikalangeln', 'Andere',
];

export const FARBEN = {
  blau: '#0f4c5c',
  hell: '#e6f1f3',
  grau: '#6e6e73',
  hintergrund: '#f2f2f7',
  flaeche: '#ffffff',
  rand: '#d1d1d6',
  rot: '#d70015',
};

export function neueId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function zahl(v: number | null | undefined, stellen = 0): string | null {
  if (v == null || Number.isNaN(v)) return null;
  return v.toLocaleString('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
}

export function datumText(iso: string): string {
  return new Date(iso).toLocaleString('de-DE', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function masseText(f: Fang): string {
  return [
    f.laengeCm != null ? `${zahl(f.laengeCm)} cm` : null,
    f.gewichtGramm != null ? `${zahl(f.gewichtGramm)} g` : null,
    f.koeder || null,
  ].filter(Boolean).join(' · ');
}
