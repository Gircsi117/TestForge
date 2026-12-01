import axios, { AxiosError } from "axios";

import { useAuthStore } from "../stores/auth.store";

type ApiErrorBody = {
  statusCode: number;
  message: string;
  error: string;
};

// Az API hibái egységes formában: a backend { statusCode, message, error } választ küld (REST és GraphQL is)
export class CustomeAxiosError extends Error {
  override name = "CustomeAxiosError";
  statusCode: number;
  error: string;

  constructor({ statusCode, message, error }: ApiErrorBody) {
    super(message);
    this.statusCode = statusCode;
    this.error = error;
  }
}

const isApiErrorBody = (data: unknown): data is ApiErrorBody =>
  typeof data === "object" &&
  data !== null &&
  "statusCode" in data &&
  "message" in data &&
  "error" in data;

// Minden hibát egységes formára hozunk, akkor is, ha nem a backendtől jön (pl. hálózati hiba)
const toCustomeAxiosError = (error: unknown): CustomeAxiosError => {
  if (error instanceof CustomeAxiosError) return error;

  if (error instanceof AxiosError) {
    const data: unknown = error.response?.data;
    if (isApiErrorBody(data)) return new CustomeAxiosError(data);

    return new CustomeAxiosError({
      statusCode: error.response?.status ?? 0,
      message: error.message,
      error: error.code ?? "Unknown",
    });
  }

  return new CustomeAxiosError({
    statusCode: 0,
    message: error instanceof Error ? error.message : String(error),
    error: "Unknown",
  });
};

// Ezeknél a 401 nem a munkamenet lejártát jelenti (pl. hibás jelszó)
const NO_LOGOUT_URLS = ["/auth/login", "/auth/check"];

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    // Lejárt / érvénytelen munkamenet: a felhasználót helyben is kijelentkeztetjük
    if (
      error instanceof AxiosError &&
      error.response?.status === 401 &&
      !NO_LOGOUT_URLS.includes(error.config?.url ?? "")
    ) {
      useAuthStore.getState().clearUser();
    }

    throw toCustomeAxiosError(error);
  },
);
