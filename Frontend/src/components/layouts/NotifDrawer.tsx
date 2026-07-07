import React, { useEffect } from "react";
import {
  X, CheckCheck, Package, ShoppingBag, Truck,
  XCircle, ChevronRight, CreditCard, PackageCheck, Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNotifStore } from "../../store/notifStore";
import type { Notif } from "../../store/notifStore";
import { useAuthStore } from "../../store/authStore";

interface Props {
  open: boolean;
  onClose: () => void;
}

const typeConfig: Record<
  Notif["type"],
  { icon: React.ReactNode; dot: string; bg: string; activeBg: string }
> = {
  nouvelle_commande:  { icon: <ShoppingBag size={15} />,   dot: "bg-blue-400",   bg: "bg-blue-50",    activeBg: "bg-blue-50"    },
  commande_validee:   { icon: <Package size={15} />,        dot: "bg-green-500",  bg: "bg-[#F1F9F1]",  activeBg: "bg-[#e8f5e8]"  },
  commande_rejetee:   { icon: <XCircle size={15} />,        dot: "bg-red-400",    bg: "bg-red-50",     activeBg: "bg-red-50"     },
  commande_annulee:   { icon: <XCircle size={15} />,        dot: "bg-gray-400",   bg: "bg-gray-100",   activeBg: "bg-gray-100"   },
  frais_definis:      { icon: <Truck size={15} />,          dot: "bg-amber-400",  bg: "bg-amber-50",   activeBg: "bg-amber-50"   },
  paiement_confirme:  { icon: <CreditCard size={15} />,     dot: "bg-green-600",  bg: "bg-green-50",   activeBg: "bg-green-100"  },
  reception_confirmee:{ icon: <PackageCheck size={15} />,   dot: "bg-purple-500", bg: "bg-purple-50",  activeBg: "bg-purple-50"  },
  suggestion_catalogue: {
  icon: <Package size={15} />,
  dot: "bg-blue-500",
  bg: "bg-blue-50",
  activeBg: "bg-blue-100",
},
};

const NotifDrawer: React.FC<Props> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    notifs, loading, fetchNotifs,
    markRead, markAllRead, supprimer, toutSupprimer,
  } = useNotifStore();
  const unread = useNotifStore((s) => s.notifs.filter((n) => !n.lu).length);

  useEffect(() => {
    if (open && user) fetchNotifs();
  }, [open]);

  const handleClick = (notif: Notif) => {
    if (!notif.lu) markRead(notif.id);
    if (notif.lien) {
      onClose();
      navigate(notif.lien);
    }
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
    if (diff < 60)    return "À l'instant";
    if (diff < 3600)  return `Il y a ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)} h`;
    if (diff < 172800) return "Hier";
    return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
  };

  return (
    <>
      {/* Overlay */}
      <div
        className={`fixed inset-0 bg-black/40 z-40 transition-opacity duration-300 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 h-full w-96 bg-white z-50 shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-gray-900">Notifications</h2>
            {unread > 0 && (
              <span className="min-w-[20px] h-5 bg-[#2d6a2d] text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1.5">
                {unread}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {unread > 0 && (
              <button
                onClick={markAllRead}
                className="flex items-center gap-1 text-xs text-[#2d6a2d] font-semibold hover:underline"
              >
                <CheckCheck size={13} /> Tout lire
              </button>
            )}
            {notifs.length > 0 && (
              <button
                onClick={toutSupprimer}
                className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-500 transition"
                title="Tout supprimer"
              >
                <Trash2 size={13} />
              </button>
            )}
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Contenu */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-5 space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-gray-100 animate-pulse rounded-lg" />
              ))}
            </div>
          ) : notifs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-3 px-6 text-center">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                <Package size={20} className="opacity-40" />
              </div>
              <p className="text-sm font-medium">Aucune notification</p>
              <p className="text-xs text-gray-300">Vos notifications apparaîtront ici</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {notifs.map((notif) => {
                const cfg = typeConfig[notif.type] ?? typeConfig.nouvelle_commande;
                return (
                  <div
                    key={notif.id}
                    className={`group flex items-start gap-3 px-5 py-4 transition-colors cursor-pointer ${
                      !notif.lu ? cfg.activeBg : "hover:bg-gray-50"
                    }`}
                    onClick={() => handleClick(notif)}
                  >
                    {/* Icône */}
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${cfg.bg}`}
                    >
                      <span className={notif.lu ? "text-gray-400" : "text-[#2d6a2d]"}>
                        {cfg.icon}
                      </span>
                    </div>

                    {/* Texte */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-sm font-semibold leading-tight ${
                            notif.lu ? "text-gray-600" : "text-gray-900"
                          }`}
                        >
                          {notif.titre}
                        </p>
                        <span className="text-[10px] text-gray-400 whitespace-nowrap flex-shrink-0 mt-0.5">
                          {formatDate(notif.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                        {notif.message}
                      </p>
                    </div>

                    {/* Indicateurs + actions */}
                    <div className="flex flex-col items-center gap-2 flex-shrink-0 mt-1">
                      {!notif.lu && (
                        <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                      )}
                      {notif.lien && (
                        <ChevronRight size={12} className="text-gray-300" />
                      )}
                      {/* Bouton supprimer — visible au hover */}
                      <button
                        onClick={(e) => { e.stopPropagation(); supprimer(notif.id); }}
                        className="opacity-0 group-hover:opacity-100 transition text-gray-300 hover:text-red-400"
                        title="Supprimer"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {notifs.length > 0 && (
          <div className="px-5 py-3 border-t border-gray-100 text-center">
            <p className="text-xs text-gray-400">
              {notifs.length} notification{notifs.length > 1 ? "s" : ""} ·{" "}
              {unread} non lue{unread > 1 ? "s" : ""}
            </p>
          </div>
        )}
      </div>
    </>
  );
};

export default NotifDrawer;
