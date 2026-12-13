import { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Location from 'expo-location';
import DateTimePicker from '@react-native-community/datetimepicker';
import { alleFaenge, alleSchneidertage, speichereSchneidertag } from '../lib/speicher';
import { wetterFuerSchneidertag } from '../lib/wetter';
import { FARBEN, METHODEN, neueId, type Schneidertag } from '../lib/typen';
import { Box, Hinweis, Knopf } from '../components/Ui';

/** Formular für einen Angeltag ohne Fang. */
export default function NeuerSchneidertag() {
  const fruehere = [...alleFaenge(), ...alleSchneidertage()].sort((a, b) => b.datum.localeCompare(a.datum));
  const letzter = fruehere[0];

  const [gewaesser, setGewaesser] = useState(letzter?.gewaesser ?? '');
  const [koeder, setKoeder] = useState('');
  const [methode, setMethode] = useState(letzter?.methode ?? 'Spinnfischen');
  const [stunden, setStunden] = useState('');
  const [notiz, setNotiz] = useState('');
  const [datum, setDatum] = useState(new Date());
  const [ort, setOrt] = useState<{ lat: number; lon: number } | null>(null);

  const gewaesserVorschlaege = useMemo(
    () => [...new Set(fruehere.map((f) => f.gewaesser).filter(Boolean))].slice(0, 8),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    (async () => {
      try {
        const erlaubnis = await Location.requestForegroundPermissionsAsync();
        if (!erlaubnis.granted) return;
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setOrt({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      } catch { /* ohne Standort speichern */ }
    })();
  }, []);

  function speichern() {
    if (!gewaesser.trim()) {
      Alert.alert('Gewässer fehlt', 'Bitte gib an, wo du angeln warst.');
      return;
    }
    const n = parseFloat(stunden.replace(',', '.'));
    const tag: Schneidertag = {
      id: neueId(),
      datum: datum.toISOString(),
      gewaesser: gewaesser.trim(),
      koeder: koeder.trim(),
      methode,
      stunden: Number.isFinite(n) ? n : null,
      notiz: notiz.trim(),
      lat: ort?.lat ?? null,
      lon: ort?.lon ?? null,
      wetter: null,
    };
    speichereSchneidertag(tag);
    wetterFuerSchneidertag(tag);
    router.back();
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Hinweis>Kein Fisch heute? Trag den Tag trotzdem ein. Nur so stimmt deine Fangquote, und du erkennst später, wann es nicht läuft.</Hinweis>

        <Box titel="Wo und wann">
          <Text style={s.label}>Gewässer</Text>
          <TextInput style={s.eingabe} value={gewaesser} onChangeText={setGewaesser} />
          <View style={s.chips}>
            {gewaesserVorschlaege.map((g) => (
              <Pressable key={g} onPress={() => setGewaesser(g)} style={[s.chip, g === gewaesser && s.chipAktiv]}>
                <Text style={[s.chipText, g === gewaesser && { color: '#fff' }]}>{g}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={s.label}>Datum</Text>
          <DateTimePicker
            value={datum}
            mode="date"
            locale="de-DE"
            maximumDate={new Date()}
            onChange={(_, d) => d && setDatum(d)}
            style={{ alignSelf: 'flex-start', marginVertical: 4 }}
          />
          <Text style={s.label}>Stunden am Wasser (optional)</Text>
          <TextInput style={s.eingabe} value={stunden} onChangeText={setStunden} keyboardType="decimal-pad" />
        </Box>

        <Box titel="Was hast du probiert?">
          <Text style={s.label}>Köder</Text>
          <TextInput style={s.eingabe} value={koeder} onChangeText={setKoeder} placeholder="z. B. Spinner, Wurm" />
          <Text style={s.label}>Methode</Text>
          <View style={s.chips}>
            {METHODEN.map((m) => (
              <Pressable key={m} onPress={() => setMethode(m)} style={[s.chip, m === methode && s.chipAktiv]}>
                <Text style={[s.chipText, m === methode && { color: '#fff' }]}>{m}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={s.label}>Notiz</Text>
          <TextInput style={[s.eingabe, { minHeight: 70 }]} value={notiz} onChangeText={setNotiz} multiline />
        </Box>

        <Hinweis>{ort ? 'Standort erfasst. Das Wetter wird automatisch ergänzt.' : 'Ohne Standort wird kein Wetter gespeichert.'}</Hinweis>
        <Knopf titel="Schneidertag speichern" onPress={speichern} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 14, color: FARBEN.grau, marginTop: 10, marginBottom: 4 },
  eingabe: {
    borderWidth: 1, borderColor: FARBEN.rand, borderRadius: 8, padding: 10, fontSize: 17,
    backgroundColor: FARBEN.hintergrund,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: FARBEN.hell },
  chipAktiv: { backgroundColor: FARBEN.blau },
  chipText: { color: FARBEN.blau, fontSize: 14 },
});
