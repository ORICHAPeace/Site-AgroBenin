import React, { useEffect, useState, useMemo } from "react";
import { X, Trash2 } from "lucide-react";
import { usePanierStore } from "../../../store/panierStore";
import type { PanierItem } from "../../../store/panierStore";
import CommandeStack from "./CommandeModal";
import { useAuthStore } from "../../../store/authStore";
import { DEFAULT_IMAGE } from "../../../services/defaults";
import { useNavigate } from "react-router-dom";

interface Props {
  open: boolean;
  onClose: () => void;
}

const PanierDrawer: React.FC<Props> = ({ open, onClose }) => {
  const { items, localItems, loading, fetchPanier, modifierQuantite, supprimerDuPanier } = usePanierStore();
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  // Pile de groupes à commander — chaque groupe = un producteur
  const [pile, setPile] = useState<{ nom: string; items: PanierItem[]; originalIndex: number; originalTotal: number }[]>([]);

  useEffect(() => {
    if (open && isAuthenticated()) fetchPanier();
  }, [open]);

  const displayItems: PanierItem[] = isAuthenticated()
    ? items
    : localItems.map((i) => ({ id: i.offreId, qte: i.qte, offre: i.offre }));

  const total = displayItems.reduce((sum, item) => sum + item.offre.prixUnitaire * item.qte, 0);

  // Grouper par producteur
  const groupes = useMemo(() => {
    const map = new Map<string, { nom: string; items: PanierItem[] }>();
    for (const item of displayItems) {
      const key = `${item.offre.producteur.utilisateur.prenom} ${item.offre.producteur.utilisateur.nom}`;
      if (!map.has(key)) map.set(key, { nom: key, items: [] });
      map.get(key)!.items.push(item);
    }
    return Array.from(map.values());
  }, [displayItems]);

  const handleValider = () => {
    if (!isAuthenticated()) {
      onClose();
      navigate("/register");
      return;
    }
    const total = groupes.length;
    setPile(groupes.map((g, i) => ({
      ...g,
      originalIndex: i,      // index permanent (1-based affiché)
      originalTotal: total,  // total permanent
    })));
    onClose();
  };

  // Quand une commande est validée, retirer le groupe actif (premier de la pile)
  const handleSuccess = () => {
    setPile((prev) => prev.slice(1));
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
          <h2 className="text-lg font-bold text-gray-900">Votre Panier</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition">
            <X size={22} />
          </button>
        </div>

        {/* Contenu scrollable */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => <div key={i} className="h-20 bg-gray-100 animate-pulse rounded" />)}
            </div>
          ) : displayItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-3">
              <p className="text-sm">Votre panier est vide.</p>
              <button onClick={() => { onClose(); navigate("/marketplace"); }} className="text-sm text-green-600 font-semibold hover:underline">
                Continuer mes achats
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {displayItems.map((item) => {
                const qteMin  = item.offre.qteMinCommande ?? 1;
                const qteMax  = item.offre.qteDisponible ?? 9999;
                const atMin   = item.qte <= qteMin;
                const atMax   = item.qte >= qteMax;

                return (
                  <div key={item.id} className="flex gap-3 py-4 items-start">
                    <div className="relative w-20 h-20 flex-shrink-0">
                      <div className="absolute top-0 right-0 bg-green-600 text-white text-[10px] font-semibold px-1.5 py-0.5 leading-tight z-10">
                        {item.offre.prixUnitaire} f<br />/{item.offre.unite}
                      </div>
                      <img src={item.offre.image ?? DEFAULT_IMAGE} alt={item.offre.libelle}
                        className="w-full h-full object-cover rounded" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-bold text-green-600 truncate">{item.offre.libelle}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Prix : <span className="font-semibold">{item.offre.prixUnitaire} FCFA/{item.offre.unite}</span>
                      </p>
                      {/* Stock restant */}
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        Stock : <span className={atMax ? "text-red-400 font-semibold" : ""}>{qteMax} {item.offre.unite}</span>
                      </p>
                      {/* Contrôle quantité */}
                      <div className="flex items-center border border-gray-200 rounded overflow-hidden w-fit mt-2">
                        <button
                          disabled={atMin}
                          className="px-2.5 py-1 bg-gray-50 hover:bg-gray-100 text-green-600 font-bold text-sm border-r border-gray-200 transition disabled:opacity-30 disabled:cursor-not-allowed"
                          onClick={() => modifierQuantite(item.offre.id, Math.max(qteMin, item.qte - 1)).catch((e) => alert(e?.response?.data?.message ?? e.message))}
                        >−</button>
                        <input
                          type="number"
                          min={qteMin}
                          max={qteMax}
                          value={item.qte}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (isNaN(val)) return;
                            const clamped = Math.min(qteMax, Math.max(qteMin, val));
                            modifierQuantite(item.offre.id, clamped).catch((err) =>
                              alert(err?.response?.data?.message ?? err.message)
                            );
                          }}
                          className="w-12 text-center text-xs font-medium py-1 outline-none border-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <button
                          disabled={atMax}
                          className="px-2.5 py-1 bg-gray-50 hover:bg-gray-100 text-green-600 font-bold text-sm border-l border-gray-200 transition disabled:opacity-30 disabled:cursor-not-allowed"
                          onClick={() => modifierQuantite(item.offre.id, Math.min(qteMax, item.qte + 1)).catch((e) => alert(e?.response?.data?.message ?? e.message))}
                        >+</button>
                      </div>
                      {atMax && (
                        <p className="text-[10px] text-red-400 mt-1">Stock maximum atteint</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end justify-between gap-3 flex-shrink-0">
                      <span className="text-sm font-bold text-gray-800">
                        {(item.offre.prixUnitaire * item.qte).toLocaleString()} F
                      </span>
                      <button onClick={() => supprimerDuPanier(item.offre.id)} className="text-red-400 hover:text-red-600 transition">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {displayItems.length > 0 && (
          <div className="border-t border-gray-200 px-5 py-4 flex flex-col gap-3">
            {groupes.length > 1 && (
              <div className="bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 text-xs text-amber-700">
                🛒 {groupes.length} producteurs — {groupes.length} bons de commande seront créés
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500 italic">Total</span>
              <span className="text-lg font-bold text-gray-900">{total.toLocaleString()} FCFA</span>
            </div>
            {!isAuthenticated() && (
              <p className="text-xs text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
                Connectez-vous pour passer commande — votre panier sera conservé.
              </p>
            )}
            <button onClick={handleValider}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition text-sm">
              {isAuthenticated() ? "Valider le panier" : "Se connecter pour commander"}
            </button>
          </div>
        )}
      </div>

      {/* Pile de modals superposés — un par producteur */}
      <CommandeStack
        groupes={pile}
        onClose={() => setPile([])}
        onGroupeSuccess={handleSuccess}
        onGroupeSkip={handleSuccess}
      />
    </>
  );
};

export default PanierDrawer;
