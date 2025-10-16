import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
} from "react-native";
import {
  getPokemonList,
  getPokemonDetails,
} from "../../services/pokemonService";

const Home = () => {
  const [pokemons, setPokemons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPokemons = async () => {
    try {
      setLoading(true);
      const data = await getPokemonList();
      setPokemons(data.results);
      setError(null);
    } catch (err) {
      setError("Error fetching Pokémon data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const showPokemonDetails = async (pokemonUrl) => {
    try {
      const pokemonId = pokemonUrl.split("/").filter(Boolean).pop();
      const details = await getPokemonDetails(pokemonId);

      const types = details.types.map((type) => type.type.name).join(", ");
      const abilities = details.abilities
        .map((ability) => ability.ability.name)
        .join(", ");

      Alert.alert(
        `${details.name.toUpperCase()}`,
        `Altura: ${details.height / 10}m\nPeso: ${
          details.weight / 10
        }kg\nTipos: ${types}\nHabilidades: ${abilities}`,
        [{ text: "OK" }]
      );
    } catch (err) {
      Alert.alert("Error", "No se pudieron cargar los detalles del Pokémon");
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPokemons();
  }, []);

  const renderPokemonCard = ({ item }) => {
    const pokemonId = item.url.split("/").filter(Boolean).pop();
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => showPokemonDetails(item.url)}
      >
        <Text style={styles.pokemonName}>{item.name}</Text>
        <Text style={styles.pokemonId}>#{pokemonId}</Text>
      </TouchableOpacity>
    );
  };

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchPokemons}>
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Pokémon List</Text>
      {pokemons.length > 0 ? (
        <FlatList
          data={pokemons}
          renderItem={renderPokemonCard}
          keyExtractor={(item) => item.name}
          numColumns={2}
          contentContainerStyle={styles.listContainer}
          onEndReachedThreshold={0.5}
        />
      ) : loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#E63F34" />
        </View>
      ) : (
        <Text style={styles.noDataText}>No Pokémon found</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginVertical: 15,
    color: "#333",
  },
  listContainer: {
    paddingBottom: 20,
  },
  card: {
    flex: 1,
    backgroundColor: "white",
    margin: 8,
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pokemonName: {
    fontSize: 16,
    fontWeight: "bold",
    textTransform: "capitalize",
    marginTop: 10,
    color: "#333",
  },
  pokemonId: {
    fontSize: 14,
    color: "#666",
    marginTop: 5,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    color: "#E63F34",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 15,
  },
  retryButton: {
    backgroundColor: "#E63F34",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 5,
  },
  retryButtonText: {
    color: "white",
    fontWeight: "bold",
  },
  loadingIndicator: {
    marginVertical: 20,
  },
  noDataText: {
    textAlign: "center",
    fontSize: 16,
    color: "#666",
    marginTop: 20,
  },
});

export default Home;
