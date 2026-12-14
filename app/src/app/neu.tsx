import { useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import Stack from 'expo-router/stack';
import * as Location from 'expo-location';
import DateTimePicker from '@react-native-community/datetimepicker';
import { alleFaenge, einstellung, fotoDatei, holeFang, speichereFang } from '../lib/speicher';
import { BUNDESLAENDER, pruefeFang } from '../lib/schonzeiten';
import { fotoAufnehmen, fotosWaehlen } from '../lib/fotos';
import { wetterFuerFang } from '../lib/wetter';
import { FARBEN, FISCHARTEN, METHODEN, neueId, type Fang } from '../lib/typen';
import { Box, Hinweis, Knopf } from '../components/Ui';

type Standort = { lat: number; lon: number; genauigkeit: number | null };

export default function NeuerFang() {
  // Mit ?id=… wird ein vorhandener Fang bearbeitet, sonst ein neuer angelegt
  const { id } = useLocalSearchParams<{ id?: string }>();
  const alt = id ? holeFang(id) : undefined;
  const bisher = alleFaenge();
  const letzter = alt ?? bisher[0];
  const zahlText = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','));

  const [fischart, setFischart] = useState(alt?.fischart ?? '');
  const [laenge, setLaenge] = useState(zahlText(alt?.laengeCm));
  const [gewicht, setGewicht] = useState(zahlText(alt?.gewichtGramm));
  const [koeder, setKoeder] = useState(letzter?.koeder ?? '');
  const [methode, setMethode] = useState(letzter?.methode ?? 'Spinnfischen');
  const [gewaesser, setGewaesser] = useState(letzter?.gewaesser ?? '');
  const [notiz, setNotiz] = useState(alt?.notiz ?? '');
  const [zurueckgesetzt, setZurueckgesetzt] = useState(alt?.zurueckgesetzt ?? false);
  const [datum, setDatum] = useState(alt ? new Date(alt.datum) : new Date());
  const [fotos, setFotos] = useState<string[]>(alt?.fotoIds ?? []);
  const [standort, setStandort] = useState<Standort | null>(
    alt?.lat != null && alt.lon != null ? { lat: alt.lat, lon: alt.lon, genauigkeit: null } : null,
  );
  const [standortStatus, setStandortStatus] = useState<'suche' | 'ok' | 'fehlt'>(alt ? (alt.lat != null ? 'ok' : 'fehlt') : 'suche');

  // Vorschläge: häufige Fischarten + bisher benutzte Werte
  const vorschlaege = useMemo(() => {
    const einzigartig = (werte: string[]) => [...new Set(werte.filter(Boolean))];
    return {
      fischarten: einzigartig([...bisher.map((f) => f.fischart), ...FISCHARTEN]).slice(0, 14),
      koeder: einzigartig(bisher.map((f) => f.koeder)).slice(0, 8),
      gewaesser: einzigartig(bisher.map((f) => f.gewaesser)).slice(0, 8),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function standortBestimmen() {
    setStandortStatus('suche');
    try {
      const erlaubnis = await Location.requestForegroundPermissionsAsync();
      if (!erlaubnis.granted) { setStandortStatus('fehlt'); return; }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setStandort({ lat: pos.coords.latitude, lon: pos.coords.longitude, genauigkeit: pos.coords.accuracy });
      setStandortStatus('ok');
    } catch {
      setStandortStatus('fehlt');
    }
  }

  // Beim Bearbeiten den gespeicherten Standort behalten, nur bei neuen Fängen GPS abfragen
  useEffect(() => { if (!alt) standortBestimmen(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function fotosHinzufuegen(quelle: 'kamera' | 'mediathek') {
    try {
      const neu = quelle === 'kamera' ? await fotoAufnehmen() : await fotosWaehlen();
      setFotos((alt) => [...alt, ...neu]);
    } catch (e) {
      Alert.alert('Foto', e instanceof Error ? e.message : String(e));
    }
  }

  function fotoEntfernen(fotoId: string) {
    // Fotos eines gespeicherten Fangs erst beim Speichern löschen (falls abgebrochen wird)
    if (!alt?.fotoIds.includes(fotoId)) {
      const datei = fotoDatei(fotoId);
      if (datei.exists) datei.delete();
    }
    setFotos((vorher) => vorher.filter((f) => f !== fotoId));
  }

  function zahlOderNull(text: string): number | null {
    const n = parseFloat(text.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }

  function speichern(geprueft = false) {
    if (!fischart.trim()) {
      Alert.alert('Fischart fehlt', 'Bitte gib mindestens die Fischart an.');
      return;
    }
    // Schonzeit und Mindestmaß prüfen (wenn ein Bundesland gewählt ist)
    const land = BUNDESLAENDER.find((l) => l.name === einstellung('bundesland'));
    const warnungen = !geprueft && land ? pruefeFang(land, fischart.trim(), datum, zahlOderNull(laenge)) : [];
    if (warnungen.length) {
      Alert.alert(
        'Achtung',
        `${warnungen.join('\n')}\n\n${zurueckgesetzt ? 'Gut, dass du ihn zurückgesetzt hast.' : 'Der Fisch muss schonend zurückgesetzt werden.'}`,
        [
          { text: 'Zurück', style: 'cancel' },
          { text: 'Trotzdem speichern', onPress: () => speichern(true) },
        ],
      );
      return;
    }
    const fang: Fang = {
      id: alt?.id ?? neueId(),
      datum: datum.toISOString(),
      fischart: fischart.trim(),
      laengeCm: zahlOderNull(laenge),
      gewichtGramm: zahlOderNull(gewicht),
      koeder: koeder.trim(),
      methode,
      gewaesser: gewaesser.trim(),
      notiz: notiz.trim(),
      zurueckgesetzt,
      lat: standort?.lat ?? null,
      lon: standort?.lon ?? null,
      fotoIds: fotos,
      wetter: null,
    };
    // Wetter behalten, wenn Zeitpunkt und Ort gleich geblieben sind, sonst neu laden
    const gleich = alt && alt.datum === fang.datum && alt.lat === fang.lat && alt.lon === fang.lon;
    if (gleich) fang.wetter = alt.wetter;
    speichereFang(fang);
    alt?.fotoIds.filter((f) => !fotos.includes(f)).forEach((f) => {
      const datei = fotoDatei(f);
      if (datei.exists) datei.delete();
    });
    // Wetter im Hintergrund holen; ohne Netz wird es beim nächsten Öffnen der App nachgeladen
    if (!fang.wetter) wetterFuerFang(fang);
    router.back();
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Stack.Screen options={{ title: alt ? 'Fang bearbeiten' : 'Neuer Fang' }} />
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Box titel="Fotos">
          {fotos.length > 0 && (
            <ScrollView horizontal style={{ marginBottom: 6 }}>
              {fotos.map((id) => (
                <View key={id} style={{ marginRight: 8 }}>
                  <Image source={{ uri: fotoDatei(id).uri }} style={s.foto} contentFit="cover" />
                  <Pressable onPress={() => fotoEntfernen(id)} style={s.fotoWeg} hitSlop={8}>
                    <Text style={{ color: '#fff', fontSize: 14 }}>✕</Text>
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          )}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Knopf titel="📷 Kamera" art="zweit" onPress={() => fotosHinzufuegen('kamera')} /></View>
            <View style={{ flex: 1 }}><Knopf titel="🖼️ Mediathek" art="zweit" onPress={() => fotosHinzufuegen('mediathek')} /></View>
          </View>
        </Box>

        <Box titel="Fisch">
          <Text style={s.label}>Fischart</Text>
          <TextInput style={s.eingabe} value={fischart} onChangeText={setFischart} placeholder="z. B. Hecht" />
          <Chips werte={vorschlaege.fischarten} aktiv={fischart} onWahl={setFischart} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Länge (cm)</Text>
              <TextInput style={s.eingabe} value={laenge} onChangeText={setLaenge} keyboardType="decimal-pad" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>Gewicht (g)</Text>
              <TextInput style={s.eingabe} value={gewicht} onChangeText={setGewicht} keyboardType="number-pad" />
            </View>
          </View>
          <View style={s.schalter}>
            <Text style={{ fontSize: 17 }}>Zurückgesetzt</Text>
            <Switch value={zurueckgesetzt} onValueChange={setZurueckgesetzt} />
          </View>
        </Box>

        <Box titel="Angeln">
          <Text style={s.label}>Köder</Text>
          <TextInput style={s.eingabe} value={koeder} onChangeText={setKoeder} placeholder="z. B. Gummifisch 12 cm" />
          <Chips werte={vorschlaege.koeder} aktiv={koeder} onWahl={setKoeder} />
          <Text style={s.label}>Methode</Text>
          <Chips werte={METHODEN} aktiv={methode} onWahl={setMethode} />
          <Text style={s.label}>Gewässer</Text>
          <TextInput style={s.eingabe} value={gewaesser} onChangeText={setGewaesser} />
          <Chips werte={vorschlaege.gewaesser} aktiv={gewaesser} onWahl={setGewaesser} />
          <Text style={s.label}>Zeitpunkt</Text>
          <DateTimePicker
            value={datum}
            mode="datetime"
            locale="de-DE"
            maximumDate={new Date()}
            onChange={(_, d) => d && setDatum(d)}
            style={{ alignSelf: 'flex-start', marginVertical: 4 }}
          />
        </Box>

        <Box titel="Standort">
          {standortStatus === 'suche' && <Hinweis>Suche GPS …</Hinweis>}
          {standortStatus === 'ok' && standort && (
            <Hinweis>
              {standort.lat.toFixed(5)}, {standort.lon.toFixed(5)}
              {standort.genauigkeit != null ? ` (± ${Math.round(standort.genauigkeit)} m)` : ''}
            </Hinweis>
          )}
          {standortStatus === 'fehlt' && (
            <Hinweis>Kein Standort. Erlaube den Zugriff in den iPhone-Einstellungen unter Datenschutz → Ortungsdienste.</Hinweis>
          )}
          <Knopf titel="📍 Standort neu bestimmen" art="zweit" onPress={standortBestimmen} />
        </Box>

        <Box titel="Notiz">
          <TextInput style={[s.eingabe, { minHeight: 80 }]} value={notiz} onChangeText={setNotiz} multiline />
        </Box>

        <Hinweis>
          {alt
            ? 'Änderst du Zeitpunkt oder Standort, wird das Wetter automatisch neu geladen.'
            : 'Das Wetter (Temperatur, Wind, Luftdruck) wird automatisch ergänzt. Ohne Netz holt die App es später nach.'}
        </Hinweis>
        <Knopf titel={alt ? 'Änderungen speichern' : 'Fang speichern'} onPress={() => speichern()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Chips({ werte, aktiv, onWahl }: { werte: string[]; aktiv: string; onWahl: (w: string) => void }) {
  if (werte.length === 0) return null;
  return (
    <View style={s.chips}>
      {werte.map((w) => (
        <Pressable key={w} onPress={() => onWahl(w)} style={[s.chip, w === aktiv && s.chipAktiv]}>
          <Text style={[s.chipText, w === aktiv && { color: '#fff' }]}>{w}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 14, color: FARBEN.grau, marginTop: 10, marginBottom: 4 },
  eingabe: {
    borderWidth: 1, borderColor: FARBEN.rand, borderRadius: 8, padding: 10, fontSize: 17,
    backgroundColor: FARBEN.hintergrund,
  },
  schalter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: FARBEN.hell },
  chipAktiv: { backgroundColor: FARBEN.blau },
  chipText: { color: FARBEN.blau, fontSize: 14 },
  foto: { width: 84, height: 84, borderRadius: 8 },
  fotoWeg: {
    position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center',
  },
});
