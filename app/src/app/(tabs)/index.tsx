import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useFaenge, fotoDatei } from '../../lib/speicher';
import { beaufort, windrichtung } from '../../lib/wetter';
import { FARBEN, datumText, masseText, zahl, type Fang } from '../../lib/typen';
import { Knopf } from '../../components/Ui';

export default function FangListe() {
  const faenge = useFaenge();

  if (faenge.length === 0) {
    return (
      <View style={s.leer}>
        <Text style={{ fontSize: 48 }}>🎣</Text>
        <Text style={s.leerTitel}>Noch keine Fänge</Text>
        <Text style={s.leerText}>Trag deinen ersten Fang ein. Das Wetter kommt automatisch dazu.</Text>
        <View style={{ alignSelf: 'stretch', marginTop: 16 }}>
          <Knopf titel="Ersten Fang eintragen" onPress={() => router.push('/neu')} />
        </View>
      </View>
    );
  }

  return (
    <FlatList
      data={faenge}
      keyExtractor={(f) => f.id}
      contentContainerStyle={{ padding: 12 }}
      renderItem={({ item }) => <FangZeile fang={item} />}
    />
  );
}

function FangZeile({ fang }: { fang: Fang }) {
  const w = fang.wetter;
  const wetterText = w
    ? `${zahl(w.temperaturC)} °C · ${zahl(w.luftdruckHpa)} hPa · Wind ${windrichtung(w.windrichtungGrad)} ${beaufort(w.windKmh)} Bft`
    : fang.lat != null ? 'Wetter wird nachgeladen' : '';
  return (
    <Pressable style={({ pressed }) => [s.zeile, pressed && { opacity: 0.7 }]} onPress={() => router.push(`/fang/${fang.id}`)}>
      {fang.fotoIds[0] ? (
        <Image source={{ uri: fotoDatei(fang.fotoIds[0]).uri }} style={s.bild} contentFit="cover" />
      ) : (
        <View style={[s.bild, s.platzhalter]}><Text style={{ fontSize: 28 }}>🐟</Text></View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={s.art}>{fang.fischart || 'Unbekannt'}{fang.zurueckgesetzt ? ' ↩︎' : ''}</Text>
        <Text style={s.masse}>{masseText(fang)}</Text>
        <Text style={s.klein}>{datumText(fang.datum)}{fang.gewaesser ? ` · ${fang.gewaesser}` : ''}</Text>
        {wetterText ? <Text style={s.klein}>{wetterText}</Text> : null}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  leer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  leerTitel: { fontSize: 20, fontWeight: '600', marginTop: 8 },
  leerText: { color: FARBEN.grau, textAlign: 'center', marginTop: 6 },
  zeile: { flexDirection: 'row', gap: 12, backgroundColor: FARBEN.flaeche, borderRadius: 12, padding: 10, marginBottom: 8, alignItems: 'center' },
  bild: { width: 64, height: 64, borderRadius: 8 },
  platzhalter: { backgroundColor: FARBEN.hell, alignItems: 'center', justifyContent: 'center' },
  art: { fontSize: 17, fontWeight: '600' },
  masse: { fontSize: 15 },
  klein: { fontSize: 12, color: FARBEN.grau },
});
