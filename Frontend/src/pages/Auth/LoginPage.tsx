import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Clock } from "lucide-react";
import AuthLayout from "../../components/ui/AuthLayout";
import InputField from "../../components/ui/InputField";
import PhoneInput from "../../components/ui/PhoneInput";
import { login } from "../../services/auth.service";
import { useAuthStore } from "../../store/authStore";
import { usePanierStore } from "../../store/panierStore";

function LoginPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const { syncLocalToServer } = usePanierStore();
  const [telephone, setTelephone] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ telephone?: string; password?: string }>({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const newErrors: typeof errors = {};
    if (!telephone || telephone === "229" || telephone.length < 13)
      newErrors.telephone = "Numéro invalide — 10 chiffres requis après +229";
    if (!password) newErrors.password = "Le mot de passe est requis";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;

    setLoading(true);
    try {
      const data = await login({ telephone, password });
      setAuth(data.user, data.token);
      await syncLocalToServer();
      if (data.user.role === "acheteur")            navigate("/marketplace");
      else if (data.user.role === "producteur")     navigate("/seller/dashboard");
      else if (data.user.role === "administrateur") navigate("/admin/dashboard");
      else navigate("/");
    } catch (err: any) {
      setApiError(err.response?.data?.message ?? "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  // Détermine le style du message d'erreur selon son contenu
  const isEnAttente = apiError.toLowerCase().includes("attente");
  const isDesactive = apiError.toLowerCase().includes("vérifié") || apiError.toLowerCase().includes("verifie");

  return (
    <AuthLayout
      onGoLogin={() => navigate("/login")}
      onGoRegister={() => navigate("/register")}
      activeTab="login"
    >
      <h1 className="text-3xl font-bold text-green-700 mb-8">Connexion</h1>
      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
          <PhoneInput
            value={telephone}
            onChange={setTelephone}
            error={errors.telephone}
          />
        </div>
        <InputField
          label="Mot de passe"
          type="password"
          placeholder="••••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />

        {/* Message d'erreur enrichi */}
        {apiError && (
          isEnAttente ? (
            <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 mb-4">
              <Clock size={16} className="text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-700">Compte en attente de validation</p>
                <p className="text-xs text-amber-600 mt-0.5">
                  Votre inscription est en cours d'examen par notre équipe. Vous serez notifié sous 72 heures dès qu'elle sera validée.
                </p>
              </div>
            </div>
          ) : isDesactive ? (
            <div className="flex items-start gap-3 bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 mb-4">
              <AlertTriangle size={16} className="text-gray-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-gray-600">Compte désactivée</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Votre compte a été désactivé par notre équipe
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg px-4 py-3 mb-4">
              <AlertTriangle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-600">{apiError}</p>
            </div>
          )
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-green-600 text-white text-lg font-semibold rounded-lg hover:bg-green-700 transition mt-2 disabled:opacity-60"
        >
          {loading ? "Connexion..." : "Valider"}
        </button>
      </form>
    </AuthLayout>
  );
}

export default LoginPage;
