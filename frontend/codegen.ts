import type { CodegenConfig } from "@graphql-codegen/cli";

const scalars = {
  DateTime: "string",
  UUID: "string",
  JSON: "unknown",
  Void: "null",
};

const config: CodegenConfig = {
  overwrite: true,
  schema: "schema.graphql",
  generates: {
    "src/types/graphql.types.ts": {
      plugins: ["typescript"],
      config: {
        enumsAsTypes: true,
        scalars,
      },
    },
  },
  hooks: {
    afterAllFileWrite: ["prettier --write"],
  },
};

export default config;
