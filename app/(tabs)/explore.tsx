import React, { useState, useRef } from 'react';
import { StyleSheet, TouchableOpacity, ActivityIndicator, View, useColorScheme as useNativeColorScheme, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as FileSystem from 'expo-file-system/legacy';
import ParallaxScrollView from '@/components/parallax-scroll-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useTabBarSpace } from '@/hooks/use-tab-bar-space';

// ✅ Key gratuita de Google AI Studio: aistudio.google.com/apikey
const GEMINI_API_KEY = 'AIzaAQ.Ab8RN6Lsb_CRJHIQ6TxeBFQlCc2vJD0AZ9PdfZfoYZKAYZ6s-Q';

interface FoodResult {
  food: string;
  kcal: number;
  protein: string;
  carbs: string;
  fats: string;
}

export default function TabTwoScreen() {
  const bottomSpace = useTabBarSpace();
  const systemColorScheme = useNativeColorScheme();
  const colorScheme = systemColorScheme ?? 'light';
  const themeColors = Colors[colorScheme] || Colors.light;
  const isDark = colorScheme === 'dark';
  const buttonTextColor = isDark ? '#000000' : 'white';

  const [permission, requestPermission] = useCameraPermissions();
  const [showCamera, setShowCamera] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<FoodResult | null>(null);

  const cameraRef = useRef<CameraView>(null);
  const { addMeal } = useApp();

  const analizarConIA = async (uri: string): Promise<FoodResult> => {
    const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { inline_data: { mime_type: 'image/jpeg', data: base64 } },
              { text: 'Analiza esta foto de comida y estima sus valores nutricionales para una porción normal. Responde SOLO con este JSON sin texto extra ni backticks: {"food":"nombre en español","kcal":350,"protein":"25g","carbs":"40g","fats":"12g"}' },
            ],
          }],
          generationConfig: { maxOutputTokens: 300 },
        }),
      }
    );

    const json = await response.json();
    console.log('Gemini response:', JSON.stringify(json).slice(0, 300));

    if (!response.ok || !json.candidates) {
      throw new Error(json.error?.message ?? `Error ${response.status}`);
    }

    const text: string = json.candidates[0].content.parts[0].text.trim();
    const clean = text.replace(/```json|```/gi, '').trim();
    return JSON.parse(clean) as FoodResult;
  };

  const tomarFotoYAnalizar = async () => {
    if (!cameraRef.current) return;
    setShowCamera(false);
    setLoading(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.4 });
      if (photo?.uri) {
        const data = await analizarConIA(photo.uri);
        setResult(data);
        addMeal(data.food, data.kcal);
        Alert.alert('¡Comida Registrada! 🎉', `${data.food} añadido correctamente.`);
      }
    } catch (e: any) {
      console.error('Error:', e);
      Alert.alert('Error al analizar', `${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCamera = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) {
        Alert.alert('Permiso denegado', 'Necesitamos acceso a la cámara para escanear tu comida.');
        return;
      }
    }
    setResult(null);
    setShowCamera(true);
  };

  // ✅ Cámara con overlay usando posicionamiento absoluto
  if (showCamera) {
    return (
      <View style={StyleSheet.absoluteFill}>
        <CameraView style={StyleSheet.absoluteFill} ref={cameraRef} facing="back" />
        
        {/* Overlay encima de la cámara con posición absoluta */}
        <View style={[styles.cameraOverlay, { paddingBottom: bottomSpace }]}>
          <View style={styles.frameBorder} />
          
          <View style={styles.hintContainer}>
            <ThemedText style={styles.cameraHint}>Centra el plato en el encuadre</ThemedText>
          </View>

          <TouchableOpacity style={styles.captureButton} onPress={tomarFotoYAnalizar} />

          <TouchableOpacity style={styles.closeButton} onPress={() => setShowCamera(false)}>
            <Ionicons name="close-circle" size={42} color="white" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: '#F8F9FA', dark: '#1E1E1E' }}
      headerImage={
        <Ionicons size={220} name="camera" style={styles.headerImage} color={isDark ? '#575757' : '#030303'} />
      }
    >
      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">Escáner de Calorías</ThemedText>
      </ThemedView>

      <ThemedText style={styles.description}>
        Toma una foto a tu plato y la IA analizará los macronutrientes automáticamente.
      </ThemedText>

      <TouchableOpacity
        style={[styles.button, { backgroundColor: themeColors.tint }]}
        onPress={handleOpenCamera}
        disabled={loading}
      >
        <ThemedText style={[styles.buttonText, { color: buttonTextColor }]}>
          {loading ? 'Analizando...' : 'Escanear comida'}
        </ThemedText>
      </TouchableOpacity>

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={themeColors.tint} />
          <ThemedText style={styles.loadingText}>Analizando con IA...</ThemedText>
          <ThemedText style={styles.loadingSubtext}>Esto puede tardar unos segundos</ThemedText>
        </View>
      )}

      {result && !loading && (
        <ThemedView style={styles.card} lightColor="#f7f7f7" darkColor="#1E1E1E">
          <View style={styles.cardHeader}>
            <Ionicons name="checkmark-circle" size={22} color="#4CD964" />
            <ThemedText style={styles.cardTitle}>Resultado del Análisis</ThemedText>
          </View>
          <ThemedText style={styles.foodName}>{result.food}</ThemedText>
          <View style={[styles.divider, { backgroundColor: isDark ? '#333' : '#E5E5EA' }]} />
          <View style={styles.macroRow}>
            <MacroBox value={`${result.kcal}`} label="Calorías" color="#FF6B6B" />
            <MacroBox value={result.protein} label="Proteínas" color="#4ECDC4" />
            <MacroBox value={result.carbs} label="Carbos" color="#FFE66D" />
            <MacroBox value={result.fats} label="Grasas" color="#A8E6CF" />
          </View>
          <TouchableOpacity
            style={[styles.rescanButton, { borderColor: themeColors.tint }]}
            onPress={handleOpenCamera}
          >
            <ThemedText style={[styles.rescanText, { color: themeColors.tint }]}>
              Escanear otro plato
            </ThemedText>
          </TouchableOpacity>
        </ThemedView>
      )}
      <View style={{ height: Math.max(bottomSpace - 32, 0) }} />
    </ParallaxScrollView>
  );
}

function MacroBox({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={styles.macroBox}>
      <View style={[styles.macroIndicator, { backgroundColor: color }]} />
      <ThemedText style={styles.macroValue}>{value}</ThemedText>
      <ThemedText style={styles.macroLabel}>{label}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  // ✅ Cámara: todo con posición absoluta
  cameraOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 60,
  },
  frameBorder: {
    position: 'absolute',
    top: '22%',
    alignSelf: 'center',
    width: 260,
    height: 260,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
    borderRadius: 20,
  },
  hintContainer: {
    position: 'absolute',
    top: '22%',
    marginTop: 270,
    alignSelf: 'center',
  },
  cameraHint: {
    color: 'white',
    fontSize: 14,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    overflow: 'hidden',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'white',
    borderWidth: 5,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  closeButton: {
    position: 'absolute',
    top: 55,
    right: 25,
  },

  // Pantalla principal
  headerImage: { bottom: -60, left: -20, position: 'absolute', opacity: 0.4 },
  titleContainer: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  description: { fontSize: 15, lineHeight: 22, marginVertical: 12, opacity: 0.7 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 15, borderRadius: 14, gap: 8, marginTop: 10 },
  buttonText: { fontSize: 16, fontWeight: '600' },
  loadingContainer: { alignItems: 'center', marginTop: 30, gap: 8 },
  loadingText: { fontSize: 16, fontWeight: '600', marginTop: 4 },
  loadingSubtext: { fontSize: 13, opacity: 0.5 },
  card: { marginTop: 25, padding: 20, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(0,0,0,0.08)', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  cardTitle: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8, fontWeight: '700', opacity: 0.4 },
  foodName: { fontSize: 20, fontWeight: '700', marginBottom: 16, textTransform: 'capitalize' },
  divider: { height: 1, marginBottom: 16 },
  macroRow: { flexDirection: 'row', justifyContent: 'space-between' },
  macroBox: { alignItems: 'center', flex: 1, gap: 4 },
  macroIndicator: { width: 28, height: 4, borderRadius: 2, marginBottom: 4 },
  macroValue: { fontSize: 16, fontWeight: '700' },
  macroLabel: { fontSize: 11, opacity: 0.5 },
  rescanButton: { marginTop: 20, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5, alignItems: 'center' },
  rescanText: { fontSize: 14, fontWeight: '600' },
});