import { ActionSheetIOS, Pressable, Text } from 'react-native';
import Tabs from 'expo-router/js-tabs';
import { router } from 'expo-router';
import { FARBEN } from '../../lib/typen';

function neuerEintrag() {
  ActionSheetIOS.showActionSheetWithOptions(
    { options: ['Fang eintragen', 'Schneidertag eintragen (kein Fang)', 'Abbrechen'], cancelButtonIndex: 2 },
    (i) => {
      if (i === 0) router.push('/neu');
      if (i === 1) router.push('/schneidertag');
    },
  );
}

function Symbol({ zeichen }: { zeichen: string }) {
  return <Text style={{ fontSize: 22 }}>{zeichen}</Text>;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: FARBEN.blau },
        headerTintColor: '#fff',
        tabBarActiveTintColor: FARBEN.blau,
        sceneStyle: { backgroundColor: FARBEN.hintergrund },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Fangtagebuch',
          tabBarLabel: 'Fänge',
          tabBarIcon: () => <Symbol zeichen="📋" />,
          headerRight: () => (
            <Pressable onPress={neuerEintrag} hitSlop={12} style={{ paddingHorizontal: 16 }}>
              <Text style={{ color: '#fff', fontSize: 28, fontWeight: '300' }}>＋</Text>
            </Pressable>
          ),
        }}
      />
      <Tabs.Screen name="heute" options={{ title: 'Tagesprognose', tabBarLabel: 'Heute', tabBarIcon: () => <Symbol zeichen="🎯" /> }} />
      <Tabs.Screen name="karte" options={{ title: 'Karte', tabBarIcon: () => <Symbol zeichen="🗺️" /> }} />
      <Tabs.Screen name="mond" options={{ title: 'Mondkalender', tabBarLabel: 'Mond', tabBarIcon: () => <Symbol zeichen="🌙" /> }} />
      <Tabs.Screen name="mehr" options={{ title: 'Mehr', tabBarIcon: () => <Symbol zeichen="⚙️" /> }} />
    </Tabs>
  );
}
