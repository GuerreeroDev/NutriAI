// app/(tabs)/profile.tsx
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

import { EditValueModal } from '@/components/edit-value-modal';
import { SettingsGroup, SettingsRow, useCardColors } from '@/components/settings-list';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useApp } from '@/context/AppContext';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';

/** Campo que se está editando en el cuadro de edición. */
type EditField = {
  title: string;
  message: string;
  initialValue: string;
  keyboardType: 'default' | 'number-pad';
  suffix?: string;
  validate: (value: string) => string | null;
  onSave: (value: string) => void;
};

/** Validación para campos numéricos enteros dentro de un rango. */
const integerInRange =
  (min: number, max: number) =>
  (value: string): string | null => {
    const n = Number(value);
    if (!/^\d+$/.test(value) || n < min || n > max) {
      return `Introduce un número entre ${min.toLocaleString('es-ES')} y ${max.toLocaleString('es-ES')}.`;
    }
    return null;
  };

export default function ProfileScreen() {
  const bottomSpace = useTabBarSpace();
  const c = useCardColors();
  const { userConfig, updateUserConfig, meals, steps, totalCaloriesConsumed } = useApp();

  // `editing` se conserva al cerrar para que el cuadro no se vacíe mientras se desvanece.
  const [editing, setEditing] = useState<EditField | null>(null);
  const [editorVisible, setEditorVisible] = useState(false);
  const [editorKey, setEditorKey] = useState(0);

  const openEditor = (field: EditField) => {
    setEditing(field);
    setEditorKey((k) => k + 1); // cuadro nuevo = texto nuevo, sin restos del campo anterior
    setEditorVisible(true);
  };

  // ---- Acciones --------------------------------------------------------------------------

  const cambiarFoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        updateUserConfig({ photoUri: result.assets[0].uri });
      }
    } catch {
      Alert.alert('Error', 'No se pudo abrir la galería.');
    }
  };

  const editarNombre = () =>
    openEditor({
      title: 'Editar nombre',
      message: 'Introduce tu nombre completo.',
      initialValue: userConfig.name,
      keyboardType: 'default',
      validate: (v) => (v.length === 0 ? 'El nombre no puede estar vacío.' : null),
      onSave: (v) => updateUserConfig({ name: v }),
    });

  const editarNumero = (
    title: string,
    message: string,
    current: number,
    range: [number, number],
    suffix: string,
    apply: (n: number) => void
  ): (() => void) => {
    return () =>
      openEditor({
        title,
        message,
        initialValue: String(current),
        keyboardType: 'number-pad',
        suffix,
        validate: integerInRange(range[0], range[1]),
        onSave: (v) => apply(Number(v)),
      });
  };

  const closeEditor = () => setEditorVisible(false);

  // ---- Datos derivados -------------------------------------------------------------------

  const iniciales = (userConfig.name || 'Usuario')
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const stats = [
    { label: 'Platos hoy', value: String(meals?.length ?? 0) },
    { label: 'Pasos hoy', value: steps.toLocaleString('es-ES') },
    { label: 'kcal hoy', value: totalCaloriesConsumed.toLocaleString('es-ES') },
  ];

  // ---- Interfaz --------------------------------------------------------------------------

  return (
    <ThemedView style={[styles.container, { backgroundColor: c.isDark ? '#121212' : '#F8F9FA' }]}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomSpace }]}
        showsVerticalScrollIndicator={false}>
        {/* 1. Cabecera: foto, nombre y antigüedad */}
        <View style={styles.header}>
          <TouchableOpacity onPress={cambiarFoto} activeOpacity={0.8} style={styles.avatarWrapper} accessibilityLabel="Cambiar foto de perfil">
            <View style={[styles.avatarCircle, { backgroundColor: c.isDark ? '#2D2D2D' : '#EFEFEF' }]}>
              {userConfig.photoUri ? (
                <Image source={{ uri: userConfig.photoUri }} style={styles.avatarImage} contentFit="cover" />
              ) : (
                <ThemedText style={[styles.avatarText, { color: c.text }]}>{iniciales}</ThemedText>
              )}
            </View>
            <View style={[styles.cameraBadge, { backgroundColor: c.tint, borderColor: c.isDark ? '#121212' : '#F8F9FA' }]}>
              <Ionicons name="camera" size={14} color={c.isDark ? '#131313' : '#FFFFFF'} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={editarNombre} activeOpacity={0.8} style={styles.nameButton} accessibilityLabel="Editar nombre">
            <ThemedText type="title" style={[styles.userName, { color: c.text }]}>
              {userConfig.name}
            </ThemedText>
            <Ionicons name="pencil-outline" size={14} color={c.tint} />
          </TouchableOpacity>
          <ThemedText style={[styles.userJoined, { color: c.muted }]}>Miembro desde junio 2026</ThemedText>
        </View>

        {/* 2. Resumen de hoy */}
        <View style={[styles.statsCard, { backgroundColor: c.card }]}>
          {stats.map((stat, i) => (
            <View
              key={stat.label}
              style={[styles.statBox, i < stats.length - 1 && { borderRightWidth: 1, borderRightColor: c.divider }]}>
              <ThemedText style={[styles.statValue, { color: c.text }]}>{stat.value}</ThemedText>
              <ThemedText style={[styles.statLabel, { color: c.muted }]}>{stat.label}</ThemedText>
            </View>
          ))}
        </View>

        {/* 3. Objetivos diarios */}
        <SettingsGroup title="Objetivos">
          <SettingsRow
            icon="footsteps-outline"
            label="Meta de pasos"
            value={`${(userConfig.goalSteps || 10000).toLocaleString('es-ES')} pasos`}
            onPress={editarNumero(
              'Meta de pasos diarios',
              'Introduce tu nuevo objetivo de pasos.',
              userConfig.goalSteps || 10000,
              [1000, 100000],
              'pasos',
              (n) => updateUserConfig({ goalSteps: n })
            )}
          />
          <SettingsRow
            icon="flame-outline"
            label="Meta de calorías"
            value={`${(userConfig.goalCalories || 2000).toLocaleString('es-ES')} kcal`}
            onPress={editarNumero(
              'Meta de calorías',
              'Introduce tu nuevo límite calórico diario.',
              userConfig.goalCalories || 2000,
              [500, 10000],
              'kcal',
              (n) => updateUserConfig({ goalCalories: n })
            )}
          />
        </SettingsGroup>

        {/* 4. Datos personales (se usan para calcular distancia y calorías) */}
        <SettingsGroup title="Datos personales">
          <SettingsRow
            icon="scale-outline"
            label="Peso"
            value={`${userConfig.weight} kg`}
            onPress={editarNumero('Actualizar peso', 'Introduce tu peso actual en kg.', userConfig.weight, [20, 300], 'kg', (n) =>
              updateUserConfig({ weight: n })
            )}
          />
          <SettingsRow
            icon="resize-outline"
            label="Altura"
            value={`${userConfig.height} cm`}
            onPress={editarNumero('Actualizar altura', 'Introduce tu altura en cm.', userConfig.height, [80, 250], 'cm', (n) =>
              updateUserConfig({ height: n })
            )}
          />
          <SettingsRow
            icon="calendar-outline"
            label="Edad"
            value={`${userConfig.age} años`}
            onPress={editarNumero('Actualizar edad', 'Introduce tu edad en años.', userConfig.age, [5, 120], 'años', (n) =>
              updateUserConfig({ age: n })
            )}
          />
        </SettingsGroup>
      </ScrollView>

      {/* Cuadro de edición compartido por todos los campos */}
      <EditValueModal
        key={editorKey}
        visible={editorVisible}
        title={editing?.title ?? ''}
        message={editing?.message}
        initialValue={editing?.initialValue ?? ''}
        keyboardType={editing?.keyboardType}
        suffix={editing?.suffix}
        validate={editing?.validate}
        onCancel={closeEditor}
        onSave={(value) => {
          editing?.onSave(value);
          closeEditor();
        }}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingTop: 75 },

  header: { alignItems: 'center', marginBottom: 28 },
  avatarWrapper: { marginBottom: 14 },
  avatarCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.2)',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarText: { fontSize: 25, fontWeight: '700' },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nameButton: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  userName: { fontSize: 24, fontWeight: '700', letterSpacing: -0.5 },
  userJoined: { fontSize: 13, marginTop: 4 },

  statsCard: {
    flexDirection: 'row',
    borderRadius: 24,
    paddingVertical: 18,
    marginBottom: 28,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 1,
  },
  statBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: 20, fontWeight: '700' },
  statLabel: { fontSize: 12, marginTop: 2 },
});