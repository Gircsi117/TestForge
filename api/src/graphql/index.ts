import path from "path";

import { loadFilesSync } from "@graphql-tools/load-files";
import { mergeResolvers, mergeTypeDefs } from "@graphql-tools/merge";
import { makeExecutableSchema } from "@graphql-tools/schema";

// Minden mappa egy schema.graphql.ts (típusok) és egy resolvers.ts (resolverek) fájlt tartalmaz:
// ezek automatikusan betöltődnek és összefésülődnek
const typeDefsArray = loadFilesSync(path.join(__dirname, "**/schema.graphql.{ts,js}"));
const resolversArray = loadFilesSync(path.join(__dirname, "**/resolvers.{ts,js}"));

const typeDefs = mergeTypeDefs(typeDefsArray);
const resolvers = mergeResolvers(resolversArray);

const schema = makeExecutableSchema({
  typeDefs,
  resolvers,
});

export default schema;
