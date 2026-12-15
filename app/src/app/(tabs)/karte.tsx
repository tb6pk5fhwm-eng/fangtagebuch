import { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polygon, type MapType } from 'react-native-maps';
import { router } from 'expo-router';
import { speicherePlatz, useFaenge, usePlaetze } from '../../lib/speicher';
import { kachelnFuerBereich, tiefeAn, tiefenFarbe, useTiefenkarten, type Bereich } from '../../lib/tiefenkarte';
import { FARBEN, datumText, masseText, neueId, zahl } from '../../lib/typen';

export default function Karte() {
  const faenge = useFaenge();
  const karten = useTiefenkarten();
  const plaetze = usePlaetze();
  const mitOrt = faenge.filter((f) => f.lat != null && f.lon != null);
  const [kartentyp, setKartentyp] = useState<MapType>('standard');
  const [zeigeTiefe, setZeigeTiefe] = useState(true);
  const [tipp, setTipp] = useState<string | null>(null);

  // Startausschnitt: alle Fänge und Tiefenkarten (sonst Deutschland)
  const start = useMemo<Bereich>(() => {
    const punkte: [number, number][] = [
      ...mitOrt.map((f) => [f.lat as number, f.lon as number] as [number, number]),
      ...plaetze.map((p) => [p.lat, p.lon] as [number, number]),
      ...karten.flatMap((k) => k.zellen.filter((_, i) => i % 50 === 0).map((z) => [z[0], z[1]] as [number, number])),
    ];
    if (punkte.length === 0) return { latitude: 51.2, longitude: 10.4, latitudeDelta: 8, longitudeDelta: 8 };
    const lats = punkte.map((p) => p[0]);
    const lons = punkte.map((p) => p[1]);
    const [a, b, c, d] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
    return {
      latitude: (a + b) / 2,
      longitude: (c + d) / 2,
      latitudeDelta: Math.max(0.01, (b - a) * 1.4),
      longitudeDelta: Math.max(0.01, (d - c) * 1.4),
    };
    // nur beim ersten Anzeigen bzw. wenn Daten dazukommen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mitOrt.length, karten.length, plaetze.length]);

  const [bereich, setBereich] = useState<Bereich>(start);

  function platzAnlegen(lat: number, lon: number) {
    Alert.prompt('Neuer Angelplatz', 'Wie soll der Platz heißen?', (name) => {
      if (!name?.trim()) return;
      speicherePlatz({ id: neueId(), name: name.trim(), lat, lon, notiz: '', erstellt: new Date().toISOString() });
    }, 'plain-text');
  }
  const maxTiefe = Math.max(1, ...karten.map((k) => k.maxTiefe));
  const kacheln = useMemo(
    () => (zeigeTiefe && karten.length ? kachelnFuerBereich(karten, bereich) : []),
    [zeigeTiefe, karten, bereich],
  );

  return (
    <View style={{ flex: 1 }}>
      <MapView
        style={StyleSheet.absoluteFill}
        initialRegion={start}
        mapType={kartentyp}
        showsUserLocation
        onRegionChangeComplete={(r) => setBereich(r)}
        onLongPress={(e) => platzAnlegen(e.nativeEvent.coordinate.latitude, e.nativeEvent.coordinate.longitude)}
        onPress={(e) => {
          if (!zeigeTiefe || karten.length === 0) return;
          const { latitude, longitude } = e.nativeEvent.coordinate;
          const t = tiefeAn(karten, latitude, longitude, 25);
          setTipp(t ? `Tiefe ${zahl(t.tiefe, 1)} m${t.temp != null ? ` · Wasser ${zahl(t.temp, 1)} °C` : ''}` : null);
        }}
      >
        {kacheln.map((k) => (
          <Polygon
            key={`${k.lat}:${k.lon}`}
            coordinates={[
              { latitude: k.lat - k.hLat, longitude: k.lon - k.hLon },
              { latitude: k.lat - k.hLat, longitude: k.lon + k.hLon },
              { latitude: k.lat + k.hLat, longitude: k.lon + k.hLon },
              { latitude: k.lat + k.hLat, longitude: k.lon - k.hLon },
            ]}
            fillColor={tiefenFarbe(k.tiefe, maxTiefe)}
            strokeWidth={0}
          />
        ))}
        {plaetze.map((p) => (
          <Marker
            key={`platz-${p.id}`}
            coordinate={{ latitude: p.lat, longitude: p.lon }}
            title={`📍 ${p.name}`}
            description="Antippen für Details"
            pinColor="green"
            onCalloutPress={() => router.push(`/platz/${p.id}`)}
          />
        ))}
        {mitOrt.map((f) => (
          <Marker
            key={f.id}
            coordinate={{ latitude: f.lat as number, longitude: f.lon as number }}
            title={f.fischart}
            description={`${masseText(f)} · ${datumText(f.datum)}`}
            onCalloutPress={() => router.push(`/fang/${f.id}`)}
          />
        ))}
      </MapView>

      <View style={s.knoepfe}>
        <Pressable style={s.knopf} onPress={() => setKartentyp(kartentyp === 'standard' ? 'hybrid' : 'standard')}>
          <Text style={s.knopfText}>{kartentyp === 'standard' ? '🛰️ Satellit' : '🗺️ Karte'}</Text>
        </Pressable>
        {karten.length > 0 && (
          <Pressable style={s.knopf} onPress={() => { setZeigeTiefe(!zeigeTiefe); setTipp(null); }}>
            <Text style={s.knopfText}>{zeigeTiefe ? '🌊 Tiefe aus' : '🌊 Tiefe an'}</Text>
          </Pressable>
        )}
      </View>

      {plaetze.length === 0 && !(zeigeTiefe && karten.length > 0) && (
        <View style={s.legende}>
          <Text style={s.legendeTitel}>Tipp: Finger lange auf die Karte drücken, um einen Angelplatz zu speichern.</Text>
        </View>
      )}

      {zeigeTiefe && karten.length > 0 && (
        <View style={s.legende}>
          {tipp ? <Text style={s.tipp}>{tipp}</Text> : <Text style={s.legendeTitel}>Wassertiefe (tippe auf die Karte)</Text>}
          <View style={s.skala}>
            {Array.from({ length: 6 }, (_, i) => (
              <View key={i} style={[s.skalaFeld, { backgroundColor: tiefenFarbe((i / 5) * maxTiefe, maxTiefe, 1) }]} />
            ))}
          </View>
          <View style={s.skalaText}>
            <Text style={s.klein}>0 m</Text>
            <Text style={s.klein}>{zahl(maxTiefe / 2, 1)} m</Text>
            <Text style={s.klein}>{zahl(maxTiefe, 1)} m</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  knoepfe: { position: 'absolute', top: 12, right: 12, gap: 8 },
  knopf: {
    backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
    shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 1 },
  },
  knopfText: { fontSize: 14, color: FARBEN.blau, fontWeight: '600' },
  legende: {
    position: 'absolute', left: 12, right: 12, bottom: 12, backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12, padding: 10,
  },
  legendeTitel: { fontSize: 12, color: FARBEN.grau, marginBottom: 6 },
  tipp: { fontSize: 15, fontWeight: '600', marginBottom: 6 },
  skala: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden' },
  skalaFeld: { flex: 1 },
  skalaText: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  klein: { fontSize: 11, color: FARBEN.grau },
});
