import { FastifyInstance } from "fastify";

import cors from "@fastify/cors";

export default async function corsPlugin(app: FastifyInstance) {
  const origins = app.config.CORS_ORIGIN.split(";")
    .map((origin) => origin.trim())
    .filter(Boolean);

  await app.register(cors, {
    origin: origins.includes("*") ? true : origins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["Content-Length"],
  });
}
