import * as Haptics from 'expo-haptics';
import type { Tabs } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Layout, tabBarBottomOffset } from '@/constants/layout';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

// expo-router 58 entrega a la barra `emitter` y `navigateToTab` (no `navigation`),
// así que tomamos el tipo directamente de <Tabs>.
type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const BAR_PADDING = 6;
const ITEM_HEIGHT = Layout.tabBar.height - BAR_PADDING * 2;

/**
 * Barra de pestañas flotante en forma de cápsula (estilo iOS):
 * solo iconos y una "píldora" que se desliza hasta la pestaña activa.
 */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme() ?? 'light';
  const isDark = colorScheme === 'dark';
  // Mismos colores que las tarjetas del resto de la app
  const barColors = {
    background: isDark ? '#1E1E1E' : '#FFFFFF',
    border: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
    indicator: isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(0, 0, 0, 0.08)',
    icon: Colors[colorScheme].text,
  };
  const [barWidth, setBarWidth] = useState(0);

  const itemWidth = barWidth > 0 ? (barWidth - BAR_PADDING * 2) / state.routes.length : 0;

  // Posición de la píldora: salta a su sitio la primera vez y después se desliza.
  const x = useSharedValue(0);
  const placed = useRef(false);

  useEffect(() => {
    if (itemWidth === 0) return;
    const target = state.index * itemWidth;
    if (!placed.current) {
      x.value = target;
      placed.current = true;
    } else {
      x.value = withSpring(target, { damping: 20, stiffness: 220, mass: 0.9 });
    }
  }, [state.index, itemWidth, x]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  return (
    <View style={[styles.wrapper, { bottom: tabBarBottomOffset(insets.bottom) }]}>
      <View
        style={[styles.bar, { backgroundColor: barColors.background, borderColor: barColors.border }]}
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}>
        <Animated.View
          style={[styles.indicator, { width: itemWidth, backgroundColor: barColors.indicator }, indicatorStyle]}
        />

        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({ type: 'tabLongPress', target: route.key });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? options.title}
              onPress={onPress}
              onLongPress={onLongPress}
              onPressIn={() => {
                if (process.env.EXPO_OS === 'ios') {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
              }}
              style={styles.item}>
              {options.tabBarIcon?.({ focused, color: barColors.icon, size: 26 })}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: Layout.tabBar.sideMargin,
    pointerEvents: 'box-none',
  },
  bar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 420,
    height: Layout.tabBar.height,
    padding: BAR_PADDING,
    borderRadius: Layout.tabBar.height / 2,
    backgroundColor: 'rgba(28, 28, 30, 0.96)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 12,
  },
  indicator: {
    position: 'absolute',
    top: BAR_PADDING,
    left: BAR_PADDING,
    height: ITEM_HEIGHT,
    borderRadius: ITEM_HEIGHT / 2,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  item: {
    flex: 1,
    height: ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
});