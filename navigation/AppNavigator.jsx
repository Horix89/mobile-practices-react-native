import { useContext } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthContext } from '../context/AuthContext';
import HomeScreen from '../screens/HomeScreen';
import LoginScreen from '../screens/LoginScreen';
import PokemonListScreen from '../screens/PokemonListScreen';
import PokemonDetailScreen from '../screens/PokemonDetailScreen';
import BiometricScreen from '../screens/BiometricScreen';
import StorageDemoScreen from '../screens/StorageDemoScreen';
import WatermelonScreen from '../screens/WatermelonScreen';
import QRScannerScreen from '../screens/QRScannerScreen';
import { colors } from '../config/theme';

const Stack = createNativeStackNavigator();

const headerOptions = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: colors.white,
  headerTitleStyle: { fontWeight: 'bold' },
};

export default function AppNavigator() {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={headerOptions}>
      {user === null ? (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ title: 'PokeExplorer', headerShown: false }}
        />
      ) : (
        <>
          <Stack.Screen
            name="Home"
            component={HomeScreen}
            options={{ title: 'Inicio' }}
          />
          <Stack.Screen
            name="PokemonList"
            component={PokemonListScreen}
            options={{ title: 'Pokédex' }}
          />
          <Stack.Screen
            name="PokemonDetail"
            component={PokemonDetailScreen}
            options={({ route }) => ({ title: capitalize(route.params.name) })}
          />
          <Stack.Screen
            name="Biometric"
            component={BiometricScreen}
            options={{ title: 'Biometría' }}
          />
          <Stack.Screen
            name="StorageDemo"
            component={StorageDemoScreen}
            options={{ title: 'Storage Demo' }}
          />
          <Stack.Screen
            name="Watermelon"
            component={WatermelonScreen}
            options={{ title: 'WatermelonDB' }}
          />
          {/* Pantalla de lectura de códigos QR — feature nueva */}
          <Stack.Screen
            name="QRScanner"
            component={QRScannerScreen}
            options={{ title: 'Lector QR' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
