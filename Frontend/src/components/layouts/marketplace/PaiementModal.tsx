import React, { useState } from "react";
import { X, Lock, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import api from "../../../services/api";
import { useNotifStore } from "../../../store/notifStore";
import { useAuthStore } from "../../../store/authStore";

const KKIAPAY_PUBLIC_KEY = import.meta.env.VITE_KKIAPAY_PUBLIC_KEY ?? "503bbe304b9c11f18c73cd86c3f57ee3";

declare function openKkiapayWidget(options: {
  amount: number;
  api_key: string;
  sandbox: boolean;
  phone?: string;
  fullname?: string;
  email?: string;
}): void;

declare function addSuccessListener(cb: (response: { transactionId: string }) => void): void;
declare function addFailedListener(cb: (err: any) => void): void;

interface Props {
  open: boolean;
  onClose: () => void;
  montant: number;
  reference: string;
  commandeId: number;
  onSuccess?: () => void;
}

type Step = "idle" | "loading" | "succes" | "erreur";

const PaiementModal: React.FC<Props> = ({
  open, onClose, montant, reference, commandeId, onSuccess,
}) => {
  const [step, setStep]     = useState<Step>("idle");
  const [errMsg, setErrMsg] = useState("");
  const fetchNotifs         = useNotifStore((s) => s.fetchNotifs);
  const authUser            = useAuthStore((s) => s.user);

  const handleClose = () => {
    setStep("idle");
    setErrMsg("");
    onClose();
  };

  const handlePayer = async () => {
    setStep("loading");
    setErrMsg("");

    try {
      // 1. Initier le paiement côté backend
      const { data } = await api.post(`/paiements/${commandeId}/initier`);

      // 2. Écouter le succès Kkiapay
      addSuccessListener(async (response) => {
        console.log('[Kkiapay] succès response:', JSON.stringify(response));
        try {
          // 3. Vérifier et confirmer côté backend
          await api.post(`/paiements/${commandeId}/confirmer`, {
            transactionId: response.transactionId,
          });
          setStep("succes");
          fetchNotifs(); // ← rafraîchir les notifs immédiatement
          onSuccess?.();
        } catch (err: any) {
          setStep("erreur");
          setErrMsg(err?.response?.data?.message ?? "Erreur de confirmation. Contactez le support.");
        }
      });

      // 3. Écouter l'échec Kkiapay
      addFailedListener((err) => {
        setStep("erreur");
        setErrMsg(err?.message ?? "Le paiement a échoué ou a été annulé.");
      });

      // 4. Ouvrir le widget
      // Construire le nom complet : priorité aux données backend, fallback sur le store auth
      const fullname =
        data.nom?.trim() ||
        [authUser?.prenom, authUser?.nom].filter(Boolean).join(" ") ||
        "";

      openKkiapayWidget({
        amount:   data.montant,
        api_key:  KKIAPAY_PUBLIC_KEY,
        sandbox:  true, // → false en production
        phone:    data.telephone ?? "",
        fullname,
        email:    data.email ?? "",
      });

      setStep("idle");

    } catch (err: any) {
      setStep("erreur");
      setErrMsg(err?.response?.data?.message ?? "Impossible d'initier le paiement.");
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-800">
            {step === "succes" ? "Paiement réussi" : "Paiement Mobile Money"}
          </h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-700 transition">
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-6 flex flex-col gap-5">

          {/* ── IDLE / LOADING ── */}
          {(step === "idle" || step === "loading") && (
            <>
              <div className="bg-green-50 border border-green-100 rounded-xl p-4 text-center">
                <p className="text-xs text-gray-400 mb-1">Montant à payer</p>
                <p className="text-3xl font-extrabold text-green-700">
                  {montant.toLocaleString()} <span className="text-lg font-normal">FCFA</span>
                </p>
                <p className="text-xs text-gray-400 mt-1">Réf : {reference}</p>
              </div>

              <div className="flex items-start gap-2 text-xs text-gray-500 bg-gray-50 rounded-xl p-3">
                <Lock size={13} className="text-gray-400 flex-shrink-0 mt-0.5" />
                <span>
                  Vos fonds seront sécurisés jusqu'à confirmation de réception.
                  Le producteur sera crédité uniquement après votre confirmation.
                </span>
              </div>

              <button
                onClick={handlePayer}
                disabled={step === "loading"}
                className="w-full bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-extrabold py-3 rounded-xl text-sm transition disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {step === "loading"
                  ? <><Loader2 size={16} className="animate-spin" /> Chargement…</>
                  : "Procéder au paiement"
                }
              </button>

              <p className="text-center text-xs text-gray-400">
                Propulsé par <span className="font-semibold text-gray-600">Kkiapay</span> · MTN & Moov acceptés
              </p>
            </>
          )}

          {/* ── SUCCÈS ── */}
          {step === "succes" && (
            <>
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle size={36} className="text-green-600" />
                </div>
              </div>
              <div className="text-center">
                <p className="font-extrabold text-gray-800 text-lg">Paiement effectué !</p>
                <p className="text-sm text-gray-500 mt-1">
                  {montant.toLocaleString()} FCFA ont été débités.<br />
                  Confirmez la réception une fois livré pour libérer les fonds au producteur.
                </p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3 text-xs text-gray-400 text-center">
                Réf : {reference}
              </div>
              <button onClick={handleClose}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl text-sm transition">
                Fermer
              </button>
            </>
          )}

          {/* ── ERREUR ── */}
          {step === "erreur" && (
            <>
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertCircle size={36} className="text-red-500" />
                </div>
              </div>
              <div className="text-center">
                <p className="font-extrabold text-gray-800 text-lg">Paiement échoué</p>
                <p className="text-sm text-gray-500 mt-1">{errMsg}</p>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep("idle")}
                  className="flex-1 border border-gray-200 text-gray-600 hover:bg-gray-50 font-medium py-2.5 rounded-xl text-sm transition">
                  Réessayer
                </button>
                <button onClick={handleClose}
                  className="flex-1 bg-gray-800 hover:bg-gray-900 text-white font-bold py-2.5 rounded-xl text-sm transition">
                  Fermer
                </button>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  );
};

export default PaiementModal;
