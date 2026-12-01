import { FastifyInstance } from "fastify";

import jwt from "@fastify/jwt";

export default async function jwtPlugin(app: FastifyInstance) {
  await app.register(jwt, { secret: app.config.JWT_SECRET });
}
