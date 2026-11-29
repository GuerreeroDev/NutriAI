import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useCardColors } from '@/components/settings-list';
import { ThemedText } from '@/components/themed-text';
import { InterFamily } from '@/constants/theme';

type EditValueModalProps = {
  visible: boolean;
  title: string;
  message?: string;
  initialValue: string;
  keyboardType?: 'default' | 'number-pad';
  suffix?: string;
  /** Devuelve un texto de error si el valor no es válido, o null si lo es. */
  validate?: (value: string) => string | null;
  onCancel: () => void;
  onSave: (value: string) => void;
};

/**
 * Cuadro para editar un valor. Quien lo use debe darle una `key` distinta cada vez que lo abre,
 * así el texto escrito empieza siempre con el valor actual y nunca con el del campo anterior.
 * Sustituye a `Alert.prompt`, que solo existe en iOS,
 * así la edición funciona igual en iOS y Android.
 */
export function EditValueModal({
  visible,
  title,
  message,
  initialValue,
  keyboardType = 'default',
  suffix,
  validate,
  onCancel,
  onSave,
}: EditValueModalProps) {
  const c = useCardColors();
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const trimmed = value.trim();
    const problem = validate ? validate(trimmed) : null;
    if (problem) {
      setError(problem);
      return;
    }
    onSave(trimmed);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onCancel}>
          {/* El segundo Pressable evita que tocar la tarjeta cierre el cuadro */}
          <Pressable style={[styles.card, { backgroundColor: c.card }]} onPress={() => {}}>
            <ThemedText style={[styles.title, { color: c.text }]}>{title}</ThemedText>
            {message ? <ThemedText style={[styles.message, { color: c.muted }]}>{message}</ThemedText> : null}

            <View style={[styles.inputRow, { backgroundColor: c.iconBg, borderColor: error ? '#EF4444' : 'rgba(0,0,0,0.1)' }]}>
              <TextInput
                value={value}
                onChangeText={(t) => {
                  setValue(t);
                  if (error) setError(null);
                }}
                autoFocus
                selectTextOnFocus
                keyboardType={keyboardType}
                returnKeyType="done"
                onSubmitEditing={save}
                placeholderTextColor={c.muted}
                style={[styles.input, { color: c.text }]}
              />
              {suffix ? <ThemedText style={[styles.suffix, { color: c.muted }]}>{suffix}</ThemedText> : null}
            </View>
            {error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}

            <View style={styles.buttons}>
              <Pressable style={[styles.button, { backgroundColor: c.iconBg }]} onPress={onCancel}>
                <ThemedText style={[styles.buttonText, { color: c.text }]}>Cancelar</ThemedText>
              </Pressable>
              <Pressable style={[styles.button, { backgroundColor: c.tint }]} onPress={save}>
                <ThemedText style={[styles.buttonText, { color: c.isDark ? '#131313' : '#FFFFFF' }]}>Guardar</ThemedText>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  card: { width: '100%', maxWidth: 340, borderRadius: 24, padding: 20 },
  title: { fontSize: 18, fontWeight: '700' },
  message: { fontSize: 14, marginTop: 6, lineHeight: 20 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, marginTop: 16 },
  input: { flex: 1, fontSize: 17, fontFamily: InterFamily.medium, paddingVertical: 12 },
  suffix: { fontSize: 15, marginLeft: 8 },
  error: { color: '#EF4444', fontSize: 13, marginTop: 8 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 20 },
  button: { flex: 1, height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  buttonText: { fontSize: 15, fontWeight: '600' },
});