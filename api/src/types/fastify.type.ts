import type { User } from "../database/models/user.model";

declare module "fastify" {
  interface FastifyRequest {
    currentUser?: User;
  }
}
