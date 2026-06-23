import { useRef } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { colors, fontSizes, spacing } from '../config/theme';

export default function QRScannerScreen() {
  // useCameraPermissions devuelve [estado, función para pedir permiso]
  const [permission, requestPermission] = useCameraPermissions();

  // useRef en lugar de useState: no necesitamos un re-render al cambiar el flag;
  // solo queremos bloquear llamadas repetidas de onBarcodeScanned por el mismo QR
  const yaEscaneado = useRef(false);

  const handleBarcodeScanned = ({ data }) => {
    // Ignoramos disparos múltiples mientras mostramos el Alert del primer escaneo
    if (yaEscaneado.current) return;
    yaEscaneado.current = true;

    let resultado;
    try {
      // Intentamos parsear el contenido del QR como JSON
      resultado = JSON.parse(data);
    } catch {
      // Si el QR no contiene JSON válido, avisamos sin crashear
      Alert.alert(
        'QR inválido',
        'El contenido del QR no es un JSON válido:\n\n' + data,
        [
          {
            text: 'OK',
            // Al cerrar el Alert, reseteamos el flag para permitir otro escaneo
            onPress: () => { yaEscaneado.current = false; },
          },
        ]
      );
      return;
    }

    // Mostramos el objeto JSON de forma legible (indent de 2 espacios)
    Alert.alert(
      'QR escaneado',
      JSON.stringify(resultado, null, 2),
      [
        {
          text: 'OK',
          onPress: () => { yaEscaneado.current = false; },
        },
      ]
    );
  };

  // Mientras el sistema decide si hay permiso, mostramos pantalla vacía
  if (!permission) {
    return <View style={styles.container} />;
  }

  // Si el permiso fue denegado o aún no se solicitó, ofrecemos el botón
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.mensaje}>
          Se necesita acceso a la cámara para escanear códigos QR.
        </Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission} activeOpacity={0.8}>
          <Text style={styles.buttonText}>Solicitar permiso</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Con permiso concedido, mostramos la cámara configurada solo para QR
  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        // barcodeScannerSettings limita los tipos de código para mejorar rendimiento
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={handleBarcodeScanned}
      />
      {/* Franja inferior superpuesta para instrucción visual */}
      <View style={styles.overlay}>
        <Text style={styles.instruccion}>Apuntá la cámara a un código QR</Text>
      </View>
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
  },
  camera: {
    flex: 1,
    width: '100%',
  },
  overlay: {
    padding: spacing.md,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
  },
  instruccion: {
    color: colors.white,
    fontSize: fontSizes.md,
  },
  mensaje: {
    fontSize: fontSizes.md,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  button: {
    width: '100%',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: colors.white,
    fontSize: fontSizes.md,
    fontWeight: 'bold',
  },
});
