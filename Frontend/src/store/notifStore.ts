import { create } from "zustand";
import api from "../services/api";

export type NotifType =
  | "nouvelle_commande"
  | "commande_validee"
  | "commande_rejetee"
  | "commande_annulee"
  | "frais_definis"
  | "paiement_confirme"
  | "reception_confirmee"
  | "suggestion_catalogue";

export interface Notif {
  id: number;
  type: NotifType;
  titre: string;
  message: string;
  lu: boolean;
  lien?: string;
  createdAt: string;
}

interface NotifStore {
  notifs: Notif[];
  loading: boolean;
  fetchNotifs: () => Promise<void>;
  markRead: (id: number) => Promise<void>;
  markAllRead: () => Promise<void>;
  supprimer: (id: number) => Promise<void>;
  toutSupprimer: () => Promise<void>;
  unreadCount: () => number;
  clearOnLogout: () => void;
}

export const useNotifStore = create<NotifStore>()((set, get) => ({
  notifs: [],
  loading: false,

  fetchNotifs: async () => {
    set({ loading: true });
    try {
      const res = await api.get("/notifications");
      set({ notifs: res.data });
    } catch {
      // silencieux — l'utilisateur n'est peut-être pas connecté
    } finally {
      set({ loading: false });
    }
  },

  markRead: async (id) => {
    // Optimistic update
    set((state) => ({
      notifs: state.notifs.map((n) => n.id === id ? { ...n, lu: true } : n),
    }));
    try {
      await api.patch(`/notifications/${id}/lire`);
    } catch {
      // rollback si erreur
      set((state) => ({
        notifs: state.notifs.map((n) => n.id === id ? { ...n, lu: false } : n),
      }));
    }
  },

  markAllRead: async () => {
    // Optimistic update
    set((state) => ({
      notifs: state.notifs.map((n) => ({ ...n, lu: true })),
    }));
    try {
      await api.patch("/notifications/tout-lire");
    } catch {
      // re-fetch pour resynchroniser
      get().fetchNotifs();
    }
  },

  supprimer: async (id) => {
    set((state) => ({ notifs: state.notifs.filter((n) => n.id !== id) }));
    try {
      await api.delete(`/notifications/${id}`);
    } catch {
      get().fetchNotifs();
    }
  },

  toutSupprimer: async () => {
    set({ notifs: [] });
    try {
      await api.delete("/notifications");
    } catch {
      get().fetchNotifs();
    }
  },

  unreadCount: () => get().notifs.filter((n) => !n.lu).length,

  clearOnLogout: () => set({ notifs: [], loading: false }),
}));
