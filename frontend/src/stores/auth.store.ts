import { create } from "zustand";

import type { User } from "../types/user.type";

type AuthState = {
  user: User | null;
  isAuth: boolean;
  setUser: (user: User | null) => void;
  clearUser: () => void;
};

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  isAuth: false,
  setUser: (user) => set({ user, isAuth: user !== null }),
  clearUser: () => set({ user: null, isAuth: false }),
}));
