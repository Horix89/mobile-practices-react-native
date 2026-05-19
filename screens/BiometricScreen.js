import { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { colors, fontSizes, spacing } from '../config/theme';

export default function BiometricScreen() {
  const [hasHardware, setHasHardware] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(null);
  const [authResult, setAuthResult] = useState(null);

  useEffect(() => {
    const checkBiometrics = async () => {
      const hardware = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setHasHardware(hardware);
      setIsEnrolled(enrolled);
    };
    checkBiometrics();
  }, []);

  const handleAuthenticate = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Confirmá tu identidad',
    });
    setAuthResult(result);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Biometría</Text>

      <View style={styles.statusBox}>
        <Text style={styles.statusLabel}>Hardware disponible:</Text>
        <Text style={styles.statusValue}>
          {hasHardware === null ? 'Verificando...' : hasHardware ? 'Sí' : 'No'}
        </Text>
        <Text style={styles.statusLabel}>Biometría enrolada:</Text>
        <Text style={styles.statusValue}>
          {isEnrolled === null ? 'Verificando...' : isEnrolled ? 'Sí' : 'No'}
        </Text>
      </View>

      <TouchableOpacity style={styles.button} onPress={handleAuthenticate} activeOpacity={0.8}>
        <Text style={styles.buttonText}>Autenticar con biometría</Text>
      </TouchableOpacity>

      {authResult !== null && (
        <Text style={authResult.success ? styles.successText : styles.errorText}>
          {authResult.success ? '✅ Autenticación exitosa' : `❌ ${authResult.error}`}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: fontSizes.xl,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xl,
  },
  statusBox: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusLabel: {
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  statusValue: {
    fontSize: fontSizes.md,
    color: colors.text,
    fontWeight: 'bold',
  },
  button: {
    width: '100%',
    backgroundColor: colors.secondary,
    paddingVertical: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: colors.white,
    fontSize: fontSizes.md,
    fontWeight: 'bold',
  },
  successText: {
    marginTop: spacing.xl,
    fontSize: fontSizes.md,
    color: colors.success,
    fontWeight: 'bold',
  },
  errorText: {
    marginTop: spacing.xl,
    fontSize: fontSizes.md,
    color: colors.primary,
    fontWeight: 'bold',
  },
});
