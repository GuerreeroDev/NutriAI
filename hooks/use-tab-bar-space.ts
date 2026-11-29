import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Layout, tabBarBottomOffset } from '@/constants/layout';

/**
 * Espacio inferior que debe reservar el contenido para que la barra flotante no lo tape.
 */
export function useTabBarSpace() {
  const { bottom } = useSafeAreaInsets();
  return tabBarBottomOffset(bottom) + Layout.tabBar.height + Layout.tabBar.contentGap;
}
