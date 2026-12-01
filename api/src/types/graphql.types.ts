import type { FastifyReply, FastifyRequest } from "fastify";
import type { GraphQLResolveInfo } from "graphql";
import type { MercuriusContext } from "mercurius";

import type { User } from "../database/models/user.model";
import type { Loaders } from "../modules/loaders.module";

export type ResolverType = "Query" | "Mutation" | "Self";

export type GraphQLContext = MercuriusContext & {
  request: FastifyRequest;
  reply: FastifyReply;
  user: User | null;
  // A folyamatban lévő hitelesítés: a párhuzamosan futó mezők ugyanazt várják meg (kérésenként egyszer fut)
  authPromise?: Promise<User>;
  // Kérésenkénti DataLoaderek (N+1 lekérdezések ellen)
  loaders: Loaders;
};

export type GraphQLResolverParams<T extends { parent?: any; args?: any } = {}> = {
  parent: T extends { parent: infer P } ? P : undefined;
  args: T extends { args: infer A } ? A : any;
  context: GraphQLContext;
  info: GraphQLResolveInfo;
};
