// app/(tabs)/index.tsx
import { RollingNumber } from '@/components/rolling-number';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { Colors, InterFamily } from '@/constants/theme';
import { dateKey, useApp } from '@/context/AppContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';

const CHART_HEIGHT = 98;
const GREEN = '#22C55E';

/** Curva suave (Bézier) que pasa por los puntos dados. */
function smoothPath(pts: { x: number; y: number }[]) {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export default function IndexScreen() {
  const bottomSpace = useTabBarSpace();
  const colorScheme = useColorScheme() ?? 'light';
  const themeColors = Colors[colorScheme] || Colors.light;
  const isDark = colorScheme === 'dark';

  const router = useRouter();

  // Leemos el estado global en tiempo real
  const { steps, totalCaloriesConsumed, userConfig, history, todayKey } = useApp();

  const iniciales = (userConfig.name || 'Usuario')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const goalSteps = userConfig.goalSteps || 10000;
  
  // Porcentaje matemático exacto para la lógica (ej: 0.34)
  const currentPct = Math.min(steps / goalSteps, 1);
  // Porcentaje de texto legible (ej: 34%)
  const displayPercent = Math.round(currentPct * 100);

  // Sin pasos: la silueta se dibuja en blanco con muy poca opacidad
  const isEmpty = steps === 0;
  const chartColor = isEmpty ? (isDark ? '#FFFFFF' : '#000000') : GREEN;

  // Ancho real de la tarjeta para dibujar la gráfica
  const [chartWidth, setChartWidth] = useState(0);

  // Curva acumulada del día: sube con ondulaciones hasta los pasos actuales
  const { linePath, areaPath } = useMemo(() => {
    if (chartWidth === 0) return { linePath: '', areaPath: '' };
    const N = 28;
    const top = 16;
    const bottom = CHART_HEIGHT - 8;
    const pts = Array.from({ length: N }, (_, i) => {
      const t = i / (N - 1);
      const wave = Math.sin(t * Math.PI * 7) * 0.035 * (0.4 + t);
      const v = Math.min(Math.max(t * 0.92 + 0.08 * t * t + wave, 0), 1);
      const norm = v;
      return {
        x: t * chartWidth,
        y: bottom - norm * (bottom - top),
      };
    });
    const line = smoothPath(pts);
    const area = `${line} L ${chartWidth} ${CHART_HEIGHT} L 0 ${CHART_HEIGHT} Z`;
    return { linePath: line, areaPath: area };
  }, [chartWidth, steps]);


  // Cálculos de salud en tiempo real según tus pasos reales
  const distance = parseFloat(((steps * 0.72) / 1000).toFixed(2));
  const activeTime = Math.ceil(steps / 100);

  // Resumen semanal real: de lunes a domingo, con el día de hoy marcado según el calendario.
  const weekDays = useMemo(() => {
    const labels = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const now = new Date();
    const todayIndex = (now.getDay() + 6) % 7; // 0 = lunes ... 6 = domingo
    return labels.map((day, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - todayIndex + i);
      const key = dateKey(d);
      const isToday = i === todayIndex;
      const isFuture = i > todayIndex;
      const value = isToday ? steps : isFuture ? null : history[key] ?? null;
      return { day, key, value, isToday, isFuture };
    });
    // `todayKey` cambia al pasar la medianoche y recalcula la semana.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps, history, todayKey]);

  const maxWeeklyValue = Math.max(...weekDays.map((d) => d.value ?? 0), goalSteps);

  const formatBarValue = (v: number | null, isFuture: boolean) => {
    if (isFuture) return '';
    if (v === null) return '–';
    return v > 999 ? `${(v / 1000).toFixed(1).replace('.', ',')}k` : String(v);
  };

  const dynamicStyles = {
    container: { backgroundColor: isDark ? '#121212' : '#F8F9FA' },
    cardBackground: { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' },
    textPrimary: { color: themeColors.text },
    textMuted: { color: isDark ? '#A0A0A0' : '#666666' },
    textLightMuted: { color: isDark ? '#707070' : '#999999' },
    iconBg: { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#F2F2F7' },
    borderBottom: { borderBottomColor: isDark ? '#2D2D2D' : '#EFEFEF' }
  };

  return (
    <ThemedView style={[styles.container, dynamicStyles.container]}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomSpace }]} showsVerticalScrollIndicator={false}>
        
        {/* Foto de perfil (toca para ir a Perfil) */}
        <View style={styles.avatarRow}>
          <TouchableOpacity activeOpacity={0.8} onPress={() => router.navigate('/profile')}>
            <View style={[styles.avatar, dynamicStyles.iconBg]}>
              {userConfig.photoUri ? (
                <Image source={{ uri: userConfig.photoUri }} style={styles.avatarImage} contentFit="cover" />
              ) : (
                <ThemedText style={[styles.avatarText, dynamicStyles.textPrimary]}>{iniciales}</ThemedText>
              )}
            </View>
          </TouchableOpacity>
        </View>

        {/* Tarjeta Principal - Pasos de hoy (estilo gráfico de área) */}
        <View style={[styles.stepsCard, dynamicStyles.cardBackground]}>
          <View style={styles.stepsHeader}>
            <ThemedText style={[styles.stepsLabel, dynamicStyles.textMuted]}>Pasos de hoy</ThemedText>
            <View style={styles.stepsBigWrap}>
              <RollingNumber value={steps} height={48} style={{ ...styles.stepsBigText, color: themeColors.text }} />
            </View>
            <View style={styles.stepsMetaRow}>
              <ThemedText style={styles.stepsGoal}>
                / {goalSteps.toLocaleString('es-ES')} pasos
              </ThemedText>
              <View style={styles.stepsPill}>
                <Ionicons name="caret-up" size={11} color={GREEN} />
                <ThemedText style={styles.stepsPillText}>{displayPercent}%</ThemedText>
              </View>
            </View>
          </View>

          <View
            style={styles.stepsChart}
            onLayout={(e) => setChartWidth(e.nativeEvent.layout.width)}>
            {chartWidth > 0 && (
              <Svg width={chartWidth} height={CHART_HEIGHT}>
                <Defs>
                  <LinearGradient id="stepsFill" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={chartColor} stopOpacity={isEmpty ? 0.1 : 0.55} />
                    <Stop offset="1" stopColor={chartColor} stopOpacity={isEmpty ? 0.01 : 0.05} />
                  </LinearGradient>
                </Defs>
                <Path d={areaPath} fill="url(#stepsFill)" />
                <Path d={linePath} stroke={chartColor} strokeOpacity={isEmpty ? 0.15 : 1} strokeWidth={3} fill="none" strokeLinecap="round" />
              </Svg>
            )}
          </View>
        </View>

        {/* Gráfica de Barras Semanal */}
        <View style={[styles.chartCard, dynamicStyles.cardBackground]}>
          <ThemedText type="defaultSemiBold" style={[styles.chartTitle, dynamicStyles.textPrimary]}>
            Resumen Semanal
          </ThemedText>
          
          <View style={styles.chartContainer}>
            <View style={styles.chartBarsContainer}>
              {weekDays.map((item) => {
                const barHeight = Math.max(((item.value ?? 0) / maxWeeklyValue) * 80, 8);
                return (
                  <View key={item.key} style={styles.chartColumn}>
                    <ThemedText style={[styles.barValueText, item.isToday ? { color: themeColors.tint, fontWeight: '700' } : dynamicStyles.textLightMuted]}>
                      {formatBarValue(item.value, item.isFuture)}
                    </ThemedText>
                    <View
                      style={[
                        styles.mainChartBar,
                        {
                          height: barHeight,
                          backgroundColor: item.isToday ? themeColors.tint : (isDark ? '#333' : '#EAEAEA'),
                          opacity: item.isFuture ? 0.45 : 1,
                        }
                      ]}
                    />
                    <ThemedText style={[styles.chartDayText, item.isToday ? { color: themeColors.tint, fontWeight: '700' } : dynamicStyles.textMuted]}>
                      {item.day}
                    </ThemedText>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* Detalles Métricos Inferiores */}
        <View style={[styles.activityCard, dynamicStyles.cardBackground]}>
          <View style={[styles.activityRow, dynamicStyles.borderBottom]}>
            <View style={styles.activityLeft}>
              <View style={[styles.miniIconBg, dynamicStyles.iconBg]}>
                <Ionicons name="navigate-outline" size={18} color={themeColors.tint} />
              </View>
              <ThemedText style={dynamicStyles.textPrimary}>Distancia recorrida</ThemedText>
            </View>
            <ThemedText type="defaultSemiBold" style={dynamicStyles.textPrimary}>{distance} km</ThemedText>
          </View>

          <View style={[styles.activityRow, dynamicStyles.borderBottom]}>
            <View style={styles.activityLeft}>
              <View style={[styles.miniIconBg, dynamicStyles.iconBg]}>
                <Ionicons name="time-outline" size={18} color={themeColors.tint} />
              </View>
              <ThemedText style={dynamicStyles.textPrimary}>Tiempo activo</ThemedText>
            </View>
            <ThemedText type="defaultSemiBold" style={dynamicStyles.textPrimary}>{activeTime} min</ThemedText>
          </View>

          <View style={[styles.activityRow, { borderBottomWidth: 0 }]}>
            <View style={styles.activityLeft}>
              <View style={[styles.miniIconBg, dynamicStyles.iconBg]}>
                <Ionicons name="flame-outline" size={18} color={themeColors.tint} />
              </View>
              <ThemedText style={dynamicStyles.textPrimary}>Calorías consumidas</ThemedText>
            </View>
            <ThemedText type="defaultSemiBold" style={{ color: themeColors.tint }}>
              {totalCaloriesConsumed} kcal
            </ThemedText>
          </View>
        </View> 
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingBottom: 40, paddingTop: 64 },
  avatarRow: { flexDirection: 'row', justifyContent: 'flex-start', paddingHorizontal: 24, marginBottom: 16 },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(0,0,0,0.12)', overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  avatarImage: { width: '100%', height: '100%' },
  avatarText: { fontSize: 16, fontWeight: '700' },
  
  stepsCard: { marginHorizontal: 20, borderRadius: 24, overflow: 'hidden', marginBottom: 16, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.03, shadowRadius: 8, elevation: 1 },
  stepsHeader: { paddingHorizontal: 24, paddingTop: 18 },
  stepsLabel: { fontSize: 13, fontWeight: '500' },
  stepsBigWrap: { marginTop: 2 },
  stepsBigText: { fontFamily: InterFamily.bold, fontSize: 40, letterSpacing: -1.5 },
  stepsMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  stepsGoal: { fontSize: 14, fontWeight: '600', color: GREEN },
  stepsPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(34,197,94,0.08)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  stepsPillText: { fontSize: 13, fontWeight: '700', color: GREEN },
  stepsChart: { height: CHART_HEIGHT, marginTop: 0 },


  chartCard: { marginHorizontal: 20, borderRadius: 24, padding: 24, borderWidth: 1,     shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
    borderColor: 'rgba(0,0,0,0.1)', marginBottom: 16 },

  chartTitle: { fontSize: 16, fontWeight: '600', marginBottom: 16 },
  chartContainer: { marginTop: 10 },
  chartBarsContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 120 },
  chartColumn: { alignItems: 'center', width: 35 },
  barValueText: { fontSize: 10, marginBottom: 6 },
  mainChartBar: { width: 14, borderRadius: 4 },
  chartDayText: { fontSize: 11, marginTop: 8 },

  activityCard: { marginHorizontal: 20, borderRadius: 24, paddingHorizontal: 20, paddingVertical: 6, borderWidth: 1,     shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1, borderColor: 'rgba(0,0,0,0.1)' },

  activityRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1 },
  activityLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  miniIconBg: { width: 34, height: 34, borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)',  borderRadius: 10, justifyContent: 'center', alignItems: 'center' }
});