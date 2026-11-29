import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

/** Paleta compartida con el resto de tarjetas de la app. */
export function useCardColors() {
  const scheme = useColorScheme() ?? 'light';
  const isDark = scheme === 'dark';
  return {
    isDark,
    tint: Colors[scheme].tint,
    text: Colors[scheme].text,
    card: isDark ? '#1E1E1E' : '#FFFFFF',
    muted: isDark ? '#A0A0A0' : '#666666',
    divider: isDark ? '#2D2D2D' : '#EFEFEF',
    iconBg: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F2F2F7',
    chevron: isDark ? '#555555' : '#CCCCCC',
  };
}

type SettingsGroupProps = {
  title: string;
  children: React.ReactNode;
};

/** Sección con título y una única tarjeta cuyas filas se separan con una línea fina. */
export function SettingsGroup({ title, children }: SettingsGroupProps) {
  const c = useCardColors();
  const rows = React.Children.toArray(children);

  return (
    <View style={styles.group}>
      <ThemedText style={[styles.groupTitle, { color: c.muted }]}>{title}</ThemedText>
      <View style={[styles.card, { backgroundColor: c.card }]}>
        {rows.map((row, i) => (
          <View key={i} style={i < rows.length - 1 ? [styles.rowDivider, { borderBottomColor: c.divider }] : undefined}>
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

type SettingsRowProps = {
  icon: IoniconName;
  label: string;
  value: string;
  /** Si no hay `onPress`, la fila es solo informativa (sin chevron). */
  onPress?: () => void;
};

export function SettingsRow({ icon, label, value, onPress }: SettingsRowProps) {
  const c = useCardColors();

  const content = (
    <View style={styles.row}>
      <View style={[styles.iconBox, { backgroundColor: c.iconBg }]}>
        <Ionicons name={icon} size={18} color={c.tint} />
      </View>
      <ThemedText style={[styles.label, { color: c.text }]}>{label}</ThemedText>
      <ThemedText type="defaultSemiBold" style={[styles.value, { color: c.muted }]}>
        {value}
      </ThemedText>
      {onPress ? <Ionicons name="chevron-forward" size={16} color={c.chevron} /> : null}
    </View>
  );

  if (!onPress) return content;
  return (
    <TouchableOpacity activeOpacity={0.6} onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`}>
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 24 },
  groupTitle: { fontSize: 13, fontWeight: '600', marginLeft: 6, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.4 },
  card: {
    borderRadius: 24,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  rowDivider: { borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 12 },
  iconBox: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)', justifyContent: 'center', alignItems: 'center' },
  label: { flex: 1, fontSize: 15 },
  value: { fontSize: 15 },
});
