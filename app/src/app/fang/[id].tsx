import { useState } from 'react';
import { Alert, Dimensions, Pressable, ScrollView, Text } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import Stack from 'expo-router/stack';
import MapView, { Marker } from 'react-native-maps';
import { fotoDatei, loescheFang, useFaenge, usePlaetze } from '../../lib/speicher';
import { platzFuer } from '../../lib/plaetze';
import { beaufort, trendText, wetterFuerFang, windrichtung } from '../../lib/wetter';
import { datumText, zahl } from '../../lib/typen';
import { bissIndex, mondphase } from '../../lib/mond';
import { tiefeAn, useTiefenkarten } from '../../lib/tiefenkarte';
import { Box, Hinweis, Knopf, Zeile } from '../../components/Ui';

const breite = Dimensions.get('window').width - 24;

export default function FangDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const fang = useFaenge().find((f) => f.id === id);
  const tiefenkarten = useTiefenkarten();
  const plaetze = usePlaetze();
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState(false);

  if (!fang) return <Hinweis>Fang nicht gefunden.</Hinweis>;
  const w = fang.wetter;
  const mond = mondphase(new Date(fang.datum));
  const tiefe = fang.lat != null && fang.lon != null ? tiefeAn(tiefenkarten, fang.lat, fang.lon) : null;

  async function wetterLaden() {
    if (!fang) return;
    setLaedt(true);
    setFehler(!(await wetterFuerFang(fang)));
    setLaedt(false);
  }

  function loeschen() {
    Alert.alert('Fang löschen?', 'Das kann nicht rückgängig gemacht werden.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Löschen', style: 'destructive', onPress: () => { if (fang) loescheFang(fang); router.back(); } },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <Stack.Screen
        options={{
          title: fang.fischart || 'Fang',
          headerRight: () => (
            <Pressable onPress={() => router.push(`/neu?id=${fang.id}`)} hitSlop={12}>
              <Text style={{ color: '#fff', fontSize: 17 }}>Bearbeiten</Text>
            </Pressable>
          ),
        }}
      />

      {fang.fotoIds.length > 0 && (
        <ScrollView horizontal pagingEnabled style={{ marginBottom: 12, borderRadius: 12 }}>
          {fang.fotoIds.map((fid) => (
            <Image key={fid} source={{ uri: fotoDatei(fid).uri }} style={{ width: breite, height: breite * 0.75 }} contentFit="cover" />
          ))}
        </ScrollView>
      )}

      <Box titel="Fang">
        <Zeile erste titel="Fischart" wert={fang.fischart} />
        <Zeile titel="Länge" wert={fang.laengeCm != null ? `${zahl(fang.laengeCm, 1)} cm` : null} />
        <Zeile titel="Gewicht" wert={fang.gewichtGramm != null ? `${zahl(fang.gewichtGramm)} g` : null} />
        <Zeile titel="Köder" wert={fang.koeder} />
        <Zeile titel="Methode" wert={fang.methode} />
        <Zeile titel="Gewässer" wert={fang.gewaesser} />
        {(() => {
          const platz = platzFuer(plaetze, fang.lat, fang.lon);
          return platz ? (
            <Pressable onPress={() => router.push(`/platz/${platz.id}`)}>
              <Zeile titel="Angelplatz" wert={`📍 ${platz.name} ›`} />
            </Pressable>
          ) : null;
        })()}
        <Zeile titel="Zeitpunkt" wert={datumText(fang.datum)} />
        {tiefe && <Zeile titel="Wassertiefe (Deeper)" wert={`ca. ${zahl(tiefe.tiefe, 1)} m`} />}
        <Zeile titel="Mondphase" wert={`${mond.symbol} ${mond.name} (Biss-Index: ${bissIndex(mond).text})`} />
        <Zeile titel="Zurückgesetzt" wert={fang.zurueckgesetzt ? 'Ja' : 'Nein'} />
        {fang.notiz ? <Text style={{ fontSize: 16, marginVertical: 8 }}>{fang.notiz}</Text> : null}
      </Box>

      <Box titel="Wetter">
        {w ? (
          <>
            <Zeile erste titel="Temperatur" wert={w.temperaturC != null ? `${zahl(w.temperaturC, 1)} °C` : null} />
            <Zeile titel="Wind" wert={w.windKmh != null ? `${zahl(w.windKmh)} km/h (Bft ${beaufort(w.windKmh)}) aus ${windrichtung(w.windrichtungGrad)}` : null} />
            <Zeile titel="Böen" wert={w.boeenKmh != null ? `${zahl(w.boeenKmh)} km/h` : null} />
            <Zeile titel="Luftdruck" wert={w.luftdruckHpa != null ? `${zahl(w.luftdruckHpa)} hPa` : null} />
            <Zeile titel="Luftdruck-Trend" wert={trendText(w.luftdruckTrendHpa)} />
            <Zeile titel="Bewölkung" wert={w.bewoelkungProzent != null ? `${zahl(w.bewoelkungProzent)} %` : null} />
            <Zeile titel="Niederschlag" wert={w.niederschlagMm != null ? `${zahl(w.niederschlagMm, 1)} mm` : null} />
            <Hinweis>Wetterdaten: Open-Meteo.com</Hinweis>
          </>
        ) : fang.lat == null ? (
          <Hinweis>Ohne Standort kann kein Wetter geladen werden.</Hinweis>
        ) : (
          <>
            <Knopf titel={laedt ? 'Lade …' : 'Wetter jetzt laden'} art="zweit" onPress={wetterLaden} deaktiviert={laedt} />
            {fehler && <Hinweis>Hat nicht geklappt. Bist du online?</Hinweis>}
          </>
        )}
      </Box>

      {fang.lat != null && fang.lon != null && (
        <Box titel="Standort">
          <MapView
            style={{ height: 180, borderRadius: 8, marginVertical: 6 }}
            initialRegion={{ latitude: fang.lat, longitude: fang.lon, latitudeDelta: 0.02, longitudeDelta: 0.02 }}
            scrollEnabled={false}
          >
            <Marker coordinate={{ latitude: fang.lat, longitude: fang.lon }} title={fang.fischart} />
          </MapView>
        </Box>
      )}

      <Knopf titel="Fang bearbeiten" art="zweit" onPress={() => router.push(`/neu?id=${fang.id}`)} />
      <Knopf titel="Fang löschen" art="gefahr" onPress={loeschen} />
    </ScrollView>
  );
}
