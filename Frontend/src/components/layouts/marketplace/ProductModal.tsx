import React, { useState, useEffect } from "react";
import { X, Info, Star, ChevronDown, ChevronUp, MessageCircle, MapPin, User } from "lucide-react";
import StarRating from "./StarRating";
import type { Product } from "./types";
import { usePanierStore } from "../../../store/panierStore";
import api from "../../../services/api";

interface AvisItem {
  id: number;
  note: number;
  commentaire?: string;
  createdAt: string;
  auteur?: { nom: string; prenom: string; photo?: string };
  utilisateur?: { nom: string; prenom: string; photo?: string };
}

interface AvisData {
  moyenne: number;
  total: number;
  distribution: { note: number; count: number }[];
  avis: AvisItem[];
}

interface Props {
  product: Product | null;
  onClose: () => void;
}

const NOTE_LABEL: Record<number, string> = {
  5: "Excellent", 4: "Très bien", 3: "Bien", 2: "Passable", 1: "Mauvais",
};

function getAuteur(a: AvisItem) {
  return a.auteur ?? a.utilisateur ?? { nom: "?", prenom: "?" };
}

function DistributionBar({ note, count, total }: { note: number; count: number; total: number }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-4 text-right text-gray-500 font-medium">{note}</span>
      <Star size={10} className="fill-yellow-400 text-yellow-400 flex-shrink-0" />
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full bg-yellow-400 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <span className="w-6 text-gray-400">{count}</span>
    </div>
  );
}

const ProductModal: React.FC<Props> = ({ product, onClose }) => {
  const [quantity, setQuantity]     = useState(1);
  const [added, setAdded]           = useState(false);
  const [showVendeur, setShowVendeur] = useState(false);
  const [showAvis, setShowAvis]     = useState(false);
  const [avisData, setAvisData]     = useState<AvisData | null>(null);
  const [avisLoading, setAvisLoading] = useState(false);
  const { ajouterAuPanier }         = usePanierStore();

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  useEffect(() => {
    setQuantity(product?.qteMinCommande ?? 1);
    setAdded(false);
    setShowVendeur(false);
    setShowAvis(false);
    setAvisData(null);
  }, [product]);

  // Charger les avis quand on ouvre la section vendeur
  const handleToggleVendeur = () => {
    const next = !showVendeur;
    setShowVendeur(next);
    if (next && !avisData && product?.owner?.userId) {
      setAvisLoading(true);
      api.get(`/avis/producteur/${product.owner.userId}`)
        .then((res) => setAvisData(res.data))
        .catch(() => setAvisData(null))
        .finally(() => setAvisLoading(false));
    }
  };

  if (!product) return null;

  const unite = product.price.split("/")[1]?.trim() ?? "unité";
  const qteMin = product.qteMinCommande ?? 1;
  const stockMax = parseFloat(product.stock.split(" ")[0]) || 9999;
  const moyenneArrondie = avisData ? Math.round(avisData.moyenne * 10) / 10 : 0;

  const handleAjouter = async () => {
    try {
      await ajouterAuPanier(product.id, quantity, {
        id:              product.id,
        libelle:         product.name,
        prixUnitaire:    parseFloat(product.priceRaw.replace(/[^\d.]/g, "")),
        unite,
        image:           product.image,
        qteDisponible:   stockMax,
        qteMinCommande:  qteMin,
        produit:         { nom: product.description },
        producteur: {
          utilisateur: {
            nom:    product.owner.name.split(" ").slice(1).join(" "),
            prenom: product.owner.name.split(" ")[0] ?? "",
          },
        },
      });
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? err?.message ?? "Erreur lors de l'ajout au panier.";
      alert(msg);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col sm:flex-row sm:max-w-3xl max-h-[92vh] sm:max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >

        {/* ── Image — pleine largeur mobile, colonne gauche desktop ── */}
        <div className="relative flex-shrink-0 w-full sm:w-2/5 h-48 sm:h-auto">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
          />
          {/* Badge prix */}
          <div className="absolute top-0 right-0 bg-green-600 text-white text-center font-bold leading-tight px-3 py-2 text-sm rounded-bl-lg">
            {product.priceRaw}<br />/{unite}
          </div>
        </div>

        {/* ── Détails — scrollable ── */}
        <div className="flex-1 flex flex-col px-5 py-5 sm:px-8 sm:py-7 relative overflow-y-auto">

          {/* Bouton fermer */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition"
          >
            <X size={16} className="text-gray-600" />
          </button>

          {/* Nom */}
          <h2 className="font-bold leading-tight mb-1 text-green-600" style={{ fontSize: "22px" }}>
            {product.name}
          </h2>

          {/* Description */}
          <p className="text-gray-400 text-sm mb-4">{product.description}</p>

          {/* Étoiles */}
          <div className="mb-4">
            <StarRating rating={product.rating} />
          </div>

          {/* Prix + stock */}
          <div className="flex items-center gap-5 mb-5">
            <span className="font-bold text-base text-green-600">{product.price}</span>
            <span className="text-gray-500 text-sm">
              stock : <span className="font-bold text-green-600">{product.stock}</span>
            </span>
          </div>

          {/* Quantité */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-400 italic">Quantité</p>
              {qteMin > 1 && (
                <span className="text-[11px] font-semibold bg-amber-50 text-amber-600 border border-amber-200 px-2 py-0.5 rounded-full">
                  Min. {qteMin} {unite}
                </span>
              )}
            </div>
            <div className="flex items-center border border-gray-300 rounded-md overflow-hidden w-fit">
              <button
                onClick={() => setQuantity((q) => Math.max(qteMin, q - 1))}
                disabled={quantity <= qteMin}
                className="w-10 h-10 flex items-center justify-center text-gray-700 font-bold text-lg hover:bg-gray-50 transition border-r border-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
              >−</button>
              <input
                type="number"
                min={qteMin}
                max={stockMax}
                value={quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (isNaN(val)) return;
                  setQuantity(Math.min(stockMax, Math.max(qteMin, val)));
                }}
                onBlur={() => {
                  if (quantity < qteMin) setQuantity(qteMin);
                  if (quantity > stockMax) setQuantity(stockMax);
                }}
                className="w-16 text-center text-base font-semibold text-gray-800 outline-none border-0 py-2 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <button
                onClick={() => setQuantity((q) => Math.min(stockMax, q + 1))}
                disabled={quantity >= stockMax}
                className="w-10 h-10 flex items-center justify-center text-gray-700 font-bold text-lg hover:bg-gray-50 transition border-l border-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
              >+</button>
            </div>
            {quantity >= stockMax && (
              <p className="text-[11px] text-red-400 mt-1">Stock maximum atteint ({stockMax} {unite})</p>
            )}
          </div>

          {/* Bouton panier */}
          <button
            onClick={handleAjouter}
            className="w-full py-3 rounded-lg text-white font-bold text-base transition mb-5 bg-green-600 hover:bg-green-700"
          >
            {added ? "✓ Ajouté au panier" : "Ajouter au panier"}
          </button>

          {/* ── Section propriétaire — toujours visible ── */}
          <hr className="border-gray-200 mb-4" />

          {/* Label fixe */}
          <p className="text-xs text-gray-400 italic flex items-center gap-1 mb-3">
            <Info size={13} className="flex-shrink-0" />
            Informations sur le propriétaire du produit
          </p>

          {/* Ligne fixe : avatar + nom + bouton voir plus */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={product.owner.avatar}
                alt={product.owner.name}
                className="w-10 h-10 rounded-full object-cover flex-shrink-0"
              />
              <div>
                <p className="font-bold text-gray-800 text-sm">{product.owner.name}</p>
                <p className="text-xs text-gray-400 flex items-center gap-1">
                  <MapPin size={10} /> {product.owner.location}
                </p>
              </div>
            </div>
            {/* Bouton voir plus */}
            <button
              onClick={handleToggleVendeur}
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-green-600 transition flex-shrink-0 ml-2"
            >
              {showVendeur ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>

          {/* Contenu accordéon — avis et réputation */}
          {showVendeur && (
            <div className="mt-3 flex flex-col gap-3">

              {/* Chargement */}
              {avisLoading && (
                <div className="h-8 bg-gray-100 animate-pulse rounded" />
              )}

              {/* Distribution des notes */}
              {!avisLoading && avisData && avisData.total > 0 && (
                <div className="bg-gray-50 rounded-xl border border-gray-100 p-3">
                  <p className="text-xs font-bold text-gray-500 mb-2 flex items-center gap-1">
                    <Star size={11} className="fill-yellow-400 text-yellow-400" /> Réputation du vendeur
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-center flex-shrink-0">
                      <span className="text-2xl font-extrabold text-gray-800">{moyenneArrondie}</span>
                      <div className="flex gap-0.5 mt-0.5">
                        {[1,2,3,4,5].map((s) => (
                          <Star key={s} size={10}
                            className={s <= Math.round(moyenneArrondie) ? "fill-yellow-400 text-yellow-400" : "text-gray-200 fill-gray-200"} />
                        ))}
                      </div>
                      <span className="text-[10px] text-gray-400 mt-0.5">{avisData.total} avis</span>
                    </div>
                    <div className="flex-1 flex flex-col gap-1">
                      {[5,4,3,2,1].map((n) => {
                        const d = avisData.distribution.find((d) => d.note === n);
                        return <DistributionBar key={n} note={n} count={d?.count ?? 0} total={avisData.total} />;
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Bouton voir commentaires */}
              {!avisLoading && avisData && avisData.total > 0 && (
                <button
                  onClick={() => setShowAvis((v) => !v)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-green-600 hover:underline transition"
                >
                  <MessageCircle size={13} />
                  {showAvis ? "Masquer les commentaires" : `Voir les ${avisData.total} commentaires`}
                </button>
              )}

              {/* Liste des commentaires */}
              {showAvis && avisData && (
                <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                  {avisData.avis.map((a) => {
                    const auteur = getAuteur(a);
                    return (
                      <div key={a.id} className="flex gap-2 bg-white rounded-xl border border-gray-100 p-3">
                        <div className="w-7 h-7 rounded-full bg-green-50 flex items-center justify-center flex-shrink-0 text-xs font-bold text-green-700">
                          {auteur.prenom?.[0] ?? <User size={11} />}{auteur.nom?.[0] ?? ""}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-gray-700 truncate">
                              {auteur.prenom} {auteur.nom}
                            </p>
                            <div className="flex gap-0.5 flex-shrink-0">
                              {[1,2,3,4,5].map((s) => (
                                <Star key={s} size={9}
                                  className={s <= a.note ? "fill-yellow-400 text-yellow-400" : "text-gray-200 fill-gray-200"} />
                              ))}
                            </div>
                          </div>
                          <p className="text-[10px] text-yellow-600 font-medium">{NOTE_LABEL[a.note] ?? ""}</p>
                          {a.commentaire && (
                            <p className="text-xs text-gray-500 mt-0.5 break-words leading-relaxed">{a.commentaire}</p>
                          )}
                          <p className="text-[10px] text-gray-300 mt-1">
                            {new Date(a.createdAt).toLocaleDateString("fr-FR")}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Aucun avis */}
              {!avisLoading && (!avisData || avisData.total === 0) && (
                <div className="flex flex-col items-center gap-1 py-3 text-center">
                  <Star size={20} className="text-gray-200" />
                  <p className="text-xs text-gray-400">Aucun avis sur ce vendeur pour le moment.</p>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default ProductModal;
