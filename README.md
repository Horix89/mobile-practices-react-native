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
│   ├── HomeScreen.jsx            (modificado — 5 botones + bienvenida)
│   ├── LoginScreen.js            ★ nuevo
│   ├── BiometricScreen.js        ★ nuevo
│   ├── StorageDemoScreen.js      ★ nuevo
│   ├── WatermelonScreen.jsx      ★ nuevo
│   ├── PokemonListScreen.jsx     (sin cambios)
│   └── PokemonDetailScreen.jsx   (sin cambios)
├── database/                     ★ nuevo
│   ├── schema.js                 (tablas: posts, comments)
│   ├── index.js                  (instancia singleton de la DB)
│   └── models/
│       ├── Post.js
│       └── Comment.js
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
    try {
      await SecureStore.deleteItemAsync('token');
    } catch {
      // ignore
    }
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

La integración en este proyecto divide la responsabilidad en dos capas:

- **`AuthContext.js`** — restaura la sesión al montar y expone `login` / `logout`.
- **`LoginScreen.js`** — guarda el token antes de llamar a `login()`.

**`AuthContext.js`** — al montar, lee si ya hay token en disco:

```js
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const token = await SecureStore.getItemAsync('token');
        if (token) setUser({ username: 'usuario' }); // en producción: decodificá el JWT
      } catch {
        // sin sesión previa
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, []);

  const login = (username) => {
    setUser({ username }); // el token ya fue guardado por LoginScreen
  };

  const logout = async () => {
    try {
      await SecureStore.deleteItemAsync('token');
    } catch { /* ignore */ }
    setUser(null);
  };

  // ...
}
```

**`LoginScreen.js`** — primero persiste el token, luego actualiza el contexto:

```js
const handleLogin = async () => {
  await SecureStore.setItemAsync('token', 'fake-token-123');
  login(username || 'usuario');
};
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
    promptMessage: 'Confirmá tu identidad',
  });

  if (result.success) {
    // Autenticación exitosa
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

## 04 — WatermelonDB

WatermelonDB es una base de datos local para React Native construida sobre SQLite. Está diseñada para apps **offline-first** que manejan grandes volúmenes de datos estructurados con relaciones entre entidades.

### ¿Cuándo usar qué storage?

| | AsyncStorage | SecureStore | WatermelonDB |
|---|---|---|---|
| **Tipo** | Clave-valor | Clave-valor cifrado | Base de datos relacional |
| **Seguridad** | Texto plano | Keychain / Keystore | Sin cifrar por defecto |
| **Ideal para** | Preferencias, flags | Tokens, credenciales | Datos estructurados con queries |
| **Relaciones** | No | No | Sí |
| **Queries complejas** | No | No | Sí (Q.where, filtros, conteos) |
| **Tamaño** | Sin límite práctico | 2 KB por clave | Sin límite práctico |

### Estructura de archivos

```
database/
├── schema.js          ← define las tablas y columnas
├── index.js           ← instancia singleton de la DB
└── models/
    ├── Post.js        ← modelo de la tabla posts
    └── Comment.js     ← modelo de la tabla comments
screens/
└── WatermelonScreen.jsx
```

### Schema — estructura de las tablas

```js
import { tableSchema, appSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'posts',
      columns: [
        { name: 'title',   type: 'string' },
        { name: 'body',    type: 'string' },
        { name: 'user_id', type: 'string' },
      ],
    }),
    tableSchema({
      name: 'comments',
      columns: [
        { name: 'body',    type: 'string' },
        { name: 'post_id', type: 'string', isIndexed: true },
      ],
    }),
  ],
});
```

Tipos de columna disponibles: `string`, `number`, `boolean`. `isIndexed: true` acelera las queries por ese campo — útil en foreign keys.

**Versionado:** cada vez que cambiás el schema, hay que incrementar `version`. En desarrollo resetea la DB. En producción se necesitan migraciones.

### Modelo — clase JS sin declarar campos

```js
import { Model } from '@nozbe/watermelondb';

export class Post extends Model {
  static table = 'posts';
  // Los campos se leen desde el schema
  // No necesitás declararlos en la clase
  // Accedés con: post.title, post.body, post.user_id
}
```

WatermelonDB mapea automáticamente las columnas del schema como propiedades del modelo. No hace falta escribir getters ni setters ni decoradores.

### Instancia de la base de datos

```js
import { Database } from '@nozbe/watermelondb';
import { ExpoSQLiteAdapter } from '@nozbe/watermelondb/adapters/expo-sqlite';

const adapter = new ExpoSQLiteAdapter({ schema });

export const database = new Database({
  adapter,
  modelClasses: [Post, Comment],
});
```

### Leer y escribir — patrones CRUD

```js
// Leer todos los posts
const posts = await database.get('posts').query().fetch();

// Filtrar por campo (Q.where)
const mine = await database.get('posts')
  .query(Q.where('user_id', userId))
  .fetch();

// Crear (siempre dentro de database.write)
await database.write(async () => {
  await database.get('posts').create(post => {
    post.title   = 'Hola mundo';
    post.body    = 'Contenido del post';
    post.user_id = '123';
  });
});

// Actualizar
await database.write(async () => {
  await post.update(() => {
    post.title = 'Título actualizado';
  });
});

// Eliminar permanentemente
await database.write(async () => {
  await post.destroyPermanently();
});
```

Toda operación de escritura (create, update, delete) debe ocurrir dentro de `database.write()`. Las lecturas con `.fetch()` son `async/await` simples.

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

## Flujo del interceptor Axios con logout automático (en producción)

> Este patrón no está implementado en el proyecto — se muestra como referencia para cuando se conecte un backend real.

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
```

El problema: `useContext` solo funciona dentro del árbol de React, y el interceptor vive fuera. La solución es inyectar `logout` como parámetro:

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

### Por qué `useContext` directo en lugar de un custom hook `useAuth()`

El patrón recomendado es encapsular el acceso al contexto en un hook:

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
---

## Dependencias instaladas

| Paquete | Para qué |
|---------|----------|
| `expo-secure-store` | Almacenamiento encriptado por el SO (Keychain / Keystore) |
| `expo-local-authentication` | API de biometría (huella / Face ID / iris) |
| `@react-native-async-storage/async-storage` | Almacenamiento en texto plano para preferencias |
| `@nozbe/watermelondb` | Base de datos SQLite reactiva para React Native |
| `@nozbe/with-observables` | HOC para conectar observables de WatermelonDB a componentes |
| `expo-sqlite` | Adaptador SQLite compatible con Expo Go y development builds |

---

## 05 — QR Scanner + Notificaciones con Background Task

### Archivos nuevos y modificados

| Archivo | Qué hace |
|---------|----------|
| `screens/QRScannerScreen.jsx` | ★ nuevo — pantalla de escaneo de QR |
| `tasks/backgroundNotificationsTask.js` | ★ nuevo — tarea background que consulta novedades |
| `navigation/AppNavigator.jsx` | modificado — agrega la ruta `QRScanner` |
| `screens/HomeScreen.jsx` | modificado — agrega el botón "Lector QR" |
| `App.js` | modificado — pide permisos y registra la tarea al montar |
| `context/AuthContext.js` | modificado — desregistra la tarea al hacer logout |
| `app.json` | modificado — agrega plugins `expo-camera` y `expo-notifications` |

---

### 05a — Lectura de QR con expo-camera

#### Flujo de permiso de cámara, paso a paso

1. **Montaje de `QRScannerScreen`** — se llama a `useCameraPermissions()`. El hook devuelve el estado actual del permiso (`permission`) y una función para solicitarlo (`requestPermission`).

2. **Primer render, sin permiso pedido** — `permission` es `null`. La pantalla muestra una `View` vacía mientras el sistema determina el estado.

3. **Permiso no concedido** — `permission.granted === false`. Se muestra el mensaje y el botón "Solicitar permiso". Al presionarlo se llama `requestPermission()`, que lanza el dialog nativo del SO.

4. **Usuario acepta** — el SO actualiza el estado, `permission.granted` pasa a `true`, el componente re-renderiza y muestra `<CameraView>`.

5. **Usuario rechaza** — `permission.granted` sigue en `false`. La pantalla mantiene el botón; el usuario puede volver a presionarlo (en iOS se lo redirige a Ajustes tras el segundo rechazo).

#### Cómo funciona el escaneo

```
CameraView detecta QR
  ↓ llama onBarcodeScanned({ data: "..." })
  ↓ si yaEscaneado.current === true → return (ignora disparo repetido)
  ↓ yaEscaneado.current = true (bloquea futuros disparos)
  ↓ JSON.parse(data)
  ├─ OK → Alert con el objeto formateado
  └─ Error → Alert con mensaje "QR inválido"
  ↓ al cerrar Alert → yaEscaneado.current = false (permite otro escaneo)
```

El flag `yaEscaneado` es un `useRef` (no `useState`) porque no necesitamos un re-render cuando cambia — solo queremos evitar que `onBarcodeScanned` procese el mismo QR diez veces por segundo mientras la cámara sigue activa.

#### JSON de prueba para generar un QR de test

Podés usar cualquier generador online de QR y pegar este JSON como contenido:

```json
{"evento": "check-in", "alumno": "Juan Pérez", "legajo": "12345", "timestamp": "2025-01-01T10:00:00Z"}
```

---

### 05b — Polling vs Long Polling y la limitación de background tasks

#### Polling normal

```
Cliente         Servidor
  |─── GET /novedades ──►|
  |◄── [] (vacío) ───────|   (espera N segundos)
  |─── GET /novedades ──►|
  |◄── [] (vacío) ───────|   (espera N segundos)
  |─── GET /novedades ──►|
  |◄── [{...}] ──────────|   ← hay novedades
```

El cliente pregunta cada cierto intervalo. Simple de implementar. Si el intervalo es largo, la notificación llega tarde. Si es corto, consume batería y ancho de banda.

#### Long Polling

```
Cliente         Servidor
  |─── GET /novedades ──►|
  |                       |  (el servidor espera hasta tener datos, hasta N segundos)
  |                       |  ...
  |◄── [{...}] ──────────|  ← llegan novedades → el servidor responde recién ahora
  |─── GET /novedades ──►|  ← el cliente abre otra conexión inmediatamente
```

El servidor **retiene** la respuesta hasta tener datos o hasta que expira un timeout. El cliente recibe la respuesta apenas hay algo nuevo, sin hacer múltiples requests vacíos. Es más eficiente que polling normal para notificaciones en tiempo real sin usar WebSockets.

Se elige long polling acá porque:
- Es compatible con cualquier servidor HTTP convencional (no necesita WebSockets).
- Es más fácil de implementar que SSE (Server-Sent Events) y más liviano que un WebSocket completo.
- Es un buen punto medio didáctico entre polling simple y tecnologías push reales.

#### La limitación con expo-background-task

`expo-background-task` **no puede mantener una conexión HTTP abierta**. El SO le da a la tarea unos segundos para ejecutarse, y la mata. Esto significa:

| Técnica | En foreground (app abierta) | En background (app cerrada/minimizada) |
|---|---|---|
| Polling normal | ✅ Funciona con `setInterval` | ❌ El JS se congela |
| Long Polling | ✅ Funciona con fetch de larga duración | ❌ El fetch se interrumpe al ir a background |
| expo-background-task | — | ✅ Ejecuta un fetch corto cada ~15 min |
| FCM / APNs (push real) | ✅ | ✅ No requiere que la app esté abierta |

**Conclusión práctica:** en este proyecto usamos `expo-background-task` que hace un fetch corto y puntual. No es long polling real, pero cumple el objetivo pedagógico: mostrar cómo una app puede recibir actualizaciones sin estar en primer plano.

Si `expo-background-task` da problemas en Expo Go (las development builds tienen mejor soporte), la alternativa simple es usar `setInterval` en la pantalla Home para hacer polling mientras la app está abierta:

```js
// Alternativa: polling en foreground mientras la app está visible
useEffect(() => {
  const intervalo = setInterval(async () => {
    const res = await fetch('http://localhost:3000/novedades');
    const data = await res.json();
    if (data.length > 0) {
      Alert.alert('Novedad', data[0].mensaje);
    }
  }, 30000); // cada 30 segundos

  return () => clearInterval(intervalo); // limpiar al desmontar
}, []);
```

---

### 05c — Cómo probar manualmente

#### Probar el lector QR

1. Correr la app con `pnpm start` y abrirla en Expo Go.
2. Loguearse (cualquier usuario/contraseña).
3. Tocar **Lector QR** en la pantalla de inicio.
4. Otorgar permiso de cámara cuando el SO lo pida.
5. Generar un QR en https://www.qr-code-generator.com con el texto:
   ```json
   {"evento":"check-in","alumno":"Test","legajo":"99999"}
   ```
6. Apuntar la cámara → aparece un Alert con el JSON parseado.
7. Probar también con texto no-JSON (ej. "hola") → debe aparecer "QR inválido" sin crashear.

#### Simular el backend de /novedades

Opción A — servidor Node.js de una línea (responde siempre con novedades):

```bash
node -e "require('http').createServer((_,r)=>{r.setHeader('Content-Type','application/json');r.end('[{\"mensaje\":\"Novedad de prueba\"}]')}).listen(3000,()=>console.log('Backend en :3000'))"
```

Opción B — servidor Express mínimo:

```js
// backend-test.js
const express = require('express');
const app = express();
app.get('/novedades', (req, res) => {
  res.json([{ mensaje: 'Novedad de prueba desde el backend' }]);
});
app.listen(3000, () => console.log('Backend corriendo en http://localhost:3000'));
```

```bash
node backend-test.js
```

Para probar desde un dispositivo físico, reemplazá `localhost` por la IP local de tu computadora (ej. `192.168.1.X`) en `tasks/backgroundNotificationsTask.js`.

#### Probar las notificaciones

Las background tasks no se disparan en intervalos cortos durante desarrollo. Para testear la notificación localmente podés llamar a `scheduleNotificationAsync` directamente desde una pantalla:

```js
import * as Notifications from 'expo-notifications';

await Notifications.scheduleNotificationAsync({
  content: { title: 'Test', body: 'Funciona!' },
  trigger: null, // inmediata
});
```

---

### Dependencias agregadas

| Paquete | Para qué |
|---------|----------|
| `expo-camera` | Acceso a la cámara y lectura de códigos QR / barcodes |
| `expo-notifications` | Notificaciones locales y manejo del canal de notificaciones |
| `expo-task-manager` | Motor de definición de tareas en background |
| `expo-background-task` | API para registrar tareas que el SO ejecuta periódicamente |
