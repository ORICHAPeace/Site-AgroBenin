import React, { useState, useEffect, useRef } from "react";
import { TrendingUp, ShoppingBag, ChevronLeft, ChevronRight, ArrowUpRight, ArrowDownRight, Truck, Clock, CheckCircle, ChevronDown } from "lucide-react";
import TopBarSeller from "../../components/layouts/Seller/TopbarSeller";
import Footer from "../../components/layouts/Footer";
import api from "../../services/api";
import { DEFAULT_IMAGE } from "../../services/defaults";

const moisLabels = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Aoû", "Sep", "Oct", "Nov", "Déc"];
const ITEMS_PER_PAGE = 10;

type Periode = "7j" | "30j" | "3m" | "6m" | "1an" | "custom";

interface VenteRow {
  id: number;
  reference: string;
  produit: string;
  produitImage?: string | null;
  acheteur: string;
  date: string;
  montantProduits: number;
  fraisLivraison: number;
  montant: number;       // total = produits + frais
  nbArticles: number;
}

interface Stats {
  totalRevenu: number;
  revenuMoisCourant: number;
  totalCommandesPayees: number;
  enAttente: number;
  revenusMensuels: number[];
  historique: VenteRow[];
}

const PERIODES: { key: Periode; label: string }[] = [
  { key: "7j",     label: "7 derniers jours" },
  { key: "30j",    label: "30 derniers jours" },
  { key: "3m",     label: "3 derniers mois" },
  { key: "6m",     label: "6 derniers mois" },
  { key: "1an",    label: "Cette année" },
  { key: "custom", label: "Période personnalisée" },
];

const getPeriodeDates = (p: Periode): { debut: string; fin: string } => {
  const now = new Date();
  const fin = now.toISOString().split("T")[0];
  const d = new Date(now);
  if (p === "7j")  d.setDate(d.getDate() - 7);
  if (p === "30j") d.setDate(d.getDate() - 30);
  if (p === "3m")  d.setMonth(d.getMonth() - 3);
  if (p === "6m")  d.setMonth(d.getMonth() - 6);
  if (p === "1an") d.setFullYear(d.getFullYear() - 1);
  return { debut: d.toISOString().split("T")[0], fin };
};

const Ventes: React.FC = () => {
  const [stats, setStats]             = useState<Stats | null>(null);
  const [loading, setLoading]         = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  // Période
  const [periode, setPeriode]       = useState<Periode>("1an");
  const [periodeOpen, setPeriodeOpen] = useState(false);
  const [dateDebut, setDateDebut]   = useState("");
  const [dateFin, setDateFin]       = useState("");
  const periodeRef                  = useRef<HTMLDivElement>(null);

  const periodeLabel = PERIODES.find(p => p.key === periode)?.label ?? "Cette année";

  // Fermer le dropdown si clic extérieur
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (periodeRef.current && !periodeRef.current.contains(e.target as Node)) {
        setPeriodeOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const load = (p?: Periode, dDebut?: string, dFin?: string) => {
    setLoading(true);
    const activePeriode = p ?? periode;
    let debut: string, fin: string;
    if (activePeriode === "custom") {
      debut = dDebut ?? dateDebut;
      fin   = dFin   ?? dateFin;
      if (!debut || !fin) { setLoading(false); return; }
    } else {
      const dates = getPeriodeDates(activePeriode);
      debut = dates.debut;
      fin   = dates.fin;
    }
    api.get(`/commandes/vendeur/stats?debut=${debut}&fin=${fin}`)
      .then((res) => setStats(res.data))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const historique   = stats?.historique ?? [];
  const maxVente     = stats ? Math.max(...stats.revenusMensuels, 1) : 1;
  const totalPages   = Math.max(1, Math.ceil(historique.length / ITEMS_PER_PAGE));
  const paginated    = historique.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const moisCourant   = new Date().getMonth();
  const moisPrecedent = moisCourant > 0 ? moisCourant - 1 : 11;
  const revenuPrec    = stats?.revenusMensuels[moisPrecedent] ?? 0;
  const revenuCourant = stats?.revenusMensuels[moisCourant] ?? 0;
  const tendancePct   = revenuPrec > 0
    ? Math.round(((revenuCourant - revenuPrec) / revenuPrec) * 100)
    : 0;

  const totalFrais    = historique.reduce((s, v) => s + v.fraisLivraison, 0);
  const totalProduits = historique.reduce((s, v) => s + v.montantProduits, 0);

  return (
    <div className="flex flex-col min-h-screen font-sans bg-white">
      <TopBarSeller />

      <main className="flex-grow px-4 sm:px-6 md:px-10 lg:px-16 py-6 md:py-8">

        {/* Titre + filtre période */}
        <div className="flex items-start justify-between gap-4 flex-wrap mb-7">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">Mes Ventes</h1>
            <p className="text-sm text-gray-400 mt-1">
              Revenus incluant les produits et les frais de livraison.
            </p>
          </div>

          {/* Filtre période */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Dropdown période */}
            <div className="relative" ref={periodeRef}>
              <button
                onClick={() => setPeriodeOpen(v => !v)}
                className="flex items-center gap-2 border border-gray-200 rounded-lg px-4 py-2.5 text-sm font-semibold text-gray-700 bg-white hover:bg-[#F1F9F1] hover:border-[#b6ddb6] transition min-w-[180px] justify-between"
              >
                <span className="flex items-center gap-2">
                  <Clock size={14} className="text-[#2d6a2d]" />
                  {periodeLabel}
                </span>
                <ChevronDown size={13} className={`text-gray-400 transition-transform ${periodeOpen ? "rotate-180" : ""}`} />
              </button>

              {periodeOpen && (
                <div className="absolute right-0 mt-1 w-56 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
                  {PERIODES.map(p => (
                    <button key={p.key}
                      onClick={() => {
                        setPeriode(p.key);
                        setPeriodeOpen(false);
                        if (p.key !== "custom") load(p.key);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-sm transition flex items-center justify-between
                        ${periode === p.key
                          ? "bg-[#F1F9F1] text-[#2d6a2d] font-semibold"
                          : "text-gray-600 hover:bg-gray-50"}`}>
                      {p.label}
                      {periode === p.key && <CheckCircle size={14} className="text-[#2d6a2d]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Champs date — visibles uniquement si "Personnalisé" */}
            {periode === "custom" && (
              <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2">
                <span className="text-xs text-gray-400 font-medium whitespace-nowrap">Du</span>
                <input type="date" value={dateDebut} onChange={e => setDateDebut(e.target.value)}
                  className="text-sm text-gray-700 outline-none bg-transparent" />
                <span className="text-xs text-gray-400 font-medium">au</span>
                <input type="date" value={dateFin} onChange={e => setDateFin(e.target.value)}
                  className="text-sm text-gray-700 outline-none bg-transparent" />
                <button
                  onClick={() => { if (dateDebut && dateFin) load("custom", dateDebut, dateFin); }}
                  disabled={!dateDebut || !dateFin}
                  className="ml-1 px-3 py-1 bg-[#2d6a2d] hover:bg-[#245224] text-white text-xs font-semibold rounded-md transition disabled:opacity-40 active:scale-95 whitespace-nowrap">
                  Appliquer
                </button>
              </div>
            )}
          </div>
        </div>

        {/* KPIs */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-7">
            {[1,2,3,4].map(i => <div key={i} className="h-20 bg-gray-100 animate-pulse rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-7">
            {[
              {
                label: "Revenu total",
                value: `${(stats?.totalRevenu ?? 0).toLocaleString()} F`,
                sub: "Produits + frais de livraison",
                trend: null,
                up: true,
              },
              {
                label: `Ce mois (${moisLabels[moisCourant]})`,
                value: `${revenuCourant.toLocaleString()} F`,
                sub: tendancePct !== 0 ? `${tendancePct > 0 ? "+" : ""}${tendancePct}% vs mois dernier` : "Pas de données précédentes",
                trend: tendancePct !== 0 ? `${tendancePct > 0 ? "+" : ""}${tendancePct}%` : null,
                up: tendancePct >= 0,
              },
              {
                label: "Commandes payées",
                value: String(stats?.totalCommandesPayees ?? 0),
                sub: "Réceptions confirmées",
                trend: null,
                up: true,
              },
              {
                label: "En attente de livraison",
                value: String(stats?.enAttente ?? 0),
                sub: "Commandes à livrer",
                trend: null,
                up: true,
              },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-gray-200 rounded-xl px-5 py-4">
                <div className="flex items-start justify-between mb-1">
                  <p className="text-xs text-gray-400 font-medium">{kpi.label}</p>
                  {kpi.trend && (
                    <span className={`flex items-center gap-0.5 text-[10px] font-bold ${kpi.up ? "text-[#2d6a2d]" : "text-red-500"}`}>
                      {kpi.up ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
                      {kpi.trend}
                    </span>
                  )}
                </div>
                <p className="text-xl font-extrabold text-gray-900 leading-tight">{kpi.value}</p>
                <p className="text-[10px] text-gray-400 mt-0.5">{kpi.sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* Graphique revenus mensuels */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 mb-7">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-sm font-bold text-gray-800">Revenus mensuels</p>
              <p className="text-xs text-gray-400 mt-0.5">
                Année {new Date().getFullYear()} — produits + frais de livraison
              </p>
            </div>
            {tendancePct !== 0 && (
              <div className={`flex items-center gap-1.5 text-xs font-semibold ${tendancePct >= 0 ? "text-[#2d6a2d]" : "text-red-500"}`}>
                <TrendingUp size={14} />
                <span>{tendancePct > 0 ? "+" : ""}{tendancePct}% vs mois précédent</span>
              </div>
            )}
          </div>

          {loading ? (
            <div className="h-36 bg-gray-100 animate-pulse rounded-lg" />
          ) : (
            <div className="flex items-end gap-1.5 h-36">
              {(stats?.revenusMensuels ?? Array(12).fill(0)).map((val, i) => {
                const isCourant = i === moisCourant;
                const isMax     = val === maxVente && val > 0;
                const pct       = maxVente > 0 ? (val / maxVente) * 100 : 0;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1.5 group">
                    <div className="relative w-full flex items-end" style={{ height: "120px" }}>
                      <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition whitespace-nowrap z-10">
                        {val.toLocaleString()} F
                      </div>
                      <div
                        className={`w-full rounded-t transition-all ${
                          isMax || isCourant ? "bg-[#2d6a2d]" : "bg-[#b6ddb6] group-hover:bg-[#2d6a2d]"
                        }`}
                        style={{ height: `${pct}%`, minHeight: val > 0 ? "4px" : "0" }}
                      />
                    </div>
                    <span className={`text-[10px] ${isCourant ? "font-bold text-[#2d6a2d]" : "text-gray-400"}`}>
                      {moisLabels[i]}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Tableau historique */}
        <div className="border border-gray-200 rounded-xl overflow-hidden">

          {/* Header tableau */}
          <div className="flex items-center justify-between px-5 py-4 bg-white">
            <span className="text-sm font-bold text-[#2d6a2d] underline underline-offset-2">
              Historique des ventes
            </span>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <ShoppingBag size={13} />
              <span>
                <span className="font-bold text-gray-700">{historique.length}</span>
                {" "}commande{historique.length > 1 ? "s" : ""}
              </span>
            </div>
          </div>

          {/* Colonnes — masqué sur mobile */}
          <div className="hidden md:grid grid-cols-[1fr_1.6fr_1.2fr_80px_1fr_1fr_1.1fr] gap-2 px-5 py-3 bg-[#F1F9F1] border-y border-gray-200 text-xs text-gray-500 font-medium italic">
            <span>Référence</span>
            <span>Produit(s)</span>
            <span>Acheteur</span>
            <span>Date</span>
            <span>Montant cmd</span>
            <span>Frais livr.</span>
            <span className="text-right">Total encaissé</span>
          </div>

          {/* Lignes */}
          <div className="divide-y divide-gray-100">
            {loading ? (
              [1,2,3].map(i => <div key={i} className="h-12 bg-gray-50 animate-pulse mx-5 my-2 rounded" />)
            ) : paginated.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-sm">Aucune vente pour le moment.</div>
            ) : paginated.map((vente) => (
              <div key={vente.id} className="hover:bg-gray-50 transition">
                {/* Vue mobile — card */}
                <div className="md:hidden flex items-center gap-3 px-4 py-3.5">
                  <img src={vente.produitImage ?? DEFAULT_IMAGE} alt={vente.produit} className="w-10 h-10 rounded object-cover flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-gray-700">{vente.reference}</p>
                      <p className="text-sm font-extrabold text-[#2d6a2d]">{vente.montant.toLocaleString()} F</p>
                    </div>
                    <p className="text-xs text-[#2d6a2d] font-semibold truncate">{vente.produit}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{vente.acheteur} · {new Date(vente.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}</p>
                  </div>
                </div>
                {/* Vue desktop — grille */}
                <div className="hidden md:grid grid-cols-[1fr_1.6fr_1.2fr_80px_1fr_1fr_1.1fr] gap-2 px-5 py-3.5 items-center">
                  <span className="text-xs font-bold text-gray-700">{vente.reference}</span>
                  <div className="flex items-center gap-2 min-w-0">
                    <img src={vente.produitImage ?? DEFAULT_IMAGE} alt={vente.produit} className="w-8 h-8 rounded object-cover flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#2d6a2d] truncate">{vente.produit}</p>
                      {vente.nbArticles > 1 && <p className="text-[10px] text-gray-400">{vente.nbArticles} articles</p>}
                    </div>
                  </div>
                  <span className="text-xs text-gray-600 truncate">{vente.acheteur}</span>
                  <span className="text-xs text-gray-400">{new Date(vente.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}</span>
                  <div>
                    <p className="text-sm font-extrabold text-gray-900">{vente.montantProduits.toLocaleString()} F</p>
                    <p className="text-[10px] text-gray-400">produits seuls</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Truck size={11} className="text-gray-300 flex-shrink-0" />
                    <span className="text-xs text-gray-500">{vente.fraisLivraison > 0 ? `${vente.fraisLivraison.toLocaleString()} F` : "—"}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-gray-900">{vente.montant.toLocaleString()} F</p>
                    {vente.fraisLivraison > 0 && <p className="text-[10px] text-gray-400">dont {vente.fraisLivraison.toLocaleString()} F livr.</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Ligne total — masquée sur mobile */}
          {!loading && historique.length > 0 && (
            <div className="hidden md:grid grid-cols-[1fr_1.6fr_1.2fr_80px_1fr_1fr_1.1fr] gap-2 px-5 py-3 bg-[#F1F9F1] border-t border-gray-200 items-center">
              <span className="text-xs font-bold text-gray-500 col-span-4">Total</span>
              <span className="text-xs font-bold text-gray-700">{totalProduits.toLocaleString()} F</span>
              <span className="text-xs font-bold text-gray-500">{totalFrais.toLocaleString()} F</span>
              <span className="text-sm font-extrabold text-[#2d6a2d] text-right">{historique.reduce((s, v) => s + v.montant, 0).toLocaleString()} F</span>
            </div>
          )}

          {/* Pagination */}
          <div className="flex justify-center items-center gap-1.5 py-5 border-t border-gray-100">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-[#2d6a2d] transition px-2 py-1"
            >
              <ChevronLeft size={13} /> Préc.
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setCurrentPage(p)}
                className={`w-7 h-7 rounded-full text-xs font-medium transition ${
                  p === currentPage ? "bg-[#2d6a2d] text-white" : "text-gray-500 hover:bg-gray-100"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-[#2d6a2d] transition px-2 py-1"
            >
              Suiv. <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Ventes;
