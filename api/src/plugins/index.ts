import { FastifyInstance } from "fastify";

import bcryptPlugin from "./bcrypt.plugin";
import cookiePlugin from "./cookie.plugin";
import corsPlugin from "./cors.plugin";
import envPlugin from "./env.plugin";
import jwtPlugin from "./jwt.plugin";
import mercuriusPlugin from "./mercurius.plugin";

export type ServerPlugins = (typeof DEFAULT_PLUGINS)[number];

// A plugin betöltődött, de nem teljes értékűen (pl. nincs beállítva, vagy a külső szolgáltatás nem érhető el):
// a figyelmeztetéseket a szerver naplózza. A végzetes hibát dobni kell.
export type PluginResult = { warnings?: string[] } | void;

// A sorrend számít: az env plugin adja a többi beállítását, ezért annak kell elsőnek lennie
export const DEFAULT_PLUGINS = ["env", "cors", "jwt", "bcrypt", "cookie", "mercurius"] as const;

export const plugins: Record<ServerPlugins, (app: FastifyInstance) => Promise<PluginResult>> = {
  env: envPlugin,
  cors: corsPlugin,
  jwt: jwtPlugin,
  bcrypt: bcryptPlugin,
  cookie: cookiePlugin,
  mercurius: mercuriusPlugin,
};
