import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFaenge, usePlaetze } from '../lib/speicher';
import { auswerten, erfolgsprofil, type Kategorie } from '../lib/auswertung';
import { platzFuer } from '../lib/plaetze';
import { FARBEN } from '../lib/typen';
import { Box, Hinweis } from '../components/Ui';

const ALLE = 'Alle';

export default function Auswertung() {
  const faenge = useFaenge();
  const plaetze = usePlaetze();
  const [art, setArt] = useState(ALLE);
  const [ort, setOrt] = useState(ALLE);

  // Orte: Angelplätze und eingetragene Gewässer
  const ortVon = (f: (typeof faenge)[number]) => platzFuer(plaetze, f.lat, f.lon)?.name ?? (f.gewaesser || null);
  const arten = useMemo(() => haeufigkeit(faenge.map((f) => f.fischart)), [faenge]);
  const orte = useMemo(() => haeufigkeit(faenge.map(ortVon)), [faenge, plaetze]); // eslint-disable-line react-hooks/exhaustive-deps

  const gefiltert = faenge.filter((f) => (art === ALLE || f.fischart === art) && (ort === ALLE || ortVon(f) === ort));
  const kategorien = auswerten(gefiltert);
  const profil = erfolgsprofil(kategorien);

  if (faenge.length === 0) {
    return <View style={{ padding: 16 }}><Hinweis>Sobald du Fänge eingetragen hast, siehst du hier, was bei dir funktioniert.</Hinweis></View>;
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <Text style={s.filterTitel}>Fischart</Text>
      <Chips werte={[ALLE, ...arten]} aktiv={art} onWahl={setArt} />
      {orte.length > 1 && (
        <>
          <Text style={s.filterTitel}>Platz / Gewässer</Text>
          <Chips werte={[ALLE, ...orte]} aktiv={ort} onWahl={setOrt} />
        </>
      )}

      <Box titel={`Dein Erfolgsprofil (${gefiltert.length} Fänge)`} style={{ marginTop: 8 }}>
        {profil.length > 0
          ? profil.map((satz) => <Text key={satz} style={s.satz}>• {satz}</Text>)
          : <Hinweis>Noch zu wenige Fänge für ein klares Muster. Ab etwa 3 Fängen mit Wetterdaten wird es aussagekräftig.</Hinweis>}
      </Box>

      {kategorien.filter((k) => k.gruppen.length > 0).map((k) => <Balken key={k.titel} kategorie={k} />)}

      <Hinweis>
        Gezählt werden deine Fänge. Wenn du meistens abends angelst, fängst du natürlich auch meistens abends.
        Trag deshalb auch Schneidertage ein, damit die Fangquote stimmt. Das Wetter wird beim Speichern eines Fangs
        automatisch geholt.
      </Hinweis>
    </ScrollView>
  );
}

function haeufigkeit(werte: (string | null)[]): string[] {
  const z = new Map<string, number>();
  werte.forEach((w) => { if (w) z.set(w, (z.get(w) ?? 0) + 1); });
  return [...z.entries()].sort((a, b) => b[1] - a[1]).map(([w]) => w);
}

function Chips({ werte, aktiv, onWahl }: { werte: string[]; aktiv: string; onWahl: (w: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: 6 }}>
      {werte.map((w) => (
        <Pressable key={w} onPress={() => onWahl(w)} style={[s.chip, w === aktiv && s.chipAktiv]}>
          <Text style={[s.chipText, w === aktiv && { color: '#fff' }]}>{w}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function Balken({ kategorie }: { kategorie: Kategorie }) {
  const max = Math.max(...kategorie.gruppen.map((g) => g.anzahl));
  const summe = kategorie.gruppen.reduce((a, g) => a + g.anzahl, 0);
  const gruppen = kategorie.titel === 'Köder' ? kategorie.gruppen.slice(0, 8) : kategorie.gruppen;
  return (
    <Box titel={kategorie.titel}>
      {gruppen.map((g) => (
        <View key={g.name} style={s.zeile}>
          <Text style={s.name} numberOfLines={1}>{g.name}</Text>
          <View style={s.spur}>
            <View style={[s.balken, { width: `${Math.max(4, (g.anzahl / max) * 100)}%`, opacity: g.anzahl === max ? 1 : 0.55 }]} />
          </View>
          <Text style={s.zahl}>{g.anzahl} · {Math.round((g.anzahl / summe) * 100)} %</Text>
        </View>
      ))}
      {kategorie.ohneDaten > 0 && <Hinweis>{kategorie.ohneDaten} Fänge ohne Angabe</Hinweis>}
    </Box>
  );
}

const s = StyleSheet.create({
  filterTitel: { fontSize: 13, color: FARBEN.grau, marginBottom: 4, marginLeft: 4 },
  chip: { backgroundColor: FARBEN.flaeche, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: FARBEN.rand },
  chipAktiv: { backgroundColor: FARBEN.blau, borderColor: FARBEN.blau },
  chipText: { fontSize: 14, color: FARBEN.blau },
  satz: { fontSize: 15, paddingVertical: 3 },
  zeile: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, gap: 8 },
  name: { width: 130, fontSize: 14 },
  spur: { flex: 1, height: 12, backgroundColor: FARBEN.hintergrund, borderRadius: 6, overflow: 'hidden' },
  balken: { height: 12, backgroundColor: FARBEN.blau, borderRadius: 6 },
  zahl: { width: 64, fontSize: 12, color: FARBEN.grau, textAlign: 'right' },
});
