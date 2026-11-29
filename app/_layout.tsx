import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { DarkTheme, DefaultTheme, ThemeProvider, type Theme } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { InterFamily } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: '(tabs)',
};

// Mantiene el splash visible hasta que Inter esté cargada (evita el parpadeo de fuente).
SplashScreen.preventAutoHideAsync();

// Fuentes de react-navigation (títulos de cabecera, etc.) en Inter.
const interNavFonts: Theme['fonts'] = {
  regular: { fontFamily: InterFamily.regular, fontWeight: 'normal' },
  medium: { fontFamily: InterFamily.medium, fontWeight: 'normal' },
  bold: { fontFamily: InterFamily.semibold, fontWeight: 'normal' },
  heavy: { fontFamily: InterFamily.bold, fontWeight: 'normal' },
};

const LightTheme: Theme = { ...DefaultTheme, fonts: interNavFonts };
const DarkInterTheme: Theme = { ...DarkTheme, fonts: interNavFonts };

export default function RootLayout() {
  const colorScheme = useColorScheme();

  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkInterTheme : LightTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
