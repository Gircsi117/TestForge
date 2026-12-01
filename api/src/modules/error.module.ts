import { FastifyReply, FastifyRequest } from "fastify";

export enum ErrorName {
  Unauthorized = "Unauthorized",
  Forbidden = "Forbidden",
  NotFound = "NotFound",
  MissingArgument = "MissingArgument",
  ValidationError = "ValidationError",
  AlreadyExists = "AlreadyExists",
  InternalServerError = "InternalServerError",
  Error = "Error",
}

export enum HTTPStatus {
  Unauthorized = 401,
  Forbidden = 403,
  NotFound = 404,
  MissingArgument = 400,
  ValidationError = 400,
  AlreadyExists = 409,
  InternalServerError = 500,
}

export const getStatusCode = (error: Error) => {
  // A lejárt vagy érvénytelen JWT (@fastify/jwt) is bejelentkezési hiba
  if (isJwtError(error)) return HTTPStatus.Unauthorized;

  switch (error.name as ErrorName) {
    case ErrorName.Unauthorized:
      return HTTPStatus.Unauthorized;
    case ErrorName.Forbidden:
      return HTTPStatus.Forbidden;
    case ErrorName.NotFound:
      return HTTPStatus.NotFound;
    case ErrorName.MissingArgument:
      return HTTPStatus.MissingArgument;
    case ErrorName.ValidationError:
      return HTTPStatus.ValidationError;
    case ErrorName.AlreadyExists:
      return HTTPStatus.AlreadyExists;
    default:
      return HTTPStatus.InternalServerError;
  }
};

//*--------------------------------------------------------------------------------------------------------------------
//* Error Handler
//*--------------------------------------------------------------------------------------------------------------------
// A REST végpontok és a GraphQL resolverek közös hibakezelője. A source a hiba pontosabb helye
export const errorHandler = (
  error: Error,
  request: FastifyRequest,
  reply: FastifyReply,
  source?: string,
) => {
  reply.code(getStatusCode(error));

  if (source) console.error(`[${source}]`, error);
  else console.error(error);

  return reply.send({
    statusCode: reply.statusCode,
    message: error.message || "Internal Server Error",
    error: error.name || ErrorName.Error,
  });
};

// A JWT hibái (lejárt, hibás aláírású, sérült token...): a @fastify/jwt FST_JWT_, az általa használt
// fast-jwt FAST_JWT_ kezdetű kóddal jelzi őket
export function isJwtError(err: unknown): boolean {
  const code = (err as { code?: unknown } | null)?.code;
  return typeof code === "string" && /^FA?ST_JWT_/.test(code);
}

export class UnauthorizedError extends Error {
  public statusCode: number;

  constructor(message?: string) {
    super(message ?? "Unauthorized!");
    this.name = ErrorName.Unauthorized;
    this.statusCode = HTTPStatus.Unauthorized;
  }
}

export class NotFoundError extends Error {
  public statusCode: number;

  constructor(message?: string) {
    super(message ?? "Not found!");
    this.name = ErrorName.NotFound;
    this.statusCode = HTTPStatus.NotFound;
  }
}

export class MissingArgumentError extends Error {
  public statusCode: number;

  constructor(message?: string) {
    super(message ?? "Missing argument!");
    this.name = ErrorName.MissingArgument;
    this.statusCode = HTTPStatus.MissingArgument;
  }
}

export class ValidationError extends Error {
  public statusCode: number;

  constructor(message?: string) {
    super(message ?? "Invalid value!");
    this.name = ErrorName.ValidationError;
    this.statusCode = HTTPStatus.ValidationError;
  }
}

export class AlreadyExistsError extends Error {
  public statusCode: number;

  constructor(message?: string) {
    super(message ?? "Resource already exists!");
    this.name = ErrorName.AlreadyExists;
    this.statusCode = HTTPStatus.AlreadyExists;
  }
}

export class ForbiddenError extends Error {
  public statusCode: number;

  constructor(message?: string) {
    super(message ?? "Forbidden!");
    this.name = ErrorName.Forbidden;
    this.statusCode = HTTPStatus.Forbidden;
  }
}
