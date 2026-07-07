import React, { useState } from "react";
import { X, Star, CheckCircle, Loader2, User } from "lucide-react";
import api from "../../../services/api";

interface Producteur {
  producteurId: number;   // id de la table Producteur (pas Utilisateur)
  nom: string;
  prenom: string;
  photo?: string;
  commandeId: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
  producteur: Producteur;
}

const CRITERES = [
  { key: "service", label: "Qualité du service" },
  { key: "livraison", label: "Rapidité de livraison" },
  { key: "produit", label: "Qualité des produits" },
  { key: "communication", label: "Communication" },
];

const NOTE_LABEL: Record<number, string> = {
  5: "Excellent", 4: "Très bien", 3: "Bien", 2: "Passable", 1: "Mauvais",
};

const AvisModal: React.FC<Props> = ({ open, onClose, producteur }) => {
  const [note, setNote] = useState<number>(0);
  const [hovered, setHovered] = useState<number>(0);
  const [commentaire, setCommentaire] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!note) return;
    setLoading(true);
    setError(null);

    try {
      await api.post("/avis", {
        producteurId: producteur.producteurId,
        commandeId: producteur.commandeId,
        note,
        commentaire: commentaire.trim() || undefined,
      });
      setSubmitted(true);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? "Une erreur est survenue, réessayez.";
      if (typeof msg === "string" && msg.toLowerCase().includes("déjà laissé")) {
        setSubmitted(true);
      } else {
        setError(Array.isArray(msg) ? msg.join(", ") : msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSubmitted(false);
    setNote(0);
    setHovered(0);
    setCommentaire("");
    setError(null);
    onClose();
  };

  if (!open) return null;

  const displayNote = hovered || note;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-800">Évaluer le producteur</h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-700 transition">
            <X size={20} />
          </button>
        </div>

        <div className="px-6 py-6 flex flex-col gap-5">
          {!submitted ? (
            <>
              {/* Profil producteur */}
              <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-4">
                <div className="w-12 h-12 rounded-full bg-green-100 overflow-hidden flex-shrink-0 flex items-center justify-center">
                  {producteur.photo ? (
                    <img src={producteur.photo} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User size={22} className="text-green-600" />
                  )}
                </div>
                <div>
                  <p className="font-bold text-gray-800 text-sm">
                    {producteur.prenom} {producteur.nom}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Comment évaluez-vous son service global ?
                  </p>
                </div>
              </div>

              {/* Étoiles */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setNote(star)}
                      onMouseEnter={() => setHovered(star)}
                      onMouseLeave={() => setHovered(0)}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        size={36}
                        className={
                          star <= displayNote
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-gray-200 fill-gray-200"
                        }
                      />
                    </button>
                  ))}
                </div>
                {displayNote > 0 && (
                  <p className="text-sm font-semibold text-yellow-600">
                    {NOTE_LABEL[displayNote]}
                  </p>
                )}
                {!displayNote && (
                  <p className="text-xs text-gray-400">Cliquez pour noter</p>
                )}
              </div>

              {/* Critères indicatifs */}
              <div className="grid grid-cols-2 gap-2">
                {CRITERES.map((c) => (
                  <div key={c.key} className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-400 flex-shrink-0" />
                    <span className="text-xs text-gray-500">{c.label}</span>
                  </div>
                ))}
              </div>

              {/* Commentaire */}
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1.5 block">
                  Commentaire <span className="font-normal text-gray-400">(optionnel)</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Partagez votre expérience avec ce producteur..."
                  value={commentaire}
                  onChange={(e) => setCommentaire(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-green-400 transition resize-none"
                />
              </div>

              {error && (
                <p className="text-sm text-red-500 bg-red-50 rounded-xl px-4 py-2">{error}</p>
              )}

              <button
                onClick={handleSubmit}
                disabled={!note || loading}
                className="w-full bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-extrabold py-3 rounded-xl text-sm transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading && <Loader2 size={16} className="animate-spin" />}
                Envoyer mon avis
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-4 text-center py-4">
              <div className="w-16 h-16 rounded-full bg-yellow-100 flex items-center justify-center">
                <CheckCircle size={36} className="text-yellow-500" />
              </div>
              <p className="font-extrabold text-gray-800 text-lg">Merci pour votre avis !</p>
              <p className="text-sm text-gray-500">
                Votre évaluation aide d'autres acheteurs à choisir leurs producteurs en confiance.
              </p>
              <button
                onClick={handleClose}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl text-sm transition"
              >
                Fermer
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AvisModal;
