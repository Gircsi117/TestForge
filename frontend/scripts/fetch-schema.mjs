import { writeFileSync } from "node:fs";
import { buildClientSchema, getIntrospectionQuery, printSchema } from "graphql";

// A séma a futó API-ból (alapból http://localhost:3000, a VITE_API_URL / API_URL felülírja)
const API_URL = process.env.API_URL ?? process.env.VITE_API_URL ?? "http://localhost:3000";

const response = await fetch(`${API_URL}/graphql`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ query: getIntrospectionQuery() }),
});

const { data, errors } = await response.json();
if (errors) throw new Error(errors[0].message);

writeFileSync("schema.graphql", `${printSchema(buildClientSchema(data))}\n`);
