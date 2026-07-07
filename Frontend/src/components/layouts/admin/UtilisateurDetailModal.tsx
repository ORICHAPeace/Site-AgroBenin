import React, { useState } from "react";
import {
  X, CheckCircle, XCircle, Phone, MapPin, Calendar,
  CreditCard, AlertTriangle, ZoomIn, Camera, User,
  ShoppingBag, PowerOff, Power,
} from "lucide-react";

export interface UtilisateurDetail {
  id: number;
  nom: string;
  prenom: string;
  telephone: string;
  email?: string;
  adresse?: string;
  createdAt: string;
  role: "acheteur" | "producteur" | "administrateur";
  isVerified: boolean;
  isRejected: boolean;
  /** Photo de profil (modifiable par l'utilisateur) */
  photo?: string;
  /** Selfie soumis à l'inscription pour vérification — distinct de la photo de profil */
  photoVerification?: string;
  producteur?: {
    id: number;
    carteIdentite?: string | null;
    approvedByAdmin: boolean;
  } | null;
}

interface Props {
  user: UtilisateurDetail | null;
  loading?: boolean;
  onValider?: () => void;
  onRejeter?: () => void;
  onDesactiver?: () => void;
  onActiver?: () => void;
  onClose: () => void;
}

const ZoomableImage: React.FC<{
  src: string; alt: string; className?: string; onZoom: (src: string) => void;
}> = ({ src, alt, className, onZoom }) => (
  <div
    className={`relative group cursor-pointer rounded-xl overflow-hidden border border-gray-200 ${className}`}
    onClick={() => onZoom(src)}
  >
    <img src={src} alt={alt} className="w-full h-full object-cover" />
    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center">
      <div className="opacity-0 group-hover:opacity-100 transition bg-white/90 rounded-full p-2">
        <ZoomIn size={18} className="text-gray-700" />
      </div>
    </div>
    <p className="absolute bottom-2 right-2 text-[10px] text-white bg-black/50 px-2 py-0.5 rounded-full">
      Cliquer pour agrandir
    </p>
  </div>
);

const UtilisateurDetailModal: React.FC<Props> = ({
  user, loading = false,
  onValider, onRejeter, onDesactiver, onActiver,
  onClose,
}) => {
  const [zoomImg, setZoomImg] = useState<string | null>(null);

  if (!user) return null;

  const isPending  = user.role === "producteur" && user.producteur != null && !user.producteur.approvedByAdmin && !user.isRejected;
  const isActive   = user.isVerified && !isPending;
  const isRejected = user.role === "producteur" && user.isRejected;

  const dateInscription = new Date(user.createdAt).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "long", year: "numeric",
  });

  const roleBadge = () => {
    if (user.role === "producteur") return (
      <span className="text-[10px] font-bold uppercase tracking-widest bg-[#F1F9F1] text-[#2d6a2d] px-2 py-0.5 rounded-full border border-[#b6ddb6]">
        Producteur
      </span>
    );
    if (user.role === "acheteur") return (
      <span className="text-[10px] font-bold uppercase tracking-widest bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-200">
        Acheteur
      </span>
    );
    return null;
  };

  const statutBadge = () => {
    if (isPending) return (
      <span className="flex items-center gap-1.5 text-xs font-bold text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" /> En attente
      </span>
    );
    if (isRejected) return (
      <span className="flex items-center gap-1.5 text-xs font-bold text-red-500 bg-red-50 border border-red-200 px-2.5 py-1 rounded-full">
        <XCircle size={11} /> Rejeté
      </span>
    );
    if (isActive) return (
      <span className="flex items-center gap-1.5 text-xs font-bold text-[#2d6a2d] bg-[#F1F9F1] border border-[#b6ddb6] px-2.5 py-1 rounded-full">
        <CheckCircle size={11} /> Actif
      </span>
    );
    return (
      <span className="flex items-center gap-1.5 text-xs font-bold text-gray-400 bg-gray-100 border border-gray-200 px-2.5 py-1 rounded-full">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" /> Désactivé
      </span>
    );
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
            {statutBadge()}
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition">
              <X size={20} />
            </button>
          </div>

          <div className="px-6 py-6 flex flex-col gap-6">

            {/* Identité */}
            <div className="bg-gray-50 rounded-xl p-4 flex flex-col gap-3">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">
                Informations personnelles
              </p>
              <div className="flex items-center gap-3 mb-1">
                <div className="w-10 h-10 rounded-full bg-[#F1F9F1] border border-[#b6ddb6] flex items-center justify-center font-bold text-[#2d6a2d] text-sm uppercase flex-shrink-0">
                  {user.prenom[0]}{user.nom[0]}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-extrabold text-gray-900 text-base leading-tight">
                    {user.prenom} {user.nom}
                  </p>
                  {roleBadge()}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-start gap-2">
                  <Phone size={13} className="text-gray-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[10px] text-gray-400">Téléphone</p>
                    <p className="text-sm font-semibold text-gray-800">{user.telephone}</p>
                  </div>
                </div>
                {user.email && (
                  <div className="flex items-start gap-2">
                    <User size={13} className="text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-[10px] text-gray-400">Email</p>
                      <p className="text-sm font-semibold text-gray-800 truncate">{user.email}</p>
                    </div>
                  </div>
                )}
                {user.adresse && (
                  <div className="flex items-start gap-2">
                    <MapPin size={13} className="text-gray-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-[10px] text-gray-400">Adresse</p>
                      <p className="text-sm font-semibold text-gray-800">{user.adresse}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-2">
                  <Calendar size={13} className="text-gray-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-[10px] text-gray-400">Inscription</p>
                    <p className="text-sm font-semibold text-gray-800">{dateInscription}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Photo de vérification (selfie soumis à l'inscription) */}
            {user.role === "producteur" && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Camera size={14} className="text-gray-500" />
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                    Selfie de vérification
                  </p>
                  <span className="text-[10px] text-gray-400 italic">(soumis à l'inscription, distinct du profil)</span>
                </div>
                {user.photoVerification ? (
                  <ZoomableImage src={user.photoVerification} alt="Selfie de vérification" className="h-48" onZoom={setZoomImg} />
                ) : (
                  <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl p-4">
                    <Camera size={16} className="text-gray-300 flex-shrink-0" />
                    <p className="text-sm text-gray-400 italic">Aucun selfie fourni</p>
                  </div>
                )}
              </div>
            )}

            {/* Carte d'identité — producteurs uniquement */}
            {user.role === "producteur" && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <CreditCard size={14} className="text-gray-500" />
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                    Pièce d'identité
                  </p>
                </div>
                {user.producteur?.carteIdentite ? (
                  <ZoomableImage
                    src={user.producteur.carteIdentite}
                    alt="Carte d'identité"
                    className="h-48"
                    onZoom={setZoomImg}
                  />
                ) : (
                  <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
                    <AlertTriangle size={16} className="text-amber-500 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-semibold text-amber-700">Aucune pièce fournie</p>
                      <p className="text-xs text-amber-600 mt-0.5">Le producteur n'a pas soumis de pièce d'identité.</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Acheteur — pas de documents, juste un résumé */}
            {user.role === "acheteur" && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
                <ShoppingBag size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-blue-700">Compte acheteur</p>
                  <p className="text-xs text-blue-600 mt-0.5 leading-relaxed">
                    Les acheteurs ne soumettent pas de documents à l'inscription.
                    Leur compte est activé automatiquement après vérification OTP.
                  </p>
                </div>
              </div>
            )}

            {/* Actions selon l'état */}
            <div className="flex gap-3 flex-wrap">

              {/* Producteur en attente → Valider / Rejeter */}
              {isPending && onValider && onRejeter && (
                <>
                  <div className="w-full bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-700 leading-relaxed">
                    <strong>Rappel :</strong> En validant, le producteur pourra publier des offres sur la marketplace.
                  </div>
                  <button onClick={onRejeter} disabled={loading}
                    className="flex-1 flex items-center justify-center gap-2 py-3 border border-red-200 text-red-500 hover:bg-red-50 font-semibold text-sm rounded-xl transition disabled:opacity-50">
                    <XCircle size={16} /> Rejeter
                  </button>
                  <button onClick={onValider} disabled={loading}
                    className="flex-1 flex items-center justify-center gap-2 py-3 bg-[#2d6a2d] hover:bg-[#245224] text-white font-semibold text-sm rounded-xl transition disabled:opacity-50">
                    {loading
                      ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      : <CheckCircle size={16} />
                    }
                    Valider l'inscription
                  </button>
                </>
              )}

              {/* Compte actif → Désactiver */}
              {isActive && !isPending && onDesactiver && (
                <button onClick={onDesactiver} disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 border border-gray-200 text-gray-500 hover:bg-gray-50 font-semibold text-sm rounded-xl transition disabled:opacity-50">
                  <PowerOff size={15} /> Désactiver le compte
                </button>
              )}

              {/* Compte désactivé/rejeté → Activer */}
              {(!isActive || isRejected) && !isPending && onActiver && (
                <button onClick={onActiver} disabled={loading}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 border border-[#b6ddb6] text-[#2d6a2d] hover:bg-[#F1F9F1] font-semibold text-sm rounded-xl transition disabled:opacity-50">
                  <Power size={15} /> Activer le compte
                </button>
              )}

              {/* Toujours : bouton fermer */}
              <button onClick={onClose}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 border border-gray-200 text-gray-500 hover:bg-gray-50 font-semibold text-sm rounded-xl transition">
                Fermer
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Zoom image */}
      {zoomImg && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setZoomImg(null)}>
          <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setZoomImg(null)}
              className="absolute -top-3 -right-3 bg-white rounded-full p-1.5 shadow-lg hover:bg-gray-100 transition z-10">
              <X size={16} className="text-gray-700" />
            </button>
            <img src={zoomImg} alt="Document" className="w-full rounded-xl shadow-2xl" />
          </div>
        </div>
      )}
    </>
  );
};

export default UtilisateurDetailModal;
