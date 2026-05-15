import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, spacing, fontSizes } from '../config/theme';

export default function PokemonCard({ name, onPress }) {
  const id = extractIdFromName(name);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>#{id}</Text>
      </View>
      <Text style={styles.name}>{capitalize(name)}</Text>
    </TouchableOpacity>
  );
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function extractIdFromName(name) {
  // La PokeAPI no devuelve ID en la lista, lo derivamos por índice implícito
  // Se pasa como fallback el nombre
  return name;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginVertical: spacing.xs,
    marginHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  badge: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginRight: spacing.md,
  },
  badgeText: {
    color: colors.white,
    fontSize: fontSizes.sm,
    fontWeight: 'bold',
  },
  name: {
    fontSize: fontSizes.md,
    color: colors.text,
    fontWeight: '600',
  },
});
