import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { setzeEinstellung, useEinstellung, useFaenge, usePlaetze, useSchneidertage } from '../../lib/speicher';
import { ERINNERUNG_UHRZEIT, erinnerungArten, erinnerungenPlanen, erlaubnisAnfragen, setzeErinnerungArten } from '../../lib/erinnerung';
import { PROGNOSE_FISCHE } from '../../lib/prognose';
import { platzStatistik } from '../../lib/plaetze';
import { SCHONZEITEN_STAND } from '../../lib/schonzeiten';
import { deeperImportieren, loescheTiefenkarte, useTiefenkarten } from '../../lib/tiefenkarte';
import { fangquote, imJahr, prozent, quoteProGewaesser } from '../../lib/statistik';
import { autoSicherungen, autoSicherungEinspielen, autoSicherungTeilen, sicherungExportieren, sicherungImportieren, type AutoSicherung } from '../../lib/sicherung';
import { FARBEN, zahl, type Fang } from '../../lib/typen';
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
  const schneider = useSchneidertage();
  const jahr = new Date().getFullYear();
  const gesamt = fangquote(faenge, schneider);
  const diesesJahr = fangquote(imJahr(faenge, jahr), imJahr(schneider, jahr));
  const gewaesser = quoteProGewaesser(faenge, schneider).filter((g) => g.angeltage > 0).slice(0, 6);
  const [beschaeftigt, setBeschaeftigt] = useState(false);
  const tiefenkarten = useTiefenkarten();
  const bundesland = useEinstellung('bundesland');
  const [autos, setAutos] = useState<AutoSicherung[]>([]);
  const plaetze = usePlaetze();
  const erinnerung = useEinstellung('erinnerung') === 'an';
  useEinstellung('erinnerungArten'); // neu zeichnen, wenn sich die Auswahl ändert
  const [geplant, setGeplant] = useState<number | null>(null);

  async function planen() {
    try { setGeplant(await erinnerungenPlanen()); } catch { setGeplant(null); }
  }

  async function erinnerungUmschalten(an: boolean) {
    if (an && !(await erlaubnisAnfragen())) {
      Alert.alert(
        'Mitteilungen sind aus',
        'Bitte erlaube Mitteilungen für diese App in den iPhone-Einstellungen.',
        [{ text: 'Abbrechen', style: 'cancel' }, { text: 'Einstellungen', onPress: () => Linking.openSettings() }],
      );
      return;
    }
    setzeEinstellung('erinnerung', an ? 'an' : 'aus');
    await planen();
  }

  function artUmschalten(art: string) {
    const jetzt = erinnerungArten();
    setzeErinnerungArten(jetzt.includes(art) ? jetzt.filter((a) => a !== art) : [...jetzt, art]);
    planen();
  }
  useFocusEffect(useCallback(() => { setAutos(autoSicherungen()); }, []));

  function wiederherstellen() {
    if (autos.length === 0) return;
    Alert.alert(
      'Automatische Sicherung einspielen',
      'Welche Sicherung? Vorhandene Fänge bleiben erhalten, fehlende kommen dazu.',
      [
        ...autos.slice(0, 3).map((a) => ({
          text: new Date(a.datum).toLocaleDateString('de-DE'),
          onPress: async () => {
            try {
              const n = await autoSicherungEinspielen(a);
              Alert.alert('Fertig', `${n} Fänge aus der Sicherung vom ${new Date(a.datum).toLocaleDateString('de-DE')} eingespielt.`);
            } catch (e) {
              Alert.alert('Fehlgeschlagen', e instanceof Error ? e.message : String(e));
            }
          },
        })),
        { text: 'Abbrechen', style: 'cancel' as const },
      ],
    );
  }

  async function deeper() {
    setBeschaeftigt(true);
    try {
      const k = await deeperImportieren();
      if (k) Alert.alert('Tiefenkarte importiert', `${k.messpunkte.toLocaleString('de-DE')} Messpunkte, bis ${zahl(k.maxTiefe, 1)} m tief. Du siehst sie im Tab Karte.`);
    } catch (e) {
      Alert.alert('Import fehlgeschlagen', e instanceof Error ? e.message : String(e));
    }
    setBeschaeftigt(false);
  }

  function karteLoeschen(id: string, name: string) {
    Alert.alert(`„${name}“ löschen?`, undefined, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Löschen', style: 'destructive', onPress: () => loescheTiefenkarte(id) },
    ]);
  }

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
      <Box titel="Fangquote">
        <View style={{ flexDirection: 'row', marginVertical: 8 }}>
          <Kachel wert={prozent(gesamt.fangquote)} text="Fangquote gesamt" gross />
          <Kachel wert={prozent(diesesJahr.fangquote)} text={`Fangquote ${jahr}`} gross />
        </View>
        <View style={{ flexDirection: 'row', marginBottom: 8 }}>
          <Kachel wert={String(gesamt.angeltage)} text="Tage am Wasser" />
          <Kachel wert={String(gesamt.tageMitFang)} text="Tage mit Fang" />
          <Kachel wert={String(gesamt.schneidertage)} text="Schneidertage" />
        </View>
        <Zeile erste titel="Fische pro Angeltag" wert={gesamt.fischeProAngeltag != null ? zahl(gesamt.fischeProAngeltag, 1) : null} />
        <Zeile titel={`Tage am Wasser ${jahr}`} wert={diesesJahr.angeltage} />
        {gewaesser.length > 0 && (
          <>
            <Hinweis>Fangquote nach Gewässer</Hinweis>
            {gewaesser.map((g, i) => (
              <Zeile key={g.name} erste={i === 0} titel={g.name} wert={`${prozent(g.fangquote)} (${g.tageMitFang} von ${g.angeltage} Tagen)`} />
            ))}
          </>
        )}
        <Hinweis>Ein Angeltag zählt einmal, egal wie viele Fische du an dem Tag gefangen hast. Schneidertage trägst du über das ＋ in der Fangliste ein.</Hinweis>
      </Box>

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

      <Knopf titel="📊 Erfolgsauswertung öffnen" onPress={() => router.push('/auswertung')} />

      <Box titel="Angelplätze" style={{ marginTop: 6 }}>
        {plaetze.length === 0 && (
          <Hinweis>Noch keine Plätze. Im Tab Karte den Finger lange auf eine Stelle drücken, um einen Angelplatz zu speichern.</Hinweis>
        )}
        {plaetze.map((p, i) => {
          const st = platzStatistik(p, plaetze, faenge, schneider);
          return (
            <Pressable key={p.id} onPress={() => router.push(`/platz/${p.id}`)}>
              <Zeile erste={i === 0} titel={`📍 ${p.name}`} wert={`${st.faenge.length} Fänge · ${prozent(st.quote.fangquote)} ›`} />
            </Pressable>
          );
        })}
      </Box>

      <Box titel="Beißtag-Erinnerung">
        <View style={s.schalterZeile}>
          <Text style={{ fontSize: 16, flex: 1 }}>Am Vorabend um {ERINNERUNG_UHRZEIT} Uhr erinnern</Text>
          <Switch value={erinnerung} onValueChange={erinnerungUmschalten} />
        </View>
        {erinnerung && (
          <>
            <Hinweis>Für diese Fischarten (antippen zum Wählen):</Hinweis>
            <View style={s.chips}>
              {PROGNOSE_FISCHE.map((a) => {
                const aktiv = erinnerungArten().includes(a);
                return (
                  <Pressable key={a} onPress={() => artUmschalten(a)} style={[s.chip, aktiv && s.chipAktiv]}>
                    <Text style={[s.chipText, aktiv && { color: '#fff' }]}>{a}</Text>
                  </Pressable>
                );
              })}
            </View>
            {geplant != null && <Hinweis>Zurzeit {geplant === 1 ? '1 Erinnerung' : `${geplant} Erinnerungen`} für die nächsten 7 Tage geplant.</Hinweis>}
          </>
        )}
        <Hinweis>
          Du bekommst eine Mitteilung, wenn ein Tag mindestens 4 Sterne hat (Jahreszeit, Mond, deine Fangzeiten und
          Wetter). Arten in der Schonzeit werden übersprungen. Die App plant die Erinnerungen jedes Mal neu, wenn du sie
          öffnest, also mindestens einmal pro Woche öffnen.
        </Hinweis>
      </Box>

      <Box titel="Schonzeiten & Mindestmaße">
        <Zeile erste titel="Bundesland" wert={bundesland ?? 'noch nicht gewählt'} />
        <Zeile titel="Stand der Daten" wert={SCHONZEITEN_STAND} />
        <Knopf titel="Schonzeiten anzeigen" art="zweit" onPress={() => router.push('/schonzeiten')} />
      </Box>

      <Box titel="Tiefenkarten (Fish Deeper)">
        <Hinweis>
          In der Fish Deeper App beim Scan auf ⋯ tippen und „Export scan data as CSV“ wählen (oder auf maps.fishdeeper.com
          die Datei Bathymetry.csv laden). Die Datei z. B. in „Dateien“ speichern und hier importieren. Nur Scans im Boot-,
          Futterboot- oder Ufer-Modus haben GPS-Daten.
        </Hinweis>
        {tiefenkarten.map((k, i) => (
          <Pressable key={k.id} onLongPress={() => karteLoeschen(k.id, k.name)}>
            <Zeile erste={i === 0} titel={k.name} wert={`${k.zellen.length.toLocaleString('de-DE')} Punkte · bis ${zahl(k.maxTiefe, 1)} m`} />
          </Pressable>
        ))}
        {tiefenkarten.length > 0 && <Hinweis>Zum Löschen eine Karte lange gedrückt halten.</Hinweis>}
        <Knopf titel="Deeper-Daten importieren" art="zweit" onPress={deeper} deaktiviert={beschaeftigt} />
      </Box>

      <Box titel="Datensicherung">
        <Zeile
          erste
          titel="Automatisch, täglich"
          wert={autos[0] ? `zuletzt ${new Date(autos[0].datum).toLocaleDateString('de-DE')}` : 'noch keine'}
        />
        <Hinweis>
          Die App sichert sich einmal am Tag beim Öffnen selbst und behält die letzten 7 Sicherungen. Diese liegen auf dem
          iPhone. Damit nichts verloren geht, wenn das iPhone kaputtgeht, teile ab und zu eine Sicherung nach iCloud Drive.
        </Hinweis>
        {autos[0] && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Knopf titel="Letzte teilen" art="zweit" onPress={() => autoSicherungTeilen(autos[0])} /></View>
            <View style={{ flex: 1 }}><Knopf titel="Wiederherstellen" art="zweit" onPress={wiederherstellen} /></View>
          </View>
        )}
        <Hinweis>Manuell: Sicherung als Datei speichern oder eine Datei (auch aus der Web-App) einspielen.</Hinweis>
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

function Kachel({ wert, text, gross }: { wert: string; text: string; gross?: boolean }) {
  return (
    <View style={k.kachel}>
      <Text style={[k.wert, gross && { fontSize: 30 }]}>{wert}</Text>
      <Text style={k.text}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  schalterZeile: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 4 },
  chip: { backgroundColor: FARBEN.hell, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  chipAktiv: { backgroundColor: FARBEN.blau },
  chipText: { fontSize: 14, color: FARBEN.blau },
});

const k = StyleSheet.create({
  kachel: { flex: 1, alignItems: 'center', paddingVertical: 6 },
  wert: { fontSize: 22, fontWeight: '700', color: FARBEN.blau },
  text: { fontSize: 12, color: FARBEN.grau, textAlign: 'center' },
});
