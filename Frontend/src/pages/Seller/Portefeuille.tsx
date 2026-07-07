import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Wallet, ArrowDownLeft, ArrowUpRight, Clock,
  CheckCircle, Loader2, AlertCircle,
  TrendingUp, ShoppingBag,
} from "lucide-react";
import TopBarSeller from "../../components/layouts/Seller/TopbarSeller";
import Footer from "../../components/layouts/Footer";
import { useAuthStore } from "../../store/authStore";
import api from "../../services/api";
import PhoneInput from "../../components/ui/PhoneInput";

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
interface Mouvement {
  id: number;
  type: "credit" | "debit";
  montant: number;
  description: string;
  telephone?: string;
  commandeId?: number;
  createdAt: string;
}

interface PortefeuilleData {
  solde: number;
  fondsEnAttente: number;
  retraitMinimum: number;
  commissionRate: number;
  mouvements: Mouvement[];
}

// ─────────────────────────────────────────────
// Modale de retrait
// ─────────────────────────────────────────────
const RetraitModal: React.FC<{
  solde: number;
  minimum: number;
  telephone: string;
  onClose: () => void;
  onSuccess: () => void;
}> = ({ solde, minimum, telephone, onClose, onSuccess }) => {
  const [montant, setMontant] = useState("");
  const [tel, setTel]         = useState(telephone);
  const [loading, setLoading] = useState(false);
  const [erreur, setErreur]   = useState("");
  const [succes, setSucces]   = useState(false);

  const montantNum = parseFloat(montant) || 0;
  const localDigits = tel.startsWith("229") ? tel.slice(3) : tel;
  const canSubmit  = montantNum >= minimum && montantNum <= solde && localDigits.length === 10;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setLoading(true);
    setErreur("");
    try {
      await api.post("/paiements/retrait", { montant: montantNum, telephone: tel.trim() });
      setSucces(true);
      setTimeout(() => { onSuccess(); onClose(); }, 2500);
    } catch (err: any) {
      setErreur(err.response?.data?.message ?? "Une erreur est survenue.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="bg-white w-full max-w-sm rounded-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-bold text-gray-900 text-sm">Demande de retrait</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition text-lg leading-none font-light"
          >
            ×
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {succes ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <div className="w-12 h-12 rounded-full bg-[#F1F9F1] flex items-center justify-center">
                <CheckCircle size={24} className="text-[#2d6a2d]" />
              </div>
              <p className="font-bold text-gray-900">Demande enregistrée</p>
              <p className="text-xs text-gray-500 leading-relaxed">
                Votre demande de <span className="font-semibold">{montantNum.toLocaleString()} FCFA</span> a été soumise.
                Elle sera traitée sous 24–48h.
              </p>
            </div>
          ) : (
            <>
              {/* Solde dispo */}
              <div className="bg-[#F1F9F1] rounded-lg px-4 py-3 flex items-center justify-between">
                <span className="text-xs text-gray-500">Solde disponible</span>
                <span className="font-extrabold text-[#2d6a2d]">{solde.toLocaleString()} FCFA</span>
              </div>

              {/* Montant */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">
                  Montant à retirer <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={minimum}
                    max={solde}
                    placeholder={`Minimum ${minimum.toLocaleString()} FCFA`}
                    value={montant}
                    onChange={(e) => setMontant(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm outline-none focus:border-[#2d6a2d] focus:ring-1 focus:ring-[#2d6a2d]/20 transition pr-14"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">
                    FCFA
                  </span>
                </div>
                {montantNum > 0 && montantNum < minimum && (
                  <p className="text-xs text-red-500 mt-1">Minimum : {minimum.toLocaleString()} FCFA</p>
                )}
                {montantNum > solde && (
                  <p className="text-xs text-red-500 mt-1">Dépasse votre solde disponible</p>
                )}
              </div>

              {/* Téléphone */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">
                  Numéro Mobile Money <span className="text-red-400">*</span>
                </label>
                <PhoneInput
                  value={tel}
                  onChange={setTel}
                />
                <p className="text-[10px] text-gray-400 mt-1">MTN Money ou Moov Money</p>
              </div>

              {erreur && (
                <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
                  <AlertCircle size={13} className="text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-red-600">{erreur}</p>
                </div>
              )}

              <div className="pt-1 flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50 transition"
                >
                  Annuler
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={!canSubmit || loading}
                  className="flex-1 py-2.5 bg-[#2d6a2d] hover:bg-[#245224] text-white text-sm font-semibold rounded-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading
                    ? <><Loader2 size={14} className="animate-spin" /> Envoi…</>
                    : "Confirmer"
                  }
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────
// Page principale
// ─────────────────────────────────────────────
const Portefeuille: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const [data, setData]               = useState<PortefeuilleData | null>(null);
  const [loading, setLoading]         = useState(true);
  const [retraitOpen, setRetraitOpen] = useState(false);
  const [activeTab, setActiveTab]     = useState<"tous" | "entrees" | "sorties">("tous");

  const load = () => {
    setLoading(true);
    api.get("/paiements/portefeuille")
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const canRetrait = (data?.solde ?? 0) >= (data?.retraitMinimum ?? 1000);

  const mouvementsFiltres = data?.mouvements.filter((m) => {
    if (activeTab === "entrees") return m.type === "credit";
    if (activeTab === "sorties") return m.type === "debit";
    return true;
  }) ?? [];

  return (
    <div className="flex flex-col min-h-screen font-sans bg-gray-50">
      <TopBarSeller />

      <main className="flex-grow py-8 px-4">
        {/* Conteneur centré, pas pleine largeur */}
        <div className="max-w-3xl mx-auto space-y-6">

          {/* ── En-tête ── */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-extrabold text-gray-900">Mon portefeuille</h1>
              <p className="text-xs text-gray-400 mt-0.5">
                Vos revenus nets après {data ? (data.commissionRate * 100).toFixed(0) : 3}% de commission AgroBenin
              </p>
            </div>
            <button
              onClick={() => navigate("/seller/ventes")}
              className="text-xs text-[#2d6a2d] font-semibold hover:underline flex items-center gap-1"
            >
              <TrendingUp size={13} /> Mes ventes
            </button>
          </div>

          {/* ── 2 cartes principales ── */}
          {loading ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="h-40 bg-gray-200 animate-pulse rounded-lg" />
              <div className="h-40 bg-gray-200 animate-pulse rounded-lg" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              {/* Solde disponible */}
              <div className="bg-[#2d6a2d] rounded-lg p-6 relative overflow-hidden">
                <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
                <div className="absolute -right-2 bottom-0 w-20 h-20 rounded-full bg-white/5" />

                <div className="relative z-10 flex flex-col h-full gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-white/20 rounded flex items-center justify-center">
                      <Wallet size={14} className="text-white" />
                    </div>
                    <span className="text-xs font-medium text-white/80">Solde disponible</span>
                  </div>

                  <div>
                    <p className="text-3xl font-extrabold text-white leading-none tabular-nums">
                      {(data?.solde ?? 0).toLocaleString()}
                    </p>
                    <p className="text-xs text-white/60 mt-1">FCFA</p>
                  </div>

                  <div className="text-xs text-white/60">
                    Réceptions confirmées
                  </div>

                  <button
                    onClick={() => setRetraitOpen(true)}
                    disabled={!canRetrait}
                    className="mt-auto self-start flex items-center gap-1.5 bg-white text-[#2d6a2d] text-xs font-bold px-4 py-2 rounded hover:bg-gray-100 transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ArrowUpRight size={13} />
                    Retirer
                  </button>
                  {!canRetrait && data && (
                    <p className="text-[10px] text-white/50 -mt-2">
                      Min. {data.retraitMinimum.toLocaleString()} FCFA requis
                    </p>
                  )}
                </div>
              </div>

              {/* Fonds en attente */}
              <div className="bg-white border border-gray-200 rounded-lg p-6 flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 bg-amber-50 rounded flex items-center justify-center">
                    <Clock size={14} className="text-amber-500" />
                  </div>
                  <span className="text-xs font-medium text-gray-500">En attente de libération</span>
                </div>

                <div>
                  <p className="text-3xl font-extrabold text-gray-800 leading-none tabular-nums">
                    {(data?.fondsEnAttente ?? 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">FCFA</p>
                </div>

                <div className="text-xs text-gray-400 leading-relaxed">
                  Commandes payées dont la réception n'est pas encore confirmée par l'acheteur.
                </div>

                <button
                  onClick={() => navigate("/seller/commandes")}
                  className="mt-auto self-start flex items-center gap-1.5 border border-gray-200 text-gray-600 text-xs font-medium px-4 py-2 rounded hover:bg-gray-50 transition"
                >
                  <ShoppingBag size={12} />
                  Voir les commandes
                </button>
              </div>
            </div>
          )}

          {/* ── Historique des mouvements ── */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">

            {/* Onglets */}
            <div className="flex border-b border-gray-100">
              {([
                { key: "tous"     as const, label: "Tous",    count: data?.mouvements.length ?? 0 },
                { key: "entrees"  as const, label: "Entrées", count: data?.mouvements.filter(m => m.type === "credit").length ?? 0 },
                { key: "sorties"  as const, label: "Sorties", count: data?.mouvements.filter(m => m.type === "debit").length ?? 0 },
              ]).map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 -mb-px transition ${
                    activeTab === tab.key
                      ? "border-[#2d6a2d] text-[#2d6a2d]"
                      : "border-transparent text-gray-400 hover:text-gray-600"
                  }`}
                >
                  {tab.label}
                  {tab.count > 0 && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      activeTab === tab.key ? "bg-[#2d6a2d] text-white" : "bg-gray-100 text-gray-500"
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Header colonnes */}
            <div className="grid grid-cols-[28px_1fr_100px_90px] gap-3 px-5 py-2.5 bg-gray-50 border-b border-gray-100 text-[11px] text-gray-400 font-medium uppercase tracking-wide">
              <span />
              <span>Description</span>
              <span>Date</span>
              <span className="text-right">Montant</span>
            </div>

            <div className="divide-y divide-gray-50">
              {loading ? (
                [1,2,3,4].map(i => (
                  <div key={i} className="h-12 bg-gray-50 animate-pulse mx-5 my-2 rounded" />
                ))
              ) : mouvementsFiltres.length === 0 ? (
                <div className="py-14 text-center">
                  <Wallet size={28} className="mx-auto text-gray-200 mb-2" />
                  <p className="text-sm text-gray-400">
                    {activeTab === "entrees" ? "Aucune entrée" : activeTab === "sorties" ? "Aucune sortie" : "Aucun mouvement pour le moment"}
                  </p>
                </div>
              ) : mouvementsFiltres.map((m) => (
                <div
                  key={m.id}
                  className="grid grid-cols-[28px_1fr_100px_90px] gap-3 px-5 py-3.5 items-center hover:bg-gray-50 transition"
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${
                    m.type === "credit" ? "bg-[#F1F9F1]" : "bg-orange-50"
                  }`}>
                    {m.type === "credit"
                      ? <ArrowDownLeft size={12} className="text-[#2d6a2d]" />
                      : <ArrowUpRight size={12} className="text-orange-500" />
                    }
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm text-gray-800 truncate">{m.description}</p>
                    {m.commandeId && (
                      <p className="text-[11px] text-gray-400">
                        CMD-{String(m.commandeId).padStart(6, "0")}
                      </p>
                    )}
                  </div>

                  <p className="text-xs text-gray-400">
                    {new Date(m.createdAt).toLocaleDateString("fr-FR", {
                      day: "2-digit", month: "short", year: "numeric",
                    })}
                  </p>

                  <p className={`text-sm font-bold text-right tabular-nums ${
                    m.type === "credit" ? "text-[#2d6a2d]" : "text-orange-500"
                  }`}>
                    {m.type === "credit" ? "+" : "−"}{m.montant.toLocaleString()} F
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>
      </main>

      <Footer />

      {retraitOpen && data && (
        <RetraitModal
          solde={data.solde}
          minimum={data.retraitMinimum}
          telephone={user?.telephone ?? ""}
          onClose={() => setRetraitOpen(false)}
          onSuccess={load}
        />
      )}
    </div>
  );
};

export default Portefeuille;
