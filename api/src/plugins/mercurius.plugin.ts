import { FastifyInstance } from "fastify";
import depthLimit from "graphql-depth-limit";
import mercurius from "mercurius";

import { GRAPHQL_DEPTH_LIMIT } from "../consts";
import schema from "../graphql";
import { createLoaders } from "../modules/loaders.module";

// Ennyi futás után a lekérdezést a Mercurius lefordítja (graphql-jit): a gyakori lekérdezések gyorsabbak lesznek
const JIT_THRESHOLD = 1;

export default async function mercuriusPlugin(app: FastifyInstance) {
  await app.register(mercurius, {
    schema,
    // A GraphiQL felület (/graphiql) csak fejlesztéshez kell
    graphiql: app.config.NODE_ENV === "development",
    jit: JIT_THRESHOLD,
    context: async (request, reply) => ({ request, reply, user: null, loaders: createLoaders() }),
    validationRules: [depthLimit(GRAPHQL_DEPTH_LIMIT)],
  });
}
