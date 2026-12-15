import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { useEinstellung, useFaenge } from '../../lib/speicher';
import { BUNDESLAENDER, inSchonzeit, regelFuer, type Land } from '../../lib/schonzeiten';
import { tagesprognose, uhrzeit, type ArtPrognose } from '../../lib/prognose';
import { ladeVorhersage, tageswetter, type Stunde, type Tageswetter } from '../../lib/vorhersage';
import { beaufort, windrichtung } from '../../lib/wetter';
import { FARBEN, zahl } from '../../lib/typen';
import { Box, Hinweis, Zeile } from '../../components/Ui';

const WOCHENTAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];

export default function Heute() {
  const faenge = useFaenge();
  const [versatz, setVersatz] = useState(0); // Tage ab heute
  const [ort, setOrt] = useState<{ lat: number; lon: number; quelle: string } | null>(null);
  const [offen, setOffen] = useState<string | null>(null);
  const [vorhersage, setVorhersage] = useState<Stunde[] | 'laedt' | 'fehler'>('laedt');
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

  useEffect(() => {
    if (!ort) return;
    setVorhersage('laedt');
    ladeVorhersage(ort.lat, ort.lon).then(setVorhersage, () => setVorhersage('fehler'));
  }, [ort]);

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

      <WetterBox vorhersage={vorhersage} datum={datum} />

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

function WetterBox({ vorhersage, datum }: { vorhersage: Stunde[] | 'laedt' | 'fehler'; datum: Date }) {
  if (vorhersage === 'laedt') return <Box titel="Wetter"><Hinweis>Vorhersage wird geladen …</Hinweis></Box>;
  if (vorhersage === 'fehler') return <Box titel="Wetter"><Hinweis>Keine Vorhersage (kein Internet?).</Hinweis></Box>;
  const w: Tageswetter | null = tageswetter(vorhersage, datum);
  if (!w) return <Box titel="Wetter"><Hinweis>Für diesen Tag gibt es noch keine Vorhersage.</Hinweis></Box>;
  const aenderung = w.druckAenderung;
  const pfeil = aenderung == null ? '' : aenderung > 1 ? '↑' : aenderung < -1 ? '↓' : '→';
  const farbe = w.bewertung > 0 ? '#1a7f37' : w.bewertung < 0 ? FARBEN.rot : FARBEN.grau;
  // alle 3 Stunden von 3 bis 21 Uhr
  const auswahl = w.stunden.filter((st) => st.zeit.getHours() % 3 === 0 && st.zeit.getHours() >= 3);
  return (
    <Box titel="Wetter">
      <Zeile erste titel="🌡️ Temperatur" wert={`${zahl(w.tempMin) ?? '–'} bis ${zahl(w.tempMax) ?? '–'} °C`} />
      <Zeile
        titel="🧭 Luftdruck"
        wert={w.druckMorgens != null ? `${pfeil} ${zahl(w.druckMorgens)} → ${zahl(w.druckAbends)} hPa` : null}
      />
      <Zeile
        titel="💨 Wind"
        wert={w.windMittel != null ? `${windrichtung(w.windrichtungGrad)} ${zahl(w.windMittel)} km/h (Bft ${beaufort(w.windMittel)}), Böen ${zahl(w.boeenMax)}` : null}
      />
      <Zeile titel="🌧️ Regenrisiko" wert={w.regenMax != null ? `bis ${zahl(w.regenMax)} %` : null} />
      <Text style={[s.wetterHinweis, { color: farbe }]}>{w.hinweis}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 6 }}>
        {auswahl.map((st) => (
          <View key={st.zeit.getTime()} style={s.stunde}>
            <Text style={s.stundeZeit}>{String(st.zeit.getHours()).padStart(2, '0')} Uhr</Text>
            <Text style={s.stundeWert}>{zahl(st.temperaturC) ?? '–'}°</Text>
            <Text style={s.stundeKlein}>{windrichtung(st.windrichtungGrad)} {zahl(st.windKmh) ?? '–'}</Text>
            <Text style={s.stundeKlein}>{zahl(st.luftdruckHpa) ?? '–'} hPa</Text>
            <Text style={s.stundeKlein}>💧 {zahl(st.regenProzent) ?? '–'} %</Text>
          </View>
        ))}
      </ScrollView>
      <Hinweis>Wind in km/h. Faustregeln, keine Garantie.</Hinweis>
    </Box>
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
  wetterHinweis: { fontSize: 14, fontWeight: '600', marginTop: 6 },
  stunde: { backgroundColor: FARBEN.hell, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center', minWidth: 74 },
  stundeZeit: { fontSize: 12, color: FARBEN.grau },
  stundeWert: { fontSize: 17, fontWeight: '600', color: FARBEN.blau },
  stundeKlein: { fontSize: 11, color: FARBEN.grau },
});
