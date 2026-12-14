/*
 * Schonzeiten und Mindestmaße je Bundesland (landesweite Regeln, Auswahl häufiger Arten).
 *
 * Quelle: BLINKER, „Aktuelle Schonzeiten und Mindestmaße aller Bundesländer“, Stand 05.03.2026,
 * abgerufen am 14.12.2026. Rechtsverbindlich sind nur die Landesfischereiverordnungen und die
 * Gewässerordnung deines Vereins, die oft strenger sind. Angaben ohne Gewähr.
 *
 * Mindestmaß: „45–75 cm“ bedeutet Entnahmefenster (Mindest- und Höchstmaß).
 */

export const SCHONZEITEN_STAND = '05.03.2026';
export const SCHONZEITEN_ABGERUFEN = '14.12.2026';
export const SCHONZEITEN_QUELLE = 'https://www.blinker.de/angelmethoden/angeln-allgemein/angeltipps/aktuelle-schonzeiten-und-mindestmasse-aller-bundeslaender/';

export type Regel = { art: string; mass: string | null; schonzeit: string | null; hinweis?: string };
export type Land = { name: string; seite: number; regeln: Regel[]; hinweise?: string[] };

const r = (art: string, mass: string | null, schonzeit: string | null, hinweis?: string): Regel => ({ art, mass, schonzeit, hinweis });

export const BUNDESLAENDER: Land[] = [
  {
    name: 'Baden-Württemberg', seite: 2,
    regeln: [
      r('Aal', '50 cm', '15.10.–01.03.', 'nur Gewässersystem Rhein'),
      r('Äsche', '30 cm', '01.02.–30.04.'),
      r('Bachforelle', '25 cm', '01.10.–28.02.', 'Hochrhein 30 cm, Fließgewässer über 800 m ü. NN 20 cm'),
      r('Barbe', '40 cm', '01.05.–15.06.'),
      r('Hecht', '50 cm', '15.02.–15.05.', 'im Main: 01.02.–30.04.'),
      r('Karpfen', '35 cm', null),
      r('Quappe', '30 cm', '01.11.–28.02.'),
      r('Rapfen', '40 cm', '01.03.–31.05.', 'nur Gewässersystem Donau'),
      r('Regenbogenforelle', null, '01.10.–28.02.'),
      r('Schleie', '25 cm', '15.05.–30.06.'),
      r('Zander', '45 cm', '01.04.–15.05.', 'im Main: 50 cm, 01.02.–30.04.'),
    ],
  },
  {
    name: 'Bayern', seite: 1,
    regeln: [
      r('Aal', '50 cm', '01.10.–31.12.'),
      r('Äsche', '35 cm', '01.01.–30.04.'),
      r('Bachforelle', '26 cm', '01.10.–15.03.', 'laut Quelltext teils nur bis 28.02.'),
      r('Barbe', '40 cm', '01.05.–30.06.'),
      r('Hecht', '50 cm', '15.02.–30.04.'),
      r('Karpfen', '35 cm', null),
      r('Quappe', '40 cm', null),
      r('Rapfen', '40 cm', '01.03.–30.04.'),
      r('Regenbogenforelle', '26 cm', '15.12.–15.03.'),
      r('Schleie', '26 cm', '01.05.–30.06.'),
      r('Zander', '50 cm', '15.02.–30.04.'),
      r('Meerforelle', null, 'ganzjährig'),
      r('Huchen', '90 cm', '15.02.–30.06.'),
    ],
  },
  {
    name: 'Berlin', seite: 4,
    regeln: [
      r('Aal', '50 cm', null),
      r('Äsche', '30 cm', '01.12.–31.05.'),
      r('Bachforelle', '30 cm', '01.10.–30.04.'),
      r('Barbe', null, 'ganzjährig'),
      r('Döbel', '30 cm', null),
      r('Hecht', '45 cm', '01.01.–30.04.'),
      r('Karpfen', '35 cm', null),
      r('Quappe', '30 cm', null),
      r('Rapfen', '40 cm', '01.04.–30.06.'),
      r('Regenbogenforelle', '25 cm', '01.10.–30.04.'),
      r('Schleie', '25 cm', null),
      r('Wels', '75 cm', null),
      r('Zander', '45 cm', null),
      r('Meerforelle', null, 'ganzjährig'),
    ],
  },
  {
    name: 'Brandenburg', seite: 3,
    regeln: [
      r('Aal', '50 cm', null),
      r('Äsche', '30 cm', '01.12.–31.05.'),
      r('Bachforelle', '30 cm', '16.10.–15.04.'),
      r('Barbe', '40 cm', '01.05.–31.07.'),
      r('Hecht', '45 cm', '01.02.–31.03.', 'im Spreewald abweichend (Gewässerordnung LAV)'),
      r('Karpfen', '35 cm', null),
      r('Quappe', '30 cm', null),
      r('Rapfen', '40 cm', '01.04.–30.06.'),
      r('Regenbogenforelle', '25 cm', '16.10.–15.04.', 'Schonzeit nur in Fließgewässern'),
      r('Schleie', '25 cm', null),
      r('Zander', '45 cm', '01.04.–31.05.'),
      r('Meerforelle', '60 cm', '16.10.–15.04.', 'nur Satzfische, sonst geschont'),
    ],
  },
  {
    name: 'Bremen', seite: 5,
    regeln: [
      r('Aal', '45–75 cm', '01.10.–31.01.'),
      r('Äsche', null, '01.03.–15.05.'),
      r('Bachforelle', '20–40 cm', '15.10.–15.03.'),
      r('Hecht', '45–75 cm', '01.02.–31.05.'),
      r('Quappe', '30–50 cm', null),
      r('Rapfen', '50–70 cm', null),
      r('Zander', '45–75 cm', '01.02.–15.05.'),
      r('Meerforelle', '40–65 cm', '15.10.–15.02.'),
    ],
    hinweise: ['In Küstenbereichen gilt für Aale eine ganzjährige Schonzeit.'],
  },
  {
    name: 'Hamburg', seite: 6,
    regeln: [
      r('Aal', '45–75 cm', null, 'höchstens 3 pro Tag'),
      r('Äsche', null, '01.01.–15.05.'),
      r('Bachforelle', '20–40 cm', '15.10.–15.02.'),
      r('Barsch', '10–35 cm', null),
      r('Hecht', '45–75 cm', '01.02.–31.05.', 'höchstens 2 pro Tag'),
      r('Karpfen', '35 cm', null),
      r('Quappe', '30–50 cm', null, 'höchstens 3 pro Tag'),
      r('Rapfen', '50–70 cm', null, 'höchstens 1 pro Tag'),
      r('Schleie', '25–45 cm', null),
      r('Zander', '45–75 cm', '01.02.–31.05.', 'höchstens 2 pro Tag'),
      r('Meerforelle', '40–65 cm', '15.10.–15.02.', 'höchstens 2 pro Tag'),
    ],
    hinweise: ['In Küstenbereichen gilt für Aale eine ganzjährige Schonzeit.'],
  },
  {
    name: 'Hessen', seite: 7,
    regeln: [
      r('Aal', '50–70 cm', '15.09.–01.03.'),
      r('Äsche', '30–45 cm', '01.03.–15.05.'),
      r('Bachforelle', '25–60 cm', '01.10.–31.03.'),
      r('Barbe', '40–60 cm', '01.05.–30.06.'),
      r('Hecht', '50–90 cm', '01.02.–15.04.'),
      r('Karpfen', '45–60 cm', null, 'nur Wildform'),
      r('Quappe', null, 'ganzjährig'),
      r('Schleie', '25–45 cm', '01.05.–30.06.'),
      r('Zander', '50 cm', null),
      r('Meerforelle', '25–60 cm', '01.10.–31.03.'),
      r('Rotfeder', '20–30 cm', '15.03.–31.05.'),
    ],
  },
  {
    name: 'Mecklenburg-Vorpommern', seite: 8,
    regeln: [
      r('Aal', '50 cm', '01.12.–28.02.'),
      r('Äsche', '30 cm', null),
      r('Bachforelle', '30 cm', '01.10.–31.03.'),
      r('Barbe', null, 'ganzjährig'),
      r('Barsch', '17 cm', null, 'Küste: 20 cm'),
      r('Hecht', '45 cm', null, 'Küste: 50 cm'),
      r('Karpfen', '40 cm', null),
      r('Quappe', '30 cm', '01.01.–15.02.', 'Küste: keine Schonzeit'),
      r('Rapfen', '35 cm', null),
      r('Schleie', '25 cm', null),
      r('Wels', '70 cm', '01.05.–30.06.'),
      r('Zander', '45 cm', null, 'Küste: Schonzeit 23.04.–22.05.'),
      r('Meerforelle', '45 cm', '01.09.–31.03.', 'Küste: 15.09.–14.12.'),
      r('Dorsch', null, 'ganzjährig', 'Binnen; an der Küste höchstens 1 Dorsch pro Tag'),
    ],
    hinweise: ['Werte gelten für Binnengewässer, Abweichungen an der Küste stehen beim Fisch.'],
  },
  {
    name: 'Niedersachsen', seite: 9,
    regeln: [
      r('Aal', '35 cm', null, 'Küste: 45 cm; nur aus Besatzgewässern'),
      r('Äsche', '30 cm', '01.03.–15.05.'),
      r('Bachforelle', '25 cm', '15.10.–15.02.'),
      r('Barbe', '35 cm', null),
      r('Hecht', '40 cm', '01.02.–15.04.', 'Küste: 45 cm'),
      r('Quappe', '35 cm', null, 'nur aus Besatzgewässern'),
      r('Rapfen', '40 cm', 'ganzjährig', 'Fang nur aus Besatzgewässern erlaubt'),
      r('Regenbogenforelle', '25 cm', null),
      r('Wels', '50 cm', null),
      r('Zander', '35 cm', '15.03.–30.04.', 'Küste: 15.03.–15.05.'),
      r('Meerforelle', '40 cm', 'ganzjährig', 'Küste: 01.10.–15.02.; Binnen nur aus Besatzgewässern'),
    ],
    hinweise: ['In Küstenbereichen gilt für Aale eine ganzjährige Schonzeit.'],
  },
  {
    name: 'Nordrhein-Westfalen', seite: 10,
    regeln: [
      r('Aal', '50 cm', '01.10.–01.03.', 'Schonzeit nur im Rheinhauptstrom'),
      r('Äsche', '30 cm', '01.03.–30.04.'),
      r('Bachforelle', '25 cm', '20.10.–15.03.'),
      r('Barbe', '35 cm', '15.05.–15.06.'),
      r('Hecht', '45 cm', '15.02.–30.04.'),
      r('Karpfen', '35 cm', null),
      r('Quappe', null, 'ganzjährig'),
      r('Schleie', '25 cm', null),
      r('Zander', '40 cm', '01.04.–31.05.'),
      r('Meerforelle', null, 'ganzjährig'),
    ],
  },
  {
    name: 'Rheinland-Pfalz', seite: 11,
    regeln: [
      r('Aal', '50 cm', null),
      r('Äsche', '30 cm', '15.02.–30.04.'),
      r('Bachforelle', '25 cm', '15.10.–15.03.'),
      r('Barbe', '35 cm', '01.05.–15.06.'),
      r('Hecht', '50 cm', '01.02.–31.05.'),
      r('Karpfen', '35 cm', null),
      r('Quappe', null, 'ganzjährig'),
      r('Regenbogenforelle', null, '15.10.–15.03.'),
      r('Rotauge', '15 cm', null),
      r('Schleie', '25 cm', null),
      r('Zander', '45 cm', '15.03.–15.05.', 'Lahn: 01.04.–31.05.'),
      r('Meerforelle', null, 'ganzjährig'),
    ],
    hinweise: ['Zusätzlich gibt es eine Winter- und Frühjahrsschonzeit für bestimmte Gewässer, siehe Quelle.'],
  },
  {
    name: 'Saarland', seite: 12,
    regeln: [
      r('Aal', '50 cm', null),
      r('Äsche', '30 cm', '01.03.–30.04.'),
      r('Bachforelle', '25 cm', '01.10.–31.03.'),
      r('Barbe', '40 cm', '15.03.–15.06.'),
      r('Hecht', '50 cm', '15.02.–31.05.'),
      r('Karpfen', '35 cm', null),
      r('Quappe', null, 'ganzjährig'),
      r('Schleie', '25 cm', null),
      r('Zander', '45 cm', '15.02.–31.05.'),
      r('Meerforelle', null, 'ganzjährig'),
    ],
  },
  {
    name: 'Sachsen', seite: 13,
    regeln: [
      r('Aal', '50 cm', null),
      r('Äsche', '35 cm', '01.01.–15.06.'),
      r('Bachforelle', '28 cm', '01.10.–30.04.'),
      r('Barbe', '50 cm', '15.04.–30.06.'),
      r('Hecht', '50 cm', '01.02.–30.04.'),
      r('Karpfen', '40 cm', null),
      r('Quappe', null, 'ganzjährig'),
      r('Rapfen', '40 cm', '01.01.–31.05.'),
      r('Regenbogenforelle', '25 cm', '01.10.–30.04.'),
      r('Schleie', '25 cm', null),
      r('Zander', '50 cm', '01.02.–31.05.'),
      r('Meerforelle', '60 cm', '01.10.–30.04.'),
    ],
  },
  {
    name: 'Sachsen-Anhalt', seite: 14,
    regeln: [
      r('Aal', '50 cm', null),
      r('Äsche', '30 cm', '01.12.–15.05.'),
      r('Bachforelle', '25 cm', '15.09.–31.03.'),
      r('Barbe', '45 cm', '01.04.–30.06.'),
      r('Hecht', '50 cm', '15.02.–30.04.'),
      r('Karpfen', '35 cm', null),
      r('Quappe', '30 cm', null),
      r('Rapfen', '40 cm', null),
      r('Regenbogenforelle', '25 cm', null),
      r('Schleie', '25 cm', null),
      r('Zander', '50 cm', '15.02.–31.05.'),
      r('Meerforelle', null, 'ganzjährig'),
    ],
  },
  {
    name: 'Schleswig-Holstein', seite: 15,
    regeln: [
      r('Aal', '50 cm', null, 'Küste: 45 cm'),
      r('Äsche', '35 cm', '01.01.–30.04.'),
      r('Bachforelle', '30 cm', '01.10.–28.02.', 'Küste: 40 cm, 01.10.–31.12.'),
      r('Barbe', null, 'ganzjährig'),
      r('Hecht', '45 cm', '15.02.–30.04.'),
      r('Karpfen', '35 cm', null),
      r('Quappe', '35 cm', '01.01.–28.02.', 'Elbe und Nebengewässer: ganzjährig'),
      r('Rapfen', '50 cm', null),
      r('Schleie', '25 cm', null),
      r('Wels', null, '01.05.–30.06.', 'Küste: 70 cm'),
      r('Zander', '45 cm', '01.04.–31.05.', 'Elbe und Nebengewässer: 15.02.–15.05.'),
      r('Meerforelle', '40 cm', '01.10.–28.02.', 'Küste: 01.10.–31.12. (außer silbrige Fische)'),
      r('Dorsch', null, 'ganzjährig'),
    ],
    hinweise: ['In Küstenbereichen gilt für Aale eine ganzjährige Schonzeit.'],
  },
  {
    name: 'Thüringen', seite: 16,
    regeln: [
      r('Aal', '45 cm', null),
      r('Äsche', '30 cm', '01.02.–31.05.'),
      r('Bachforelle', '25 cm', '01.10.–31.03.'),
      r('Barbe', null, 'ganzjährig'),
      r('Döbel', '20 cm', null),
      r('Hecht', '45 cm', '15.02.–30.04.'),
      r('Karpfen', '35 cm', null),
      r('Quappe', '30 cm', '01.11.–31.03.'),
      r('Rapfen', null, 'ganzjährig'),
      r('Regenbogenforelle', '25 cm', '01.02.–31.03.', 'wo Bachforellen vorkommen: 01.10.–31.03.'),
      r('Schleie', '25 cm', null),
      r('Wels', '50 cm', null),
      r('Zander', '45 cm', '01.04.–31.05.'),
      r('Meerforelle', null, 'ganzjährig'),
      r('Rotfeder', '15 cm', null),
    ],
  },
];

export function quelleFuer(land: Land): string {
  return land.seite === 1 ? SCHONZEITEN_QUELLE : `${SCHONZEITEN_QUELLE}${land.seite}/`;
}

/** Namen in der App (z. B. „Barsch“) auf die Namen in den Regeln abbilden */
function gleicheArt(a: string, b: string): boolean {
  const n = (x: string) => x.toLowerCase().replace('flussbarsch', 'barsch').replace('aitel', 'döbel').trim();
  return n(a) === n(b);
}

export function regelFuer(land: Land, art: string): Regel | undefined {
  return land.regeln.find((r) => gleicheArt(r.art, art));
}

/** Kleinstes erlaubtes Maß in cm (bei Entnahmefenster die Untergrenze) */
export function mindestCm(regel: Regel): number | null {
  const m = regel.mass?.match(/(\d+)/);
  return m ? Number(m[1]) : null;
}

/** Höchstmaß in cm bei Entnahmefenster wie „45–75 cm“ */
export function hoechstCm(regel: Regel): number | null {
  const m = regel.mass?.match(/(\d+)\s*–\s*(\d+)/);
  return m ? Number(m[2]) : null;
}

/** Liegt das Datum in der Schonzeit? */
export function inSchonzeit(regel: Regel, datum: Date): boolean {
  if (!regel.schonzeit) return false;
  if (regel.schonzeit.startsWith('ganzjährig')) return true;
  const m = regel.schonzeit.match(/(\d{2})\.(\d{2})\.?\s*–\s*(\d{2})\.(\d{2})/);
  if (!m) return false;
  const tag = (datum.getMonth() + 1) * 100 + datum.getDate();
  const von = Number(m[2]) * 100 + Number(m[1]);
  const bis = Number(m[4]) * 100 + Number(m[3]);
  return von <= bis ? tag >= von && tag <= bis : tag >= von || tag <= bis;
}

/** Warnungen für einen Fang (Schonzeit, Mindestmaß, Höchstmaß) */
export function pruefeFang(land: Land, art: string, datum: Date, laengeCm: number | null): string[] {
  const regel = regelFuer(land, art);
  if (!regel) return [];
  const warnungen: string[] = [];
  if (inSchonzeit(regel, datum)) warnungen.push(`${regel.art} hat in ${land.name} Schonzeit (${regel.schonzeit}).`);
  const min = mindestCm(regel);
  const max = hoechstCm(regel);
  if (laengeCm != null && min != null && laengeCm < min) warnungen.push(`Unter dem Mindestmaß von ${min} cm.`);
  if (laengeCm != null && max != null && laengeCm > max) warnungen.push(`Über dem Höchstmaß von ${max} cm (Entnahmefenster ${regel.mass}).`);
  if (warnungen.length && regel.hinweis) warnungen.push(`Hinweis: ${regel.hinweis}`);
  return warnungen;
}
