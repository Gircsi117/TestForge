import { FastifyInstance } from "fastify";

import bcrypt from "fastify-bcrypt";

export default async function bcryptPlugin(app: FastifyInstance) {
  await app.register(bcrypt, {
    saltWorkFactor: 12,
  });
}
