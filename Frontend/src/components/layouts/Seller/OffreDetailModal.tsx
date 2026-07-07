import React from "react";
import { X, Tag, Layers, TrendingUp, Edit, Trash2, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DEFAULT_IMAGE } from "../../../services/defaults";

interface Offre {
  id: number;
  libelle: string;
  description?: string;
  prixUnitaire: number;
  unite: string;
  qteDisponible: number;
  seuilAlerte?: number | null;
  qteMinCommande?: number;
  statut: string;
  image?: string;
  produit: { nom: string; categorie: { libelle: string } };
}

interface Props {
  offre: Offre | null;
  onClose: () => void;
  onDelete: (id: number) => void;
}

const OffreDetailModal: React.FC<Props> = ({ offre, onClose, onDelete }) => {
  const navigate = useNavigate();

  if (!offre) return null;

  const valeurStock = offre.prixUnitaire * offre.qteDisponible;
  const isActif     = offre.statut === "disponible";
  const stockBas    = offre.seuilAlerte != null && offre.qteDisponible <= offre.seuilAlerte;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: "modalIn 0.2s ease-out" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isActif ? "bg-[#2d6a2d]" : "bg-gray-300"}`} />
            <span className={`text-xs font-semibold ${isActif ? "text-[#2d6a2d]" : "text-gray-400"}`}>
              {isActif ? "Actif — visible sur la marketplace" : "Suspendu"}
            </span>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition">
            <X size={20} />
          </button>
        </div>

        {/* Image + infos principales */}
        <div className="flex gap-5 px-6 py-5 border-b border-gray-100">
          <div className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
            <img
              src={offre.image ?? DEFAULT_IMAGE}
              alt={offre.libelle}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-extrabold text-gray-900 leading-tight">{offre.libelle}</h2>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                {offre.produit.categorie.libelle}
              </span>
              <span className="text-xs text-gray-400">·</span>
              <span className="text-xs text-gray-500">{offre.produit.nom}</span>
            </div>
            {offre.description && (
              <p className="text-xs text-gray-500 mt-2 leading-relaxed line-clamp-2">{offre.description}</p>
            )}
          </div>
        </div>

        {/* Métriques */}
        <div className="grid grid-cols-3 divide-x divide-gray-100 border-b border-gray-100">
          <div className="px-5 py-4 text-center">
            <div className="flex items-center justify-center gap-1 text-gray-400 mb-1">
              <Tag size={12} />
              <span className="text-[10px] uppercase tracking-wide font-medium">Prix unitaire</span>
            </div>
            <p className="text-lg font-extrabold text-gray-900">{offre.prixUnitaire.toLocaleString()}</p>
            <p className="text-xs text-gray-400">FCFA / {offre.unite}</p>
          </div>
          <div className="px-5 py-4 text-center">
            <div className="flex items-center justify-center gap-1 text-gray-400 mb-1">
              <Layers size={12} />
              <span className="text-[10px] uppercase tracking-wide font-medium">Stock</span>
            </div>
            <p className={`text-lg font-extrabold ${stockBas ? "text-red-500" : offre.qteDisponible < 100 ? "text-amber-500" : "text-gray-900"}`}>
              {offre.qteDisponible.toLocaleString()}
            </p>
            <p className="text-xs text-gray-400">{offre.unite} disponibles</p>
          </div>
          <div className="px-5 py-4 text-center">
            <div className="flex items-center justify-center gap-1 text-gray-400 mb-1">
              <TrendingUp size={12} />
              <span className="text-[10px] uppercase tracking-wide font-medium">Valeur stock</span>
            </div>
            <p className="text-lg font-extrabold text-[#2d6a2d]">{valeurStock.toLocaleString()}</p>
            <p className="text-xs text-gray-400">FCFA total</p>
          </div>
        </div>

        {/* Seuils */}
        {(offre.seuilAlerte != null || (offre.qteMinCommande && offre.qteMinCommande > 1)) && (
          <div className="px-6 py-3 border-b border-gray-100 flex items-center gap-4 flex-wrap">
            {offre.seuilAlerte != null && (
              <span className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full border ${
                stockBas
                  ? "bg-red-50 border-red-200 text-red-600"
                  : "bg-amber-50 border-amber-200 text-amber-700"
              }`}>
                <AlertTriangle size={11} />
                Alerte à {offre.seuilAlerte} {offre.unite}
                {stockBas && " — Stock critique !"}
              </span>
            )}
            {offre.qteMinCommande && offre.qteMinCommande > 1 && (
              <span className="flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full border bg-blue-50 border-blue-200 text-blue-700">
                🛒 Min. commande : {offre.qteMinCommande} {offre.unite}
              </span>
            )}
          </div>
        )}

        {/* Barre de stock */}
        <div className="px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-gray-400">Niveau de stock</span>
            <span className={`text-xs font-semibold ${offre.qteDisponible < 100 ? "text-amber-500" : "text-[#2d6a2d]"}`}>
              {offre.qteDisponible < 100 ? "Faible" : "Suffisant"}
            </span>
          </div>
          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${offre.qteDisponible < 100 ? "bg-amber-400" : "bg-[#2d6a2d]"}`}
              style={{ width: `${Math.min((offre.qteDisponible / 1000) * 100, 100)}%` }}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between px-6 py-4">
          <button
            onClick={() => { onDelete(offre.id); onClose(); }}
            className="flex items-center gap-2 text-xs text-red-400 hover:text-red-600 font-medium transition"
          >
            <Trash2 size={14} /> Supprimer
          </button>
          <div className="flex items-center gap-2">
            <button onClick={onClose}
              className="px-4 py-2 text-xs text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-50 transition font-medium">
              Fermer
            </button>
            <button
              onClick={() => { onClose(); navigate(`/seller/produits/${offre.id}/modifier`); }}
              className="flex items-center gap-2 px-4 py-2 text-xs bg-[#2d6a2d] hover:bg-[#245224] text-white font-semibold rounded-lg transition"
            >
              <Edit size={13} /> Modifier
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes modalIn {
          from { opacity: 0; transform: scale(0.97) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default OffreDetailModal;
