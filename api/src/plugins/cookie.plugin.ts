import { FastifyInstance } from "fastify";

import cookie from "@fastify/cookie";

export default async function cookiePlugin(app: FastifyInstance) {
  await app.register(cookie, {
    secret: app.config.COOKIE_SECRET,
  });
}
