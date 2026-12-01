import { History } from "../../database/models/history.model";
import { Test } from "../../database/models/test.model";
import GraphQL from "../../decorators/graphql.decorator";
import Resolver from "../../modules/resolver.module";
import HistoryService from "../../services/history.service";
import type { GraphQLResolverParams } from "../../types/graphql.types";
import type { ListArgs } from "../../types/list.type";

type HistoryCreateInput = {
  testId?: Test["id"] | null;
  testName: string;
  score: number;
  maxScore: number;
  timeTaken: number;
};

class HistoryResolvers extends Resolver {
  //*------------------------------------------------------------------------------------------------------------------
  //* Get All
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Query")
  @GraphQL.Auth()
  async all({ args, context }: GraphQLResolverParams<{ args: ListArgs }>) {
    return await HistoryService.getAllByUser(context.user!.id, args);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Create
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async create({ args, context }: GraphQLResolverParams<{ args: { input: HistoryCreateInput } }>) {
    const { testId, ...input } = args.input;

    return await HistoryService.create({
      ...input,
      testId: testId ?? null,
      userId: context.user!.id,
    });
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Test (History.test)
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Self")
  @GraphQL.Auth()
  async test({ parent, context }: GraphQLResolverParams<{ parent: History }>) {
    if (!parent.testId) return null;

    return await context.loaders.accessibleTest(context.user!.id).load(parent.testId);
  }
}

export default HistoryResolvers.resolvers;
