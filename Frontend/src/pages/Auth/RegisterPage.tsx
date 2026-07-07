import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../../components/ui/AuthLayout";
import InputField from "../../components/ui/InputField";
import PhoneInput from "../../components/ui/PhoneInput";
import { register } from "../../services/auth.service";

type Role = "acheteur" | "producteur" | "";

interface FormState {
  nom: string;
  prenom: string;
  telephone: string;
  dateNaissance: string;
  role: Role;
  password: string;
  /** Photo de profil — optionnelle, modifiable après inscription */
  photo: string;
  /** Selfie de vérification d'identité — requis pour les producteurs */
  photoVerification: string;
  carteIdentite: string;
}

interface FormErrors {
  nom?: string;
  prenom?: string;
  telephone?: string;
  dateNaissance?: string;
  role?: string;
  password?: string;
  photoVerification?: string;
  carteIdentite?: string;
}

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>({
    nom: "",
    prenom: "",
    telephone: "",
    dateNaissance: "",
    role: "",
    password: "",
    photo: "",
    photoVerification: "",
    carteIdentite: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [roleOpen, setRoleOpen] = useState(false);
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!form.nom) newErrors.nom = "Le nom est requis";
    if (!form.prenom) newErrors.prenom = "Le prénom est requis";
    if (!form.telephone || form.telephone === "229" || form.telephone.length < 13)
      newErrors.telephone = "Numéro invalide — 10 chiffres requis après +229";
    if (!form.dateNaissance) newErrors.dateNaissance = "La date de naissance est requise";
    if (!form.role) newErrors.role = "Veuillez choisir une option";
    if (!form.password) newErrors.password = "Le mot de passe est requis";
    else if (form.password.length < 6) newErrors.password = "Minimum 6 caractères";
    if (form.role === "producteur" && !form.photoVerification)
      newErrors.photoVerification = "Un selfie est requis pour vérifier votre identité";
    if (form.role === "producteur" && !form.carteIdentite)
      newErrors.carteIdentite = "La photo de la carte d'identité est requise";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;

    setLoading(true);
    try {
      const data = await register({
        nom: form.nom,
        prenom: form.prenom,
        telephone: form.telephone,
        dateNaissance: form.dateNaissance,
        password: form.password,
        role: form.role as "acheteur" | "producteur",
        // photo de profil : vide à l'inscription, le producteur la définira dans son profil
        photo: undefined,
        photoVerification: form.photoVerification || undefined,
        carteIdentite: form.carteIdentite || undefined,
      });
      navigate("/verify-otp", { state: { userId: data.userId } });
    } catch (err: any) {
      setApiError(err.response?.data?.message ?? "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  const roleLabels: Record<"acheteur" | "producteur", string> = {
    acheteur: "ACHETER",
    producteur: "VENDRE",
  };

  const handleFileUpload = (field: "photo" | "photoVerification" | "carteIdentite") => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setForm((p) => ({ ...p, [field]: reader.result as string }));
    reader.readAsDataURL(file);
  };

  const PhotoUpload = ({
    label, hint, field, accept, error,
  }: {
    label: string; hint: string; field: "photo" | "photoVerification" | "carteIdentite"; accept: string; error?: string;
  }) => (
    <div className="mb-5">
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <label className={`flex flex-col items-center justify-center w-full h-36 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-50 transition overflow-hidden ${
        error ? "border-red-400 bg-red-50" : "border-gray-300 bg-gray-50"
      }`}>
        {form[field] ? (
          <img src={form[field]} alt={label} className="h-full w-full object-cover" />
        ) : (
          <div className="flex flex-col items-center justify-center text-gray-400 px-4 text-center">
            <svg className="w-8 h-8 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="text-sm font-medium">Cliquez pour choisir</span>
            <span className="text-xs mt-1 text-gray-400">{hint}</span>
          </div>
        )}
        <input type="file" accept={accept} className="hidden" onChange={handleFileUpload(field)} />
      </label>
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );

  return (
    <AuthLayout
      onGoLogin={() => navigate("/login")}
      onGoRegister={() => navigate("/register")}
      activeTab="register"
    >
      <h1 className="text-3xl font-bold text-green-700 mb-6">Inscription</h1>
      <form onSubmit={handleSubmit} noValidate>
        <InputField
          label="Nom"
          placeholder="Entrez votre nom"
          value={form.nom}
          onChange={set("nom")}
          error={errors.nom}
        />
        <InputField
          label="Prénom"
          placeholder="Entrez votre prénom"
          value={form.prenom}
          onChange={set("prenom")}
          error={errors.prenom}
        />
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
          <PhoneInput
            value={form.telephone}
            onChange={(val) => setForm((prev) => ({ ...prev, telephone: val }))}
            error={errors.telephone}
          />
        </div>
        <InputField
          label="Date de naissance"
          type="date"
          placeholder="jj-mm-aaaa"
          value={form.dateNaissance}
          onChange={set("dateNaissance")}
          error={errors.dateNaissance}
        />

        {/* Sélecteur de rôle custom */}
        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Que voulez vous faire sur la plateforme ?
          </label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setRoleOpen(!roleOpen)}
              className={`w-full px-4 py-3 border rounded-lg text-left font-semibold focus:outline-none focus:ring-2 focus:ring-green-500 flex justify-between items-center transition ${
                errors.role ? "border-red-400" : "border-gray-300"
              } ${form.role === "" ? "text-gray-400" : "text-gray-800"}`}
            >
              {form.role === "" ? "Choisir" : roleLabels[form.role as "acheteur" | "producteur"]}
              <span className="text-gray-500">{roleOpen ? "▲" : "▼"}</span>
            </button>
            {roleOpen && (
              <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-lg shadow-md mt-1">
                {(["producteur", "acheteur"] as ("acheteur" | "producteur")[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => { setForm((p) => ({ ...p, role: r })); setRoleOpen(false); }}
                    className={`w-full text-left px-4 py-3 font-semibold hover:bg-green-50 transition ${
                      form.role === r ? "text-green-700 bg-green-50" : "text-gray-800"
                    }`}
                  >
                    {roleLabels[r]}
                  </button>
                ))}
              </div>
            )}
          </div>
          {errors.role && <p className="text-red-500 text-xs mt-1">{errors.role}</p>}
        </div>

        {/* Champs photo uniquement pour producteur */}
        {form.role === "producteur" && (
          <>
            <PhotoUpload
              label="Selfie de vérification d'identité"
              hint="Photo claire de votre visage — uniquement pour vérification par l'admin, ne sera pas affichée sur votre profil"
              field="photoVerification"
              accept="image/*"
              error={errors.photoVerification}
            />
            <PhotoUpload
              label="Photo de votre carte d'identité"
              hint="Recto de la carte bien lisible — JPG, PNG"
              field="carteIdentite"
              accept="image/*,.pdf"
              error={errors.carteIdentite}
            />
          </>
        )}

        <InputField
          label="Créer un mot de passe"
          type="password"
          placeholder="••••••••••"
          value={form.password}
          onChange={set("password")}
          error={errors.password}
        />

        {apiError && (
          <p className="text-red-500 text-sm mb-4">{apiError}</p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-green-600 text-white text-lg font-semibold rounded-lg hover:bg-green-700 transition mt-2 disabled:opacity-60"
        >
          {loading ? "Inscription..." : "Valider"}
        </button>
      </form>
    </AuthLayout>
  );
}

export default RegisterPage;
