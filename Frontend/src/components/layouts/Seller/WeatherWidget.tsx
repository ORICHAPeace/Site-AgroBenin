// src/components/layouts/Seller/WeatherWidget.tsx

import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Wind, Droplets, ChevronRight, MapPin } from "lucide-react";
import {
  getWeatherByCoords,
  getCityCoords,
  getWeatherEmoji,
  getWeatherDescription,
  extractCityFromAdresse,
  DEFAULT_COORDS,
  type WeatherData,
} from "../../../services/weatherService";
import { useAuthStore } from "../../../store/authStore";

const WeatherWidget: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [city, setCity] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchWeather = async () => {
      setLoading(true);
      setError(false);

      try {
        // 1. Extraire la ville depuis le profil vendeur
        const adresse = (user as any)?.adresse ?? "";
        const cityName = extractCityFromAdresse(adresse);

        let lat = DEFAULT_COORDS.lat;
        let lon = DEFAULT_COORDS.lon;
        let resolvedCity = DEFAULT_COORDS.city;

        // 2. Geocoder la ville si différente du fallback
        if (cityName !== DEFAULT_COORDS.city) {
          try {
            const coords = await getCityCoords(cityName);
            lat = coords.lat;
            lon = coords.lon;
            resolvedCity = cityName;
          } catch {
            // Ville non trouvée → fallback Cotonou
            resolvedCity = DEFAULT_COORDS.city;
          }
        }

        // 3. Récupérer la météo
        const data = await getWeatherByCoords(lat, lon);
        setWeather(data);
        setCity(resolvedCity);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchWeather();
  }, [user]);

  // ── Skeleton loading ────────────────────────────────────────
  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-3 w-24 bg-gray-200 rounded" />
            <div className="h-8 w-16 bg-gray-200 rounded" />
            <div className="h-3 w-32 bg-gray-200 rounded" />
          </div>
          <div className="h-14 w-14 bg-gray-200 rounded-full" />
        </div>
        <div className="mt-3 flex gap-4">
          <div className="h-3 w-20 bg-gray-200 rounded" />
          <div className="h-3 w-20 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  // ── Erreur ──────────────────────────────────────────────────
  if (error || !weather) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <p className="text-sm text-gray-400 text-center">
          Météo indisponible pour le moment
        </p>
      </div>
    );
  }

  const { current_weather, daily } = weather;
  const emoji = getWeatherEmoji(current_weather.weathercode, current_weather.is_day);
  const description = getWeatherDescription(current_weather.weathercode);

  // Humidité : on prend la valeur de l'heure actuelle
  const currentHour = new Date().getHours();
  const humidity = weather.hourly.relativehumidity_2m[currentHour] ?? "--";

  // Min / Max du jour (index 0 = aujourd'hui)
  const tempMax = Math.round(daily.temperature_2m_max[0]);
  const tempMin = Math.round(daily.temperature_2m_min[0]);

  return (
    <button
      onClick={() => navigate("/seller/meteo")}
      className="w-full text-left bg-gradient-to-br from-[#2d6a2d] to-[#3d8b3d] rounded-2xl shadow-sm p-4 text-white hover:shadow-md transition-shadow duration-200 group"
    >
      {/* Ligne du haut */}
      <div className="flex items-start justify-between">
        <div>
          {/* Ville */}
          <div className="flex items-center gap-1 mb-1">
            <MapPin size={12} className="opacity-80" />
            <span className="text-xs opacity-80 font-medium">{city}</span>
          </div>

          {/* Température principale */}
          <div className="text-4xl font-bold leading-none">
            {Math.round(current_weather.temperature)}°C
          </div>

          {/* Description */}
          <div className="text-sm opacity-90 mt-1">{description}</div>

          {/* Min / Max */}
          <div className="text-xs opacity-70 mt-0.5">
            ↑ {tempMax}° &nbsp; ↓ {tempMin}°
          </div>
        </div>

        {/* Emoji météo + flèche */}
        <div className="flex flex-col items-end gap-2">
          <span className="text-5xl leading-none">{emoji}</span>
          <div className="flex items-center gap-0.5 text-xs opacity-70 group-hover:opacity-100 transition-opacity">
            <span>Voir détails</span>
            <ChevronRight size={12} />
          </div>
        </div>
      </div>

      {/* Séparateur */}
      <div className="border-t border-white/20 my-3" />

      {/* Vent + Humidité */}
      <div className="flex items-center gap-5 text-xs">
        <div className="flex items-center gap-1.5">
          <Wind size={13} className="opacity-80" />
          <span className="opacity-90">{Math.round(current_weather.windspeed)} km/h</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Droplets size={13} className="opacity-80" />
          <span className="opacity-90">{humidity}% humidité</span>
        </div>
      </div>
    </button>
  );
};

export default WeatherWidget;