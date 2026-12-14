import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { setzeEinstellung, useEinstellung } from '../lib/speicher';
import {
  BUNDESLAENDER, SCHONZEITEN_ABGERUFEN, SCHONZEITEN_STAND, inSchonzeit, quelleFuer,
} from '../lib/schonzeiten';
import { FARBEN } from '../lib/typen';
import { Box, Hinweis } from '../components/Ui';

export default function Schonzeiten() {
  const gewaehlt = useEinstellung('bundesland');
  const land = BUNDESLAENDER.find((l) => l.name === gewaehlt);
  const heute = new Date();

  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <Box titel="Bundesland">
        <View style={s.chips}>
          {BUNDESLAENDER.map((l) => (
            <Pressable key={l.name} onPress={() => setzeEinstellung('bundesland', l.name)} style={[s.chip, l.name === gewaehlt && s.chipAktiv]}>
              <Text style={[s.chipText, l.name === gewaehlt && { color: '#fff' }]}>{l.name}</Text>
            </Pressable>
          ))}
        </View>
        {!land && <Hinweis>Wähle dein Bundesland. Die App merkt es sich und warnt dich beim Eintragen eines Fangs.</Hinweis>}
      </Box>

      {land && (
        <Box titel={`${land.name} · Stand ${SCHONZEITEN_STAND}`}>
          <View style={[s.zeile, s.kopf]}>
            <Text style={[s.art, s.kopfText]}>Fischart</Text>
            <Text style={[s.mass, s.kopfText]}>Mindestmaß</Text>
            <Text style={[s.schon, s.kopfText]}>Schonzeit</Text>
          </View>
          {land.regeln.map((r) => {
            const jetzt = inSchonzeit(r, heute);
            return (
              <View key={r.art} style={s.zeile}>
                <View style={s.art}>
                  <Text style={s.artText}>{r.art}</Text>
                  {jetzt && <Text style={s.badge}>jetzt geschont</Text>}
                </View>
                <Text style={s.mass}>{r.mass ?? '–'}</Text>
                <View style={s.schon}>
                  <Text style={{ fontSize: 14, color: jetzt ? FARBEN.rot : undefined }}>{r.schonzeit ?? '–'}</Text>
                  {r.hinweis && <Text style={s.hinweis}>{r.hinweis}</Text>}
                </View>
              </View>
            );
          })}
          {land.hinweise?.map((h) => <Hinweis key={h}>{h}</Hinweis>)}
          <Hinweis>
            Nicht aufgeführte Arten haben laut Quelle keine landesweite Regel. Die Gewässerordnung deines Vereins kann strenger sein.
          </Hinweis>
        </Box>
      )}

      <Box titel="Quelle und Stand">
        <Hinweis>
          Daten: BLINKER, „Aktuelle Schonzeiten und Mindestmaße aller Bundesländer“. Stand der Quelle: {SCHONZEITEN_STAND},
          in die App übernommen am {SCHONZEITEN_ABGERUFEN}.
        </Hinweis>
        <Text style={s.link} onPress={() => Linking.openURL(land ? quelleFuer(land) : quelleFuer(BUNDESLAENDER[1]))}>
          Quelle öffnen
        </Text>
        <Hinweis>
          Angaben ohne Gewähr. Verbindlich sind nur die Fischereiverordnung deines Bundeslandes und die Regeln deines
          Gewässers. Bitte vor dem Angeln immer dort nachsehen.
        </Hinweis>
      </Box>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: FARBEN.hell },
  chipAktiv: { backgroundColor: FARBEN.blau },
  chipText: { color: FARBEN.blau, fontSize: 14 },
  zeile: {
    flexDirection: 'row', paddingVertical: 8, gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: FARBEN.rand,
  },
  kopf: { borderTopWidth: 0, paddingBottom: 4 },
  kopfText: { fontSize: 12, color: FARBEN.grau },
  art: { flex: 1.2 },
  artText: { fontSize: 15, fontWeight: '500' },
  badge: {
    alignSelf: 'flex-start', marginTop: 3, fontSize: 11, color: '#fff', backgroundColor: FARBEN.rot,
    borderRadius: 6, overflow: 'hidden', paddingHorizontal: 5, paddingVertical: 1,
  },
  mass: { flex: 0.9, fontSize: 14 },
  schon: { flex: 1.4 },
  hinweis: { fontSize: 11, color: FARBEN.grau, marginTop: 2 },
  link: { color: FARBEN.blau, fontSize: 15, textDecorationLine: 'underline', marginVertical: 6 },
});
