import { api } from "../modules/axios.module";
import { useAuthStore } from "../stores/auth.store";
import type { User } from "../types/user.type";

// A bejelentkezés az API-ban REST végpontokon maradt (/auth)
type UserResponse = { success: boolean; user: User };

export type ProfileValues = {
  name?: string;
  currentPassword?: string;
  newPassword?: string;
};

export const login = async (email: string, password: string) => {
  const { data } = await api.post<UserResponse>("/auth/login", { email, password });
  useAuthStore.getState().setUser(data.user);
  return data.user;
};

export const register = async (values: { name: string; email: string; password: string }) => {
  const { data } = await api.post<{ success: boolean; message: string }>("/auth/register", values);
  return data.message;
};

export const updateProfile = async (values: ProfileValues) => {
  const { data } = await api.put<UserResponse>("/auth/profile", values);
  useAuthStore.getState().setUser(data.user);
  return data.user;
};

// Ha a kérés el is bukik, a felhasználót helyben akkor is kijelentkeztetjük
export const logout = async () => {
  try {
    await api.get("/auth/logout");
  } catch {
    // A hibát nem jelezzük, a kijelentkezés szándéka fontosabb
  } finally {
    useAuthStore.getState().clearUser();
  }
};

// Az alkalmazás indulásakor: a süti alapján betölti a felhasználót (és megújítja a sütit)
export const loadSession = async () => {
  try {
    const { data } = await api.get<UserResponse>("/auth/check");
    useAuthStore.getState().setUser(data.user ?? null);
  } catch {
    // Vendégként a backend 401-et ad, ilyenkor felhasználó nélkül folytatjuk
    useAuthStore.getState().clearUser();
  }
};
