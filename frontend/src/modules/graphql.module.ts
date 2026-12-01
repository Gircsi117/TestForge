import { print } from "@0no-co/graphql.web";
import { initGraphQLTada, type TadaDocumentNode } from "gql.tada";

import type { introspection } from "../graphql-env.d.ts";
import { api, CustomeAxiosError } from "./axios.module";

export const graphql = initGraphQLTada<{
  introspection: introspection;
  scalars: {
    DateTime: string;
    UUID: string;
    JSON: unknown;
    Void: null;
  };
}>();

export type { ResultOf, VariablesOf } from "gql.tada";

type GraphQLResponse<TResult> = {
  data: TResult;
  errors?: { message: string }[];
};

export const gqlRequest = async <TResult, TVariables>(
  document: TadaDocumentNode<TResult, TVariables>,
  ...[variables]: TVariables extends Record<string, never> ? [] : [TVariables]
): Promise<TResult> => {
  const { data } = await api.post<GraphQLResponse<TResult>>("/graphql", {
    query: print(document),
    variables,
  });

  // A kezelt API hibákat (401, 404...) az axios interceptor alakítja CustomeAxiosError-rá.
  // Ide csak a 200-as válaszban érkező GraphQL hibák jutnak, pl. a validációs hiba.
  if (data.errors?.length) {
    throw new CustomeAxiosError({
      statusCode: 200,
      message: data.errors[0]?.message ?? "GraphQL hiba",
      error: "GraphQLError",
    });
  }

  return data.data;
};
