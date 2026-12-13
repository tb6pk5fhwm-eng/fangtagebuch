import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useFaenge } from '../../lib/speicher';
import { BISS_STUFEN, PHASEN_NAMEN, bissIndex, mondphase, mondphaseAmTag } from '../../lib/mond';
import { FARBEN, masseText, zahl } from '../../lib/typen';
import { Box, Hinweis, Zeile } from '../../components/Ui';

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const WOCHENTAGE = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

const tagSchluessel = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

export default function Mondkalender() {
  const heute = new Date();
  const [jahr, setJahr] = useState(heute.getFullYear());
  const [monat, setMonat] = useState(heute.getMonth());
  const [gewaehlt, setGewaehlt] = useState(heute.getDate());
  const faenge = useFaenge();

  // Fänge pro Kalendertag
  const faengeProTag = useMemo(() => {
    const karte = new Map<string, typeof faenge>();
    faenge.forEach((f) => {
      const k = tagSchluessel(new Date(f.datum));
      karte.set(k, [...(karte.get(k) ?? []), f]);
    });
    return karte;
  }, [faenge]);

  // Deine Fänge nach Mondphase
  const proPhase = useMemo(() => {
    const z = new Map<string, number>(PHASEN_NAMEN.map((n) => [n, 0]));
    faenge.forEach((f) => {
      const name = mondphase(new Date(f.datum)).name;
      z.set(name, (z.get(name) ?? 0) + 1);
    });
    return z;
  }, [faenge]);
  const maxProPhase = Math.max(1, ...proPhase.values());

  function blaettern(richtung: number) {
    const d = new Date(jahr, monat + richtung, 1);
    setJahr(d.getFullYear());
    setMonat(d.getMonth());
    setGewaehlt(1);
  }

  // Kalendergitter: Montag als erster Wochentag
  const ersterWochentag = (new Date(jahr, monat, 1).getDay() + 6) % 7;
  const tageImMonat = new Date(jahr, monat + 1, 0).getDate();
  const zellen: (number | null)[] = [
    ...Array<null>(ersterWochentag).fill(null),
    ...Array.from({ length: tageImMonat }, (_, i) => i + 1),
  ];
  while (zellen.length % 7 !== 0) zellen.push(null);

  const istHeute = (tag: number) =>
    tag === heute.getDate() && monat === heute.getMonth() && jahr === heute.getFullYear();

  const phase = mondphaseAmTag(jahr, monat, gewaehlt);
  const biss = bissIndex(phase);
  const faengeAmTag = faengeProTag.get(tagSchluessel(new Date(jahr, monat, gewaehlt))) ?? [];

  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
      <Box>
        <View style={s.kopf}>
          <Pressable onPress={() => blaettern(-1)} hitSlop={12}><Text style={s.pfeil}>‹</Text></Pressable>
          <Text style={s.monat}>{MONATE[monat]} {jahr}</Text>
          <Pressable onPress={() => blaettern(1)} hitSlop={12}><Text style={s.pfeil}>›</Text></Pressable>
        </View>

        <View style={s.gitter}>
          {WOCHENTAGE.map((w) => <Text key={w} style={s.wochentag}>{w}</Text>)}
          {zellen.map((tag, i) => {
            if (tag == null) return <View key={`leer-${i}`} style={s.zelle} />;
            const p = mondphaseAmTag(jahr, monat, tag);
            const b = bissIndex(p);
            const hatFang = faengeProTag.has(tagSchluessel(new Date(jahr, monat, tag)));
            return (
              <Pressable
                key={tag}
                onPress={() => setGewaehlt(tag)}
                style={[s.zelle, tag === gewaehlt && s.zelleGewaehlt]}
              >
                <Text style={[s.tagZahl, istHeute(tag) && s.heute]}>{tag}</Text>
                <Text style={s.mond}>{p.symbol}</Text>
                <View style={[s.balken, { backgroundColor: b.farbe, opacity: 0.25 + b.stufe * 0.19 }]} />
                {hatFang && <Text style={s.fisch}>🐟</Text>}
              </Pressable>
            );
          })}
        </View>

        <View style={s.legende}>
          {BISS_STUFEN.map((b) => (
            <View key={b.stufe} style={s.legendeEintrag}>
              <View style={[s.punkt, { backgroundColor: b.farbe }]} />
              <Text style={s.legendeText}>{b.text}</Text>
            </View>
          ))}
          <Text style={s.legendeText}>🐟 = Fang</Text>
        </View>
      </Box>

      <Box titel={`${gewaehlt}. ${MONATE[monat]} ${jahr}`}>
        <Zeile erste titel="Mondphase" wert={`${phase.symbol} ${phase.name}`} />
        <Zeile titel="Beleuchtung" wert={`${zahl(phase.beleuchtung * 100)} %`} />
        <View style={[s.zeileBiss]}>
          <Text style={{ color: FARBEN.grau, fontSize: 16 }}>Biss-Index</Text>
          <View style={[s.bissChip, { backgroundColor: biss.farbe }]}>
            <Text style={{ color: '#fff', fontWeight: '600' }}>{'●'.repeat(biss.stufe)}{'○'.repeat(4 - biss.stufe)}  {biss.text}</Text>
          </View>
        </View>
        {faengeAmTag.map((f) => (
          <Pressable key={f.id} onPress={() => router.push(`/fang/${f.id}`)}>
            <Zeile titel={`🐟 ${f.fischart}`} wert={masseText(f)} />
          </Pressable>
        ))}
      </Box>

      <Box titel="Deine Fänge nach Mondphase">
        {faenge.length === 0 ? (
          <Hinweis>Sobald du Fänge einträgst, siehst du hier, bei welcher Mondphase du am meisten fängst.</Hinweis>
        ) : (
          PHASEN_NAMEN.map((name) => {
            const anzahl = proPhase.get(name) ?? 0;
            return (
              <View key={name} style={s.statZeile}>
                <Text style={s.statName}>{mondphase(phaseDatum(name)).symbol} {name}</Text>
                <View style={s.statSpur}>
                  <View style={[s.statBalken, { width: `${(anzahl / maxProPhase) * 100}%` }]} />
                </View>
                <Text style={s.statZahl}>{anzahl}</Text>
              </View>
            );
          })
        )}
      </Box>

      <Hinweis>
        Der Biss-Index folgt der alten Anglerregel: Rund um Neumond und Vollmond beißen die Fische besser,
        rund um Halbmond schlechter. Wissenschaftlich ist das nicht sicher belegt. Mit der Zeit zeigt dir
        die Auswertung darüber, was an deinen Gewässern wirklich stimmt.
      </Hinweis>
    </ScrollView>
  );
}

/** Ein Beispieldatum für eine Phase, nur um das passende Symbol zu bekommen */
function phaseDatum(name: string): Date {
  const i = PHASEN_NAMEN.indexOf(name);
  return new Date(Date.UTC(2000, 0, 6, 18, 14) + (i * 29.530588853 * 86_400_000) / 8);
}

const s = StyleSheet.create({
  kopf: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  pfeil: { fontSize: 30, color: FARBEN.blau, paddingHorizontal: 12 },
  monat: { fontSize: 18, fontWeight: '600' },
  gitter: { flexDirection: 'row', flexWrap: 'wrap' },
  wochentag: { width: `${100 / 7}%`, textAlign: 'center', color: FARBEN.grau, fontSize: 12, paddingVertical: 4 },
  zelle: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 4, borderRadius: 8, minHeight: 62 },
  zelleGewaehlt: { backgroundColor: FARBEN.hell },
  tagZahl: { fontSize: 13 },
  heute: { color: '#fff', backgroundColor: FARBEN.blau, borderRadius: 10, overflow: 'hidden', paddingHorizontal: 5 },
  mond: { fontSize: 20, marginTop: 1 },
  balken: { width: '70%', height: 4, borderRadius: 2, marginTop: 3 },
  fisch: { fontSize: 10, position: 'absolute', top: 2, right: 2 },
  legende: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10, marginBottom: 4 },
  legendeEintrag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  punkt: { width: 10, height: 10, borderRadius: 5 },
  legendeText: { fontSize: 12, color: FARBEN.grau },
  zeileBiss: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: FARBEN.rand,
  },
  bissChip: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  statZeile: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, gap: 8 },
  statName: { width: 160, fontSize: 14 },
  statSpur: { flex: 1, height: 10, backgroundColor: FARBEN.hintergrund, borderRadius: 5, overflow: 'hidden' },
  statBalken: { height: 10, backgroundColor: FARBEN.blau, borderRadius: 5 },
  statZahl: { width: 28, textAlign: 'right', fontSize: 14 },
});
