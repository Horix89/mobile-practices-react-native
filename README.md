# Gestión de Sesión en React Native
### useContext · Storage · Biometría

---

## Estructura del proyecto

```
├── App.js                        (modificado — envuelve la app en AuthProvider)
├── context/
│   └── AuthContext.js            ★ nuevo
├── navigation/
│   └── AppNavigator.jsx          (modificado — navegación condicional)
├── screens/
│   ├── HomeScreen.jsx            (modificado — 4 botones + bienvenida)
│   ├── LoginScreen.js            ★ nuevo
│   ├── BiometricScreen.js        ★ nuevo
│   ├── StorageDemoScreen.js      ★ nuevo
│   ├── PokemonListScreen.jsx     (sin cambios)
│   └── PokemonDetailScreen.jsx   (sin cambios)
├── components/
│   └── PokemonCard.jsx           (sin cambios)
├── hooks/
│   └── usePokemon.js             (sin cambios)
└── config/
    └── theme.js                  (sin cambios)
```

---

## 01 — useContext

### El problema: Prop Drilling

Sin estado global, el `user` tiene que bajar por cada nivel del árbol aunque los componentes intermedios no lo necesiten:

```
App (tiene el user)
  ↓ pasa user como prop
  Navigator
    ↓ pasa user como prop
    HomeScreen
      ↓ pasa user como prop
      Header  ← lo necesita acá
```

Cada nivel intermedio recibe y pasa props que no usa. Código frágil y difícil de mantener.

### La solución: Context API

Con `createContext` + `AuthProvider`, cualquier componente consume el estado directamente sin importar su posición en el árbol:

```
AuthContext.Provider
  ├─ Navigator
  │   ├─ HomeScreen
  │   │   └─ Header         ← accede directo con useContext
  │   └─ ProfileScreen      ← accede directo con useContext
  └─ SettingsScreen         ← accede directo con useContext
```

### ¿Por qué useContext y no Redux/Zustand?

| Herramienta    | Curva de aprendizaje | Boilerplate | Ideal para                          |
|----------------|----------------------|-------------|-------------------------------------|
| useContext     | Baja                 | Mínimo      | Auth, tema, idioma — estados simples|
| Zustand        | Baja-Media           | Bajo        | Apps medianas, muy popular en RN    |
| Redux Toolkit  | Media-Alta           | Moderado    | Apps grandes, estado muy complejo   |
| Jotai / Recoil | Media                | Bajo        | Estado atómico y granular           |

Para este proyecto usamos `useContext` — es nativo, sin dependencias y suficiente para manejar la sesión.

---

### Creando el AuthContext

El patrón tiene tres piezas: el contexto, el provider y el envoltorio en `App.js`.

**`context/AuthContext.js`**

```js
import { createContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Al montar: intentar restaurar sesión desde SecureStore
  useEffect(() => {
    const restoreSession = async () => {
      const token = await SecureStore.getItemAsync('token');
      if (token) setUser({ username: 'usuario' });
      setLoading(false);
    };
    restoreSession();
  }, []);

  const login = (username) => {
    setUser({ username });
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
```

**`App.js`** — el `AuthProvider` envuelve todo, incluyendo el `NavigationContainer`:

```js
import { AuthProvider } from './context/AuthContext';
import { NavigationContainer } from '@react-navigation/native';

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        {/* ... stacks / tabs ... */}
      </NavigationContainer>
    </AuthProvider>
  );
}
```

> `AuthProvider` debe estar por fuera de `NavigationContainer` para que el Navigator pueda leer el contexto y decidir qué stack mostrar.

---

### Consumiendo el contexto

En cualquier pantalla, `useContext(AuthContext)` da acceso directo a `user`, `login` y `logout` — sin importar qué tan anidado esté el componente:

```js
// screens/HomeScreen.jsx
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export default function HomeScreen({ navigation }) {
  const { user, logout } = useContext(AuthContext);

  return (
    <View>
      <Text>Bienvenido, {user?.username}</Text>
      <TouchableOpacity onPress={logout}>
        <Text>Cerrar sesión</Text>
      </TouchableOpacity>
    </View>
  );
}
```

Tres propiedades clave de este patrón:

- **Acceso directo** — no importa qué tan profundo esté el componente en el árbol.
- **Reactivo** — cuando cambia el contexto (`login` / `logout`), todos los consumidores se re-renderizan automáticamente.
- **Control de rutas** — el Navigator lee `user === null` para decidir qué stack mostrar.

---

## 02 — Storage

### ¿Qué pasa si se cierra la app?

El contexto vive solo en memoria RAM. Al cerrar o matar la app, todo el estado se pierde.

| Sin persistencia | Con persistencia (Storage) |
|-----------------|---------------------------|
| 1. Usuario hace login | 1. Login → token guardado en disco |
| 2. Cierra la app | 2. Cierra la app |
| 3. Reabre → debe loguearse de nuevo | 3. Reabre → token leído → auto-login |
| 4. Mala experiencia de usuario | 4. Experiencia fluida |

La solución es combinar el contexto (estado en RAM) con almacenamiento en disco.

---

### ¿Qué herramienta de storage usar?

| | AsyncStorage | SecureStore |
|---|---|---|
| **Encriptado** | No | Sí (Keychain / Keystore) |
| **Tamaño máximo** | Sin límite definido | 2 KB por valor |
| **Ideal para** | Preferencias, caché | Tokens JWT, credenciales |
| **Paquete** | `@react-native-async-storage/async-storage` | `expo-secure-store` |

> Regla de oro: si es sensible (tokens, contraseñas, datos de sesión) → siempre SecureStore.

---

### AsyncStorage — Uso básico

```js
import AsyncStorage from '@react-native-async-storage/async-storage';

// Guardar
await AsyncStorage.setItem('theme', 'dark');
await AsyncStorage.setItem('user', JSON.stringify({ id: 1, nombre: 'Ana' }));

// Leer
const theme = await AsyncStorage.getItem('theme');
const raw   = await AsyncStorage.getItem('user');
const user  = raw ? JSON.parse(raw) : null;

// Eliminar una clave
await AsyncStorage.removeItem('theme');

// Limpiar todo
await AsyncStorage.clear();
```

Tres puntos importantes:
- **Siempre async/await** — todas las operaciones son asíncronas, nunca bloqueantes.
- **Solo strings** — para objetos, usar `JSON.stringify()` al guardar y `JSON.parse()` al leer.
- **Sin encriptación** — los datos quedan en texto plano en el sistema de archivos del dispositivo. Nunca guardar tokens aquí.

En `StorageDemoScreen.js`, esto se ve así en práctica:

```js
// Guardar preferencia de usuario
const saveAsync = async () => {
  await AsyncStorage.setItem('pref_username', prefUsername);
};

// Leer al montar la pantalla
useEffect(() => {
  const load = async () => {
    const saved = await AsyncStorage.getItem('pref_username');
    if (saved) setAsyncValue(saved);
  };
  load();
}, []);

// Borrar
const removeAsync = async () => {
  await AsyncStorage.removeItem('pref_username');
  setAsyncValue('');
};
```

---

### SecureStore — Uso básico

```js
import * as SecureStore from 'expo-secure-store';

// Guardar (encriptado en Keychain / Keystore)
await SecureStore.setItemAsync('token', 'eyJhbGciOiJIUzI1...');
await SecureStore.setItemAsync('user', JSON.stringify(userData));

// Leer
const token = await SecureStore.getItemAsync('token');
const raw   = await SecureStore.getItemAsync('user');
const user  = raw ? JSON.parse(raw) : null;

// Eliminar
await SecureStore.deleteItemAsync('token');
```

Cómo funciona por debajo:
- **Android** — Android Keystore System (cifrado a nivel hardware).
- **iOS** — Keychain Services (cifrado con Face ID / Touch ID).

> Límite: 2 KB por clave. Para datos grandes, guardá solo el token aquí y el resto de los datos del usuario en AsyncStorage.

---

### Integrando Storage + Context

La integración completa en `AuthContext.js` luce así:

```js
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Al montar: leer token guardado en disco
  useEffect(() => {
    const restore = async () => {
      const token = await SecureStore.getItemAsync('token');
      if (token) setUser({ username: 'usuario' }); // en producción: decodificá el JWT
      setLoading(false);
    };
    restore();
  }, []);

  const login = async (username) => {
    await SecureStore.setItemAsync('token', 'fake-token-123');
    setUser({ username });
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync('token');
    setUser(null);
  };

  // ...
}
```

El estado `loading` es clave: el Navigator muestra un spinner mientras se verifica si hay token en disco, evitando que la pantalla de Login parpadee un instante aunque haya sesión activa.

El Navigator condiciona el stack completo según `user`:

```js
// navigation/AppNavigator.jsx
export default function AppNavigator() {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return <ActivityIndicator size="large" color={colors.primary} />;
  }

  return (
    <Stack.Navigator>
      {user === null ? (
        // Stack no autenticado
        <Stack.Screen name="Login" component={LoginScreen} />
      ) : (
        // Stack autenticado
        <>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="PokemonList" component={PokemonListScreen} />
          <Stack.Screen name="PokemonDetail" component={PokemonDetailScreen} />
          <Stack.Screen name="Biometric" component={BiometricScreen} />
          <Stack.Screen name="StorageDemo" component={StorageDemoScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
```

Al hacer `login()` o `logout()`, React detecta el cambio en el contexto y re-renderiza el Navigator automáticamente — sin necesitar `navigation.navigate()` ni ningún redirect manual.

---

### LoginScreen — El flujo completo

```js
// screens/LoginScreen.js
export default function LoginScreen() {
  const { login } = useContext(AuthContext);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    // 1. Guardar token en SecureStore (en producción vendría del backend)
    await SecureStore.setItemAsync('token', 'fake-token-123');
    // 2. Actualizar el contexto → el Navigator cambia de stack automáticamente
    login(username || 'usuario');
  };

  return (
    <View>
      <TextInput value={username} onChangeText={setUsername} placeholder="Usuario" />
      <TextInput value={password} onChangeText={setPassword} secureTextEntry />
      <TouchableOpacity onPress={handleLogin}>
        <Text>Ingresar</Text>
      </TouchableOpacity>
    </View>
  );
}
```

> Para convertir este login fake en uno real, reemplazá el `setItemAsync` hardcodeado por una llamada Axios que devuelva el token del servidor: `const { token } = await api.post('/auth/login', { username, password })`.

---

## 03 — Biometría

### expo-local-authentication

Soporta tres tipos de autenticación local:

| Tipo | Constante | Ejemplo |
|------|-----------|---------|
| Huella digital | `FINGERPRINT` | Sensor en pantalla o lateral |
| Reconocimiento facial | `FACIAL_RECOGNITION` | Face ID |
| Escaneo de iris | `IRIS` | Dispositivos Samsung Galaxy |

---

### Paso 1 — Verificar disponibilidad

Antes de lanzar el prompt, siempre verificar los tres checks para evitar crashes en dispositivos sin sensor:

```js
import * as LocalAuthentication from 'expo-local-authentication';

async function checkBiometrics() {
  // 1. ¿Tiene hardware biométrico?
  const hasHardware = await LocalAuthentication.hasHardwareAsync();

  // 2. ¿El usuario tiene biometría enrolada?
  const isEnrolled = await LocalAuthentication.isEnrolledAsync();

  // 3. ¿Qué tipos soporta este dispositivo?
  const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
  // types puede ser: [1] Fingerprint, [2] FaceID, [3] Iris

  return { hasHardware, isEnrolled, types };
}
```

En `BiometricScreen.js` esto se ejecuta en el `useEffect` de montaje:

```js
useEffect(() => {
  const checkBiometrics = async () => {
    const hardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    setHasHardware(hardware);
    setIsEnrolled(enrolled);
  };
  checkBiometrics();
}, []);
```

---

### Paso 2 — Lanzar el prompt

```js
const handleAuthenticate = async () => {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage:          'Confirmá tu identidad',
    fallbackLabel:          'Usar contraseña',
    cancelLabel:            'Cancelar',
    disableDeviceFallback:  false,
  });

  if (result.success) {
    // Autenticación exitosa
    console.log('Autenticado');
  } else {
    // result.error describe el motivo del fallo
    console.log(result.error);
  }
};
```

### Posibles resultados

| Resultado | Descripción |
|-----------|-------------|
| `success: true` | Autenticación exitosa |
| `user_cancel` | El usuario canceló el prompt |
| `lockout` | Demasiados intentos fallidos |
| `not_enrolled` | Sin credenciales biométricas registradas |
| `system_cancel` | El SO interrumpió la autenticación |

En pantalla, el resultado se muestra condicionalmente:

```js
{authResult !== null && (
  <Text style={authResult.success ? styles.successText : styles.errorText}>
    {authResult.success ? '✅ Autenticación exitosa' : `❌ ${authResult.error}`}
  </Text>
)}
```

---

## Errores comunes — Qué NO hacer

### AsyncStorage para tokens

```js
// MAL — el token queda en texto plano en el filesystem
await AsyncStorage.setItem('token', 'eyJhbGciOiJIUzI1...');

// BIEN — encriptado por el SO
await SecureStore.setItemAsync('token', 'eyJhbGciOiJIUzI1...');
```

### Un solo contexto global para todo

```js
// MAL — cualquier cambio (carrito, tema, config) re-renderiza TODA la app
const AppContext = createContext();
// user + theme + cart + config + ...

// BIEN — re-render quirúrgico, solo los componentes suscritos al contexto que cambió
<AuthProvider>       // user, login, logout
  <ThemeProvider>    // darkMode, colors
    <CartProvider>   // items, addItem...
      <App />
    </CartProvider>
  </ThemeProvider>
</AuthProvider>
```

### Lanzar biometría sin verificar disponibilidad

```js
// MAL — crash en dispositivos sin sensor biométrico
const result = await LocalAuthentication.authenticateAsync({ promptMessage: '...' });

// BIEN — verificar antes de lanzar
const hasHardware = await LocalAuthentication.hasHardwareAsync();
const isEnrolled  = await LocalAuthentication.isEnrolledAsync();
if (!hasHardware || !isEnrolled) {
  Alert.alert('No disponible', 'Biometría no configurada en el dispositivo');
  return;
}
const result = await LocalAuthentication.authenticateAsync({ promptMessage: '...' });
```

### No verificar expiración del token

```js
// MAL — restaurar el token sin verificar si expiró → llamadas 401 en runtime
const token = await SecureStore.getItemAsync('token');
if (token) setUser({ token });

// BIEN (en producción) — decodificar el JWT y validar el campo exp
import { jwtDecode } from 'jwt-decode';
const token = await SecureStore.getItemAsync('token');
if (token) {
  const { exp } = jwtDecode(token);
  if (Date.now() / 1000 < exp) {
    setUser({ token });
  } else {
    await SecureStore.deleteItemAsync('token'); // token vencido, forzar re-login
  }
}
```

---

## Flujo del interceptor Axios con logout automático

Cuando el token expira, el servidor responde con `401 Unauthorized`. El interceptor de Axios captura ese error y llama a `logout()` sin que ningún componente tenga que manejarlo:

```js
// services/api.js
export const api = axios.create({ baseURL: 'https://mi-api.com' });

// REQUEST: adjunta el token en cada llamada
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// RESPONSE: detecta 401 y limpia la sesión
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync('token');
      logoutFn(); // ← inyectada como parámetro (ver abajo)
    }
    return Promise.reject(error);
  }
);
```

El problema es que `useContext` solo funciona dentro del árbol de React, y el interceptor vive fuera. La solución es inyectar `logout` como parámetro:

```js
// services/api.js — recibe logoutFn desde fuera
export function setupInterceptors(logoutFn) {
  api.interceptors.response.use(
    (response) => response,
    async (error) => {
      if (error.response?.status === 401) {
        await SecureStore.deleteItemAsync('token');
        logoutFn();
      }
      return Promise.reject(error);
    }
  );
}

// context/AuthContext.js — registrar al montar el Provider
useEffect(() => {
  setupInterceptors(logout);
}, []);
```

Flujo completo:
```
api.get('/perfil')
  ↓ adjunta Bearer token (interceptor request)
  ↓ servidor responde 401
  ↓ interceptor response lo captura
  ↓ deleteItemAsync('token')
  ↓ logoutFn()  →  setUser(null)
  ↓ Navigator detecta user === null → muestra LoginScreen
```

---

## Decisiones de diseño en este proyecto

### Por qué `useContext` directo en lugar de un custom hook `useAuth()`

En producción, el patrón recomendado es encapsular el acceso al contexto en un hook:

```js
// hooks/useAuth.js
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  }
  return context;
}

// Uso en cualquier componente — un solo import
const { user, logout } = useAuth();
```

En este proyecto usamos `useContext(AuthContext)` directamente para que el mecanismo quede explícito y visible. El objetivo es entender de dónde vienen los datos antes de ocultar esa capa en un hook.

### Por qué la biometría no está en un hook

Por la misma razón: `hasHardwareAsync`, `isEnrolledAsync` y `authenticateAsync` se llaman directamente en `BiometricScreen.js`. Así el ciclo completo (verificación → prompt → resultado) es legible en un solo archivo sin saltar a una abstracción externa.

### Por qué el login es fake

El propósito del proyecto es didáctico: demostrar el flujo completo de autenticación (contexto, navegación condicional, persistencia de token) sin la complejidad de un backend real. Para un login real, reemplazá el cuerpo de `handleLogin` por una llamada Axios que devuelva el token del servidor y guardalo en SecureStore.

---

## Dependencias instaladas

| Paquete | Para qué |
|---------|----------|
| `expo-secure-store` | Almacenamiento encriptado por el SO (Keychain / Keystore) |
| `expo-local-authentication` | API de biometría (huella / Face ID / iris) |
| `@react-native-async-storage/async-storage` | Almacenamiento en texto plano para preferencias |
