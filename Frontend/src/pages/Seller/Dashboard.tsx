import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight, Plus, AlertTriangle, CheckCircle,
  TrendingUp, ShoppingBag, Package, Star,
} from "lucide-react";
import TopBarSeller from "../../components/layouts/Seller/TopbarSeller";
import Footer from "../../components/layouts/Footer";
import { useAuthStore } from "../../store/authStore";
import api from "../../services/api";
import { DEFAULT_IMAGE } from "../../services/defaults";
import WeatherWidget from "../../components/layouts/Seller/WeatherWidget"; // ← AJOUT

const moisLabels = ["Jan","Fév","Mar","Avr","Mai","Juin","Juil","Aoû","Sep","Oct","Nov","Déc"];

type Statut = "en_attente" | "validee" | "rejetee" | "annulee" | "payee";

const statutConfig: Record<Statut, { label: string; dot: string; color: string }> = {
  en_attente: { label: "En attente", dot: "bg-amber-400",  color: "text-amber-700"  },
  validee:    { label: "Validée",    dot: "bg-blue-400",   color: "text-blue-700"   },
  rejetee:    { label: "Rejetée",    dot: "bg-red-400",    color: "text-red-700"    },
  annulee:    { label: "Annulée",    dot: "bg-gray-400",   color: "text-gray-500"   },
  payee:      { label: "Payée",      dot: "bg-green-500",  color: "text-[#2d6a2d]" },
};

interface DashData {
  totalOffres: number;
  totalCommandes: number;
  enAttente: number;
  revenuTotal: number;
  revenusMensuels: number[];
  dernieresCommandes: {
    id: number; statut: Statut; montant: number; createdAt: string;
    acheteur: { utilisateur: { nom: string; prenom: string; adresse?: string } };
  }[];
  stockFaible: { id: number; libelle: string; qteDisponible: number; unite: string; image?: string }[];
}

// ── Hook compteur animé ──────────────────────────────────────
function useCountUp(target: number, duration = 1000) {
  const [count, setCount] = useState(0);
  const raf = useRef<number>(0);
  useEffect(() => {
    if (target === 0) { setCount(0); return; }
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setCount(Math.round((1 - Math.pow(1 - p, 3)) * target));
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);
  return count;
}

// ── Barre animée ─────────────────────────────────────────────
function Bar({ pct, active, delay }: { pct: number; active: boolean; delay: number }) {
  const [h, setH] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setH(pct), delay);
    return () => clearTimeout(t);
  }, [pct, delay]);
  return (
    <div
      className={`w-full rounded-t-sm transition-all duration-700 ease-out ${active ? "bg-[#2d6a2d]" : "bg-gray-200"}`}
      style={{ height: `${h}%`, minHeight: pct > 0 ? "3px" : "0" }}
    />
  );
}

// ─────────────────────────────────────────────────────────────
const Dashboard: React.FC = () => {
  const navigate  = useNavigate();
  const { user }  = useAuthStore();
  const [data, setData]       = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get("/offres/mes-offres"),
      api.get("/commandes/vendeur/liste"),
      api.get("/commandes/vendeur/stats"),
    ]).then(([offresRes, commandesRes, statsRes]) => {
      const offres = offresRes.data, commandes = commandesRes.data, stats = statsRes.data;
      setData({
        totalOffres:    offres.length,
        totalCommandes: commandes.length,
        enAttente:      commandes.filter((c: any) => c.statut === "en_attente").length,
        revenuTotal:    stats.totalRevenu,
        revenusMensuels: stats.revenusMensuels,
        dernieresCommandes: commandes.slice(0, 5),
        stockFaible:    offres.filter((o: any) =>
          o.seuilAlerte != null
            ? o.qteDisponible <= o.seuilAlerte
            : o.qteDisponible < 10
        ).slice(0, 3),
      });
      setTimeout(() => setVisible(true), 50);
    }).catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const maxRevenu   = data ? Math.max(...data.revenusMensuels, 1) : 1;
  const moisCourant = new Date().getMonth();
  const revCourant  = data?.revenusMensuels[moisCourant] ?? 0;
  const revPrec     = data?.revenusMensuels[moisCourant > 0 ? moisCourant - 1 : 11] ?? 0;
  const tendance    = revPrec > 0 ? Math.round(((revCourant - revPrec) / revPrec) * 100) : 0;

  const hasAttenteAlert = (data?.enAttente ?? 0) > 0;
  const hasStockAlert   = (data?.stockFaible.length ?? 0) > 0;

  const cRevenu    = useCountUp(data?.revenuTotal ?? 0);
  const cMois      = useCountUp(revCourant);
  const cCommandes = useCountUp(data?.totalCommandes ?? 0);
  const cOffres    = useCountUp(data?.totalOffres ?? 0);

  const kpisPrimaires = [
    {
      label: "Revenu total",
      value: cRevenu,
      suffix: " FCFA",
      sub: "Toutes commandes payées",
      icon: <TrendingUp size={18} />,
      alert: false,
    },
    {
      label: `Ce mois (${moisLabels[moisCourant]})`,
      value: cMois,
      suffix: " FCFA",
      sub: tendance !== 0 ? `${tendance > 0 ? "+" : ""}${tendance}% vs mois dernier` : "Pas de données précédentes",
      icon: <TrendingUp size={18} />,
      alert: false,
      subGreen: tendance > 0,
      subRed: tendance < 0,
    },
    {
      label: "Commandes reçues",
      value: cCommandes,
      suffix: "",
      sub: hasAttenteAlert ? `${data!.enAttente} en attente` : "Aucune en attente",
      icon: <ShoppingBag size={18} />,
      alert: hasAttenteAlert,
    },
    {
      label: "Offres publiées",
      value: cOffres,
      suffix: "",
      sub: hasStockAlert ? `${data!.stockFaible.length} stock(s) faible(s)` : "Stocks suffisants",
      icon: <Package size={18} />,
      alert: hasStockAlert,
    },
  ];

  return (
    <div className="flex flex-col min-h-screen font-sans bg-white">
      <TopBarSeller />

      <main className="flex-grow px-4 sm:px-6 md:px-10 lg:px-16 py-6 md:py-8 space-y-6 md:space-y-8">

        {/* ── En-tête ── */}
        <div className={`flex items-start justify-between gap-4 flex-wrap transition-all duration-500 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-1">
              {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 className="text-2xl font-extrabold text-gray-900">Bonjour, {user?.prenom} 👋</h1>
            <p className="text-sm text-gray-400 mt-1">Vue d'ensemble de votre activité.</p>
          </div>
          <button
            onClick={() => navigate("/seller/produits")}
            className="flex items-center gap-2 bg-[#2d6a2d] hover:bg-[#245224] active:scale-95 text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition-all shadow-sm hover:shadow-md"
          >
            <Plus size={15} /> Nouvelle offre
          </button>
        </div>

        {/* ── Widget Météo ── */}       {/* ← AJOUT */}
        <div className={`transition-all duration-500 delay-100 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
          <WeatherWidget />
        </div>

        {/* ── KPIs primaires ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {loading
            ? [1,2,3,4].map(i => <div key={i} className="h-36 bg-gray-100 animate-pulse rounded-xl" />)
            : kpisPrimaires.map((k, i) => {
                const subColor = (k as any).subGreen ? "text-[#2d6a2d]"
                  : (k as any).subRed ? "text-red-500"
                  : k.alert ? "text-amber-500"
                  : "text-gray-400";
                return (
                  <div key={k.label}
                    className={`relative bg-white border rounded-xl p-5 flex flex-col gap-4 overflow-hidden
                      hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 cursor-default
                      ${k.alert ? "border-amber-200" : "border-gray-200"}
                      ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
                    style={{ transitionDelay: `${i * 70}ms` }}
                  >
                    <div className={`absolute -right-5 -top-5 w-24 h-24 rounded-full opacity-[0.06]
                      ${k.alert ? "bg-amber-500" : "bg-[#2d6a2d]"}`} />

                    <div className="flex items-center justify-between">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center
                        ${k.alert ? "bg-amber-50 text-amber-600" : "bg-[#F1F9F1] text-[#2d6a2d]"}`}>
                        {k.icon}
                      </div>
                      {k.alert && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                          Alerte
                        </span>
                      )}
                    </div>

                    <div>
                      <p className="text-3xl font-extrabold text-gray-900 tabular-nums leading-none">
                        {k.value.toLocaleString()}
                        <span className="text-sm font-semibold text-gray-400 ml-1">{k.suffix}</span>
                      </p>
                      <p className="text-xs font-medium text-gray-500 mt-1">{k.label}</p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-1000 delay-500
                            ${k.alert ? "bg-amber-400" : "bg-[#2d6a2d]"}`}
                          style={{ width: visible ? "65%" : "0%" }}
                        />
                      </div>
                      <p className={`text-[10px] font-medium ${subColor}`}>{k.sub}</p>
                    </div>
                  </div>
                );
              })
          }
        </div>

        {/* ── Graphique + Commandes ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* Graphique revenus */}
          <div className={`lg:col-span-3 bg-white border border-gray-200 rounded-xl p-6
            transition-all duration-500 delay-300 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
            <div className="flex items-end justify-between mb-6">
              <div>
                <h2 className="text-sm font-bold text-gray-900">Revenus mensuels</h2>
                <p className="text-xs text-gray-400 mt-0.5">{new Date().getFullYear()} — en FCFA</p>
              </div>
              <button onClick={() => navigate("/seller/ventes")}
                className="flex items-center gap-1 text-xs text-[#2d6a2d] font-semibold hover:underline">
                Voir le détail <ChevronRight size={12} />
              </button>
            </div>

            {loading ? (
              <div className="h-36 bg-gray-100 animate-pulse rounded-lg" />
            ) : (
              <div className="flex gap-2">
                <div className="flex flex-col justify-between text-right pr-2 text-[10px] text-gray-300 select-none" style={{ height: "120px" }}>
                  <span>{maxRevenu.toLocaleString()}</span>
                  <span>{Math.round(maxRevenu / 2).toLocaleString()}</span>
                  <span>0</span>
                </div>
                <div className="flex-1 flex items-end gap-1.5" style={{ height: "120px" }}>
                  {(data?.revenusMensuels ?? Array(12).fill(0)).map((val, i) => {
                    const pct = maxRevenu > 0 ? (val / maxRevenu) * 100 : 0;
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1.5 group">
                        <div className="relative w-full flex items-end" style={{ height: "100px" }}>
                          <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                            {val > 0 ? `${val.toLocaleString()} F` : "—"}
                          </div>
                          <Bar pct={pct} active={i === moisCourant} delay={i * 40} />
                        </div>
                        <span className={`text-[9px] font-medium ${i === moisCourant ? "text-[#2d6a2d]" : "text-gray-300"}`}>
                          {moisLabels[i]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Dernières commandes */}
          <div className={`lg:col-span-2 bg-white border border-gray-200 rounded-xl overflow-hidden
            transition-all duration-500 delay-400 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div>
                <h2 className="text-sm font-bold text-gray-900">Dernières commandes</h2>
                <p className="text-xs text-gray-400 mt-0.5">5 plus récentes</p>
              </div>
              <button onClick={() => navigate("/seller/commandes")}
                className="flex items-center gap-1 text-xs text-[#2d6a2d] font-semibold hover:underline">
                Voir tout <ChevronRight size={12} />
              </button>
            </div>

            <div className="divide-y divide-gray-50">
              {loading ? (
                [1,2,3].map(i => <div key={i} className="h-14 bg-gray-50 animate-pulse mx-4 my-2 rounded" />)
              ) : !data?.dernieresCommandes.length ? (
                <div className="py-10 flex flex-col items-center gap-2 text-center px-5">
                  <div className="w-10 h-10 rounded-full bg-[#F1F9F1] flex items-center justify-center">
                    <CheckCircle size={18} className="text-[#2d6a2d] opacity-60" />
                  </div>
                  <p className="text-xs text-gray-400">Aucune commande pour le moment.</p>
                </div>
              ) : data.dernieresCommandes.map((cmd) => {
                const cfg = statutConfig[cmd.statut] ?? statutConfig.en_attente;
                const ref = `CMD-${String(cmd.id).padStart(6, "0")}`;
                return (
                  <div key={cmd.id}
                    onClick={() => navigate(`/seller/commandes/${cmd.id}`)}
                    className="flex items-center gap-3 px-5 py-3.5 hover:bg-[#F1F9F1] cursor-pointer transition-colors group"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-gray-800 truncate">
                        {cmd.acheteur.utilisateur.prenom} {cmd.acheteur.utilisateur.nom}
                      </p>
                      <p className="text-xs text-gray-400">{ref}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs font-bold text-gray-800">{cmd.montant.toLocaleString()} F</p>
                      <span className="flex items-center gap-1 text-[10px] font-semibold justify-end">
                        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                        <span className={cfg.color}>{cfg.label}</span>
                      </span>
                    </div>
                    <ChevronRight size={13} className="text-gray-200 group-hover:text-[#2d6a2d] transition-colors flex-shrink-0" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── Stock faible ── */}
        {(loading || (data?.stockFaible.length ?? 0) > 0) && (
          <div className={`bg-white border border-amber-200 rounded-xl overflow-hidden
            transition-all duration-500 delay-500 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-amber-100">
              <div className="flex items-center gap-2">
                <AlertTriangle size={15} className="text-amber-500" />
                <h2 className="text-sm font-bold text-gray-900">Stocks faibles</h2>
              </div>
              <button onClick={() => navigate("/seller/produits")}
                className="flex items-center gap-1 text-xs text-[#2d6a2d] font-semibold hover:underline">
                Gérer <ChevronRight size={12} />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-gray-100">
              {loading
                ? [1,2,3].map(i => <div key={i} className="h-16 bg-gray-50 animate-pulse m-4 rounded" />)
                : data!.stockFaible.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 px-5 py-4">
                    <img src={p.image ?? DEFAULT_IMAGE} alt={p.libelle}
                      className="w-10 h-10 rounded object-cover flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-700 truncate">{p.libelle}</p>
                      <p className="text-xs text-amber-500 font-medium mt-0.5">{p.qteDisponible} {p.unite} restants</p>
                      <div className="w-full h-1 bg-gray-100 rounded-full mt-1.5 overflow-hidden">
                        <div className="h-full bg-amber-400 rounded-full transition-all duration-700"
                          style={{ width: visible ? `${Math.min((p.qteDisponible / 100) * 100, 100)}%` : "0%" }} />
                      </div>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>
        )}

        {/* ── Accès rapides ── */}
        <div className={`transition-all duration-500 delay-[600ms] ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
          <h2 className="text-sm font-bold text-gray-900 mb-3">Accès rapides</h2>
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden flex divide-x divide-gray-100">
            {[
              { label: "Mes produits",  path: "/seller/produits",  icon: <Package size={15} />,     sub: `${data?.totalOffres ?? 0} offres actives`,                         alert: false },
              { label: "Commandes",     path: "/seller/commandes", icon: <ShoppingBag size={15} />, sub: hasAttenteAlert ? `${data?.enAttente} en attente` : "Historique",   alert: hasAttenteAlert },
              { label: "Ventes",        path: "/seller/ventes",    icon: <TrendingUp size={15} />,  sub: `${(data?.revenuTotal ?? 0).toLocaleString()} FCFA`,                alert: false },
              { label: "Avis reçus",    path: "/seller/profil",    icon: <Star size={15} />,        sub: "Ma réputation",                                                    alert: false },
            ].map(item => (
              <button key={item.path} onClick={() => navigate(item.path)}
                className="flex-1 flex flex-col items-center gap-2 px-4 py-4 hover:bg-[#F1F9F1] transition group text-center">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition
                  ${item.alert
                    ? "bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white"
                    : "bg-[#F1F9F1] text-[#2d6a2d] group-hover:bg-[#2d6a2d] group-hover:text-white"}`}>
                  {item.icon}
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-800">{item.label}</p>
                  <p className={`text-[10px] mt-0.5 ${item.alert ? "text-amber-500" : "text-gray-400"}`}>{item.sub}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

      </main>

      <Footer />
    </div>
  );
};

export default Dashboard;