import { CustomeAxiosError } from "./axios.module";

export class UnauthorizedError extends Error {
  override name = "UnauthorizedError";

  constructor(message?: string) {
    super(message ?? "Jelentkezzen be az oldal tartalmának megtekintéséhez.");
  }
}

export class ForbiddenError extends Error {
  override name = "ForbiddenError";
}

export class NotFoundError extends Error {
  override name = "NotFoundError";
}

const CONNECTION_ERROR = "Nem sikerült kapcsolódni a szerverhez, próbálja újra később.";

// Felhasználónak megjeleníthető hibaüzenet. Az API hibáinál a backend üzenete (hálózati hibánál az általános
// szöveg); a böngészőben keletkezett hibáknál maga az üzenet az ok.
export const getErrorMessage = (error: unknown) => {
  if (error instanceof CustomeAxiosError)
    return error.statusCode !== 0 ? error.message : CONNECTION_ERROR;
  if (error instanceof Error && error.message) return error.message;
  return "Nem várt esemény történt!";
};

// Az API hibájának HTTP státuszkódja (ha API hiba)
export const hasStatus = (error: unknown, statusCode: number) =>
  error instanceof CustomeAxiosError && error.statusCode === statusCode;
