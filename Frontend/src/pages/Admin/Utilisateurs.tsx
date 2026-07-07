import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search, ChevronLeft, ChevronRight, ChevronDown,
  CheckCircle, XCircle, PowerOff, Power, Eye,
} from "lucide-react";
import TopbarAdmin from "../../components/layouts/admin/TopbarAdmin";
import Footer      from "../../components/layouts/Footer";
import UtilisateurDetailModal from "../../components/layouts/admin/UtilisateurDetailModal";
import type { UtilisateurDetail } from "../../components/layouts/admin/UtilisateurDetailModal";
import api         from "../../services/api";

interface UtilisateurAdmin {
  id: number;
  nom: string;
  prenom: string;
  telephone: string;
  email?: string;
  adresse?: string;
  role: "acheteur" | "producteur" | "administrateur";
  isVerified: boolean;
  isRejected: boolean;
  isDisabled: boolean;
  photo?: string;
  createdAt: string;
  producteur?: { id: number; carteIdentite?: string | null; approvedByAdmin: boolean } | null;
}

type Action = "valider" | "rejeter" | "activer" | "desactiver";

interface ConfirmState {
  userId: number;
  action: Action;
  nom: string;
}

// ── Modale de confirmation ────────────────────────────────────
const CONFIRM_CONFIG: Record<Action, {
  title: string;
  message: (nom: string) => string;
  confirmLabel: string;
  confirmCls: string;
  icon: React.ReactNode;
}> = {
  valider: {
    title: "Valider l'inscription",
    message: (nom) => `Confirmer la validation du compte producteur de ${nom} ? Il pourra publier des offres sur la marketplace.`,
    confirmLabel: "Oui, valider",
    confirmCls: "bg-[#2d6a2d] hover:bg-[#245224] text-white",
    icon: <CheckCircle size={22} className="text-[#2d6a2d]" />,
  },
  rejeter: {
    title: "Rejeter l'inscription",
    message: (nom) => `Confirmer le rejet de l'inscription de ${nom} ? Son compte sera marqué comme rejeté.`,
    confirmLabel: "Oui, rejeter",
    confirmCls: "bg-red-500 hover:bg-red-600 text-white",
    icon: <XCircle size={22} className="text-red-500" />,
  },
  desactiver: {
    title: "Désactiver le compte",
    message: (nom) => `Désactiver le compte de ${nom} ? Il ne pourra plus se connecter à la plateforme.`,
    confirmLabel: "Oui, désactiver",
    confirmCls: "bg-gray-700 hover:bg-gray-800 text-white",
    icon: <PowerOff size={22} className="text-gray-500" />,
  },
  activer: {
    title: "Activer le compte",
    message: (nom) => `Activer le compte de ${nom} ? Il pourra à nouveau accéder à la plateforme.`,
    confirmLabel: "Oui, activer",
    confirmCls: "bg-[#2d6a2d] hover:bg-[#245224] text-white",
    icon: <Power size={22} className="text-[#2d6a2d]" />,
  },
};

const ConfirmModal: React.FC<{
  confirm: ConfirmState;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ confirm, loading, onConfirm, onCancel }) => {
  const cfg = CONFIRM_CONFIG[confirm.action];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6 flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Icône + titre */}
        <div className="flex items-center gap-3">
          {cfg.icon}
          <h2 className="font-extrabold text-gray-900 text-base">{cfg.title}</h2>
        </div>

        {/* Message */}
        <p className="text-sm text-gray-500 leading-relaxed">
          {cfg.message(confirm.nom)}
        </p>

        {/* Boutons */}
        <div className="flex gap-3 mt-1">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition active:scale-95 disabled:opacity-50 ${cfg.confirmCls}`}
          >
            {loading ? "En cours..." : cfg.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

// ── Page principale ───────────────────────────────────────────
const FILTRES = [
  "Tous les utilisateurs",
  "En attente",
  "Producteurs",
  "Acheteurs",
  "Désactivés",
];

const ITEMS_PER_PAGE = 10;

const Utilisateurs: React.FC = () => {
  const navigate = useNavigate();
  const [users, setUsers]         = useState<UtilisateurAdmin[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState("");
  const [filtre, setFiltre]       = useState("Tous les utilisateurs");
  const [filtreOpen, setFiltreOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [confirm, setConfirm]     = useState<ConfirmState | null>(null);
  const [acting, setActing]       = useState(false);
  // Modal de détail (producteur ET acheteur)
  const [detailUser, setDetailUser] = useState<UtilisateurDetail | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/utilisateurs");
      setUsers(res.data);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // Demander confirmation avant d'agir

  // Exécuter l'action après confirmation
  const executeAction = async () => {
    if (!confirm) return;
    setActing(true);
    try {
      await api.patch(`/admin/utilisateurs/${confirm.userId}/valider`, { action: confirm.action });
      setConfirm(null);
      await load();
    } finally {
      setActing(false);
    }
  };

  // ── Logique des états ──────────────────────────────────────
  // "En attente" = producteur vérifié par OTP mais pas encore approuvé par l'admin
  const isPending  = (u: UtilisateurAdmin) =>
    u.role === "producteur" && u.isVerified && !u.isRejected &&
    u.producteur != null && !u.producteur.approvedByAdmin;

  // "Actif" = peut se connecter (isVerified=true) ET non désactivé ET (acheteur OU producteur approuvé)
  const isActive   = (u: UtilisateurAdmin) => u.isVerified && !u.isDisabled && !isPending(u);

  // "Rejeté" = producteur explicitement rejeté par l'admin
  const isRejected = (u: UtilisateurAdmin) => u.role === "producteur" && u.isRejected;

  // "Désactivé" = désactivé manuellement par l'admin (isDisabled=true)
  const isDisabled = (u: UtilisateurAdmin) => u.isDisabled && !isRejected(u);

  // ── Filtrage ───────────────────────────────────────────────
  const filtered = users.filter((u) => {
    const fullName = `${u.prenom} ${u.nom} ${u.telephone} ${u.email ?? ""}`.toLowerCase();
    const matchSearch = fullName.includes(search.toLowerCase());
    const matchFiltre =
      filtre === "Tous les utilisateurs" ? true :
      filtre === "En attente"  ? isPending(u) :
      filtre === "Producteurs" ? (u.role === "producteur" && !isPending(u)) :
      filtre === "Acheteurs"   ? u.role === "acheteur" :
      filtre === "Désactivés"  ? (isDisabled(u) || isRejected(u)) :
      true;
    return matchSearch && matchFiltre;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated  = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const countFiltre = (f: string) => {
    if (f === "Tous les utilisateurs") return users.length;
    if (f === "En attente")  return users.filter(isPending).length;
    if (f === "Producteurs") return users.filter(u => u.role === "producteur" && !isPending(u)).length;
    if (f === "Acheteurs")   return users.filter(u => u.role === "acheteur").length;
    if (f === "Désactivés")  return users.filter(u => isDisabled(u) || isRejected(u)).length;
    return 0;
  };

  // ── Badges ─────────────────────────────────────────────────
  const roleBadge = (role: string) => {
    if (role === "producteur")     return <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#F1F9F1] text-[#2d6a2d] border border-[#b6ddb6]">Producteur</span>;
    if (role === "acheteur")       return <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200">Acheteur</span>;
    if (role === "administrateur") return <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-50 text-red-500 border border-red-200">Admin</span>;
    return null;
  };

  const statutBadge = (u: UtilisateurAdmin) => {
    if (isPending(u))
      return (
        <span className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 w-fit">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
          En attente
        </span>
      );
    if (isRejected(u))
      return (
        <span className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-red-50 text-red-500 w-fit">
          <span className="w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0" />
          Rejeté
        </span>
      );
    if (isActive(u))
      return (
        <span className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F1F9F1] text-[#2d6a2d] w-fit">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
          Actif
        </span>
      );
    return (
      <span className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-400 w-fit">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400 flex-shrink-0" />
        Désactivé
      </span>
    );
  };

  return (
    <div className="flex flex-col min-h-screen font-sans bg-white">
      <TopbarAdmin />

      <main className="flex-grow px-4 sm:px-6 md:px-10 lg:px-16 py-6 md:py-8">

        {/* En-tête */}
        <div className="mb-8">
          <h1 className="text-2xl font-extrabold text-[#2d6a2d]">Utilisateurs</h1>
          <p className="text-sm text-gray-400 mt-1 leading-relaxed">
            Validez les inscriptions des producteurs et gérez l'accès aux comptes.<br />
            Vous pouvez activer ou désactiver n'importe quel compte.
          </p>
        </div>

        {/* Tableau */}
        <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">

          {/* Barre outils */}
          <div className="flex items-center justify-between px-5 py-4 bg-white gap-4 flex-wrap">
            <span className="text-sm font-bold text-[#2d6a2d] underline underline-offset-2">
              Liste des utilisateurs
            </span>
            <div className="flex items-center gap-3 flex-1 justify-end flex-wrap">
              {/* Recherche */}
              <div className="flex items-center border border-gray-200 rounded-lg px-3 py-2 gap-2 bg-[#F1F9F1] w-56">
                <input
                  type="text"
                  placeholder="Nom, téléphone, email..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
                  className="flex-1 text-xs outline-none bg-transparent text-gray-600 placeholder-gray-400"
                />
                <Search size={13} className="text-gray-400 flex-shrink-0" />
              </div>
              {/* Filtre dropdown */}
              <div className="relative">
                <button
                  onClick={() => setFiltreOpen((v) => !v)}
                  className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-600 bg-[#F1F9F1] hover:bg-gray-100 transition whitespace-nowrap"
                >
                  {filtre}
                  {countFiltre(filtre) > 0 && (
                    <span className="text-[10px] font-bold text-gray-400">({countFiltre(filtre)})</span>
                  )}
                  <ChevronDown size={12} className={`text-gray-400 transition-transform ${filtreOpen ? "rotate-180" : ""}`} />
                </button>
                {filtreOpen && (
                  <div className="absolute right-0 mt-1 w-52 bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                    {FILTRES.map((f) => (
                      <button
                        key={f}
                        onClick={() => { setFiltre(f); setFiltreOpen(false); setCurrentPage(1); }}
                        className={`w-full text-left px-4 py-2.5 text-xs transition hover:bg-[#F1F9F1] flex items-center justify-between ${
                          filtre === f ? "font-bold text-[#2d6a2d] bg-[#F1F9F1]" : "text-gray-600"
                        }`}
                      >
                        {f}
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          f === "En attente" && countFiltre(f) > 0
                            ? "bg-amber-100 text-amber-600"
                            : "text-gray-400"
                        }`}>
                          {countFiltre(f)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Header tableau — masqué sur mobile */}
          <div className="hidden md:grid grid-cols-[2fr_1fr_1.2fr_1fr_1fr_1.8fr] gap-4 px-5 py-3 bg-[#F1F9F1] border-y border-gray-200 text-xs text-gray-500 font-medium italic">
            <span>Utilisateur</span>
            <span>Rôle</span>
            <span>Téléphone</span>
            <span>Inscription</span>
            <span>Statut</span>
            <span>Actions</span>
          </div>

          {/* Lignes */}
          <div className="divide-y divide-gray-50">
            {loading ? (
              [1,2,3,4,5].map(i => (
                <div key={i} className="h-14 bg-gray-50 animate-pulse mx-5 my-2 rounded" />
              ))
            ) : paginated.length === 0 ? (
              <div className="py-16 text-center text-gray-400 text-sm">Aucun utilisateur trouvé.</div>
            ) : paginated.map((u) => (
              <div key={u.id} className="hover:bg-[#F1F9F1] transition">
                {/* Vue mobile — card */}
                <div className="md:hidden flex items-start gap-3 px-4 py-4">
                  <div className="w-9 h-9 rounded-full bg-[#F1F9F1] border border-[#b6ddb6] flex items-center justify-center font-bold text-[#2d6a2d] text-xs flex-shrink-0 uppercase">
                    {u.prenom[0]}{u.nom[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="font-bold text-sm text-gray-800">{u.prenom} {u.nom}</p>
                      {statutBadge(u)}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">{u.telephone}</p>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      {roleBadge(u.role)}
                      {u.role !== "administrateur" && (
                        <button
                          onClick={() => setDetailUser(u as UtilisateurDetail)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                            isPending(u)
                              ? "bg-amber-50 border border-amber-200 text-amber-700"
                              : "border border-gray-200 text-gray-500"
                          }`}
                        >
                          <Eye size={13} />
                          {isPending(u) ? "Examiner" : "Dossier"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                {/* Vue desktop — grille */}
                <div className="hidden md:grid grid-cols-[2fr_1fr_1.2fr_1fr_1fr_1.8fr] gap-4 px-5 py-4 items-center">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#F1F9F1] border border-[#b6ddb6] flex items-center justify-center font-bold text-[#2d6a2d] text-xs flex-shrink-0 uppercase">
                      {u.prenom[0]}{u.nom[0]}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-gray-800 truncate">{u.prenom} {u.nom}</p>
                      <p className="text-xs text-gray-400 truncate">{u.email ?? u.telephone}</p>
                    </div>
                  </div>
                  <div>{roleBadge(u.role)}</div>
                  <span className="text-sm text-gray-600">{u.telephone}</span>
                  <div>
                    <p className="text-sm text-gray-600">{new Date(u.createdAt).toLocaleDateString("fr-FR")}</p>
                    <p className="text-xs text-gray-400">{new Date(u.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                  <div>{statutBadge(u)}</div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {u.role === "administrateur" ? (
                      <span className="text-xs text-gray-300 italic">—</span>
                    ) : (
                      <button
                        onClick={() => setDetailUser(u as UtilisateurDetail)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition active:scale-95 ${
                          isPending(u)
                            ? "bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100"
                            : "border border-gray-200 text-gray-500 hover:bg-gray-50"
                        }`}
                      >
                        <Eye size={13} />
                        {isPending(u) ? "Examiner" : "Dossier"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex justify-center items-center gap-2 py-6 border-t border-gray-100">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-[#2d6a2d] transition px-2"
            >
              <ChevronLeft size={15} /> Back
            </button>
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setCurrentPage(p)}
                className={`w-8 h-8 rounded-full text-sm font-medium transition ${
                  p === currentPage ? "bg-[#2d6a2d] text-white" : "text-gray-500 hover:bg-gray-100"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-[#2d6a2d] transition px-2"
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </main>

      {/* CTA bas de page */}
      <section className="py-16 px-10 bg-white text-center border-t border-gray-100">
        <blockquote className="text-2xl md:text-3xl font-extrabold text-gray-900 max-w-3xl mx-auto leading-snug mb-8">
          "Une seule plateforme pour faciliter l'achat, la vente et les échanges dans le secteur agricole."
        </blockquote>
        <button
          onClick={() => navigate("/marketplace")}
          className="px-6 py-2.5 border-2 border-gray-900 text-gray-900 font-semibold text-sm rounded-md hover:bg-gray-900 hover:text-white transition"
        >
          VISITER LA MARKETPLACE
        </button>
      </section>

      <Footer />

      {/* Modal de détail — producteur ET acheteur */}
      {detailUser && (
        <UtilisateurDetailModal
          user={detailUser}
          loading={acting}
          onValider={detailUser.role === "producteur" ? async () => {
            setActing(true);
            try {
              await api.patch(`/admin/utilisateurs/${detailUser.id}/valider`, { action: "valider" });
              setDetailUser(null);
              await load();
            } finally { setActing(false); }
          } : undefined}
          onRejeter={detailUser.role === "producteur" ? async () => {
            setActing(true);
            try {
              await api.patch(`/admin/utilisateurs/${detailUser.id}/valider`, { action: "rejeter" });
              setDetailUser(null);
              await load();
            } finally { setActing(false); }
          } : undefined}
          onDesactiver={async () => {
            setActing(true);
            try {
              await api.patch(`/admin/utilisateurs/${detailUser.id}/valider`, { action: "desactiver" });
              setDetailUser(null);
              await load();
            } finally { setActing(false); }
          }}
          onActiver={async () => {
            setActing(true);
            try {
              await api.patch(`/admin/utilisateurs/${detailUser.id}/valider`, { action: "activer" });
              setDetailUser(null);
              await load();
            } finally { setActing(false); }
          }}
          onClose={() => setDetailUser(null)}
        />
      )}

      {/* Modale de confirmation simple (désactiver / activer depuis la liste) */}
      {confirm && (
        <ConfirmModal
          confirm={confirm}
          loading={acting}
          onConfirm={executeAction}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
};

export default Utilisateurs;
