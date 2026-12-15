import { useEffect } from 'react';
import { AppState } from 'react-native';
import Stack from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { fehlendesWetterNachladen } from '../lib/wetter';
import { autoSicherung } from '../lib/sicherung';
import { erinnerungenPlanen } from '../lib/erinnerung';
import { FARBEN } from '../lib/typen';

export default function RootLayout() {
  useEffect(() => {
    // Beim Start und jedes Mal, wenn die App wieder geöffnet wird, fehlendes Wetter nachladen
    // und einmal täglich automatisch sichern
    const beimOeffnen = () => {
      fehlendesWetterNachladen();
      autoSicherung().catch(() => { /* nächstes Mal erneut versuchen */ });
      erinnerungenPlanen().catch(() => { /* z. B. kein Netz, nächstes Mal erneut */ });
    };
    beimOeffnen();
    const abo = AppState.addEventListener('change', (zustand) => {
      if (zustand === 'active') beimOeffnen();
    });
    return () => abo.remove();
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: FARBEN.blau },
          headerTintColor: '#fff',
          contentStyle: { backgroundColor: FARBEN.hintergrund },
          headerBackTitle: 'Zurück',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="neu" options={{ title: 'Neuer Fang', presentation: 'modal' }} />
        <Stack.Screen name="schneidertag" options={{ title: 'Schneidertag', presentation: 'modal' }} />
        <Stack.Screen name="schonzeiten" options={{ title: 'Schonzeiten & Mindestmaße' }} />
        <Stack.Screen name="fang/[id]" options={{ title: 'Fang' }} />
        <Stack.Screen name="platz/[id]" options={{ title: 'Angelplatz' }} />
        <Stack.Screen name="auswertung" options={{ title: 'Erfolgsauswertung' }} />
      </Stack>
    </>
  );
}
