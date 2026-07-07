

export interface CurrentWeather {
  temperature: number;
  windspeed: number;
  weathercode: number;
  is_day: number;
}

export interface HourlyWeather {
  time: string[];
  temperature_2m: number[];
  precipitation_probability: number[];
  relativehumidity_2m: number[];
}

export interface DailyWeather {
  time: string[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  precipitation_sum: number[];
  weathercode: number[];
}

export interface WeatherData {
  current_weather: CurrentWeather;
  hourly: HourlyWeather;
  daily: DailyWeather;
  latitude: number;
  longitude: number;
}

export interface CityCoords {
  lat: number;
  lon: number;
  displayName: string;
}

// ── Description lisible du code météo WMO ──────────────────────
export function getWeatherDescription(code: number): string {
  if (code === 0) return "Ciel dégagé";
  if (code <= 2) return "Partiellement nuageux";
  if (code === 3) return "Couvert";
  if (code <= 49) return "Brouillard";
  if (code <= 59) return "Bruine";
  if (code <= 69) return "Pluie";
  if (code <= 79) return "Neige";
  if (code <= 82) return "Averses";
  if (code <= 84) return "Averses de neige";
  if (code <= 99) return "Orage";
  return "Inconnu";
}

// ── Emoji météo selon le code WMO ──────────────────────────────
export function getWeatherEmoji(code: number, isDay = 1): string {
  if (code === 0) return isDay ? "☀️" : "🌙";
  if (code <= 2) return isDay ? "⛅" : "🌤️";
  if (code === 3) return "☁️";
  if (code <= 49) return "🌫️";
  if (code <= 69) return "🌧️";
  if (code <= 79) return "❄️";
  if (code <= 82) return "🌦️";
  if (code <= 99) return "⛈️";
  return "🌡️";
}

// ── Appel Open-Meteo (gratuit, sans clé API) ───────────────────
export async function getWeatherByCoords(
  lat: number,
  lon: number
): Promise<WeatherData> {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    current_weather: "true",
    hourly: "temperature_2m,relativehumidity_2m,precipitation_probability",
    daily: "temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode",
    timezone: "Africa/Porto-Novo",
    forecast_days: "7",
  });

  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!res.ok) throw new Error("Erreur lors de la récupération de la météo");
  return res.json();
}

// ── Geocoder Nominatim : ville béninoise → coordonnées GPS ─────
export async function getCityCoords(cityName: string): Promise<CityCoords> {
  const params = new URLSearchParams({
    q: `${cityName}, Bénin`,
    format: "json",
    limit: "1",
  });

  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?${params}`,
    { headers: { "Accept-Language": "fr" } }
  );

  if (!res.ok) throw new Error("Erreur geocoder");

  const data = await res.json();
  if (!data || data.length === 0)
    throw new Error(`Ville introuvable : ${cityName}`);

  return {
    lat: parseFloat(data[0].lat),
    lon: parseFloat(data[0].lon),
    displayName: data[0].display_name,
  };
}

// ── Coordonnées par défaut : Cotonou ───────────────────────────
export const DEFAULT_COORDS = { lat: 6.3703, lon: 2.3912, city: "Cotonou" };

// ── Extraire la ville depuis l'adresse stockée en BDD ──────────
// L'adresse est souvent "Quartier, Ville" ou juste "Ville"
export function extractCityFromAdresse(adresse: string): string {
  if (!adresse) return DEFAULT_COORDS.city;
  // On prend le dernier segment après la virgule s'il existe
  const parts = adresse.split(",").map((s) => s.trim());
  return parts[parts.length - 1] || DEFAULT_COORDS.city;
}