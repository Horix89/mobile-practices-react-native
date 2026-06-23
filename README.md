# QR Scanner + Notificaciones con Background Task
### expo-camera · expo-notifications · expo-background-task

---

## Archivos nuevos y modificados

```
├── App.js                                    (modificado — permisos + registro de tarea)
├── context/
│   └── AuthContext.js                        (modificado — desregistro en logout)
├── navigation/
│   └── AppNavigator.jsx                      (modificado — agrega ruta QRScanner)
├── screens/
│   ├── HomeScreen.jsx                        (modificado — botones Lector QR y Probar Notificación)
│   └── QRScannerScreen.jsx                   ★ nuevo
└── tasks/
    └── backgroundNotificationsTask.js        ★ nuevo
```

---

## 01 — Lectura de QR con expo-camera

### Pedir permiso de cámara

`useCameraPermissions()` devuelve el estado actual del permiso y una función para solicitarlo.
Mientras el sistema no haya resuelto el estado, `permission` es `null`.

```jsx
// screens/QRScannerScreen.jsx
import { CameraView, useCameraPermissions } from 'expo-camera';

export default function QRScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();

  // Todavía no hay respuesta del sistema
  if (!permission) {
    return <View style={styles.container} />;
  }

  // El usuario no otorgó permiso → mostramos el botón para solicitarlo
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text>Se necesita acceso a la cámara para escanear QR.</Text>
        <TouchableOpacity onPress={requestPermission}>
          <Text>Solicitar permiso</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Permiso concedido → mostramos la cámara
  return ( /* ... */ );
}
```

**Flujo:**
```
Montaje del componente
  ↓ useCameraPermissions() → permission = null
  ↓ Sistema consulta estado del permiso
  ├─ granted: false → muestra botón "Solicitar permiso"
  │     ↓ usuario acepta → permission.granted = true → re-render con CameraView
  │     ↓ usuario rechaza → sigue en false (en iOS redirige a Ajustes al 2° rechazo)
  └─ granted: true (permiso previo) → muestra CameraView directamente
```

---

### Escanear el QR y parsear JSON

`CameraView` recibe `barcodeScannerSettings` para limitar los tipos de código (mejor rendimiento)
y `onBarcodeScanned` que se dispara cada vez que detecta un código.

```jsx
// screens/QRScannerScreen.jsx

// useRef en lugar de useState: no necesitamos re-render al cambiar el flag,
// solo queremos bloquear llamadas repetidas mientras el Alert está visible
const yaEscaneado = useRef(false);

const handleBarcodeScanned = ({ data }) => {
  // onBarcodeScanned puede dispararse varias veces por segundo con el mismo QR;
  // el flag evita procesar el mismo escaneo múltiples veces
  if (yaEscaneado.current) return;
  yaEscaneado.current = true;

  let resultado;
  try {
    resultado = JSON.parse(data);
  } catch {
    // Si el QR no contiene JSON válido, avisamos sin crashear
    Alert.alert('QR inválido', 'El contenido no es JSON válido:\n\n' + data, [
      { text: 'OK', onPress: () => { yaEscaneado.current = false; } },
    ]);
    return;
  }

  Alert.alert('QR escaneado', JSON.stringify(resultado, null, 2), [
    { text: 'OK', onPress: () => { yaEscaneado.current = false; } },
  ]);
};

return (
  <CameraView
    style={styles.camera}
    barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
    onBarcodeScanned={handleBarcodeScanned}
  />
);
```

**¿Por qué `useRef` y no `useState`?**

`useState` provocaría un re-render cada vez que cambia el flag, re-montando la cámara.
`useRef` muta el valor en memoria sin re-renderizar — es suficiente para un semáforo interno.

---

### Navegación hacia la pantalla de QR

```jsx
// navigation/AppNavigator.jsx
import QRScannerScreen from '../screens/QRScannerScreen';

// Dentro del stack autenticado:
<Stack.Screen
  name="QRScanner"
  component={QRScannerScreen}
  options={{ title: 'Lector QR' }}
/>
```

```jsx
// screens/HomeScreen.jsx
<TouchableOpacity onPress={() => navigation.navigate('QRScanner')}>
  <Text>Lector QR</Text>
</TouchableOpacity>
```

---

## 02 — Polling, Long Polling y la limitación de background tasks

### Polling normal

El cliente pregunta al servidor cada N segundos, reciba o no datos nuevos.

```
Cliente         Servidor
  |─── GET /novedades ──►|
  |◄── [] (vacío) ───────|   (espera 30 s)
  |─── GET /novedades ──►|
  |◄── [] (vacío) ───────|   (espera 30 s)
  |─── GET /novedades ──►|
  |◄── [{...}] ──────────|   ← hay novedades
```

Simple de implementar, pero ineficiente: hace requests aunque no haya nada nuevo.

### Long Polling

El servidor **retiene la respuesta** hasta tener datos o hasta que vence un timeout.
El cliente recibe la respuesta apenas hay algo nuevo, sin hacer requests vacíos.

```
Cliente         Servidor
  |─── GET /novedades ──►|
  |                       |  (el servidor espera, no responde todavía)
  |                       |  ...
  |◄── [{...}] ──────────|  ← llegan datos → el servidor responde ahora
  |─── GET /novedades ──►|  ← el cliente abre otra conexión de inmediato
```

Se elige long polling porque:
- Funciona con cualquier servidor HTTP convencional (sin WebSockets).
- Es más liviano que SSE o WebSocket completo.
- Es un buen punto medio didáctico entre polling simple y tecnologías push reales.

### La limitación: long polling no sobrevive en background

| Técnica | App en foreground | App en background |
|---|---|---|
| `setInterval` + fetch | ✅ | ❌ JS se congela |
| Long polling (fetch largo) | ✅ | ❌ fetch se interrumpe |
| `expo-background-task` | — | ✅ fetch corto cada ~15 min |
| FCM / APNs (push real) | ✅ | ✅ sin app abierta |

`expo-background-task` le da a la tarea unos pocos segundos para ejecutarse y la mata.
No puede mantener una conexión HTTP abierta — hace un fetch corto y puntual.
No es long polling real, pero muestra el concepto de recibir datos sin estar en primer plano.

---

## 03 — Tarea en background con expo-background-task

### Definir la tarea

La definición debe estar en el **scope del módulo**, fuera de cualquier componente.
`expo-task-manager` necesita registrarla cuando el módulo se importa por primera vez,
antes de que React monte la UI, porque el SO puede activar la tarea incluso sin UI visible.

```js
// tasks/backgroundNotificationsTask.js
import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import { BackgroundTaskResult } from 'expo-background-task';
import * as Notifications from 'expo-notifications';

// URL base del backend — cambiar por la dirección real antes de usar en producción
const BASE_URL = 'http://localhost:3000';

const TASK_NAME = 'chequear-novedades';

TaskManager.defineTask(TASK_NAME, async () => {
  try {
    const respuesta = await fetch(`${BASE_URL}/novedades`);

    if (!respuesta.ok) return BackgroundTaskResult.Failed;

    const novedades = await respuesta.json();

    if (Array.isArray(novedades) && novedades.length > 0) {
      // Notificación local inmediata (trigger: null = ahora)
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Hay novedades',
          body: novedades[0]?.mensaje ?? 'Tenés notificaciones nuevas',
        },
        trigger: null,
      });
      return BackgroundTaskResult.Success;
    }

    return BackgroundTaskResult.Failed;
  } catch (error) {
    console.warn('[background-task] Error:', error);
    return BackgroundTaskResult.Failed;
  }
});
```

### Registrar y desregistrar la tarea

```js
// tasks/backgroundNotificationsTask.js

// minimumInterval: 15 minutos (mínimo real que respeta Android; iOS no lo garantiza)
export async function registrarTareaBackground() {
  try {
    // Verificamos antes de registrar para que sea idempotente:
    // si se llama dos veces (doble montaje en StrictMode), no duplica la tarea
    const estaRegistrada = await TaskManager.isTaskRegisteredAsync(TASK_NAME);
    if (!estaRegistrada) {
      await BackgroundTask.registerTaskAsync(TASK_NAME, { minimumInterval: 15 });
    }
  } catch (error) {
    console.warn('[background-task] Error al registrar:', error);
  }
}

// Llamar al hacer logout para no seguir chequeando sin sesión activa
export async function desregistrarTareaBackground() {
  try {
    const estaRegistrada = await TaskManager.isTaskRegisteredAsync(TASK_NAME);
    if (estaRegistrada) {
      await BackgroundTask.unregisterTaskAsync(TASK_NAME);
    }
  } catch (error) {
    console.warn('[background-task] Error al desregistrar:', error);
  }
}
```

---

## 04 — Inicialización en App.js

Pedimos permisos de notificaciones y registramos la tarea al montar la app.
El `useEffect` con `[]` garantiza que se ejecuta una sola vez.

```jsx
// App.js
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { registrarTareaBackground } from './tasks/backgroundNotificationsTask';

// Configura cómo mostrar notificaciones cuando la app está en primer plano
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  useEffect(() => {
    const inicializar = async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        console.warn('[App] Permiso de notificaciones denegado');
        return;
      }
      await registrarTareaBackground();
    };
    inicializar();
  }, []);

  return ( /* ... NavigationContainer, etc. */ );
}
```

---

## 05 — Desregistro en logout (AuthContext)

Al cerrar sesión, cancelamos la tarea para que el SO no siga chequeando sin usuario activo.

```js
// context/AuthContext.js
import { desregistrarTareaBackground } from '../tasks/backgroundNotificationsTask';

const logout = async () => {
  // Primero cancelamos la tarea background, luego limpiamos la sesión
  await desregistrarTareaBackground();
  try {
    await SecureStore.deleteItemAsync('token');
  } catch { /* ignore */ }
  setUser(null);
};
```

---

## 06 — Botón de prueba de notificación en HomeScreen

Para verificar que `expo-notifications` funciona sin esperar la tarea background
ni tener un backend corriendo, hay un botón en la Home que dispara la notificación de inmediato.

```jsx
// screens/HomeScreen.jsx
import * as Notifications from 'expo-notifications';

async function probarNotificacion() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Notificación de prueba',
      body: 'Si ves esto, expo-notifications está funcionando correctamente.',
    },
    trigger: null, // null = mostrar ahora, sin demora
  });
}

// En el render:
<TouchableOpacity onPress={probarNotificacion}>
  <Text>Probar Notificación</Text>
</TouchableOpacity>
```

---

## Cómo probar manualmente

### Lector QR

1. Correr la app: `pnpm start` → abrir en Expo Go.
2. Login → tocar **Lector QR**.
3. Otorgar permiso de cámara.
4. Generar un QR en cualquier generador online con este contenido:
   ```json
   {"evento": "check-in", "alumno": "Juan Pérez", "legajo": "12345"}
   ```
5. Apuntar la cámara → Alert con el JSON parseado.
6. Probar con texto no-JSON (ej. `hola`) → debe aparecer "QR inválido" sin crashear.

### Notificación de prueba

Desde la Home, presionar **Probar Notificación** — aparece la notificación de inmediato.

### Simular el backend `/novedades`

```bash
# Servidor Node.js de una línea — responde siempre con una novedad
node -e "require('http').createServer((_,r)=>{r.setHeader('Content-Type','application/json');r.end('[{\"mensaje\":\"Novedad de prueba\"}]')}).listen(3000,()=>console.log('Backend en :3000'))"
```

Desde un dispositivo físico, reemplazar `localhost` por la IP local de la computadora
en `tasks/backgroundNotificationsTask.js` (`BASE_URL`).

> **Nota:** Las background tasks no se disparan con intervalos cortos en desarrollo.
> En Expo Go el soporte es limitado — funcionan mejor en un development build (`expo run:android`).

---

## Dependencias instaladas

| Paquete | Para qué |
|---------|----------|
| `expo-camera` | Acceso a la cámara y lectura de QR / barcodes |
| `expo-notifications` | Notificaciones locales y configuración del canal |
| `expo-task-manager` | Motor de definición de tareas en background |
| `expo-background-task` | API para registrar tareas que el SO ejecuta periódicamente |
