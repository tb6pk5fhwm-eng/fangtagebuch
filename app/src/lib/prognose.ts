import type { Fang } from './typen';
import { bissIndex, mondphase } from './mond';

/*
 * Tagesprognose: Welche Fischart beißt heute zu welcher Uhrzeit am besten?
 *
 * Grundlage sind allgemeine Erfahrungswerte für Süßwasserfische in Mitteleuropa je Jahreszeit,
 * die Beißzeiten richten sich nach Sonnenauf- und -untergang am Angelort. Dazu kommen der
 * Mond-Biss-Index und, sobald genug Fänge da sind, deine eigenen Fangzeiten.
 * Das sind Faustregeln, keine Garantie. Schonzeiten unterscheiden sich je Bundesland.
 */

export type Jahreszeit = 'Frühling' | 'Sommer' | 'Herbst' | 'Winter';
export type Zeitfenster = 'Morgendämmerung' | 'Vormittag' | 'Mittag' | 'Nachmittag' | 'Abenddämmerung' | 'Nacht';

type Regel = { aktivitaet: 0 | 1 | 2 | 3; zeiten: Zeitfenster[]; tipp: string };

/** Aktivität 0 = kaum, 1 = mäßig, 2 = gut, 3 = sehr gut */
const WISSEN: Record<string, Record<Jahreszeit, Regel>> = {
  Hecht: {
    Frühling: { aktivitaet: 2, zeiten: ['Vormittag', 'Abenddämmerung'], tipp: 'Meist Schonzeit bis Ende April/Mai, danach Flachwasser und Krautkanten.' },
    Sommer: { aktivitaet: 1, zeiten: ['Morgendämmerung', 'Abenddämmerung'], tipp: 'Bei Hitze tiefer und an schattigen Stellen.' },
    Herbst: { aktivitaet: 3, zeiten: ['Vormittag', 'Nachmittag'], tipp: 'Beste Hechtzeit: große Köder, Kanten und Krautfelder.' },
    Winter: { aktivitaet: 2, zeiten: ['Mittag'], tipp: 'Langsam führen, tiefe Bereiche, oft Köderfisch.' },
  },
  Zander: {
    Frühling: { aktivitaet: 1, zeiten: ['Abenddämmerung'], tipp: 'Meist Schonzeit bis Ende Mai, Laichzeit.' },
    Sommer: { aktivitaet: 2, zeiten: ['Abenddämmerung', 'Nacht'], tipp: 'Nachts im Flachen auf Raubzug.' },
    Herbst: { aktivitaet: 3, zeiten: ['Nachmittag', 'Abenddämmerung'], tipp: 'Gummifisch am Grund, trübes Wasser ist gut.' },
    Winter: { aktivitaet: 2, zeiten: ['Mittag', 'Abenddämmerung'], tipp: 'Tiefe Löcher, sehr langsam faulenzen.' },
  },
  Barsch: {
    Frühling: { aktivitaet: 2, zeiten: ['Vormittag', 'Nachmittag'], tipp: 'Nach der Laichzeit an Steinpackungen.' },
    Sommer: { aktivitaet: 3, zeiten: ['Vormittag', 'Nachmittag'], tipp: 'Auf raubende Schwärme achten.' },
    Herbst: { aktivitaet: 3, zeiten: ['Vormittag', 'Mittag', 'Nachmittag'], tipp: 'Große Barsche sammeln sich an Kanten.' },
    Winter: { aktivitaet: 2, zeiten: ['Mittag'], tipp: 'Dropshot in der Tiefe.' },
  },
  Karpfen: {
    Frühling: { aktivitaet: 2, zeiten: ['Nachmittag'], tipp: 'Flache Buchten, die sich zuerst erwärmen.' },
    Sommer: { aktivitaet: 3, zeiten: ['Nacht', 'Morgendämmerung'], tipp: 'Nachts und früh morgens am aktivsten.' },
    Herbst: { aktivitaet: 3, zeiten: ['Nachmittag', 'Nacht'], tipp: 'Fressen sich für den Winter an.' },
    Winter: { aktivitaet: 1, zeiten: ['Mittag'], tipp: 'Kleine Häppchen, wärmste Tageszeit.' },
  },
  Schleie: {
    Frühling: { aktivitaet: 2, zeiten: ['Morgendämmerung'], tipp: 'An Seerosen und Schilf.' },
    Sommer: { aktivitaet: 3, zeiten: ['Morgendämmerung', 'Abenddämmerung'], tipp: 'Früh morgens Bläschenspuren suchen.' },
    Herbst: { aktivitaet: 1, zeiten: ['Nachmittag'], tipp: 'Wird mit fallender Temperatur träge.' },
    Winter: { aktivitaet: 0, zeiten: ['Mittag'], tipp: 'Winterruhe, kaum Bisse.' },
  },
  Brasse: {
    Frühling: { aktivitaet: 2, zeiten: ['Nachmittag', 'Abenddämmerung'], tipp: 'Futterplatz anlegen.' },
    Sommer: { aktivitaet: 3, zeiten: ['Abenddämmerung', 'Nacht'], tipp: 'Feeder mit viel Futter.' },
    Herbst: { aktivitaet: 2, zeiten: ['Nachmittag'], tipp: 'Tiefere Bereiche.' },
    Winter: { aktivitaet: 1, zeiten: ['Mittag'], tipp: 'Wenig füttern, feine Montage.' },
  },
  Rotauge: {
    Frühling: { aktivitaet: 2, zeiten: ['Vormittag', 'Nachmittag'], tipp: 'Pose im Flachen.' },
    Sommer: { aktivitaet: 2, zeiten: ['Morgendämmerung', 'Abenddämmerung'], tipp: 'Mittags oft nur Kleinfisch.' },
    Herbst: { aktivitaet: 3, zeiten: ['Vormittag', 'Nachmittag'], tipp: 'Große Rotaugen im Freiwasser.' },
    Winter: { aktivitaet: 2, zeiten: ['Mittag'], tipp: 'Feine Montage, Made oder Wurm.' },
  },
  Aal: {
    Frühling: { aktivitaet: 1, zeiten: ['Nacht'], tipp: 'Erst ab warmen Nächten.' },
    Sommer: { aktivitaet: 3, zeiten: ['Nacht', 'Abenddämmerung'], tipp: 'Warme, schwüle Nächte und steigendes Wasser.' },
    Herbst: { aktivitaet: 2, zeiten: ['Nacht'], tipp: 'Dunkle, regnerische Nächte.' },
    Winter: { aktivitaet: 0, zeiten: ['Nacht'], tipp: 'Winterruhe, Fang unwahrscheinlich.' },
  },
  Wels: {
    Frühling: { aktivitaet: 1, zeiten: ['Abenddämmerung'], tipp: 'Wird ab 15 °C Wassertemperatur aktiv.' },
    Sommer: { aktivitaet: 3, zeiten: ['Nacht', 'Abenddämmerung'], tipp: 'Gewitterstimmung ist ideal.' },
    Herbst: { aktivitaet: 2, zeiten: ['Abenddämmerung', 'Nacht'], tipp: 'Bis das Wasser deutlich abkühlt.' },
    Winter: { aktivitaet: 0, zeiten: ['Mittag'], tipp: 'Winterruhe in tiefen Löchern.' },
  },
  Forelle: {
    Frühling: { aktivitaet: 3, zeiten: ['Vormittag', 'Abenddämmerung'], tipp: 'Saisonstart, Insektenschlupf beachten.' },
    Sommer: { aktivitaet: 2, zeiten: ['Morgendämmerung', 'Abenddämmerung'], tipp: 'Bei Hitze in sauerstoffreichen Strömungen.' },
    Herbst: { aktivitaet: 2, zeiten: ['Vormittag', 'Nachmittag'], tipp: 'Bachforelle hat im Herbst meist Schonzeit.' },
    Winter: { aktivitaet: 1, zeiten: ['Mittag'], tipp: 'Am Forellensee mittags am besten.' },
  },
  Döbel: {
    Frühling: { aktivitaet: 2, zeiten: ['Vormittag', 'Nachmittag'], tipp: 'Unter überhängenden Bäumen.' },
    Sommer: { aktivitaet: 3, zeiten: ['Nachmittag', 'Abenddämmerung'], tipp: 'Oberflächenköder, Insekten.' },
    Herbst: { aktivitaet: 2, zeiten: ['Nachmittag'], tipp: 'Brot oder Käse im Fluss.' },
    Winter: { aktivitaet: 2, zeiten: ['Mittag'], tipp: 'Einer der wenigen guten Winterfische.' },
  },
  Rapfen: {
    Frühling: { aktivitaet: 1, zeiten: ['Vormittag'], tipp: 'Nach der Laichzeit wieder aktiv.' },
    Sommer: { aktivitaet: 3, zeiten: ['Morgendämmerung', 'Abenddämmerung'], tipp: 'Schnell geführte Köder an Strömungskanten.' },
    Herbst: { aktivitaet: 2, zeiten: ['Vormittag', 'Nachmittag'], tipp: 'Jagt Kleinfischschwärme.' },
    Winter: { aktivitaet: 1, zeiten: ['Mittag'], tipp: 'Selten aktiv.' },
  },
};

export const PROGNOSE_FISCHE = Object.keys(WISSEN);

export function jahreszeit(datum: Date): Jahreszeit {
  const m = datum.getMonth();
  if (m >= 2 && m <= 4) return 'Frühling';
  if (m >= 5 && m <= 7) return 'Sommer';
  if (m >= 8 && m <= 10) return 'Herbst';
  return 'Winter';
}

// --- Sonnenauf- und -untergang (NOAA-Näherung, genau auf wenige Minuten) ---

export function sonnenzeiten(datum: Date, lat: number, lon: number): { aufgang: Date; untergang: Date } | null {
  const rad = Math.PI / 180;
  const start = new Date(datum.getFullYear(), 0, 0);
  const tagImJahr = Math.floor((datum.getTime() - start.getTime()) / 86_400_000);
  const g = ((2 * Math.PI) / 365) * (tagImJahr - 1);
  const zeitgleichung = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dekl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosH = (Math.cos(90.833 * rad) - Math.sin(lat * rad) * Math.sin(dekl)) / (Math.cos(lat * rad) * Math.cos(dekl));
  if (cosH < -1 || cosH > 1) return null; // Polartag/-nacht
  const h = Math.acos(cosH) / rad;
  const mitternachtUtc = Date.UTC(datum.getFullYear(), datum.getMonth(), datum.getDate());
  const minuten = (m: number) => new Date(mitternachtUtc + m * 60_000);
  return {
    aufgang: minuten(720 - 4 * (lon + h) - zeitgleichung),
    untergang: minuten(720 - 4 * (lon - h) - zeitgleichung),
  };
}

/** Uhrzeiten (Stunden mit Nachkommastellen, Ortszeit) eines Zeitfensters */
export function fensterZeiten(fenster: Zeitfenster, aufgang: Date, untergang: Date): [number, number] {
  const auf = aufgang.getHours() + aufgang.getMinutes() / 60;
  const unter = untergang.getHours() + untergang.getMinutes() / 60;
  switch (fenster) {
    case 'Morgendämmerung': return [auf - 1, auf + 1.5];
    case 'Vormittag': return [auf + 1.5, 11];
    case 'Mittag': return [11, 14];
    case 'Nachmittag': return [14, unter - 1.5];
    case 'Abenddämmerung': return [unter - 1.5, unter + 1];
    case 'Nacht': return [unter + 1, auf - 1 + 24];
  }
}

export function uhrzeit(stunden: number): string {
  const s = ((stunden % 24) + 24) % 24;
  const h = Math.floor(s);
  const m = Math.round((s - h) * 60);
  return `${String(m === 60 ? h + 1 : h).padStart(2, '0')}:${String(m === 60 ? 0 : m).padStart(2, '0')}`;
}

// --- Prognose ---

export type ArtPrognose = {
  fischart: string;
  sterne: number; // 0 bis 5
  zeiten: { fenster: Zeitfenster; von: string; bis: string }[];
  tipp: string;
  /** Deine beste Fangzeit für diese Art in dieser Jahreszeit, wenn genug Daten da sind */
  eigeneZeit: string | null;
  eigeneFaenge: number;
};

export function tagesprognose(datum: Date, lat: number, lon: number, faenge: Fang[]) {
  const zeit = jahreszeit(datum);
  const sonne = sonnenzeiten(datum, lat, lon);
  const aufgang = sonne?.aufgang ?? new Date(datum.getFullYear(), datum.getMonth(), datum.getDate(), 7);
  const untergang = sonne?.untergang ?? new Date(datum.getFullYear(), datum.getMonth(), datum.getDate(), 18);
  const mond = mondphase(new Date(datum.getFullYear(), datum.getMonth(), datum.getDate(), 12));
  const biss = bissIndex(mond);
  const mondBonus = biss.stufe >= 3 ? 1 : biss.stufe === 1 ? -1 : 0;

  // Eigene Fänge dieser Jahreszeit
  const eigene = faenge.filter((f) => jahreszeit(new Date(f.datum)) === zeit);
  const arten = [...new Set([...PROGNOSE_FISCHE, ...eigene.map((f) => f.fischart)])];

  const arten_prognose: ArtPrognose[] = arten.map((art) => {
    const regel = WISSEN[art]?.[zeit];
    const meine = eigene.filter((f) => f.fischart === art);
    // eigene beste 2-Stunden-Spanne (ab 3 Fängen)
    let eigeneZeit: string | null = null;
    if (meine.length >= 3) {
      const proStunde = Array<number>(24).fill(0);
      meine.forEach((f) => { proStunde[new Date(f.datum).getHours()]++; });
      let best = 0;
      for (let h = 0; h < 24; h++) if (proStunde[h] + proStunde[(h + 1) % 24] > proStunde[best] + proStunde[(best + 1) % 24]) best = h;
      eigeneZeit = `${uhrzeit(best)}–${uhrzeit(best + 2)}`;
    }
    const basis = regel ? regel.aktivitaet + 1 : 1; // 1 bis 4
    const eigenBonus = meine.length >= 3 ? 1 : 0;
    const sterne = Math.max(0, Math.min(5, basis + mondBonus + eigenBonus - (regel?.aktivitaet === 0 ? 1 : 0)));
    return {
      fischart: art,
      sterne,
      zeiten: (regel?.zeiten ?? []).map((f) => {
        const [von, bis] = fensterZeiten(f, aufgang, untergang);
        return { fenster: f, von: uhrzeit(von), bis: uhrzeit(bis) };
      }),
      tipp: regel?.tipp ?? 'Für diese Art gibt es noch keine allgemeinen Regeln, nur deine eigenen Fänge.',
      eigeneZeit,
      eigeneFaenge: meine.length,
    };
  });

  arten_prognose.sort((a, b) => b.sterne - a.sterne || b.eigeneFaenge - a.eigeneFaenge);
  return { jahreszeit: zeit, aufgang, untergang, sonneOk: sonne != null, mond, biss, arten: arten_prognose };
}
