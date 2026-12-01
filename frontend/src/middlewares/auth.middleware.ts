import { redirect, type MiddlewareFunction } from "react-router";

import { UnauthorizedError } from "../modules/error.module";
import { useAuthStore } from "../stores/auth.store";

// Csak bejelentkezett felhasználónak: különben a hibaoldal jelenik meg (bejelentkezés gombbal)
export const authMiddleware: MiddlewareFunction = () => {
  const state = useAuthStore.getState();
  if (!state.isAuth) throw new UnauthorizedError();
};

// Csak vendégnek (bejelentkezés, regisztráció): a bejelentkezett felhasználót a főoldalra küldi
export const guestMiddleware: MiddlewareFunction = () => {
  const state = useAuthStore.getState();
  if (state.isAuth) throw redirect("/");
};
