import React, { useState } from "react";
import { X, CheckCircle, PackageCheck, Loader2, AlertCircle, Star, ArrowRight } from "lucide-react";
import api from "../../../services/api";
import { useNotifStore } from "../../../store/notifStore";

interface Props {
  open: boolean;
  onClose: () => void;
  commandeId: number;
  reference: string;
  onSuccess?: () => void;
  /** Appelé quand l'utilisateur clique "Laisser un avis" depuis l'écran de succès */
  onLaisserAvis?: () => void;
}

const ConfirmReceptionModal: React.FC<Props> = ({
  open, onClose, commandeId, reference, onSuccess, onLaisserAvis,
}) => {
  const [loading, setLoading]     = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [errMsg, setErrMsg]       = useState("");
  const fetchNotifs               = useNotifStore((s) => s.fetchNotifs);

  const handleConfirm = async () => {
    setLoading(true);
    setErrMsg("");
    try {
      await api.post(`/paiements/${commandeId}/reception`);
      setConfirmed(true);
      fetchNotifs(); // ← rafraîchir les notifs immédiatement
      onSuccess?.();
    } catch (err: any) {
      setErrMsg(err?.response?.data?.message ?? "Erreur lors de la confirmation.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setConfirmed(false);
    setErrMsg("");
    onClose();
  };

  const handleAvis = () => {
    handleClose();
    // Petit délai pour laisser la modal se fermer proprement avant d'ouvrir AvisModal
    setTimeout(() => onLaisserAvis?.(), 150);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-800">
            {confirmed ? "Commande reçue 🎉" : "Confirmer la réception"}
          </h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-700 transition">
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-6 flex flex-col gap-5">
          {!confirmed ? (
            /* ── Étape 1 : confirmation ── */
            <>
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center">
                  <PackageCheck size={32} className="text-purple-600" />
                </div>
              </div>

              <div className="text-center">
                <p className="font-bold text-gray-800">Avez-vous bien reçu votre commande ?</p>
                <p className="text-sm text-gray-500 mt-1">
                  En confirmant, les fonds seront <strong>libérés au producteur</strong>.
                  <br />Cette action est irréversible.
                </p>
                <p className="text-xs text-gray-400 mt-1">Réf : {reference}</p>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-xs text-yellow-700 text-center">
                ⚠️ Confirmez uniquement si vous avez physiquement reçu tous les produits.
              </div>

              {errMsg && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-600">
                  <AlertCircle size={13} className="flex-shrink-0" />
                  {errMsg}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={handleClose}
                  className="flex-1 border border-gray-200 text-gray-500 hover:bg-gray-50 font-medium py-2.5 rounded-xl text-sm transition"
                >
                  Pas encore
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={loading}
                  className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 rounded-xl text-sm transition disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loading ? <><Loader2 size={14} className="animate-spin" /> En cours…</> : "Oui, j'ai reçu"}
                </button>
              </div>
            </>
          ) : (
            /* ── Étape 2 : succès + invitation à noter ── */
            <>
              {/* Confirmation */}
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle size={30} className="text-green-600" />
                </div>
                <p className="font-extrabold text-gray-800 text-base">Réception confirmée !</p>
                <p className="text-xs text-gray-400">
                  Les fonds ont été libérés au producteur. Merci d'utiliser AgroBenin 🌱
                </p>
              </div>

              {/* Séparateur */}
              <div className="border-t border-dashed border-gray-200" />

              {/* Invitation à noter — mise en avant */}
              <div className="bg-gradient-to-br from-yellow-50 to-amber-50 border border-yellow-200 rounded-2xl p-5 flex flex-col items-center gap-3 text-center">
                {/* Étoiles décoratives */}
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} size={22} className="fill-yellow-400 text-yellow-400" />
                  ))}
                </div>

                <div>
                  <p className="font-extrabold text-gray-800 text-sm">
                    Votre avis compte vraiment !
                  </p>
                  <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                    Aidez d'autres acheteurs en évaluant la qualité du service
                    de ce producteur. Ça ne prend que 10 secondes.
                  </p>
                </div>

                <button
                  onClick={handleAvis}
                  className="w-full bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-extrabold py-3 rounded-xl text-sm transition flex items-center justify-center gap-2 shadow-sm"
                >
                  Évaluer le producteur
                  <ArrowRight size={15} />
                </button>
              </div>

              {/* Lien discret pour ignorer */}
              <button
                onClick={handleClose}
                className="text-center text-xs text-gray-400 hover:text-gray-600 transition"
              >
                Non merci, passer
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConfirmReceptionModal;
