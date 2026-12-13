import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useFaenge, useSchneidertage, fotoDatei, loescheSchneidertag } from '../../lib/speicher';
import { beaufort, windrichtung } from '../../lib/wetter';
import { FARBEN, datumText, masseText, zahl, type Fang, type Schneidertag } from '../../lib/typen';
import { Knopf } from '../../components/Ui';

export default function FangListe() {
  const faenge = useFaenge();
  const schneider = useSchneidertage();
  const eintraege: Eintrag[] = [
    ...faenge.map((f) => ({ art: 'fang' as const, datum: f.datum, fang: f })),
    ...schneider.map((t) => ({ art: 'schneider' as const, datum: t.datum, tag: t })),
  ].sort((a, b) => b.datum.localeCompare(a.datum));

  if (eintraege.length === 0) {
    return (
      <View style={s.leer}>
        <Text style={{ fontSize: 48 }}>🎣</Text>
        <Text style={s.leerTitel}>Noch keine Fänge</Text>
        <Text style={s.leerText}>Trag deinen ersten Fang ein. Das Wetter kommt automatisch dazu.</Text>
        <View style={{ alignSelf: 'stretch', marginTop: 16 }}>
          <Knopf titel="Ersten Fang eintragen" onPress={() => router.push('/neu')} />
          <Knopf titel="Schneidertag eintragen" art="zweit" onPress={() => router.push('/schneidertag')} />
        </View>
      </View>
    );
  }

  return (
    <FlatList
      data={eintraege}
      keyExtractor={(e) => (e.art === 'fang' ? e.fang.id : e.tag.id)}
      contentContainerStyle={{ padding: 12 }}
      renderItem={({ item }) => (item.art === 'fang' ? <FangZeile fang={item.fang} /> : <SchneiderZeile tag={item.tag} />)}
    />
  );
}

type Eintrag =
  | { art: 'fang'; datum: string; fang: Fang }
  | { art: 'schneider'; datum: string; tag: Schneidertag };

function SchneiderZeile({ tag }: { tag: Schneidertag }) {
  const w = tag.wetter;
  const details = [
    tag.stunden != null ? `${zahl(tag.stunden, 1)} h` : null,
    tag.koeder || null,
    tag.methode || null,
  ].filter(Boolean).join(' · ');
  const wetterText = w ? `${zahl(w.temperaturC)} °C · ${zahl(w.luftdruckHpa)} hPa · Wind ${windrichtung(w.windrichtungGrad)} ${beaufort(w.windKmh)} Bft` : '';

  function antippen() {
    Alert.alert(
      `Schneidertag · ${tag.gewaesser}`,
      [datumText(tag.datum), details, wetterText, tag.notiz].filter(Boolean).join('\n'),
      [
        { text: 'Löschen', style: 'destructive', onPress: () => loescheSchneidertag(tag) },
        { text: 'OK', style: 'cancel' },
      ],
    );
  }

  return (
    <Pressable style={({ pressed }) => [s.zeile, s.schneider, pressed && { opacity: 0.7 }]} onPress={antippen}>
      <View style={[s.bild, s.platzhalterGrau]}><Text style={{ fontSize: 26 }}>🪝</Text></View>
      <View style={{ flex: 1 }}>
        <Text style={[s.art, { color: FARBEN.grau }]}>Schneidertag</Text>
        {details ? <Text style={s.masse}>{details}</Text> : null}
        <Text style={s.klein}>{datumText(tag.datum).slice(0, 10)}{tag.gewaesser ? ` · ${tag.gewaesser}` : ''}</Text>
        {wetterText ? <Text style={s.klein}>{wetterText}</Text> : null}
      </View>
    </Pressable>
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
  platzhalterGrau: { backgroundColor: FARBEN.hintergrund, alignItems: 'center', justifyContent: 'center' },
  schneider: { opacity: 0.85 },
  art: { fontSize: 17, fontWeight: '600' },
  masse: { fontSize: 15 },
  klein: { fontSize: 12, color: FARBEN.grau },
});
