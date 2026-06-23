import { useContext } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AuthContext } from '../context/AuthContext';
import { colors, fontSizes, spacing } from '../config/theme';

// Dispara una notificación local de prueba de forma inmediata
async function probarNotificacion() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Notificación de prueba',
      body: 'Si ves esto, expo-notifications está funcionando correctamente.',
    },
    // trigger: null significa "mostrar ahora", sin demora
    trigger: null,
  });
}

export default function HomeScreen({ navigation }) {
  const { user, logout } = useContext(AuthContext);

  return (
    <View style={styles.container}>
      <Text style={styles.welcome}>Bienvenido, {user?.username}</Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('PokemonList')}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>Ver Pokémon</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.buttonSecondary]}
        onPress={() => navigation.navigate('Biometric')}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>Probar Biometría</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.buttonSecondary]}
        onPress={() => navigation.navigate('StorageDemo')}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>Storage Demo</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.buttonSecondary]}
        onPress={() => navigation.navigate('Watermelon')}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>WatermelonDB Demo</Text>
      </TouchableOpacity>

      {/* Botón para acceder al lector de QR — feature nueva */}
      <TouchableOpacity
        style={[styles.button, styles.buttonSecondary]}
        onPress={() => navigation.navigate('QRScanner')}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>Lector QR</Text>
      </TouchableOpacity>

      {/* Botón de prueba de notificación — útil para verificar que expo-notifications funciona */}
      <TouchableOpacity
        style={[styles.button, styles.buttonSecondary]}
        onPress={probarNotificacion}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>Probar Notificación</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.buttonDanger]}
        onPress={logout}
        activeOpacity={0.8}
      >
        <Text style={styles.buttonText}>Cerrar sesión</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  welcome: {
    fontSize: fontSizes.xl,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  button: {
    width: '100%',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonSecondary: {
    backgroundColor: colors.secondary,
  },
  buttonDanger: {
    backgroundColor: colors.textSecondary,
  },
  buttonText: {
    color: colors.white,
    fontSize: fontSizes.md,
    fontWeight: 'bold',
  },
});
