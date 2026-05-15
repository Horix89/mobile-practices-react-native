# React Native con Axios y React Navigation


## 1. Scaffold — Estructura de carpetas

La estructura del proyecto sigue la convención recomendada para proyectos React Native de escala real:

```
my-first-app-javascript/
├── components/       # UI pura sin lógica (botones, tarjetas)
├── screens/          # Una pantalla por archivo de navegación
├── navigation/       # Stack, Tab y Drawer navigators
├── services/         # Clientes HTTP y comunicación con APIs
├── hooks/            # Hooks reutilizables (usePokemon, useForm…)
├── context/          # React Contexts (login, tema global…)
├── utils/            # Helpers: formateo, validaciones
└── config/           # Constantes, colores, temas
```

---

## 2. React Native vs React DOM

React Native no corre en un navegador. Corre directamente sobre el sistema operativo (Android/iOS). Por eso los componentes JSX son diferentes:

| React DOM (Web)      | React Native          | Qué representan                  |
|----------------------|-----------------------|----------------------------------|
| `<div>`              | `<View>`              | Contenedor genérico (Flexbox)    |
| `<p>`, `<span>`      | `<Text>`              | Texto — único componente de texto|
| `<img>`              | `<Image>`             | Imagen local o remota            |
| `<input>`            | `<TextInput>`         | Campo de texto editable          |
| `<button>`           | `<TouchableOpacity>`  | Elemento presionable             |
| `<ul>` + `<li>`      | `<FlatList>`          | Lista optimizada con scroll      |

### Eventos

| Web              | React Native       | Diferencia                              |
|------------------|--------------------|-----------------------------------------|
| `onClick`        | `onPress`          | Touch, no mouse                         |
| `onChange`       | `onChangeText`     | Devuelve el string directamente         |
| `onMouseOver`    | ❌ No existe        | No hay mouse en móvil                   |
| `onFocus`        | `onFocus`          | Igual, disponible en `TextInput`        |

### Estilos

No existe CSS externo ni `className`. Los estilos son **objetos JavaScript** con propiedades en camelCase:

```js
// Web (CSS)
.card { background-color: white; border-radius: 8px; }

// React Native (StyleSheet.create)
const styles = StyleSheet.create({
  card: {
    backgroundColor: 'white',   // background-color → backgroundColor
    borderRadius: 8,             // sin unidades — todo es dp (density-independent pixels)
  },
});
```

> `StyleSheet.create` no es obligatorio, pero valida las propiedades en desarrollo y mejora la performance en producción al enviar las definiciones al thread nativo una sola vez.

El único sistema de layout es **Flexbox**, con `flexDirection: 'column'` como valor por defecto (al revés que en la web, donde el default es `row`).

---

## 3. Comunicación REST — fetch vs Axios

### `fetch` (nativo, sin instalación)

```js
fetch('https://pokeapi.co/api/v2/pokemon/pikachu')
  .then(response => {
    if (!response.ok) throw new Error('Error HTTP');
    return response.json();      // hay que deserializar manualmente
  })
  .then(data => console.log(data))
  .catch(error => console.error(error));
```

### Axios (`npm install axios@1.16.0`)

```js
import axios from 'axios';

axios.get('https://pokeapi.co/api/v2/pokemon/pikachu')
  .then(response => console.log(response.data))  // .data ya es JSON
  .catch(error => console.error(error));
```

**Diferencias clave:**

| Característica              | fetch                          | Axios                          |
|-----------------------------|--------------------------------|--------------------------------|
| Deserialización JSON        | Manual (`.json()`)             | Automática en `response.data`  |
| Errores HTTP (4xx, 5xx)     | No lanza error, hay que checar | Lanza error automáticamente    |
| Interceptors                | ❌ No existen                   | ✅ Request y response          |
| Cancelación de peticiones   | AbortController (verbose)      | `axios.CancelToken` o signal   |
| Configuración base (URL)    | Repetir en cada llamada        | `axios.create({ baseURL })`    |

### Instancia centralizada (`services/pokeApi.js`)

En lugar de escribir la URL completa en cada componente, creamos una instancia reutilizable:

```js
const pokeApi = axios.create({
  baseURL: 'https://pokeapi.co/api/v2',
  timeout: 10000,
});
```

Ahora podemos llamar `pokeApi.get('/pokemon/pikachu')` desde cualquier lugar.

### Interceptors

Los interceptors son funciones que se ejecutan **antes o después** de cada petición, de forma transparente para el código que las llama. Son ideales para:

- Agregar headers de autenticación (`Authorization: Bearer token`)
- Loguear cada request/response para debugging
- Centralizar el manejo de errores (redirect a login en 401, etc.)

```js
// Se ejecuta ANTES de cada petición
pokeApi.interceptors.request.use((config) => {
  console.log(`[Request] ${config.method?.toUpperCase()} ${config.url}`);
  // Aquí podrías agregar: config.headers.Authorization = 'Bearer ' + token;
  return config;
});

// Se ejecuta CUANDO llega la respuesta
pokeApi.interceptors.response.use(
  (response) => {
    console.log(`[Response] ${response.status}`);
    return response;
  },
  (error) => {
    console.error(`[Error] ${error.response?.status} - ${error.message}`);
    return Promise.reject(error);
  }
);
```

> Verificá los logs en la consola de Metro mientras usás la app: vas a ver cada request y response logueados automáticamente sin modificar ningún componente.

---

## 4. React Navigation

React Native **no incluye navegación por defecto**. En la web los navegadores manejan las rutas (`/home`, `/about`). En móvil necesitamos una librería: **React Navigation**.

### Tipos de navegadores

| Navigator            | Analogía            | Cuándo usarlo                            |
|----------------------|---------------------|------------------------------------------|
| `Stack`              | Pila de pantallas   | Flujo lineal: lista → detalle → detalle  |
| `Tab` (bottom tabs) | Instagram / Twitter | Secciones principales del app            |
| `Drawer`             | Menú hamburguesa    | Apps con muchas secciones (tipo Gmail)   |

Esta app usa un **Stack Navigator** con tres pantallas: `Home → PokemonList → PokemonDetail`.

### Instalación

```bash
pnpm expo install @react-navigation/native @react-navigation/native-stack react-native-screens react-native-safe-area-context
```

### Componentes obligatorios

Para que React Navigation funcione se necesitan exactamente tres piezas, siempre en este orden jerárquico:

| Componente            | Dónde va         | Qué hace                                                  |
|-----------------------|------------------|-----------------------------------------------------------|
| `NavigationContainer` | `App.js` (raíz)  | Contexto global que gestiona el estado de navegación      |
| `<X>.Navigator`       | archivo de rutas | Define el tipo de navegación (Stack, Tab, Drawer)         |
| `<X>.Screen`          | dentro del Navigator | Registra cada pantalla con su nombre y componente     |

> Si omitís `NavigationContainer`, React Navigation no tiene contexto y cualquier intento de navegar lanza un error: `Couldn't find a navigation object`. Siempre debe ser el componente raíz que envuelve toda la app.

### 1. `NavigationContainer` — la raíz (`App.js`)

```jsx
import { NavigationContainer } from '@react-navigation/native';
import AppNavigator from './navigation/AppNavigator';

export default function App() {
  return (
    <NavigationContainer>
      <AppNavigator />
    </NavigationContainer>
  );
}
```

Es el equivalente al `BrowserRouter` de React Router Web. Solo debe haber uno en toda la app.

### 2. Navigator + Screens (`navigation/AppNavigator.jsx`)

```jsx
import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} options={{ title: 'PokeExplorer' }} />
      <Stack.Screen name="PokemonList" component={PokemonListScreen} options={{ title: 'Pokédex' }} />
      <Stack.Screen
        name="PokemonDetail"
        component={PokemonDetailScreen}
        options={({ route }) => ({ title: capitalize(route.params.name) })}
      />
    </Stack.Navigator>
  );
}
```

- **`initialRouteName`** — define qué pantalla se muestra al abrir la app. Si se omite, usa la primera `Screen` declarada.
- **`screenOptions`** — opciones compartidas por todas las pantallas del navigator (header style, animaciones, etc.).
- **`options` por pantalla** — sobreescribe `screenOptions` solo para esa pantalla. Puede ser un objeto o una función que recibe `{ route, navigation }` para títulos dinámicos.

---

## 5. El prop `navigation`

React Navigation **inyecta automáticamente** el prop `navigation` a cualquier componente registrado como `Stack.Screen`. No hace falta importar nada.

```jsx
export default function HomeScreen({ navigation }) {
  return (
    <TouchableOpacity onPress={() => navigation.navigate('PokemonList')}>
      <Text>Ver lista</Text>
    </TouchableOpacity>
  );
}
```

Métodos más usados:

| Método                                  | Qué hace                                   |
|-----------------------------------------|--------------------------------------------|
| `navigation.navigate('Pantalla')`       | Va a esa pantalla (sin duplicar en el stack)|
| `navigation.navigate('P', { id: 5 })`  | Navega pasando parámetros                  |
| `navigation.goBack()`                   | Vuelve a la pantalla anterior              |
| `navigation.replace('Otra')`            | Reemplaza la pantalla actual (sin volver)  |

---

## 6. Paso de parámetros entre pantallas

Para enviar datos de una pantalla a otra se usa el segundo argumento de `navigate`:

```jsx
// PokemonListScreen.jsx — quien ENVÍA
navigation.navigate('PokemonDetail', { name: 'pikachu' });
```

```jsx
// PokemonDetailScreen.jsx — quien RECIBE
export default function PokemonDetailScreen({ route, navigation }) {
  const { name } = route.params;   // lee el parámetro
  // ...
}
```

`route.params` es un objeto plano — podés pasar cualquier dato serializable (strings, números, objetos).

---

## 7. Hooks de navegación

Cuando un componente **no es una pantalla** (está anidado dentro de ella) no recibe el prop `navigation` automáticamente. Para eso existen los hooks:

```jsx
import { useNavigation, useRoute } from '@react-navigation/native';

function MiBoton() {
  const navigation = useNavigation();  // acceso desde cualquier componente
  return <TouchableOpacity onPress={() => navigation.navigate('Home')} />;
}

function MiComponente() {
  const route = useRoute();             // lee params desde cualquier componente
  const { name } = route.params;
}
```

| Hook / Prop            | ¿Para qué?                         | ¿Dónde se usa?          |
|------------------------|------------------------------------|-------------------------|
| `navigation` prop      | Navegar entre pantallas            | Pantallas (`Stack.Screen`)|
| `route` prop           | Leer parámetros recibidos          | Pantallas               |
| `useNavigation()`      | Navegar desde componentes hijos    | Cualquier componente    |
| `useRoute()`           | Leer params desde componentes hijos| Cualquier componente    |

---

## 8. Flujo completo de la app

```
App.js
  └── NavigationContainer
        └── AppNavigator (Stack)
              ├── HomeScreen
              │     └── [onPress] → navigate('PokemonList')
              ├── PokemonListScreen
              │     ├── usePokemon() → getPokemonList(40)
              │     ├── TextInput (filtra en tiempo real)
              │     └── FlatList de PokemonCard
              │           └── [onPress] → navigate('PokemonDetail', { name })
              └── PokemonDetailScreen
                    ├── route.params.name
                    ├── getPokemonDetail(name)
                    └── [onPress] → navigation.goBack()
```

Cada petición HTTP pasa por los interceptors de Axios, que loguean el método, URL y status en la consola de Metro.

---

## Dependencias principales

| Paquete                          | Versión   | Para qué                              |
|----------------------------------|-----------|---------------------------------------|
| `axios`                          | 1.16.0    | Cliente HTTP con interceptors         |
| `@react-navigation/native`       | 7.x       | Núcleo de React Navigation            |
| `@react-navigation/native-stack` | 7.x       | Stack navigator nativo (más rápido)   |
| `react-native-screens`           | 4.x       | Optimización de pantallas nativas     |
| `react-native-safe-area-context` | 5.x       | Soporte para notch e insets del SO    |

> **Nota de seguridad:** Axios sufrió un supply chain attack el 31/03/2026 (versiones 1.14.1 y 0.30.4 comprometidas). Este proyecto usa la versión `1.16.0` (post-incidente, publicada el 19/04/2026). Se recomienda fijar la versión en `package.json` para evitar resoluciones involuntarias.
