import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Stack from 'expo-router/stack';
import { holePlatz, loeschePlatz, speicherePlatz, useFaenge, usePlaetze, useSchneidertage } from '../../lib/speicher';
import { PLATZ_RADIUS_M, platzStatistik } from '../../lib/plaetze';
import { prozent } from '../../lib/statistik';
import { FARBEN, datumText, masseText, zahl } from '../../lib/typen';
import { Box, Hinweis, Knopf, Zeile } from '../../components/Ui';

export default function PlatzDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const plaetze = usePlaetze();
  const faenge = useFaenge();
  const schneider = useSchneidertage();
  const platz = plaetze.find((p) => p.id === id);
  if (!platz) return <Hinweis>Dieser Angelplatz existiert nicht mehr.</Hinweis>;
  const st = platzStatistik(platz, plaetze, faenge, schneider);

  function umbenennen() {
    Alert.prompt('Angelplatz umbenennen', undefined, (name) => {
      const aktuell = holePlatz(platz!.id);
      if (aktuell && name?.trim()) speicherePlatz({ ...aktuell, name: name.trim() });
    }, 'plain-text', platz!.name);
  }

  function loeschen() {
    Alert.alert(`„${platz!.name}“ löschen?`, 'Deine Fänge bleiben erhalten.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Löschen', style: 'destructive', onPress: () => { loeschePlatz(platz!); router.back(); } },
    ]);
  }

  function navigation() {
    Linking.openURL(`maps://?daddr=${platz!.lat},${platz!.lon}&q=${encodeURIComponent(platz!.name)}`);
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: platz.name }} />
      <Box titel="Bilanz an diesem Platz">
        <View style={{ flexDirection: 'row', marginVertical: 8 }}>
          <Kachel wert={String(st.faenge.length)} text="Fänge" />
          <Kachel wert={String(st.quote.angeltage)} text="Tage hier" />
          <Kachel wert={prozent(st.quote.fangquote)} text="Fangquote" />
        </View>
        {st.arten.length > 0 && <Zeile erste titel="Fischarten" wert={st.arten.slice(0, 4).map(([a, n]) => `${a} ${n}`).join(', ')} />}
        {st.koeder.length > 0 && <Zeile titel="Bester Köder" wert={`${st.koeder[0][0]} (${st.koeder[0][1]}×)`} />}
        <Hinweis>Es zählen alle Fänge und Schneidertage im Umkreis von {PLATZ_RADIUS_M} m.</Hinweis>
      </Box>

      <Box titel="Notiz">
        <TextInput
          style={s.notiz}
          multiline
          placeholder="z. B. Kante bei 4 m, Parken am Feldweg …"
          defaultValue={platz.notiz}
          onEndEditing={(e) => {
            const aktuell = holePlatz(platz.id);
            if (aktuell) speicherePlatz({ ...aktuell, notiz: e.nativeEvent.text.trim() });
          }}
        />
      </Box>

      {st.faenge.length > 0 && (
        <Box titel="Fänge hier">
          {st.faenge.slice(0, 30).map((f, i) => (
            <Pressable key={f.id} onPress={() => router.push(`/fang/${f.id}`)}>
              <Zeile erste={i === 0} titel={`${f.fischart} · ${datumText(f.datum)}`} wert={masseText(f)} />
            </Pressable>
          ))}
        </Box>
      )}

      <Knopf titel="🧭 Route in Apple Karten" onPress={navigation} />
      <Knopf titel="Umbenennen" art="zweit" onPress={umbenennen} />
      <Knopf titel="Platz löschen" art="gefahr" onPress={loeschen} />
      <Hinweis>Position: {zahl(platz.lat, 5)}, {zahl(platz.lon, 5)}</Hinweis>
    </ScrollView>
  );
}

function Kachel({ wert, text }: { wert: string; text: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontSize: 24, fontWeight: '700', color: FARBEN.blau }}>{wert}</Text>
      <Text style={{ fontSize: 12, color: FARBEN.grau }}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  notiz: { fontSize: 16, minHeight: 60, paddingVertical: 8, textAlignVertical: 'top' },
});
