import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { colors, fontSizes, spacing } from '../config/theme';

export default function StorageDemoScreen() {
  const [prefUsername, setPrefUsername] = useState('');
  const [asyncValue, setAsyncValue] = useState('');
  const [secureValue, setSecureValue] = useState('');

  useEffect(() => {
    const loadInitial = async () => {
      const saved = await AsyncStorage.getItem('pref_username');
      if (saved) setAsyncValue(saved);

      const token = await SecureStore.getItemAsync('token');
      setSecureValue(token ?? 'sin token');
    };
    loadInitial();
  }, []);

  const saveAsync = async () => {
    await AsyncStorage.setItem('pref_username', prefUsername);
    setAsyncValue(prefUsername);
  };

  const readAsync = async () => {
    const val = await AsyncStorage.getItem('pref_username');
    setAsyncValue(val ?? '(vacío)');
  };

  const removeAsync = async () => {
    await AsyncStorage.removeItem('pref_username');
    setAsyncValue('');
  };

  const saveSecure = async () => {
    await SecureStore.setItemAsync('token', 'nuevo-token-prueba-456');
    setSecureValue('nuevo-token-prueba-456');
  };

  const readSecure = async () => {
    const val = await SecureStore.getItemAsync('token');
    setSecureValue(val ?? 'sin token');
  };

  const deleteSecure = async () => {
    await SecureStore.deleteItemAsync('token');
    setSecureValue('sin token');
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <Text style={styles.sectionTitle}>AsyncStorage — Datos no sensibles</Text>

      <TextInput
        style={styles.input}
        placeholder="Nombre de usuario preferido"
        placeholderTextColor={colors.textSecondary}
        value={prefUsername}
        onChangeText={setPrefUsername}
        autoCapitalize="none"
      />

      <View style={styles.row}>
        <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={saveAsync}>
          <Text style={styles.btnText}>Guardar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnSecondary]} onPress={readAsync}>
          <Text style={styles.btnText}>Leer</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnDanger]} onPress={removeAsync}>
          <Text style={styles.btnText}>Borrar</Text>
        </TouchableOpacity>
      </View>

      {asyncValue !== '' && (
        <Text style={styles.valueText}>Valor guardado: {asyncValue}</Text>
      )}

      <View style={styles.divider}>
        <Text style={styles.dividerText}>
          AsyncStorage: sin encriptación, para preferencias.{'\n'}
          SecureStore: encriptado por el SO, para datos sensibles.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>SecureStore — Datos sensibles</Text>

      <Text style={styles.valueText}>Token actual: {secureValue}</Text>

      <View style={styles.row}>
        <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={saveSecure}>
          <Text style={styles.btnText}>Guardar token</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnSecondary]} onPress={readSecure}>
          <Text style={styles.btnText}>Leer</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.btnDanger]} onPress={deleteSecure}>
          <Text style={styles.btnText}>Borrar</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: spacing.xl,
  },
  sectionTitle: {
    fontSize: fontSizes.lg,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: fontSizes.md,
    color: colors.text,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  btn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnPrimary: {
    backgroundColor: colors.primary,
  },
  btnSecondary: {
    backgroundColor: colors.secondary,
  },
  btnDanger: {
    backgroundColor: colors.textSecondary,
  },
  btnText: {
    color: colors.white,
    fontSize: fontSizes.sm,
    fontWeight: 'bold',
  },
  valueText: {
    fontSize: fontSizes.md,
    color: colors.text,
    marginBottom: spacing.md,
  },
  divider: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginVertical: spacing.lg,
  },
  dividerText: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    lineHeight: 20,
    textAlign: 'center',
  },
});
