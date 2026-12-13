import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { router } from 'expo-router';
import { useFaenge } from '../../lib/speicher';
import { datumText, masseText } from '../../lib/typen';

export default function Karte() {
  const faenge = useFaenge();
  const mitOrt = faenge.filter((f) => f.lat != null && f.lon != null);

  // Kartenausschnitt so wählen, dass alle Fänge zu sehen sind (sonst Deutschland)
  const region = useMemo(() => {
    if (mitOrt.length === 0) return { latitude: 51.2, longitude: 10.4, latitudeDelta: 8, longitudeDelta: 8 };
    const lats = mitOrt.map((f) => f.lat as number);
    const lons = mitOrt.map((f) => f.lon as number);
    const min = (a: number[]) => Math.min(...a);
    const max = (a: number[]) => Math.max(...a);
    return {
      latitude: (min(lats) + max(lats)) / 2,
      longitude: (min(lons) + max(lons)) / 2,
      latitudeDelta: Math.max(0.02, (max(lats) - min(lats)) * 1.4),
      longitudeDelta: Math.max(0.02, (max(lons) - min(lons)) * 1.4),
    };
    // nur beim ersten Anzeigen bzw. wenn sich die Anzahl ändert
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mitOrt.length]);

  return (
    <MapView style={StyleSheet.absoluteFill} initialRegion={region} showsUserLocation>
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
  );
}
