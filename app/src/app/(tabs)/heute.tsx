import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { useEinstellung, useFaenge } from '../../lib/speicher';
import { BUNDESLAENDER, inSchonzeit, regelFuer, type Land } from '../../lib/schonzeiten';
import { tagesprognose, uhrzeit, type ArtPrognose } from '../../lib/prognose';
import { FARBEN, zahl } from '../../lib/typen';
import { Box, Hinweis, Zeile } from '../../components/Ui';

const WOCHENTAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

export default function Heute() {
  const faenge = useFaenge();
  const [versatz, setVersatz] = useState(0); // Tage ab heute
  const [ort, setOrt] = useState<{ lat: number; lon: number; quelle: string } | null>(null);
  const [offen, setOffen] = useState<string | null>(null);
  const bundesland = useEinstellung('bundesland');
  const land = BUNDESLAENDER.find((l) => l.name === bundesland);

  // Ort: aktueller Standort, sonst letzter Fang, sonst Mitte Deutschlands
  useEffect(() => {
    (async () => {
      try {
        const erlaubnis = await Location.getForegroundPermissionsAsync();
        if (erlaubnis.granted) {
          const pos = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
          if (pos) { setOrt({ lat: pos.coords.latitude, lon: pos.coords.longitude, quelle: 'dein Standort' }); return; }
        }
      } catch { /* weiter mit Ersatz */ }
      const letzter = faenge.find((f) => f.lat != null && f.lon != null);
      setOrt(letzter
        ? { lat: letzter.lat as number, lon: letzter.lon as number, quelle: `letzter Fang (${letzter.gewaesser || 'ohne Gewässer'})` }
        : { lat: 51.2, lon: 10.4, quelle: 'Mitte Deutschlands' });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const datum = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + versatz);
    return d;
  }, [versatz]);

  const p = useMemo(
    () => tagesprognose(datum, ort?.lat ?? 51.2, ort?.lon ?? 10.4, faenge),
    [datum, ort, faenge],
  );

  const titel = versatz === 0 ? 'Heute' : versatz === 1 ? 'Morgen' : WOCHENTAGE[datum.getDay()];
  const fmt = (d: Date) => uhrzeit(d.getHours() + d.getMinutes() / 60);

  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <Box>
        <View style={s.kopf}>
          <Pressable onPress={() => setVersatz(Math.max(0, versatz - 1))} hitSlop={12} disabled={versatz === 0}>
            <Text style={[s.pfeil, versatz === 0 && { opacity: 0.25 }]}>‹</Text>
          </Pressable>
          <View style={{ alignItems: 'center' }}>
            <Text style={s.titel}>{titel}</Text>
            <Text style={s.datum}>{datum.toLocaleDateString('de-DE', { day: '2-digit', month: 'long', year: 'numeric' })} · {p.jahreszeit}</Text>
          </View>
          <Pressable onPress={() => setVersatz(Math.min(13, versatz + 1))} hitSlop={12}>
            <Text style={s.pfeil}>›</Text>
          </Pressable>
        </View>
        <Zeile titel="🌅 Sonnenaufgang" wert={p.sonneOk ? fmt(p.aufgang) : '–'} />
        <Zeile titel="🌇 Sonnenuntergang" wert={p.sonneOk ? fmt(p.untergang) : '–'} />
        <Zeile titel={`${p.mond.symbol} Mond`} wert={`${p.mond.name} · Biss-Index ${p.biss.text}`} />
        <Hinweis>Zeiten für {ort ? ort.quelle : '…'}.</Hinweis>
      </Box>

      <Text style={s.ueberschrift}>Beste Chancen</Text>
      {p.arten.map((a) => (
        <ArtKarte key={a.fischart} art={a} land={land} datum={datum} offen={offen === a.fischart} onPress={() => setOffen(offen === a.fischart ? null : a.fischart)} />
      ))}

      <Hinweis>
        Die Prognose beruht auf allgemeinen Erfahrungswerten je Jahreszeit, dem Mond und, ab 3 Fängen einer Art,
        auf deinen eigenen Fangzeiten. Wetter und Wassertemperatur können alles ändern. Schonzeiten und
        Mindestmaße unterscheiden sich je Bundesland und Gewässer, bitte immer selbst prüfen.
      </Hinweis>
    </ScrollView>
  );
}

function ArtKarte({ art, land, datum, offen, onPress }: {
  art: ArtPrognose; land?: Land; datum: Date; offen: boolean; onPress: () => void;
}) {
  const regel = land ? regelFuer(land, art.fischart) : undefined;
  const geschont = regel ? inSchonzeit(regel, datum) : false;
  const farbe = art.sterne >= 4 ? '#1a7f37' : art.sterne >= 3 ? '#56a845' : art.sterne >= 2 ? '#d4a017' : '#c0504d';
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.karte, pressed && { opacity: 0.8 }]}>
      <View style={s.karteKopf}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
          <Text style={s.art}>{art.fischart}</Text>
          {geschont && <Text style={s.schonzeit}>Schonzeit</Text>}
        </View>
        <Text style={[s.sterne, { color: farbe }]}>{'★'.repeat(art.sterne)}<Text style={{ color: FARBEN.rand }}>{'★'.repeat(5 - art.sterne)}</Text></Text>
      </View>
      <View style={s.zeiten}>
        {art.zeiten.map((z) => (
          <View key={z.fenster} style={s.zeitChip}>
            <Text style={s.zeitText}>{z.von}–{z.bis}</Text>
          </View>
        ))}
        {art.eigeneZeit && (
          <View style={[s.zeitChip, { backgroundColor: FARBEN.blau }]}>
            <Text style={[s.zeitText, { color: '#fff' }]}>Deine Zeit: {art.eigeneZeit}</Text>
          </View>
        )}
      </View>
      {offen && (
        <View style={{ marginTop: 6 }}>
          <Text style={s.tipp}>{art.tipp}</Text>
          {regel && (
            <Text style={s.klein}>
              {land?.name}: Mindestmaß {regel.mass ?? '–'}, Schonzeit {regel.schonzeit ?? 'keine'}
            </Text>
          )}
          {art.zeiten.length > 0 && <Text style={s.klein}>{art.zeiten.map((z) => z.fenster).join(', ')}</Text>}
          {art.eigeneFaenge > 0 && (
            <Text style={s.klein}>Deine Fänge in dieser Jahreszeit: {zahl(art.eigeneFaenge)}</Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  kopf: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  pfeil: { fontSize: 30, color: FARBEN.blau, paddingHorizontal: 12 },
  titel: { fontSize: 20, fontWeight: '700' },
  datum: { fontSize: 13, color: FARBEN.grau },
  ueberschrift: { fontSize: 13, color: FARBEN.grau, marginBottom: 6, marginLeft: 4 },
  karte: { backgroundColor: FARBEN.flaeche, borderRadius: 12, padding: 12, marginBottom: 8 },
  karteKopf: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  art: { fontSize: 17, fontWeight: '600' },
  schonzeit: {
    fontSize: 11, color: '#fff', backgroundColor: FARBEN.rot, borderRadius: 6, overflow: 'hidden',
    paddingHorizontal: 5, paddingVertical: 1,
  },
  sterne: { fontSize: 16 },
  zeiten: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  zeitChip: { backgroundColor: FARBEN.hell, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  zeitText: { color: FARBEN.blau, fontSize: 14, fontWeight: '500' },
  tipp: { fontSize: 15 },
  klein: { fontSize: 12, color: FARBEN.grau, marginTop: 4 },
});
