import { create } from "zustand";
import { persist } from "zustand/middleware";

interface User {
  id: number;
  nom: string;
  prenom: string;
  telephone: string;
  role: string;
  photo?: string;
}

interface AuthStore {
  user: User | null;
  token: string | null;
  _hasHydrated: boolean;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
  setHasHydrated: (v: boolean) => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      _hasHydrated: false,

      setHasHydrated: (v) => set({ _hasHydrated: v }),

      setAuth: (user, token) => {
        localStorage.setItem("token", token);
        set({ user, token });
      },

      logout: () => {
        localStorage.removeItem("token");
        set({ user: null, token: null });
      },

      isAuthenticated: () => !!get().token,
    }),
    {
      name: "auth-storage",
      onRehydrateStorage: () => (state) => {
        if (state?.token) {
          localStorage.setItem("token", state.token);
        } else {
          localStorage.removeItem("token");
        }
        // Marquer la réhydratation comme terminée
        state?.setHasHydrated(true);
      },
    }
  )
);
