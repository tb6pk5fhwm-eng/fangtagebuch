/*
 * Mondphasen, offline berechnet (keine Internetverbindung nötig).
 * Genauigkeit: etwa ± 1 Tag, reicht für einen Angelkalender.
 *
 * Biss-Index: Alte Anglerregel (Solunar-Theorie): Rund um Neumond und Vollmond beißen die
 * Fische besser, rund um Halbmond schlechter. Wissenschaftlich nicht sicher belegt, darum
 * zeigt die App zusätzlich, wann DU tatsächlich gefangen hast.
 */

const SYNODISCHER_MONAT = 29.530588853; // Tage von Neumond zu Neumond
const REFERENZ_NEUMOND = Date.UTC(2000, 0, 6, 18, 14); // bekannter Neumond: 6.1.2000, 18:14 UTC

export type Phase = {
  name: string;
  symbol: string;
  /** Mondalter in Tagen seit Neumond (0 bis 29,5) */
  alter: number;
  /** beleuchteter Anteil 0 bis 1 */
  beleuchtung: number;
};

export type BissIndex = {
  stufe: 1 | 2 | 3 | 4;
  text: string;
  farbe: string;
};

const PHASEN = [
  { name: 'Neumond', symbol: '🌑' },
  { name: 'Zunehmende Sichel', symbol: '🌒' },
  { name: 'Erstes Viertel', symbol: '🌓' },
  { name: 'Zunehmender Mond', symbol: '🌔' },
  { name: 'Vollmond', symbol: '🌕' },
  { name: 'Abnehmender Mond', symbol: '🌖' },
  { name: 'Letztes Viertel', symbol: '🌗' },
  { name: 'Abnehmende Sichel', symbol: '🌘' },
];

/** Die 8 Phasennamen in Reihenfolge, z. B. für Auswertungen */
export const PHASEN_NAMEN = PHASEN.map((p) => p.name);

export function mondphase(datum: Date): Phase {
  const tage = (datum.getTime() - REFERENZ_NEUMOND) / 86_400_000;
  const alter = ((tage % SYNODISCHER_MONAT) + SYNODISCHER_MONAT) % SYNODISCHER_MONAT;
  const anteil = alter / SYNODISCHER_MONAT;
  const index = Math.floor(anteil * 8 + 0.5) % 8;
  return {
    ...PHASEN[index],
    alter,
    beleuchtung: (1 - Math.cos(2 * Math.PI * anteil)) / 2,
  };
}

/** Mondphase für die Tagesmitte (12 Uhr Ortszeit) eines Kalendertags */
export function mondphaseAmTag(jahr: number, monat: number, tag: number): Phase {
  return mondphase(new Date(jahr, monat, tag, 12));
}

/** Alle Stufen, von sehr gut bis schwach (für die Legende) */
export const BISS_STUFEN: BissIndex[] = [
  { stufe: 4, text: 'Sehr gut', farbe: '#1a7f37' },
  { stufe: 3, text: 'Gut', farbe: '#56a845' },
  { stufe: 2, text: 'Mittel', farbe: '#d4a017' },
  { stufe: 1, text: 'Schwach', farbe: '#c0504d' },
];

export function bissIndex(phase: Phase): BissIndex {
  // Abstand in Tagen zum nächsten Neumond oder Vollmond
  const halb = SYNODISCHER_MONAT / 2;
  const abstand = Math.min(phase.alter, SYNODISCHER_MONAT - phase.alter, Math.abs(phase.alter - halb));
  if (abstand <= 1.5) return BISS_STUFEN[0];
  if (abstand <= 3.5) return BISS_STUFEN[1];
  if (abstand <= 5.5) return BISS_STUFEN[2];
  return BISS_STUFEN[3];
}
