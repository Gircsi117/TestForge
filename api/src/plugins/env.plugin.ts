import { FastifyInstance } from "fastify";
import { readFile, writeFile } from "fs/promises";
import path from "path";

import env from "@fastify/env";

import { DATABASE_URL } from "../consts";

declare module "fastify" {
  interface FastifyInstance {
    config: {
      PORT: number;
      NODE_ENV: "development" | "production";
      DATABASE_URL: string;
      CORS_ORIGIN: string;
      JWT_SECRET: string;
      COOKIE_SECRET: string;
    };
  }
}

type EnvProperty = {
  type: "string" | "number";
  default: string | number;
  enum?: string[];
  // A változó leírása: a .env.example-be kommentként kerül
  description?: string;
};

// A változók sémája. A description a .env.example kommentje, ezért ott írjuk le, mire való a változó.
const ENV_SCHEMA = {
  type: "object",
  required: ["PORT", "NODE_ENV", "DATABASE_URL", "CORS_ORIGIN", "JWT_SECRET", "COOKIE_SECRET"],
  properties: {
    PORT: { type: "number", default: 3000, description: "Az API ezen a porton fog futni" },
    NODE_ENV: {
      type: "string",
      enum: ["development", "production"],
      default: "development",
      description: "Környezet (development/production)",
    },
    DATABASE_URL: {
      type: "string",
      default: DATABASE_URL,
      description: "PostgreSQL kapcsolódási url",
    },
    CORS_ORIGIN: {
      type: "string",
      default: "*",
      description: 'Engedélyezett origin-ek pontosvesszővel (;) elválasztva ("*" = bármelyik)',
    },
    JWT_SECRET: {
      type: "string",
      default: "c7310096-48bf-43b0-a308-b75e3f9f0cbf",
      description: "A JWT tokenek aláíró kulcsa",
    },
    COOKIE_SECRET: {
      type: "string",
      default: "817efbbb-1bec-4664-9729-756d1e8b9dd2",
      description: "A sütik aláíró kulcsa",
    },
  } satisfies Record<string, EnvProperty>,
};

const ENV_EXAMPLE_PATH = path.join(process.cwd(), ".env.example");

//*--------------------------------------------------------------------------------------------------------------------
//* Build Env Example
//*--------------------------------------------------------------------------------------------------------------------
// A .env.example tartalma a sémából: minden változó a leírásával (komment) és az alapértékével.
function buildEnvExample() {
  const lines = [
    "# Automatikusan generált fájl (src/plugins/env.plugin.ts): ne szerkeszd kézzel, a séma módosításakor frissül.",
    "# A *-gal jelölt változók kötelezők (ha nincs megadva, az alapérték érvényes).",
    "",
  ];

  for (const [name, property] of Object.entries(ENV_SCHEMA.properties) as [string, EnvProperty][]) {
    const required = ENV_SCHEMA.required.includes(name) ? " *" : "";
    const options = property.enum ? ` [${property.enum.join(" | ")}]` : "";
    const value = String(property.default);

    if (property.description) lines.push(`# ${property.description}${options}${required}`);
    lines.push(`${name}=${/[\s#"']/.test(value) ? JSON.stringify(value) : value}`, "");
  }

  return lines.join("\n");
}

//*--------------------------------------------------------------------------------------------------------------------
//* Write Env Example
//*--------------------------------------------------------------------------------------------------------------------
// Csak fejlesztői környezetben, és csak ha a tartalma változott (különben a nodemon / git feleslegesen jelezne)
async function writeEnvExample() {
  const content = buildEnvExample();
  const current = await readFile(ENV_EXAMPLE_PATH, "utf8").catch(() => null);
  if (current === content) return;

  await writeFile(ENV_EXAMPLE_PATH, content, "utf8");
}

export default async function envPlugin(app: FastifyInstance) {
  await app.register(env, {
    dotenv: false,
    schema: ENV_SCHEMA,
  });

  if (app.config.NODE_ENV === "development") {
    // A .env.example hiánya vagy írási hibája nem akadályozza az indulást
    await writeEnvExample().catch((error) =>
      console.error("Nem sikerült a .env.example írása.", error),
    );
  }
}
