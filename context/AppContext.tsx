// context/AppContext.tsx
import { File, Paths } from 'expo-file-system';
import { Accelerometer, Pedometer } from 'expo-sensors';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
/** Clave de día en hora local, p. ej. "2026-11-14". */

export function dateKey(d: Date = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

const HISTORY_FILE = new File(Paths.document, 'steps-history.json');
const HISTORY_DAYS_KEPT = 60;

interface Meal {
  id: number;
  name: string;
  calories: number;
  time: string;
  type: string;
}

interface UserConfig {
  name: string;
  goalSteps: number;
  goalCalories: number;
  weight: number;
  height: number;
  age: number;
  photoUri?: string | null;
}

interface AppContextType {
  steps: number;
  setSteps: React.Dispatch<React.SetStateAction<number>>;
  distanceKm: number;
  caloriesBurned: number;
  activeMinutes: number;
  meals: Meal[];
  addMeal: (name: string, calories: number) => void;
  userConfig: UserConfig;
  updateUserConfig: (config: Partial<UserConfig>) => void;
  totalCaloriesConsumed: number;
  /** Pasos por día (clave "YYYY-MM-DD"); el día de hoy va actualizado en vivo. */
  history: Record<string, number>;
  /** Día actual (cambia solo al pasar la medianoche). */
  todayKey: string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [userConfig, setUserConfig] = useState<UserConfig>({
    name: 'Lucas Guerrero',
    goalSteps: 10000,
    goalCalories: 2000,
    weight: 75,
    height: 178,
    age: 28,
    photoUri: null,
  });
  const [steps, setSteps] = useState(0);
  const [meals, setMeals] = useState<Meal[]>([]);
  const [history, setHistory] = useState<Record<string, number>>({});
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [todayKey, setTodayKey] = useState<string>(() => dateKey());
  const currentKeyRef = useRef<string>(dateKey());

  // Pasos de hoy que ya estaban contados antes de esta sesión del podómetro.
  const baseStepsRef = useRef(0);

  // Lógica de cálculo reactiva
  const strideLengthMeters = (userConfig.height * 0.414) / 100;
  const distanceKm = Number(((steps * strideLengthMeters) / 1000).toFixed(2));
  const caloriesBurned = Math.round(steps * (userConfig.weight * 0.05 / 100));
  const activeMinutes = Math.floor(steps / 100);
  const totalCaloriesConsumed = meals.reduce((acc, meal) => acc + meal.calories, 0);

  // El podómetro del sistema entrega los pasos con retraso (el SO los agrupa). Para que el
  // contador reaccione al instante, un detector propio basado en el acelerómetro suma cada
  // paso en cuanto se da, y el podómetro corrige el total cuando llega.
  const MAX_AHEAD_OF_PEDOMETER = 12;
  const pedometerStepsRef = useRef(0);

  useEffect(() => {
    let subscription: { remove: () => void } | null = null;
    let cancelled = false;
    async function startPedometer() {
      try {
        const { status } = await Pedometer.requestPermissionsAsync();
        if (status !== 'granted' || cancelled) return;
        // `result.steps` ya cuenta desde que empieza la suscripción: no hace falta offset
        // (con offset se perdían los primeros pasos).
        subscription = Pedometer.watchStepCount((result) => {
          pedometerStepsRef.current = result.steps;
          const total = baseStepsRef.current + result.steps;
          setSteps((prev) => Math.max(prev, total));
        });
      } catch {
        // Sin podómetro seguimos con el detector del acelerómetro.
      }
    }
    startPedometer();
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, []);

  useEffect(() => {
    let subscription: { remove: () => void } | null = null;
    let cancelled = false;
    async function startStepDetector() {
      try {
        if (!(await Accelerometer.isAvailableAsync()) || cancelled) return;
        Accelerometer.setUpdateInterval(30);
        let filtered = 1; // magnitud suavizada, en g (en reposo ≈ 1)
        let armed = true;
        let lastStepAt = 0;
        subscription = Accelerometer.addListener(({ x, y, z }) => {
          const magnitude = Math.sqrt(x * x + y * y + z * z);
          filtered = filtered * 0.6 + magnitude * 0.4;
          const now = Date.now();
          if (armed && filtered > 1.18 && now - lastStepAt > 280) {
            armed = false;
            lastStepAt = now;
            // Como mucho vamos MAX_AHEAD_OF_PEDOMETER pasos por delante del podómetro,
            // así un falso positivo no se acumula indefinidamente.
            setSteps((prev) =>
              prev - (baseStepsRef.current + pedometerStepsRef.current) >= MAX_AHEAD_OF_PEDOMETER
                ? prev
                : prev + 1
            );
          } else if (!armed && filtered < 1.05) {
            armed = true;
          }
        });
      } catch {
        // Sin acelerómetro nos quedamos solo con el podómetro.
      }
    }
    startStepDetector();
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, []);

  // Cargar el historial guardado y recuperar los pasos que ya llevabas hoy.
  useEffect(() => {
    let cancelled = false;
    async function loadHistory() {
      let saved: Record<string, number> = {};
      try {
        if (HISTORY_FILE.exists) {
          const parsed = JSON.parse(await HISTORY_FILE.text());
          for (const [k, v] of Object.entries(parsed ?? {})) {
            if (typeof v === 'number' && Number.isFinite(v) && v >= 0) saved[k] = v;
          }
        }
      } catch {
        saved = {};
      }
      if (cancelled) return;
      const savedToday = saved[currentKeyRef.current] ?? 0;
      baseStepsRef.current = savedToday;
      setSteps((prev) => prev + savedToday);
      setHistory(saved);
      setHistoryLoaded(true);
    }
    loadHistory();
    return () => {
      cancelled = true;
    };
  }, []);

  // Mantener el día de hoy actualizado en el historial.
  useEffect(() => {
    if (!historyLoaded) return;
    setHistory((h) => (h[todayKey] === steps ? h : { ...h, [todayKey]: steps }));
  }, [steps, todayKey, historyLoaded]);

  // Guardar el historial (con un pequeño retardo para no escribir a cada paso).
  useEffect(() => {
    if (!historyLoaded) return;
    const timer = setTimeout(() => {
      try {
        const keys = Object.keys(history).sort().slice(-HISTORY_DAYS_KEPT);
        const trimmed: Record<string, number> = {};
        keys.forEach((k) => (trimmed[k] = history[k]));
        if (!HISTORY_FILE.exists) HISTORY_FILE.create();
        HISTORY_FILE.write(JSON.stringify(trimmed));
      } catch {
        // Si no se puede guardar, la app sigue funcionando en memoria.
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [history, historyLoaded]);

  // Cambio de día: al pasar la medianoche el contador de hoy vuelve a 0.
  useEffect(() => {
    function checkDayChange() {
      const key = dateKey();
      if (key === currentKeyRef.current) return;
      currentKeyRef.current = key;
      baseStepsRef.current = -pedometerStepsRef.current;
      setSteps(0);
      setTodayKey(key);
    }
    const interval = setInterval(checkDayChange, 15000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkDayChange();
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, []);

  const addMeal = (name: string, calories: number) => {
    const now = new Date();
    const newMeal: Meal = {
      id: Date.now(),
      name,
      calories,
      time: `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`,
      type: 'Comida',
    };
    setMeals(prev => [newMeal, ...prev]);
  };

  const updateUserConfig = (newSettings: Partial<UserConfig>) => {
    setUserConfig(prev => ({ ...prev, ...newSettings }));
  };
  return (
    <AppContext.Provider
      value={{
        steps,
        setSteps,
        distanceKm,
        caloriesBurned,
        activeMinutes,
        meals,
        addMeal,
        userConfig,
        updateUserConfig,
        totalCaloriesConsumed,
        history,
        todayKey,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp debe usarse dentro de un AppProvider');
  return context;
}