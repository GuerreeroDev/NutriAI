// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import React from 'react';
import { type ColorValue } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AppProvider } from '@/context/AppContext'; // Importación vital
import { FloatingTabBar } from '@/components/floating-tab-bar';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'; // Iconos estándar estables

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

const tabIcon =
  (name: IoniconName) =>
  ({ color, size }: { color: ColorValue; size: number }) => (
    <Ionicons size={size} name={name} color={color as string} />
  );

type MciName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const mciTabIcon =
  (name: MciName) =>
  ({ color, size }: { color: ColorValue; size: number }) => (
    <MaterialCommunityIcons size={size} name={name} color={color as string} />
  );

export default function TabLayout() {
  return (
    <AppProvider>
      <StatusBar style="dark" />
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{ headerShown: false }}>

        {/* PESTAÑA 1: PASOS */}
        <Tabs.Screen
          name="index"
          options={{ title: 'Pasos', tabBarIcon: mciTabIcon('view-dashboard-outline') }}
        />

        {/* PESTAÑA 2: CALORÍAS */}
        <Tabs.Screen
          name="explore"
          options={{ title: 'Calorías', tabBarIcon: tabIcon('flame') }}
        />

        {/* PESTAÑA 3: PERFIL */}
        <Tabs.Screen
          name="profile"
          options={{ title: 'Perfil', tabBarIcon: tabIcon('person-circle') }}
        />
      </Tabs>
    </AppProvider>
  );
}