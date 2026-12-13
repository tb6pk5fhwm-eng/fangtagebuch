import { useState } from 'react';
import { Alert, Linking, ScrollView, Text } from 'react-native';
import Constants from 'expo-constants';
import { useFaenge } from '../../lib/speicher';
import { sicherungExportieren, sicherungImportieren } from '../../lib/sicherung';
import { zahl, type Fang } from '../../lib/typen';
import { Box, Hinweis, Knopf, Zeile } from '../../components/Ui';

function haeufigste(faenge: Fang[], feld: 'fischart' | 'koeder', anzahl = 5) {
  const z = new Map<string, number>();
  faenge.forEach((f) => {
    const k = f[feld] || '–';
    z.set(k, (z.get(k) ?? 0) + 1);
  });
  return [...z.entries()].sort((a, b) => b[1] - a[1]).slice(0, anzahl);
}

export default function Mehr() {
  const faenge = useFaenge();
  const [beschaeftigt, setBeschaeftigt] = useState(false);

  const rekorde = new Map<string, Fang>();
  faenge.forEach((f) => {
    const r = rekorde.get(f.fischart);
    if (f.laengeCm != null && (!r || f.laengeCm > (r.laengeCm ?? 0))) rekorde.set(f.fischart, f);
  });

  async function exportieren() {
    setBeschaeftigt(true);
    try { await sicherungExportieren(); }
    catch (e) { Alert.alert('Export fehlgeschlagen', String(e instanceof Error ? e.message : e)); }
    setBeschaeftigt(false);
  }

  async function importieren() {
    setBeschaeftigt(true);
    try {
      const anzahl = await sicherungImportieren();
      if (anzahl != null) Alert.alert('Import fertig', `${anzahl} Fänge übernommen.`);
    } catch (e) {
      Alert.alert('Import fehlgeschlagen', String(e instanceof Error ? e.message : e));
    }
    setBeschaeftigt(false);
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 12 }}>
      <Box titel="Statistik">
        <Zeile erste titel="Fänge gesamt" wert={faenge.length} />
        <Zeile titel="Zurückgesetzt" wert={faenge.filter((f) => f.zurueckgesetzt).length} />
        {faenge.length > 0 && (
          <>
            <Hinweis>Häufigste Fischarten</Hinweis>
            {haeufigste(faenge, 'fischart').map(([k, v], i) => <Zeile key={k} erste={i === 0} titel={k} wert={v} />)}
            <Hinweis>Erfolgreichste Köder</Hinweis>
            {haeufigste(faenge, 'koeder').map(([k, v], i) => <Zeile key={k} erste={i === 0} titel={k} wert={v} />)}
            <Hinweis>Rekorde (Länge)</Hinweis>
            {[...rekorde.values()].map((f, i) => (
              <Zeile key={f.id} erste={i === 0} titel={f.fischart} wert={`${zahl(f.laengeCm, 1)} cm`} />
            ))}
          </>
        )}
      </Box>

      <Box titel="Datensicherung">
        <Hinweis>Deine Fänge sind nur auf diesem iPhone gespeichert. Sichere sie regelmäßig, z. B. in iCloud Drive. Sicherungen aus der Web-App kannst du hier importieren.</Hinweis>
        <Knopf titel="Sicherung exportieren" onPress={exportieren} deaktiviert={beschaeftigt} />
        <Knopf titel="Sicherung importieren" art="zweit" onPress={importieren} deaktiviert={beschaeftigt} />
      </Box>

      <Box titel="Über">
        <Hinweis>
          Wetterdaten:{' '}
          <Text style={{ textDecorationLine: 'underline' }} onPress={() => Linking.openURL('https://open-meteo.com/')}>Open-Meteo.com</Text>
          {' '}(CC BY 4.0). Karte: Apple Karten.
        </Hinweis>
        <Hinweis>Version {Constants.expoConfig?.version ?? '1.0.0'}</Hinweis>
      </Box>
    </ScrollView>
  );
}
