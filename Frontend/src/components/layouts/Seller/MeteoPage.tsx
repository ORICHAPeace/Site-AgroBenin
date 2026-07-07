// src/pages/Seller/MeteoPage.tsx

import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Search, MapPin, Wind, Droplets,
  Thermometer, CloudRain, RefreshCw,
} from "lucide-react";
import TopBarSeller from "./TopbarSeller";
import Footer from "../Footer";
import { departements } from "../../../data/benin";
import {
  getWeatherByCoords,
  getCityCoords,
  getWeatherEmoji,
  getWeatherDescription,
  DEFAULT_COORDS,
  type WeatherData,
} from "../../../services/weatherService";
import { useAuthStore } from "../../../store/authStore";
import { extractCityFromAdresse } from "../../../services/weatherService";

// ── Liste plate de toutes les villes du Bénin ─────────────────
const toutesLesVilles: string[] = [
  ...Object.values(departements).flat(),
  "Cotonou",
].sort();

// ── Jours en français ─────────────────────────────────────────
const JOURS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];

function formatDay(dateStr: string): string {
  const d = new Date(dateStr);
  return JOURS[d.getDay()];
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

// ── Composant carte prévision journalière ─────────────────────
const DayCard: React.FC<{
  date: string;
  weathercode: number;
  tempMax: number;
  tempMin: number;
  precipitation: number;
  isToday: boolean;
}> = ({ date, weathercode, tempMax, tempMin, precipitation, isToday }) => (
  <div
    className={`flex flex-col items-center rounded-xl p-3 text-center transition-all ${
      isToday
        ? "bg-[#2d6a2d] text-white shadow-md"
        : "bg-white border border-gray-100 text-gray-700 hover:border-[#2d6a2d]/30"
    }`}
  >
    <span className={`text-xs font-semibold ${isToday ? "text-white/80" : "text-gray-400"}`}>
      {isToday ? "Aujourd'hui" : formatDay(date)}
    </span>
    <span className={`text-[10px] mt-0.5 ${isToday ? "text-white/60" : "text-gray-300"}`}>
      {formatDate(date)}
    </span>
    <span className="text-3xl my-2">{getWeatherEmoji(weathercode)}</span>
    <span className="text-sm font-bold">{Math.round(tempMax)}°</span>
    <span className={`text-xs ${isToday ? "text-white/70" : "text-gray-400"}`}>
      {Math.round(tempMin)}°
    </span>
    {precipitation > 0 && (
      <div className={`flex items-center gap-0.5 mt-1 text-[10px] ${isToday ? "text-blue-200" : "text-blue-400"}`}>
        <CloudRain size={10} />
        <span>{precipitation.toFixed(1)}mm</span>
      </div>
    )}
  </div>
);

// ── Composant stat card ────────────────────────────────────────
const StatCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}> = ({ icon, label, value, sub }) => (
  <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-center gap-3">
    <div className="w-10 h-10 rounded-full bg-[#2d6a2d]/10 flex items-center justify-center text-[#2d6a2d] flex-shrink-0">
      {icon}
    </div>
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-base font-bold text-gray-800">{value}</p>
      {sub && <p className="text-[10px] text-gray-400">{sub}</p>}
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────────
const MeteoPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [city, setCity] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Charger météo pour une ville ──────────────────────────
  const loadWeather = useCallback(async (cityName: string) => {
    setError(null);
    try {
      let lat = DEFAULT_COORDS.lat;
      let lon = DEFAULT_COORDS.lon;

      if (cityName !== DEFAULT_COORDS.city) {
        const coords = await getCityCoords(cityName);
        lat = coords.lat;
        lon = coords.lon;
      }

      const data = await getWeatherByCoords(lat, lon);
      setWeather(data);
      setCity(cityName);
    } catch {
      setError(`Impossible de charger la météo pour "${cityName}". Veuillez réessayer.`);
    }
  }, []);

  // ── Chargement initial : ville du profil vendeur ──────────
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      const adresse = (user as any)?.adresse ?? "";
      const cityName = extractCityFromAdresse(adresse);
      await loadWeather(cityName);
      setLoading(false);
    };
    init();
  }, [user, loadWeather]);

  // ── Suggestions de villes en temps réel ──────────────────
  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const q = searchQuery.toLowerCase();
    setSuggestions(
      toutesLesVilles.filter((v) => v.toLowerCase().startsWith(q)).slice(0, 6)
    );
  }, [searchQuery]);

  // ── Sélection d'une ville ─────────────────────────────────
  const handleSelectCity = async (selectedCity: string) => {
    setSearchQuery("");
    setSuggestions([]);
    setRefreshing(true);
    await loadWeather(selectedCity);
    setRefreshing(false);
  };

  // ── Rafraîchir ────────────────────────────────────────────
  const handleRefresh = async () => {
    setRefreshing(true);
    await loadWeather(city);
    setRefreshing(false);
  };

  // ── Heure actuelle pour l'humidité ────────────────────────
  const currentHour = new Date().getHours();
  const humidity = weather?.hourly.relativehumidity_2m[currentHour] ?? "--";
  const precipProb = weather?.hourly.precipitation_probability[currentHour] ?? 0;

  // ─────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <TopBarSeller />

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">

        {/* ── Header ── */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate("/seller/dashboard")}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-white border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft size={18} className="text-gray-600" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-gray-800">Météo Agricole</h1>
            <p className="text-xs text-gray-400">Prévisions pour le Bénin</p>
          </div>
        </div>

        {/* ── Barre de recherche ── */}
        <div className="relative mb-6">
          <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-4 py-3 shadow-sm focus-within:border-[#2d6a2d] transition-colors">
            <Search size={16} className="text-gray-400 flex-shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une ville du Bénin..."
              className="flex-1 text-sm outline-none bg-transparent text-gray-700 placeholder-gray-400"
            />
            {searchQuery && (
              <button
                onClick={() => { setSearchQuery(""); setSuggestions([]); }}
                className="text-gray-400 hover:text-gray-600 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Suggestions dropdown */}
          {suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-xl mt-1 shadow-lg z-20 overflow-hidden">
              {suggestions.map((v) => (
                <button
                  key={v}
                  onClick={() => handleSelectCity(v)}
                  className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-[#2d6a2d]/5 hover:text-[#2d6a2d] flex items-center gap-2 transition-colors"
                >
                  <MapPin size={13} className="text-gray-400" />
                  {v}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Loading ── */}
        {loading && (
          <div className="space-y-4 animate-pulse">
            <div className="h-48 bg-gray-200 rounded-2xl" />
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="h-28 bg-gray-200 rounded-xl" />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 bg-gray-200 rounded-xl" />
              ))}
            </div>
          </div>
        )}

        {/* ── Erreur ── */}
        {!loading && error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              onClick={handleRefresh}
              className="mt-2 text-xs text-red-500 underline hover:text-red-700"
            >
              Réessayer
            </button>
          </div>
        )}

        {/* ── Contenu météo ── */}
        {!loading && !error && weather && (
          <div className="space-y-4">

            {/* Carte principale */}
            <div className="bg-gradient-to-br from-[#2d6a2d] to-[#3d8b3d] rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
              {/* Cercle déco */}
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full" />
              <div className="absolute -bottom-6 -left-6 w-28 h-28 bg-white/5 rounded-full" />

              <div className="relative z-10">
                {/* Ville + refresh */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-1.5">
                    <MapPin size={14} className="opacity-80" />
                    <span className="text-sm font-semibold opacity-90">{city}</span>
                  </div>
                  <button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                  >
                    <RefreshCw
                      size={14}
                      className={`opacity-80 ${refreshing ? "animate-spin" : ""}`}
                    />
                  </button>
                </div>

                {/* Température + emoji */}
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-7xl font-bold leading-none">
                      {Math.round(weather.current_weather.temperature)}°
                    </div>
                    <div className="text-base opacity-90 mt-2">
                      {getWeatherDescription(weather.current_weather.weathercode)}
                    </div>
                    <div className="text-sm opacity-70 mt-1">
                      ↑ {Math.round(weather.daily.temperature_2m_max[0])}°
                      &nbsp;&nbsp;
                      ↓ {Math.round(weather.daily.temperature_2m_min[0])}°
                    </div>
                  </div>
                  <span className="text-8xl leading-none">
                    {getWeatherEmoji(
                      weather.current_weather.weathercode,
                      weather.current_weather.is_day
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Prévisions 7 jours */}
            <div>
              <h2 className="text-sm font-semibold text-gray-500 mb-2 px-1">
                Prévisions 7 jours
              </h2>
              <div className="grid grid-cols-7 gap-1.5">
                {weather.daily.time.map((date, i) => (
                  <DayCard
                    key={date}
                    date={date}
                    weathercode={weather.daily.weathercode[i]}
                    tempMax={weather.daily.temperature_2m_max[i]}
                    tempMin={weather.daily.temperature_2m_min[i]}
                    precipitation={weather.daily.precipitation_sum[i]}
                    isToday={i === 0}
                  />
                ))}
              </div>
            </div>

            {/* Stats détaillées */}
            <div>
              <h2 className="text-sm font-semibold text-gray-500 mb-2 px-1">
                Conditions actuelles
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <StatCard
                  icon={<Wind size={18} />}
                  label="Vent"
                  value={`${Math.round(weather.current_weather.windspeed)} km/h`}
                />
                <StatCard
                  icon={<Droplets size={18} />}
                  label="Humidité"
                  value={`${humidity}%`}
                  sub="Humidité relative"
                />
                <StatCard
                  icon={<CloudRain size={18} />}
                  label="Pluie aujourd'hui"
                  value={`${weather.daily.precipitation_sum[0].toFixed(1)} mm`}
                  sub={`${precipProb}% de probabilité`}
                />
                <StatCard
                  icon={<Thermometer size={18} />}
                  label="Ressenti min/max"
                  value={`${Math.round(weather.daily.temperature_2m_min[0])}° / ${Math.round(weather.daily.temperature_2m_max[0])}°`}
                  sub="Températures du jour"
                />
              </div>
            </div>

            {/* Source */}
            <p className="text-center text-[10px] text-gray-300 pb-2">
              Données : Open-Meteo.com · Mise à jour en temps réel
            </p>

          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default MeteoPage;