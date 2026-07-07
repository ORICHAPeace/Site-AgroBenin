import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users, Package, ShoppingBag, TrendingUp, Clock,
  ChevronRight, ChevronDown, UserCheck, Tag, CheckCircle, AlertTriangle, Eye,
} from "lucide-react";
import TopbarAdmin     from "../../components/layouts/admin/TopbarAdmin";
import Footer          from "../../components/layouts/Footer";
import ProducteurDetailModal from "../../components/layouts/admin/ProducteurDetailModal";
import { useAuthStore } from "../../store/authStore";
import api             from "../../services/api";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────
interface Stats {
  totalUtilisateurs: number;
  totalAcheteurs: number;
  totalProducteurs: number;
  producteursEnAttente: number;
  totalOffres: number;
  totalCommandes: number;
  commandesEnAttente: number;
  totalCategories: number;
  revenuTotal: number;
  commissionTotal: number;
  inscriptionsParMois: number[];
}

interface UserPending {
  id: number;
  nom: string;
  prenom: string;
  telephone: string;
  email?: string;
  adresse?: string;
  photo?: string;
  photoVerification?: string;
  createdAt: string;
  producteur?: { id: number; carteIdentite?: string | null; approvedByAdmin: boolean } | null;
}

type Periode = "7j" | "30j" | "3m" | "6m" | "1an" | "custom";

// ─────────────────────────────────────────────────────────────
// Hooks utilitaires
// ─────────────────────────────────────────────────────────────
function useCountUp(target: number, duration = 1000) {
  const [count, setCount] = useState(0);
  const raf = useRef<number>(0);
  const prev = useRef<number>(0);

  useEffect(() => {
    cancelAnimationFrame(raf.current);
    const from = prev.current;
    prev.current = target;

    if (from === target) return;
    if (target === 0) { setCount(0); return; }

    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setCount(Math.round(from + (target - from) * eased));
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);

  return count;
}

// ─────────────────────────────────────────────────────────────
// Modale de confirmation
// ─────────────────────────────────────────────────────────────
const ConfirmModal: React.FC<{
  user: UserPending;
  action: "valider" | "rejeter";
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ user, action, loading, onConfirm, onCancel }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
    <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 flex flex-col gap-5"
      onClick={e => e.stopPropagation()}>
      <div className="flex items-center gap-3">
        {action === "valider"
          ? <CheckCircle size={22} className="text-[#2d6a2d]" />
          : <AlertTriangle size={22} className="text-red-400" />}
        <h2 className="font-extrabold text-gray-900 text-base">
          {action === "valider" ? "Valider l'inscription" : "Rejeter l'inscription"}
        </h2>
      </div>
      <p className="text-sm text-gray-500 leading-relaxed">
        {action === "valider"
          ? <><strong>{user.prenom} {user.nom}</strong> pourra publier des offres sur la marketplace.</>
          : <>L'inscription de <strong>{user.prenom} {user.nom}</strong> sera rejetée.</>}
      </p>
      <div className="flex gap-3">
        <button onClick={onCancel}
          className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-lg hover:bg-gray-50 transition">
          Annuler
        </button>
        <button onClick={onConfirm} disabled={loading}
          className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition active:scale-95 disabled:opacity-50 ${
            action === "valider"
              ? "bg-[#2d6a2d] hover:bg-[#245224] text-white"
              : "bg-red-500 hover:bg-red-600 text-white"
          }`}>
          {loading ? "En cours…" : action === "valider" ? "Confirmer" : "Rejeter"}
        </button>
      </div>
    </div>
  </div>
);

// ─────────────────────────────────────────────────────────────
// Barre de graphique animée
// ─────────────────────────────────────────────────────────────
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

const MOIS = ["Jan","Fév","Mar","Avr","Mai","Juin","Juil","Aoû","Sep","Oct","Nov","Déc"];

// ─────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────
const AdminDashboard: React.FC = () => {
  const navigate    = useNavigate();
  const { user }    = useAuthStore();
  const [stats, setStats]     = useState<Stats | null>(null);
  const [pending, setPending] = useState<UserPending[]>([]);
  const [loading, setLoading] = useState(true);
  const [visible, setVisible] = useState(false);
  const [confirm, setConfirm] = useState<{ user: UserPending; action: "valider" | "rejeter" } | null>(null);
  const [acting, setActing]   = useState(false);
  const [detailUser, setDetailUser] = useState<UserPending | null>(null);

  // Filtre période
  const [periode, setPeriode]         = useState<Periode>("1an");
  const [periodeOpen, setPeriodeOpen] = useState(false);
  const [dateDebut, setDateDebut]     = useState("");
  const [dateFin, setDateFin]         = useState("");
  const periodeRef                    = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (periodeRef.current && !periodeRef.current.contains(e.target as Node)) {
        setPeriodeOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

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

  const periodeLabel = PERIODES.find(p => p.key === periode)?.label ?? "Cette année";

  const load = async (p?: Periode, dDebut?: string, dFin?: string) => {
    setLoading(true);
    setVisible(false);
    try {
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

      const [sRes, uRes] = await Promise.all([
        api.get(`/admin/stats?debut=${debut}&fin=${fin}`),
        api.get("/admin/utilisateurs"),
      ]);
      setStats(sRes.data);
      setPending(
        uRes.data
          .filter((u: any) =>
            u.role === "producteur" && u.isVerified && !u.isRejected &&
            u.producteur && !u.producteur.approvedByAdmin
          )
          .slice(0, 5)
      );
      setTimeout(() => setVisible(true), 60);
    } catch { /* silencieux */ }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const doAction = async () => {
    if (!confirm) return;
    setActing(true);
    try {
      await api.patch(`/admin/utilisateurs/${confirm.user.id}/valider`, { action: confirm.action });
      setConfirm(null);
      await load();
    } finally { setActing(false); }
  };
  // Compteurs animés
  const cUsers      = useCountUp(stats?.totalUtilisateurs ?? 0);
  const cProd       = useCountUp(stats?.totalProducteurs ?? 0);
  const cOffres     = useCountUp(stats?.totalOffres ?? 0);
  const cCommandes  = useCountUp(stats?.totalCommandes ?? 0);
  const cRevenu     = useCountUp(stats?.revenuTotal ?? 0);
  const cCommission = useCountUp(stats?.commissionTotal ?? 0);
  const cAttente    = useCountUp(stats?.commandesEnAttente ?? 0);
  const cPending    = useCountUp(stats?.producteursEnAttente ?? 0);

  const moisCourant     = new Date().getMonth();
  const maxInscriptions = stats ? Math.max(...stats.inscriptionsParMois, 1) : 1;

  const hasCommandeAlert = (stats?.commandesEnAttente ?? 0) > 0;
  const hasPendingAlert  = (stats?.producteursEnAttente ?? 0) > 0;

  // ── KPI data ──────────────────────────────────────────────
  const kpisPrimaires = [
    {
      label: "Revenus plateforme",
      value: cRevenu,
      suffix: " FCFA",
      sub: "Commandes payées (produits + livraison)",
      icon: <TrendingUp size={18} />,
      alert: false,
    },
    {
      label: "Commissions perçues",
      value: cCommission,
      suffix: " FCFA",
      sub: `${((stats?.commissionTotal ?? 0) / Math.max(stats?.revenuTotal ?? 1, 1) * 100).toFixed(0)}% du revenu total`,
      icon: <Package size={18} />,
      alert: false,
    },
    {
      label: "Commandes",
      value: cCommandes,
      suffix: "",
      sub: hasCommandeAlert ? `${stats!.commandesEnAttente} en attente` : "Aucune en attente",
      icon: <ShoppingBag size={18} />,
      alert: hasCommandeAlert,
    },
    {
      label: "Utilisateurs",
      value: cUsers,
      suffix: "",
      sub: `${stats?.totalAcheteurs ?? 0} acheteurs · ${stats?.totalProducteurs ?? 0} producteurs`,
      icon: <Users size={18} />,
      alert: false,
    },
  ];

  const kpisSecondaires = [
    {
      label: "Producteurs validés",
      value: cProd,
      sub: hasPendingAlert ? `${stats!.producteursEnAttente} en attente` : "Tous validés",
      icon: <UserCheck size={15} />,
      alert: hasPendingAlert,
    },
    {
      label: "En attente validation",
      value: cPending,
      sub: hasPendingAlert ? "Validation requise" : "Aucune inscription",
      icon: <Clock size={15} />,
      alert: hasPendingAlert,
    },
    {
      label: "Offres publiées",
      value: cOffres,
      sub: "Sur la marketplace",
      icon: <Package size={15} />,
      alert: false,
    },
    {
      label: "Commandes en attente",
      value: cAttente,
      sub: hasCommandeAlert ? "Action requise" : "Tout est traité",
      icon: <ShoppingBag size={15} />,
      alert: hasCommandeAlert,
    },
  ];

  return (
    <div className="flex flex-col min-h-screen font-sans bg-white">
      <TopbarAdmin />

      <main className="flex-grow px-4 sm:px-6 md:px-10 lg:px-16 py-6 md:py-8 space-y-6 md:space-y-8">

        {/* ── En-tête + filtre période ── */}
        <div className={`relative z-20 flex flex-col sm:flex-row items-start justify-between gap-4 flex-wrap transition-all duration-500 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-1">
              {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 className="text-2xl font-extrabold text-gray-900">Bonjour, {user?.prenom} 👋</h1>
            <p className="text-sm text-gray-400 mt-1">Vue d'ensemble de la plateforme AgroBenin.</p>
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

        {/* ── KPIs primaires ── */}
        <div className="relative z-0 grid grid-cols-2 md:grid-cols-4 gap-4">
          {loading
            ? [1,2,3,4].map(i => <div key={i} className="h-36 bg-gray-100 animate-pulse rounded-xl" />)
            : kpisPrimaires.map((k, i) => (
              <div key={k.label}
                className={`relative bg-white border rounded-xl p-5 flex flex-col gap-4 overflow-hidden
                  hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 cursor-default
                  ${k.alert ? "border-amber-200" : "border-gray-200"}
                  ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
                style={{ transitionDelay: `${i * 70}ms` }}>

                {/* Cercle décoratif */}
                <div className={`absolute -right-5 -top-5 w-24 h-24 rounded-full opacity-[0.06]
                  ${k.alert ? "bg-amber-500" : "bg-[#2d6a2d]"}`} />

                {/* Icône + badge alerte */}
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

                {/* Valeur + label */}
                <div>
                  <p className="text-3xl font-extrabold text-gray-900 tabular-nums leading-none">
                    {k.value.toLocaleString()}
                    <span className="text-sm font-semibold text-gray-400 ml-1">{k.suffix}</span>
                  </p>
                  <p className="text-xs font-medium text-gray-500 mt-1">{k.label}</p>
                </div>

                {/* Barre + sous-texte */}
                <div className="space-y-1.5">
                  <div className="w-full h-1 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 delay-500
                        ${k.alert ? "bg-amber-400" : "bg-[#2d6a2d]"}`}
                      style={{ width: visible ? "65%" : "0%" }}
                    />
                  </div>
                  <p className={`text-[10px] font-medium ${k.alert ? "text-amber-500" : "text-gray-400"}`}>
                    {k.sub}
                  </p>
                </div>
              </div>
            ))
          }
        </div>

        {/* ── KPIs secondaires ── */}
        <div className="relative z-0 grid grid-cols-2 md:grid-cols-4 gap-4">
          {loading
            ? [1,2,3,4].map(i => <div key={i} className="h-20 bg-gray-100 animate-pulse rounded-xl" />)
            : kpisSecondaires.map((k, i) => (
              <div key={k.label}
                className={`bg-white border rounded-xl px-5 py-4 flex items-center gap-3
                  hover:shadow-sm hover:-translate-y-0.5 transition-all duration-300 cursor-default
                  ${k.alert ? "border-amber-200" : "border-gray-200"}
                  ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}
                style={{ transitionDelay: `${(i + 4) * 70}ms` }}>
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0
                  ${k.alert ? "bg-amber-50 text-amber-600" : "bg-[#F1F9F1] text-[#2d6a2d]"}`}>
                  {k.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xl font-extrabold text-gray-900 tabular-nums leading-none">
                    {k.value.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-400 truncate mt-0.5">{k.label}</p>
                </div>
                <p className={`text-[10px] font-semibold text-right flex-shrink-0 max-w-[80px] leading-tight
                  ${k.alert ? "text-amber-500" : "text-gray-400"}`}>
                  {k.sub}
                </p>
              </div>
            ))
          }
        </div>

        {/* ── Graphique + Producteurs en attente ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* Graphique inscriptions */}
          <div className={`lg:col-span-3 bg-white border border-gray-200 rounded-xl p-6
            transition-all duration-500 delay-300 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
            <div className="flex items-end justify-between mb-6">
              <div>
                <h2 className="text-sm font-bold text-gray-900">Inscriptions mensuelles</h2>
                <p className="text-xs text-gray-400 mt-0.5">{new Date().getFullYear()} — nouveaux comptes</p>
              </div>
              <button onClick={() => navigate("/admin/utilisateurs")}
                className="flex items-center gap-1 text-xs text-[#2d6a2d] font-semibold hover:underline">
                Voir tout <ChevronRight size={12} />
              </button>
            </div>

            {loading ? (
              <div className="h-36 bg-gray-100 animate-pulse rounded-lg" />
            ) : (
              <div className="flex gap-2">
                <div className="flex flex-col justify-between text-right pr-2 text-[10px] text-gray-300 select-none" style={{ height: "120px" }}>
                  <span>{maxInscriptions}</span>
                  <span>{Math.round(maxInscriptions / 2)}</span>
                  <span>0</span>
                </div>
                <div className="flex-1 flex items-end gap-1.5" style={{ height: "120px" }}>
                  {(stats?.inscriptionsParMois ?? Array(12).fill(0)).map((val, i) => {
                    const pct = maxInscriptions > 0 ? (val / maxInscriptions) * 100 : 0;
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1.5 group">
                        <div className="relative w-full flex items-end" style={{ height: "100px" }}>
                          <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                            {val > 0 ? `${val} inscription${val > 1 ? "s" : ""}` : "—"}
                          </div>
                          <Bar pct={pct} active={i === moisCourant} delay={i * 40} />
                        </div>
                        <span className={`text-[9px] font-medium ${i === moisCourant ? "text-[#2d6a2d]" : "text-gray-300"}`}>
                          {MOIS[i]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Producteurs en attente */}
          <div className={`lg:col-span-2 bg-white border border-gray-200 rounded-xl overflow-hidden
            transition-all duration-500 delay-400 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <div>
                <h2 className="text-sm font-bold text-gray-900">Inscriptions en attente</h2>
                <p className="text-xs text-gray-400 mt-0.5">Producteurs à valider</p>
              </div>
              <button onClick={() => navigate("/admin/utilisateurs")}
                className="flex items-center gap-1 text-xs text-[#2d6a2d] font-semibold hover:underline">
                Voir tout <ChevronRight size={12} />
              </button>
            </div>

            <div className="divide-y divide-gray-50">
              {loading ? (
                [1,2,3].map(i => <div key={i} className="h-14 bg-gray-50 animate-pulse mx-4 my-2 rounded" />)
              ) : pending.length === 0 ? (
                <div className="py-10 flex flex-col items-center gap-2 text-center px-5">
                  <div className="w-10 h-10 rounded-full bg-[#F1F9F1] flex items-center justify-center">
                    <CheckCircle size={18} className="text-[#2d6a2d] opacity-60" />
                  </div>
                  <p className="text-xs text-gray-400">Aucune inscription en attente</p>
                </div>
              ) : pending.map(u => (
                <div key={u.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-[#F1F9F1] transition">
                  <div className="w-8 h-8 rounded-full bg-[#F1F9F1] border border-[#b6ddb6] flex items-center justify-center font-bold text-[#2d6a2d] text-xs flex-shrink-0 uppercase">
                    {u.prenom[0]}{u.nom[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-gray-800 truncate">{u.prenom} {u.nom}</p>
                    <p className="text-xs text-gray-400">{new Date(u.createdAt).toLocaleDateString("fr-FR")}</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button onClick={() => setDetailUser(u)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100 text-xs font-semibold transition"
                      title="Examiner le dossier">
                      <Eye size={13} /> Examiner
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Accès rapides ── */}
        <div className={`transition-all duration-500 delay-500 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
          <h2 className="text-sm font-bold text-gray-900 mb-3">Accès rapides</h2>
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden grid grid-cols-3 sm:grid-cols-5 divide-x divide-y sm:divide-y-0 divide-gray-100">
            {[
              { label: "Utilisateurs",       path: "/admin/utilisateurs", icon: <Users size={15} />,       sub: hasPendingAlert ? `${stats?.producteursEnAttente} en attente` : "Gérer les comptes",    alert: hasPendingAlert },
              { label: "Produits",           path: "/admin/produits",     icon: <Package size={15} />,     sub: "Catalogue produits",                                                                    alert: false },
              { label: "Commandes",          path: "/admin/commandes",    icon: <ShoppingBag size={15} />, sub: hasCommandeAlert ? `${stats?.commandesEnAttente} en attente` : "Historique",             alert: hasCommandeAlert },
              { label: "Catégories",         path: "/admin/categories",   icon: <Tag size={15} />,         sub: `${stats?.totalCategories ?? 0} catégories`,                                            alert: false },
              { label: "Conseils agricoles", path: "/admin/conseils",     icon: <TrendingUp size={15} />,  sub: "Publier des conseils",                                                                  alert: false },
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

      {/* CTA */}
      <section className="py-10 md:py-16 px-4 sm:px-8 md:px-10 bg-white text-center border-t border-gray-100 mt-8">
        <blockquote className="text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-900 max-w-3xl mx-auto leading-snug mb-6 md:mb-8">
          "Une seule plateforme pour faciliter l'achat, la vente et les échanges dans le secteur agricole."
        </blockquote>
        <button onClick={() => navigate("/marketplace")}
          className="px-5 py-2.5 border-2 border-gray-900 text-gray-900 font-semibold text-sm rounded-md hover:bg-gray-900 hover:text-white transition">
          VISITER LA MARKETPLACE
        </button>
      </section>

      <Footer />

      {/* Modal de détail producteur — depuis le dashboard */}
      {detailUser && (
        <ProducteurDetailModal
          user={detailUser}
          loading={acting}
          onValider={async () => {
            setActing(true);
            try {
              await api.patch(`/admin/utilisateurs/${detailUser.id}/valider`, { action: "valider" });
              setDetailUser(null);
              await load();
            } finally { setActing(false); }
          }}
          onRejeter={async () => {
            setActing(true);
            try {
              await api.patch(`/admin/utilisateurs/${detailUser.id}/valider`, { action: "rejeter" });
              setDetailUser(null);
              await load();
            } finally { setActing(false); }
          }}
          onClose={() => setDetailUser(null)}
        />
      )}

      {confirm && (
        <ConfirmModal
          user={confirm.user}
          action={confirm.action}
          loading={acting}
          onConfirm={doAction}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
};

export default AdminDashboard;
