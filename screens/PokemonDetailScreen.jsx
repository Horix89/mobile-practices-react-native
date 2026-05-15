import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, fontSizes, spacing } from '../config/theme';
import { getPokemonDetail } from '../services/pokeApi';

export default function PokemonDetailScreen({ route, navigation }) {
  const { name } = route.params;

  const [pokemon, setPokemon] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPokemon = async () => {
      try {
        const data = await getPokemonDetail(name);
        setPokemon(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchPokemon();
  }, [name]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Cargando {name}...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Error: {error}</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const sprite =
    pokemon.sprites?.other?.['official-artwork']?.front_default ||
    pokemon.sprites?.front_default;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.id}>#{String(pokemon.id).padStart(3, '0')}</Text>
      <Text style={styles.name}>{capitalize(pokemon.name)}</Text>

      {sprite ? (
        <Image source={{ uri: sprite }} style={styles.sprite} resizeMode="contain" />
      ) : null}

      <View style={styles.typesRow}>
        {pokemon.types.map((t) => (
          <View key={t.type.name} style={styles.typeBadge}>
            <Text style={styles.typeText}>{t.type.name}</Text>
          </View>
        ))}
      </View>

      <View style={styles.statsContainer}>
        <Text style={styles.sectionTitle}>Estadísticas base</Text>
        {pokemon.stats.map((s) => (
          <View key={s.stat.name} style={styles.statRow}>
            <Text style={styles.statName}>{formatStatName(s.stat.name)}</Text>
            <View style={styles.statBarBg}>
              <View
                style={[
                  styles.statBar,
                  { width: `${Math.min((s.base_stat / 255) * 100, 100)}%` },
                ]}
              />
            </View>
            <Text style={styles.statValue}>{s.base_stat}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
        <Text style={styles.backButtonText}>Volver a la lista</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatStatName(name) {
  const map = {
    hp: 'HP',
    attack: 'Ataque',
    defense: 'Defensa',
    'special-attack': 'Sp. Ataque',
    'special-defense': 'Sp. Defensa',
    speed: 'Velocidad',
  };
  return map[name] ?? name;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    alignItems: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  loadingText: {
    marginTop: spacing.sm,
    color: colors.textSecondary,
    fontSize: fontSizes.md,
  },
  errorText: {
    color: colors.primary,
    fontSize: fontSizes.md,
    marginBottom: spacing.md,
  },
  id: {
    fontSize: fontSizes.md,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  name: {
    fontSize: fontSizes.xl,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  sprite: {
    width: 180,
    height: 180,
    marginVertical: spacing.md,
  },
  typesRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  typeBadge: {
    backgroundColor: colors.secondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 20,
  },
  typeText: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: fontSizes.sm,
    textTransform: 'capitalize',
  },
  statsContainer: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: fontSizes.md,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
    gap: spacing.sm,
  },
  statName: {
    width: 90,
    fontSize: fontSizes.sm,
    color: colors.textSecondary,
  },
  statBarBg: {
    flex: 1,
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  statBar: {
    height: 8,
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  statValue: {
    width: 30,
    textAlign: 'right',
    fontSize: fontSizes.sm,
    fontWeight: 'bold',
    color: colors.text,
  },
  backButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
    marginTop: spacing.sm,
  },
  backButtonText: {
    color: colors.white,
    fontWeight: 'bold',
    fontSize: fontSizes.md,
  },
});
