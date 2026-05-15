import { useState, useEffect } from 'react';
import { getPokemonList } from '../services/pokeApi';
import { POKEAPI_LIMIT } from '../config/theme';

export function usePokemon(limit = POKEAPI_LIMIT) {
  const [pokemons, setPokemons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPokemons = async () => {
      try {
        const results = await getPokemonList(limit);
        setPokemons(results);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchPokemons();
  }, [limit]);

  return { pokemons, loading, error };
}
