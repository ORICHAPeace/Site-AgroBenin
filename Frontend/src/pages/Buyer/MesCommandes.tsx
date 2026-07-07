import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Package, ChevronRight } from "lucide-react";
import TopBarMarket from "../../components/layouts/TopbarMarket";
import Footer from "../../components/layouts/Footer";
import api from "../../services/api";
import { DEFAULT_IMAGE } from "../../services/defaults";

type StatutCommande = "en_attente" | "validee" | "rejetee" | "annulee" | "payee";

interface Commande {
  id: number;
  statut: StatutCommande;
  montant: number;
  adresseLivraison: string;
  createdAt: string;
  lignes: {
    id: number; qte: number; prixUnitaire: number;
    offre: { libelle: string; image?: string; producteur: { utilisateur: { nom: string; prenom: string } } };
  }[];
}

const statutConfig: Record<StatutCommande, { label: string; color: string; bg: string; dot: string }> = {
  en_attente: { label: "En attente", color: "text-amber-700",  bg: "bg-amber-50",  dot: "bg-amber-400"  },
  validee:    { label: "Validée",    color: "text-blue-700",   bg: "bg-blue-50",   dot: "bg-blue-400"   },
  rejetee:    { label: "Rejetée",    color: "text-red-700",    bg: "bg-red-50",    dot: "bg-red-400"    },
  annulee:    { label: "Annulée",    color: "text-gray-500",   bg: "bg-gray-100",  dot: "bg-gray-400"   },
  payee:      { label: "Payée",      color: "text-[#2d6a2d]",  bg: "bg-[#F1F9F1]", dot: "bg-green-500" },
};

const TABS: { key: StatutCommande | "toutes"; label: string }[] = [
  { key: "toutes",     label: "Toutes" },
  { key: "en_attente", label: "En attente" },
  { key: "validee",    label: "Validées" },
  { key: "payee",      label: "Payées" },
  { key: "rejetee",    label: "Rejetées" },
  { key: "annulee",    label: "Annulées" },
];

const MesCommandes: React.FC = () => {
  const navigate = useNavigate();
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState<StatutCommande | "toutes">("toutes");

  useEffect(() => {
    api.get("/commandes/mes-commandes")
      .then((res) => setCommandes(res.data))
      .catch(() => setCommandes([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered       = activeTab === "toutes" ? commandes : commandes.filter((c) => c.statut === activeTab);
  const countByStatut  = (s: StatutCommande) => commandes.filter((c) => c.statut === s).length;

  return (
    <div className="flex flex-col min-h-screen font-sans bg-white">
      <TopBarMarket />

      <main className="flex-grow px-4 sm:px-6 md:px-10 lg:px-20 py-6 md:py-8">

        {/* Titre compact */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-extrabold text-gray-900">Mes commandes</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              {commandes.length} commande{commandes.length > 1 ? "s" : ""} au total
            </p>
          </div>
          <button onClick={() => navigate("/marketplace")}
            className="text-xs text-[#2d6a2d] font-semibold border border-[#2d6a2d] px-4 py-2 rounded-lg hover:bg-[#F1F9F1] transition">
            + Nouvelle commande
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-0 mb-0 overflow-x-auto border-b border-gray-200">
          {TABS.map((tab) => {
            const count = tab.key !== "toutes" ? countByStatut(tab.key as StatutCommande) : commandes.length;
            return (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium whitespace-nowrap transition-all border-b-2 -mb-px ${
                  activeTab === tab.key
                    ? "border-[#2d6a2d] text-[#2d6a2d]"
                    : "border-transparent text-gray-400 hover:text-gray-700"
                }`}>
                {tab.label}
                {count > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    activeTab === tab.key ? "bg-[#2d6a2d] text-white" : "bg-gray-100 text-gray-500"
                  }`}>{count}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Header colonnes — masqué sur mobile */}
        <div className="hidden md:grid grid-cols-[40px_2fr_1.2fr_1fr_1fr_1.4fr] gap-4 px-4 py-2.5 bg-[#F1F9F1] border-b border-gray-200 text-xs text-gray-500 font-medium italic">
          <span />
          <span>Commande</span>
          <span>Producteur</span>
          <span>Date</span>
          <span>Montant</span>
          <span>Statut</span>
        </div>

        {/* Liste */}
        {loading ? (
          <div className="divide-y divide-gray-100">
            {[1,2,3].map(i => <div key={i} className="h-16 bg-gray-50 animate-pulse mx-4 my-2 rounded" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-gray-300">
            <Package size={40} className="mb-3 opacity-40" />
            <p className="text-sm font-medium text-gray-400">Aucune commande ici</p>
            <button onClick={() => navigate("/marketplace")}
              className="mt-3 text-xs text-[#2d6a2d] font-semibold hover:underline">
              Parcourir la marketplace →
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map((commande) => {
              const config      = statutConfig[commande.statut] ?? statutConfig.en_attente;
              const firstImage  = commande.lignes[0]?.offre?.image;
              const fournisseur = commande.lignes[0]?.offre?.producteur?.utilisateur;
              const date        = new Date(commande.createdAt).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
              const ref         = `CMD-${String(commande.id).padStart(6, "0")}`;

              return (
                <div key={commande.id} onClick={() => navigate(`/buyer/commandes/${commande.id}`)}
                  className="cursor-pointer hover:bg-[#F1F9F1] transition-colors group">
                  {/* Vue mobile — card */}
                  <div className="md:hidden flex items-center gap-3 px-4 py-3.5">
                    <div className="w-10 h-10 rounded overflow-hidden bg-gray-100 flex-shrink-0">
                      <img src={firstImage ?? DEFAULT_IMAGE} alt="commande" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-gray-800">{ref}</p>
                        <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${config.bg} ${config.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />{config.label}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 truncate mt-0.5">{commande.lignes.map(l => l.offre.libelle).join(", ")}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{date} · <span className="font-bold text-gray-800">{commande.montant.toLocaleString()} FCFA</span></p>
                    </div>
                  </div>
                  {/* Vue desktop — grille */}
                  <div className="hidden md:grid grid-cols-[40px_2fr_1.2fr_1fr_1fr_1.4fr] gap-4 px-4 py-3.5 items-center">
                    <div className="w-10 h-10 rounded overflow-hidden bg-gray-100 flex-shrink-0">
                      <img src={firstImage ?? DEFAULT_IMAGE} alt="commande" className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-800">{ref}</p>
                      <p className="text-xs text-gray-400 truncate mt-0.5">{commande.lignes.map(l => l.offre.libelle).join(", ")}</p>
                    </div>
                    <p className="text-xs text-gray-600 truncate">{fournisseur ? `${fournisseur.prenom} ${fournisseur.nom}` : "—"}</p>
                    <p className="text-xs text-gray-400">{date}</p>
                    <div>
                      <p className="text-sm font-extrabold text-gray-900">{commande.montant.toLocaleString()}</p>
                      <p className="text-[10px] text-gray-400">FCFA</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${config.bg} ${config.color}`}>
                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${config.dot}`} />{config.label}
                      </span>
                      <ChevronRight size={13} className="text-gray-200 group-hover:text-[#2d6a2d] transition-colors" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default MesCommandes;
