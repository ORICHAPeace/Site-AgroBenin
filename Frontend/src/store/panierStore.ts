import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "../services/api";

export interface PanierItem {
  id: number;
  qte: number;
  offre: {
    id: number;
    libelle: string;
    prixUnitaire: number;
    unite: string;
    image?: string;
    qteDisponible: number;
    qteMinCommande: number;
    produit: { nom: string };
    producteur: { utilisateur: { nom: string; prenom: string } };
  };
}

// Item local pour visiteur non connecté
export interface PanierItemLocal {
  offreId: number;
  qte: number;
  offre: PanierItem["offre"];
}

interface PanierStore {
  items: PanierItem[];
  localItems: PanierItemLocal[]; // panier visiteur
  loading: boolean;
  fetchPanier: () => Promise<void>;
  ajouterAuPanier: (offreId: number, qte: number, offreData?: PanierItem["offre"]) => Promise<void>;
  modifierQuantite: (offreId: number, qte: number) => Promise<void>;
  supprimerDuPanier: (offreId: number) => Promise<void>;
  viderPanier: () => Promise<void>;
  syncLocalToServer: () => Promise<void>; // appelé après connexion
  clearLocal: () => void;
}

const isConnected = () => !!localStorage.getItem("token");

const refetch = async () => {
  const res = await api.get("/panier");
  return res.data.produits ?? [];
};

export const usePanierStore = create<PanierStore>()(
  persist(
    (set, get) => ({
      items: [],
      localItems: [],
      loading: false,

      fetchPanier: async () => {
        if (!isConnected()) return;
        set({ loading: true });
        try {
          const items = await refetch();
          set({ items });
        } catch {
          set({ items: [] });
        } finally {
          set({ loading: false });
        }
      },

      ajouterAuPanier: async (offreId, qte, offreData) => {
        if (!isConnected()) {
          // Panier local pour visiteur — vérification stock côté client
          set((state) => {
            const existing = state.localItems.find((i) => i.offreId === offreId);
            if (existing) {
              const newQte = existing.qte + qte;
              const max = offreData?.qteDisponible ?? existing.offre.qteDisponible ?? Infinity;
              return {
                localItems: state.localItems.map((i) =>
                  i.offreId === offreId ? { ...i, qte: Math.min(newQte, max) } : i
                ),
              };
            }
            if (!offreData) return state;
            return {
              localItems: [...state.localItems, { offreId, qte, offre: offreData }],
            };
          });
          return;
        }
        // Laisse remonter l'erreur 400 du backend (stock insuffisant, qte min...)
        await api.post("/panier/ajouter", { offreId, qte });
        const items = await refetch();
        set({ items });
      },

      modifierQuantite: async (offreId, qte) => {
        if (!isConnected()) {
          set((state) => ({
            localItems: state.localItems.map((i) =>
              i.offreId === offreId ? { ...i, qte } : i
            ),
          }));
          return;
        }
        // Laisse remonter l'erreur 400 du backend
        await api.patch(`/panier/modifier/${offreId}`, { qte });
        const items = await refetch();
        set({ items });
      },

      supprimerDuPanier: async (offreId) => {
        if (!isConnected()) {
          set((state) => ({
            localItems: state.localItems.filter((i) => i.offreId !== offreId),
          }));
          return;
        }
        await api.delete(`/panier/supprimer/${offreId}`);
        const items = await refetch();
        set({ items });
      },

      viderPanier: async () => {
        if (!isConnected()) {
          set({ localItems: [] });
          return;
        }
        await api.delete("/panier/vider");
        set({ items: [] });
      },

      // Appelé après connexion pour fusionner le panier local avec le serveur
      syncLocalToServer: async () => {
        const { localItems } = get();
        if (localItems.length === 0) return;
        for (const item of localItems) {
          try {
            await api.post("/panier/ajouter", { offreId: item.offreId, qte: item.qte });
          } catch {
            // ignorer les erreurs individuelles
          }
        }
        set({ localItems: [] });
        const items = await refetch();
        set({ items });
      },

      clearLocal: () => set({ localItems: [] }),
    }),
    {
      name: "panier-storage",
      partialize: (state) => ({ localItems: state.localItems }), // persister seulement le panier local
    }
  )
);
