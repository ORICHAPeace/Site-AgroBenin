import { useRef, useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AuthLayout from "../../components/ui/AuthLayout";
import { verifyOtp } from "../../services/auth.service";

function VerifyOtpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const userId = (location.state as { userId: number } | null)?.userId;

  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  // Si on arrive sans userId, on redirige vers register
  useEffect(() => {
    if (!userId) navigate("/register");
  }, [userId, navigate]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return; // accepte seulement un chiffre
    const next = [...digits];
    next[index] = value;
    setDigits(next);
    if (value && index < 5) inputs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (pasted.length === 6) {
      setDigits(pasted.split(""));
      inputs.current[5]?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join("");
    if (code.length < 6) {
      setApiError("Entrez les 6 chiffres du code");
      return;
    }
    setApiError("");
    setLoading(true);
    try {
      await verifyOtp(userId!, code);
      setSuccess(true);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err: any) {
      setApiError(err.response?.data?.message ?? "Code invalide");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      onGoLogin={() => navigate("/login")}
      onGoRegister={() => navigate("/register")}
      activeTab="register"
    >
      <h1 className="text-3xl font-bold text-green-700 mb-3">Vérification</h1>
      <p className="text-gray-500 mb-8 text-sm">
        Un code à 6 chiffres a été envoyé par SMS sur votre téléphone.
      </p>

      {success ? (
        <div className="text-center py-8">
          <div className="text-5xl mb-4">✅</div>
          <p className="text-green-700 font-semibold text-lg">Compte vérifié !</p>
          <p className="text-gray-500 text-sm mt-1">Redirection vers la connexion...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          {/* Champs OTP */}
          <div className="flex justify-between gap-2 mb-6" onPaste={handlePaste}>
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => { inputs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className={`w-12 h-14 text-center text-2xl font-bold border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 transition ${
                  d ? "border-green-500 text-green-700" : "border-gray-300 text-gray-800"
                }`}
              />
            ))}
          </div>

          {apiError && (
            <p className="text-red-500 text-sm mb-4 text-center">{apiError}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-green-600 text-white text-lg font-semibold rounded-lg hover:bg-green-700 transition disabled:opacity-60"
          >
            {loading ? "Vérification..." : "Confirmer"}
          </button>

          <p className="text-center text-sm text-gray-500 mt-4">
            Vous n'avez pas reçu le code ?{" "}
            <button
              type="button"
              onClick={() => navigate("/register")}
              className="text-green-700 font-medium hover:underline"
            >
              Recommencer l'inscription
            </button>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}

export default VerifyOtpPage;
