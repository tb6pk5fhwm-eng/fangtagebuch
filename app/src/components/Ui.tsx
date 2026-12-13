import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { FARBEN } from '../lib/typen';

export function Box({ titel, children, style }: { titel?: string; children: ReactNode; style?: ViewStyle }) {
  return (
    <View style={[s.box, style]}>
      {titel ? <Text style={s.boxTitel}>{titel.toUpperCase()}</Text> : null}
      {children}
    </View>
  );
}

export function Zeile({ titel, wert, erste }: { titel: string; wert?: string | number | null; erste?: boolean }) {
  const text = wert == null || wert === '' ? '–' : String(wert);
  return (
    <View style={[s.zeile, erste ? null : s.zeileRand]}>
      <Text style={s.zeileTitel}>{titel}</Text>
      <Text style={s.zeileWert}>{text}</Text>
    </View>
  );
}

export function Knopf({ titel, onPress, art = 'haupt', deaktiviert }: {
  titel: string; onPress: () => void; art?: 'haupt' | 'zweit' | 'gefahr'; deaktiviert?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={deaktiviert}
      style={({ pressed }) => [s.knopf, s[art], (pressed || deaktiviert) && { opacity: 0.6 }]}
    >
      <Text style={[s.knopfText, art !== 'haupt' && s[`${art}Text` as 'zweitText']]}>{titel}</Text>
    </Pressable>
  );
}

export function Hinweis({ children }: { children: ReactNode }) {
  return <Text style={s.hinweis}>{children}</Text>;
}

const s = StyleSheet.create({
  box: { backgroundColor: FARBEN.flaeche, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 12 },
  boxTitel: { fontSize: 13, color: FARBEN.grau, marginBottom: 4, marginTop: 4 },
  zeile: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 9, gap: 12 },
  zeileRand: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: FARBEN.rand },
  zeileTitel: { color: FARBEN.grau, fontSize: 16 },
  zeileWert: { fontSize: 16, flexShrink: 1, textAlign: 'right' },
  knopf: { borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginVertical: 6 },
  haupt: { backgroundColor: FARBEN.blau },
  zweit: { backgroundColor: FARBEN.hell },
  gefahr: { backgroundColor: 'transparent' },
  knopfText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  zweitText: { color: FARBEN.blau },
  gefahrText: { color: FARBEN.rot },
  hinweis: { fontSize: 13, color: FARBEN.grau, marginVertical: 6 },
});
