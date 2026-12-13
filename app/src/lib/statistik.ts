import type { Fang, Schneidertag } from './typen';

/*
 * Fangquote: Ein Angeltag ist ein Kalendertag, an dem mindestens ein Fang oder ein
 * Schneidertag eingetragen ist. Mehrere Fänge am selben Tag zählen als ein Angeltag.
 */

export type Quote = {
  angeltage: number;
  tageMitFang: number;
  schneidertage: number;
  /** Anteil der Angeltage mit Fang, 0 bis 1 (null ohne Angeltage) */
  fangquote: number | null;
  fischeProAngeltag: number | null;
};

const tag = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

export function fangquote(faenge: Fang[], schneider: Schneidertag[]): Quote {
  const mitFang = new Set(faenge.map((f) => tag(f.datum)));
  // Ein Schneidertag an einem Tag, an dem doch noch etwas gefangen wurde, zählt als Tag mit Fang
  const ohneFang = new Set(schneider.map((s) => tag(s.datum)).filter((t) => !mitFang.has(t)));
  const angeltage = mitFang.size + ohneFang.size;
  return {
    angeltage,
    tageMitFang: mitFang.size,
    schneidertage: ohneFang.size,
    fangquote: angeltage ? mitFang.size / angeltage : null,
    fischeProAngeltag: angeltage ? faenge.length / angeltage : null,
  };
}

/** Fangquote je Gewässer, sortiert nach Anzahl Angeltage */
export function quoteProGewaesser(faenge: Fang[], schneider: Schneidertag[]) {
  const namen = new Set([...faenge.map((f) => f.gewaesser || '–'), ...schneider.map((s) => s.gewaesser || '–')]);
  return [...namen]
    .map((name) => ({
      name,
      ...fangquote(
        faenge.filter((f) => (f.gewaesser || '–') === name),
        schneider.filter((s) => (s.gewaesser || '–') === name),
      ),
    }))
    .sort((a, b) => b.angeltage - a.angeltage);
}

export function imJahr<T extends { datum: string }>(liste: T[], jahr: number): T[] {
  return liste.filter((x) => new Date(x.datum).getFullYear() === jahr);
}

export function prozent(anteil: number | null): string {
  return anteil == null ? '–' : `${Math.round(anteil * 100)} %`;
}
