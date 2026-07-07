import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapPin,
  Phone,
  Mail,
  Send,
  CheckCircle,
  Clock,
  MessageSquare,
  Users,
  Leaf,
} from "lucide-react";
import TopBar from "../../components/layouts/Topbar";
import TopBarMarket from "../../components/layouts/TopbarMarket";
import Footer from "../../components/layouts/Footer";
import { useAuthStore } from "../../store/authStore";

// ─── Types ────────────────────────────────────────────────────────────────────

interface FormData {
  nom: string;
  email: string;
  sujet: string;
  message: string;
}

interface FormErrors {
  nom?: string;
  email?: string;
  sujet?: string;
  message?: string;
}

// ─── Données de contact ───────────────────────────────────────────────────────

const infos = [
  {
    icon: <MapPin size={20} className="text-[#2d6a2d]" />,
    label: "Adresse",
    value: "Cotonou, Bénin",
    sub: "Quartier Cadjehoun, Rue 12.345",
  },
  {
    icon: <Phone size={20} className="text-[#2d6a2d]" />,
    label: "Téléphone",
    value: "+229 01 46 07 37 43",
    sub: "Lun – Ven, 8h – 18h",
  },
  {
    icon: <Mail size={20} className="text-[#2d6a2d]" />,
    label: "Email",
    value: "contact@agrobenin.bj",
    sub: "Réponse sous 24h",
  },
  {
    icon: <Clock size={20} className="text-[#2d6a2d]" />,
    label: "Horaires",
    value: "Lun – Ven : 8h – 18h",
    sub: "Sam : 9h – 13h",
  },
];

const faqs = [
  {
    q: "Comment créer un compte producteur ?",
    a: "Cliquez sur « S'inscrire », choisissez le rôle Producteur, renseignez vos informations et attendez la validation de l'équipe AgroBenin.",
  },
  {
    q: "Comment passer une commande ?",
    a: "Parcourez la Marketplace, sélectionnez un produit, choisissez la quantité et confirmez votre commande. Le paiement s'effectue via Mobile Money.",
  },
  {
    q: "Combien de temps pour valider mon compte ?",
    a: "La validation prend généralement 24 à 48h ouvrées après soumission de vos documents.",
  },
  {
    q: "Comment contacter un producteur ?",
    a: "Une fois votre commande passée, vous pouvez échanger directement via la messagerie intégrée à la plateforme.",
  },
];

// ─── Composant principal ──────────────────────────────────────────────────────

export default function Contact() {
  const navigate = useNavigate();
  const {isAuthenticated } = useAuthStore();
  const connected = isAuthenticated();

  const [form, setForm] = useState<FormData>({
    nom: "",
    email: "",
    sujet: "",
    message: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // ── Validation ──────────────────────────────────────────────────────────────

  const validate = (): boolean => {
    const e: FormErrors = {};
    if (!form.nom.trim()) e.nom = "Le nom est requis.";
    if (!form.email.trim()) {
      e.email = "L'email est requis.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = "Adresse email invalide.";
    }
    if (!form.sujet.trim()) e.sujet = "Le sujet est requis.";
    if (!form.message.trim()) {
      e.message = "Le message est requis.";
    } else if (form.message.trim().length < 20) {
      e.message = "Le message doit contenir au moins 20 caractères.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Soumission ──────────────────────────────────────────────────────────────

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    // Simulation d'envoi (à remplacer par un appel API réel)
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 1200);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  // ── Rendu ───────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen flex flex-col font-sans bg-white">
      {connected ? <TopBarMarket /> : <TopBar />}

      {/* ── Hero ── */}
      <section className="bg-[#F1F9F1] px-4 sm:px-8 md:px-20 py-10 md:py-14">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 bg-[#2d6a2d]/10 text-[#2d6a2d] text-xs font-semibold px-3 py-1.5 rounded-full mb-4">
            <Leaf size={13} /> AgroBenin — Support
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 leading-tight mb-4">
            Contactez-nous
          </h1>
          <p className="text-gray-600 text-base leading-relaxed max-w-xl">
            Une question, un problème ou une suggestion ? Notre équipe est là
            pour vous aider. Remplissez le formulaire ou utilisez nos
            coordonnées directes.
          </p>
        </div>
      </section>

      {/* ── Stats rapides ── */}
      <section className="bg-white border-b border-gray-100 px-4 sm:px-8 md:px-20 py-4 md:py-6">
        <div className="flex flex-wrap gap-8">
          {[
            { icon: <Clock size={16} />, label: "Réponse sous 24h" },
            { icon: <MessageSquare size={16} />, label: "Support dédié" },
            { icon: <Users size={16} />, label: "Équipe locale" },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2 text-sm text-gray-500">
              <span className="text-[#2d6a2d]">{item.icon}</span>
              {item.label}
            </div>
          ))}
        </div>
      </section>

      {/* ── Contenu principal ── */}
      <main className="flex-grow px-4 sm:px-6 md:px-10 lg:px-20 py-8 md:py-14">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-12">

          {/* ── Colonne gauche : infos + FAQ ── */}
          <div className="lg:col-span-2 flex flex-col gap-8">

            {/* Cartes d'info */}
            <div>
              <h2 className="text-lg font-extrabold text-gray-900 mb-5">
                Nos coordonnées
              </h2>
              <div className="flex flex-col gap-4">
                {infos.map((info) => (
                  <div
                    key={info.label}
                    className="flex items-start gap-4 p-4 bg-[#F1F9F1] rounded-xl border border-[#c8e6c8]"
                  >
                    <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center flex-shrink-0 shadow-sm">
                      {info.icon}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                        {info.label}
                      </p>
                      <p className="text-sm font-bold text-gray-800 mt-0.5">
                        {info.value}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">{info.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Réseaux sociaux */}
            <div>
              <h2 className="text-lg font-extrabold text-gray-900 mb-4">
                Suivez-nous
              </h2>
              <div className="flex gap-3">
                {/* Facebook */}
                <a
                  href="https://www.facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-10 h-10 rounded-xl bg-[#F1F9F1] border border-[#c8e6c8] flex items-center justify-center text-[#2d6a2d] hover:bg-[#2d6a2d] hover:text-white transition"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>
                {/* Instagram */}
                <a
                  href="https://www.instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-10 h-10 rounded-xl bg-[#F1F9F1] border border-[#c8e6c8] flex items-center justify-center text-[#2d6a2d] hover:bg-[#2d6a2d] hover:text-white transition"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.667.072 4.947.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.667-.014 4.947-.072 4.358-.2 6.78-2.618 6.98-6.98.058-1.281.072-1.689.072-4.948 0-3.259-.014-3.667-.072-4.947-.2-4.358-2.618-6.78-6.98-6.98-1.281-.058-1.689-.072-4.948-.072zM12 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                  </svg>
                </a>
                {/* WhatsApp */}
                <a
                  href="https://www.whatsapp.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="w-10 h-10 rounded-xl bg-[#F1F9F1] border border-[#c8e6c8] flex items-center justify-center text-[#2d6a2d] hover:bg-[#2d6a2d] hover:text-white transition"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* ── Colonne droite : formulaire ── */}
          <div className="lg:col-span-3">
            <h2 className="text-lg font-extrabold text-gray-900 mb-6">
              Envoyer un message
            </h2>

            {submitted ? (
              /* ── Confirmation ── */
              <div className="flex flex-col items-center justify-center text-center py-16 px-8 bg-[#F1F9F1] rounded-2xl border border-[#c8e6c8]">
                <div className="w-16 h-16 rounded-full bg-[#2d6a2d]/10 flex items-center justify-center mb-5">
                  <CheckCircle size={32} className="text-[#2d6a2d]" />
                </div>
                <h3 className="text-xl font-extrabold text-gray-900 mb-2">
                  Message envoyé !
                </h3>
                <p className="text-sm text-gray-500 max-w-sm leading-relaxed mb-6">
                  Merci pour votre message. Notre équipe vous répondra dans les
                  24 heures ouvrées.
                </p>
                <button
                  onClick={() => {
                    setSubmitted(false);
                    setForm({ nom: "", email: "", sujet: "", message: "" });
                  }}
                  className="px-6 py-2.5 bg-[#2d6a2d] text-white text-sm font-semibold rounded-md hover:bg-[#245224] transition"
                >
                  Envoyer un autre message
                </button>
              </div>
            ) : (
              /* ── Formulaire ── */
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Nom */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-gray-700">
                      Nom complet <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="nom"
                      value={form.nom}
                      onChange={handleChange}
                      placeholder="Ex : Kofi Mensah"
                      className={`px-4 py-2.5 text-sm border rounded-xl outline-none transition focus:ring-2 focus:ring-[#2d6a2d]/20 focus:border-[#2d6a2d] ${
                        errors.nom
                          ? "border-red-400 bg-red-50"
                          : "border-gray-200 bg-white"
                      }`}
                    />
                    {errors.nom && (
                      <p className="text-xs text-red-500">{errors.nom}</p>
                    )}
                  </div>

                  {/* Email */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-gray-700">
                      Adresse email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="Ex : kofi@email.com"
                      className={`px-4 py-2.5 text-sm border rounded-xl outline-none transition focus:ring-2 focus:ring-[#2d6a2d]/20 focus:border-[#2d6a2d] ${
                        errors.email
                          ? "border-red-400 bg-red-50"
                          : "border-gray-200 bg-white"
                      }`}
                    />
                    {errors.email && (
                      <p className="text-xs text-red-500">{errors.email}</p>
                    )}
                  </div>
                </div>

                {/* Sujet */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-700">
                    Sujet <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="sujet"
                    value={form.sujet}
                    onChange={handleChange}
                    className={`px-4 py-2.5 text-sm border rounded-xl outline-none transition focus:ring-2 focus:ring-[#2d6a2d]/20 focus:border-[#2d6a2d] bg-white ${
                      errors.sujet ? "border-red-400 bg-red-50" : "border-gray-200"
                    }`}
                  >
                    <option value="">Sélectionnez un sujet</option>
                    <option value="Problème technique">Problème technique</option>
                    <option value="Compte et inscription">Compte et inscription</option>
                    <option value="Commande et paiement">Commande et paiement</option>
                    <option value="Partenariat">Partenariat</option>
                    <option value="Autre">Autre</option>
                  </select>
                  {errors.sujet && (
                    <p className="text-xs text-red-500">{errors.sujet}</p>
                  )}
                </div>

                {/* Message */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-700">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="message"
                    value={form.message}
                    onChange={handleChange}
                    rows={5}
                    placeholder="Décrivez votre demande en détail..."
                    className={`px-4 py-2.5 text-sm border rounded-xl outline-none transition resize-none focus:ring-2 focus:ring-[#2d6a2d]/20 focus:border-[#2d6a2d] ${
                      errors.message
                        ? "border-red-400 bg-red-50"
                        : "border-gray-200 bg-white"
                    }`}
                  />
                  <div className="flex items-center justify-between">
                    {errors.message ? (
                      <p className="text-xs text-red-500">{errors.message}</p>
                    ) : (
                      <span />
                    )}
                    <p className="text-xs text-gray-400 ml-auto">
                      {form.message.length} caractère{form.message.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>

                {/* Bouton */}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center justify-center gap-2 px-6 py-3 bg-[#2d6a2d] hover:bg-[#245224] disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                      Envoi en cours…
                    </>
                  ) : (
                    <>
                      <Send size={15} />
                      Envoyer le message
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      {/* ── FAQ ── */}
      <section className="bg-[#F1F9F1] px-4 sm:px-8 md:px-20 py-10 md:py-14">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl font-extrabold text-gray-900 mb-2 text-center">
            Questions fréquentes
          </h2>
          <div className="w-12 h-1 bg-[#2d6a2d] mx-auto mb-8 rounded-full" />

          <div className="flex flex-col gap-3">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="bg-white rounded-xl border border-gray-100 overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between px-5 py-4 text-left"
                >
                  <span className="text-sm font-semibold text-gray-800">
                    {faq.q}
                  </span>
                  <span
                    className={`text-[#2d6a2d] transition-transform duration-200 flex-shrink-0 ml-4 ${
                      openFaq === i ? "rotate-45" : ""
                    }`}
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 4v16m8-8H4"
                      />
                    </svg>
                  </span>
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-4 text-sm text-gray-500 leading-relaxed border-t border-gray-50 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA bas de page ── */}
      <section className="py-10 md:py-14 px-4 sm:px-8 md:px-20 bg-white text-center">
        <h2 className="text-xl font-extrabold text-gray-900 mb-3">
          Prêt à rejoindre AgroBenin ?
        </h2>
        <p className="text-sm text-gray-500 mb-6 max-w-md mx-auto">
          Rejoignez des centaines de producteurs et acheteurs qui font confiance
          à notre plateforme.
        </p>
        <div className="flex justify-center gap-4">
          <button
            onClick={() => navigate("/marketplace")}
            className="px-6 py-2.5 border-2 border-[#2d6a2d] text-[#2d6a2d] font-semibold text-sm rounded-md hover:bg-[#2d6a2d] hover:text-white transition"
          >
            Visiter la Marketplace
          </button>
          {!connected && (
            <button
              onClick={() => navigate("/register")}
              className="px-6 py-2.5 bg-[#2d6a2d] text-white font-semibold text-sm rounded-md hover:bg-[#245224] transition"
            >
              S'inscrire
            </button>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
