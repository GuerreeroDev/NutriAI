/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform, type TextStyle } from 'react-native';

const tintColorLight = '#171717';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#171717',
    background: '#fdfdfd',
    tint: tintColorLight,
    icon: '#727272',
    tabIconDefault: '#757575',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#dddfe0',
    background: '#131313',
    tint: tintColorDark,
    icon: '#a7a7a7',
    tabIconDefault: '#a4a4a5',
    tabIconSelected: tintColorDark,
  },
};

/**
 * Familias de Inter (cargadas en app/_layout.tsx con @expo-google-fonts/inter).
 * En React Native las fuentes personalizadas no cambian de peso con `fontWeight`,
 * así que cada peso es una familia distinta.
 */
export const InterFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

/** Devuelve la familia de Inter que corresponde a un `fontWeight` de estilo. */
export function interFamilyForWeight(weight?: TextStyle['fontWeight']) {
  switch (String(weight ?? '400')) {
    case '500':
      return InterFamily.medium;
    case '600':
      return InterFamily.semibold;
    case '700':
    case '800':
    case '900':
    case 'bold':
      return InterFamily.bold;
    default:
      return InterFamily.regular;
  }
}

export const Fonts = Platform.select({
  ios: {
    sans: InterFamily.regular,
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: InterFamily.regular,
    serif: 'serif',
    rounded: InterFamily.regular,
    mono: 'monospace',
  },
  web: {
    sans: "Inter_400Regular, Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
