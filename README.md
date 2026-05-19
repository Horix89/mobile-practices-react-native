# PokeExplorer — React Native con Expo

Proyecto de práctica en React Native + Expo + JavaScript.  
Consume la PokeAPI con Axios e incorpora autenticación fake, biometría y manejo de almacenamiento.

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
├── config/
│   └── theme.js                  (sin cambios)
└── index.js
```

---

## Qué se implementó

### AuthContext (`context/AuthContext.js`)

Contexto global de sesión creado con `createContext` y un `AuthProvider`.

- **Estado `user`**: `null` cuando no hay sesión activa, `{ username }` cuando el usuario está logueado.
- **`login(username)`**: setea el user directamente sin llamar a ningún backend. Login 100% fake — propósito educativo.
- **`logout()`**: elimina el token de SecureStore y limpia el estado `user` a `null`.
- **Restauración de sesión**: al montar el Provider, se intenta leer `'token'` de SecureStore. Si existe, se setea `user` con `{ username: 'usuario' }` (valor hardcodeado, ya que no hay backend real).
- **`loading`**: booleano que permanece `true` hasta completar el intento de restauración. El Navigator muestra un spinner mientras tanto, evitando parpadeos de pantalla.

### LoginScreen (`screens/LoginScreen.js`)

Pantalla de login con dos campos (usuario y contraseña). Cualquier valor es válido — es fake.

Al presionar "Ingresar":
1. Guarda el string `'fake-token-123'` en SecureStore con clave `'token'`.
2. Llama a `login(username)` del AuthContext, lo que actualiza el estado global y desencadena la re-renderización del Navigator hacia el stack autenticado.

No realiza ninguna llamada a API.

### StorageDemoScreen (`screens/StorageDemoScreen.js`)

Muestra en pantalla la diferencia práctica entre AsyncStorage y SecureStore.

**Sección AsyncStorage — Datos no sensibles:**
- Escribe, lee y elimina el valor `'pref_username'` en AsyncStorage.
- Al montar, intenta leer el valor guardado y mostrarlo.
- AsyncStorage guarda datos en texto plano en el sistema de archivos del dispositivo. No tiene encriptación. Ideal para preferencias de usuario, configuraciones, temas.

**Sección SecureStore — Datos sensibles:**
- Muestra el token actual (leído al montar).
- Guarda `'nuevo-token-prueba-456'`, lee y elimina el token `'token'` usando SecureStore.
- SecureStore usa el Keychain de iOS o el Keystore de Android: el SO encripta los datos. Ideal para tokens, contraseñas, claves de API.

**Texto explicativo entre secciones:**
> "AsyncStorage: sin encriptación, para preferencias. SecureStore: encriptado por el SO, para datos sensibles."

### BiometricScreen (`screens/BiometricScreen.js`)

Usa `expo-local-authentication` directamente (sin encapsular en hook).

- Al montar, verifica `hasHardwareAsync()` (si el dispositivo tiene sensor biométrico) e `isEnrolledAsync()` (si hay una huella/cara registrada). Muestra ambos estados en pantalla.
- El botón "Autenticar con biometría" llama `authenticateAsync({ promptMessage: 'Confirmá tu identidad' })`.
- Si `result.success` → texto en verde "✅ Autenticación exitosa".
- Si no → texto en rojo con el valor de `result.error` (ej. `user_cancel`, `not_enrolled`).

### Navegación condicional (`navigation/AppNavigator.jsx`)

El Navigator lee `user` y `loading` del AuthContext:

- **Mientras `loading === true`**: muestra un `ActivityIndicator` (evita flash de pantalla incorrecta).
- **`user === null`**: muestra el stack no autenticado (solo `LoginScreen`).
- **`user !== null`**: muestra el stack autenticado (`Home`, `PokemonList`, `PokemonDetail`, `Biometric`, `StorageDemo`).

Al hacer login/logout, React re-renderiza el Navigator automáticamente al cambiar el estado del contexto.

---

## Cómo correr el proyecto

```bash
npx expo install expo-secure-store expo-local-authentication @react-native-async-storage/async-storage
npx expo start
```

Escaneá el QR con la app **Expo Go** en tu dispositivo, o presioná `a` para Android / `i` para iOS en el emulador.

---

## Decisiones técnicas

### Por qué el login es fake

El propósito del proyecto es didáctico: demostrar el flujo de autenticación (contexto, navegación condicional, persistencia de token) sin la complejidad de un backend real. Para convertirlo en un login real, basta con reemplazar el cuerpo de `handleLogin` en `LoginScreen` por una llamada Axios que devuelva el token del servidor y luego guardarlo en SecureStore.

### Por qué se usa `useContext` directamente en los componentes

Se eligió usar `useContext(AuthContext)` directamente en cada pantalla, en lugar de crear un custom hook tipo `useAuth()`, para que la implementación sea explícita y fácil de leer. El objetivo es que el alumno vea claramente de dónde vienen los datos, sin capas de abstracción que oculten el mecanismo.

### Por qué la biometría no está encapsulada en un hook

Por la misma razón: mantener visible el flujo completo dentro del componente. `hasHardwareAsync`, `isEnrolledAsync` y `authenticateAsync` se llaman directamente en `BiometricScreen`, de modo que se puede leer el ciclo completo (verificación → autenticación → resultado) en un solo archivo sin saltar a un hook externo.

### Por qué SecureStore en lugar de AsyncStorage para el token

AsyncStorage almacena datos en texto plano. Si el dispositivo es rooteado o el backup está habilitado, esos datos son accesibles. SecureStore encripta el valor usando las APIs de seguridad del SO (Keychain en iOS, Keystore en Android), lo que lo hace adecuado para tokens de sesión, contraseñas y cualquier dato que no debería ser legible fuera de la app.

---

## Dependencias principales

| Paquete                                    | Para qué                                     |
|--------------------------------------------|----------------------------------------------|
| `axios`                                    | Cliente HTTP con interceptors (PokeAPI)      |
| `@react-navigation/native`                 | Núcleo de React Navigation                   |
| `@react-navigation/native-stack`           | Stack navigator nativo                       |
| `expo-secure-store`                        | Almacenamiento encriptado por el SO          |
| `expo-local-authentication`                | API de biometría (huella / Face ID)          |
| `@react-native-async-storage/async-storage`| Almacenamiento en texto plano para preferencias|
