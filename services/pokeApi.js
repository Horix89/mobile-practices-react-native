import axios from 'axios';

const client = axios.create({
  baseURL: 'https://pokeapi.co/api/v2',
  timeout: 10000,
});

client.interceptors.request.use(
  async (config) => {
    console.log(`[Request] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);
    return config;
  },
  async (error) => {
    console.error('[Request Error]', error.message);
    throw error;
  }
);

client.interceptors.response.use(
  async (response) => {
    console.log(`[Response] ${response.status} ${response.config.url}`);
    return response;
  },
  async (error) => {
    const status = error.response?.status ?? 'sin conexión';
    console.error(`[Response Error] ${status} - ${error.message}`);
    throw error;
  }
);

export async function getPokemonList(limit) {
  const response = await client.get(`/pokemon?limit=${limit}`);
  return response.data.results;
}

export async function getPokemonDetail(name) {
  const response = await client.get(`/pokemon/${name}`);
  return response.data;
}
