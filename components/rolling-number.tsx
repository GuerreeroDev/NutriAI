import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const SPRING = { damping: 15, stiffness: 420, mass: 0.45 };

type RollingNumberProps = {
  value: number;
  /** Alto de una línea (debe coincidir con el `lineHeight` del texto). */
  height: number;
  style?: TextStyle;
};

type DigitColumnProps = {
  digit: number;
  height: number;
  /** Ancho natural de cada dígito 0-9 con la fuente actual. */
  widths: number[];
  spacing: number;
  style: TextStyle;
};

/**
 * Una columna de dígitos 0-9 que "rueda" hasta el dígito actual, como un cambio de marcha.
 * Su ancho se ajusta al del dígito visible, así los números quedan juntos como en un texto normal.
 */
function DigitColumn({ digit, height, widths, spacing, style }: DigitColumnProps) {
  const y = useSharedValue(-digit * height);
  const w = useSharedValue(widths[digit]);

  useEffect(() => {
    y.value = withSpring(-digit * height, SPRING);
    w.value = withSpring(widths[digit], SPRING);
  }, [digit, height, widths, y, w]);

  const columnStyle = useAnimatedStyle(() => ({ width: w.value }));
  const rollStyle = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return (
    <Animated.View style={[{ height, overflow: 'hidden', marginRight: spacing }, columnStyle]}>
      <Animated.View style={rollStyle}>
        {DIGITS.map((d) => (
          <ThemedText
            key={d}
            numberOfLines={1}
            style={[style, styles.digit, { width: widths[d], height, lineHeight: height }]}>
            {d}
          </ThemedText>
        ))}
      </Animated.View>
    </Animated.View>
  );
}

/**
 * Número con animación de rodillo. Cada dígito tiene su propia columna, así que al subir
 * un paso solo se mueve el dígito que cambia (las unidades), y a veces arrastra al siguiente.
 */
export function RollingNumber({ value, height, style }: RollingNumberProps) {
  const { letterSpacing = 0, ...textStyle } = style ?? {};
  const fontSize = textStyle.fontSize ?? 16;

  // Mide una vez el ancho real de cada dígito para que el espaciado sea el de un texto normal.
  const measured = useRef<number[]>([]);
  const [widths, setWidths] = useState<number[]>(() => DIGITS.map(() => fontSize * 0.62));
  const onMeasure = (d: number, width: number) => {
    measured.current[d] = width;
    if (DIGITS.every((n) => measured.current[n] !== undefined)) {
      setWidths([...measured.current]);
    }
  };

  const text = Math.max(0, Math.floor(value)).toLocaleString('es-ES');
  const chars = text.split('');

  return (
    <View style={styles.row} accessible accessibilityLabel={text}>
      {/* Medidor invisible */}
      <View style={styles.measurer} pointerEvents="none">
        {DIGITS.map((d) => (
          <ThemedText
            key={d}
            style={[textStyle, { lineHeight: height }]}
            onLayout={(e) => onMeasure(d, e.nativeEvent.layout.width)}>
            {d}
          </ThemedText>
        ))}
      </View>

      {chars.map((ch, i) => {
        // La clave cuenta desde la derecha: las columnas existentes se conservan al ganar un dígito.
        const fromRight = chars.length - 1 - i;
        const isDigit = ch >= '0' && ch <= '9';
        return isDigit ? (
          <DigitColumn
            key={`d${fromRight}`}
            digit={Number(ch)}
            height={height}
            widths={widths}
            spacing={letterSpacing}
            style={textStyle}
          />
        ) : (
          <ThemedText key={`s${fromRight}`} style={[textStyle, { letterSpacing, lineHeight: height }]}>
            {ch}
          </ThemedText>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', alignSelf: 'flex-start' },
  digit: { textAlign: 'left', alignSelf: 'flex-start' },
  measurer: { position: 'absolute', flexDirection: 'row', opacity: 0, left: 0, top: 0 },
});