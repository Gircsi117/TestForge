import { Category } from "../../database/models/category.model";
import { Task } from "../../database/models/task.model";
import { Test } from "../../database/models/test.model";
import GraphQL from "../../decorators/graphql.decorator";
import { ForbiddenError, NotFoundError } from "../../modules/error.module";
import Resolver from "../../modules/resolver.module";
import CategoryService from "../../services/category.service";
import TestService, { TestInput } from "../../services/test.service";
import type { GraphQLResolverParams } from "../../types/graphql.types";
import type { ListArgs, Ownership } from "../../types/list.type";

type TestCreateInput = TestInput & {
  categoryId: Category["id"];
  name: string;
  taskIds?: Task["id"][] | null;
};

type TestUpdateInput = TestInput & {
  taskIds?: Task["id"][] | null;
};

type Parent = { parent: Test };

class TestResolvers extends Resolver {
  //*------------------------------------------------------------------------------------------------------------------
  //* Get All
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Query")
  @GraphQL.Auth()
  async all({
    args,
    context,
  }: GraphQLResolverParams<{ args: ListArgs & { ownership?: Ownership } }>) {
    const { ownership, ...listArgs } = args;
    return await TestService.getAll(context.user!.id, listArgs, ownership);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get One
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Query")
  @GraphQL.Auth()
  async one({ args, context }: GraphQLResolverParams<{ args: { id: Test["id"] } }>) {
    const test = await TestService.getById(context.user!.id, args.id);
    if (!test) throw new NotFoundError("Test not found!");

    return test;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Practice
  //*------------------------------------------------------------------------------------------------------------------
  // A saját és a megosztott tesztekkel is lehet gyakorolni
  @GraphQL("Query")
  @GraphQL.Auth()
  async practice({ args, context }: GraphQLResolverParams<{ args: { id: Test["id"] } }>) {
    const access = await TestService.getAccess(context.user!.id, args.id);
    if (!access) throw new NotFoundError("Test not found!");

    return await TestService.practice({
      id: args.id,
      categoryId: access.categoryId,
      questionCount: access.questionCount,
    });
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Create
  //*------------------------------------------------------------------------------------------------------------------
  // Tesztet bármelyik elérhető (saját vagy megosztott) kategóriából lehet készíteni
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async create({ args, context }: GraphQLResolverParams<{ args: { input: TestCreateInput } }>) {
    const user = context.user!;
    const { categoryId, taskIds, ...input } = args.input;

    const access = await CategoryService.getAccess(user.id, categoryId);
    if (!access) throw new NotFoundError("Category not found or no access!");

    return await TestService.create(user.id, categoryId, input, taskIds ?? []);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Update
  //*------------------------------------------------------------------------------------------------------------------
  // A tulajdonos és a szerkesztési joggal rendelkezők módosíthatják
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async update({
    args,
    context,
  }: GraphQLResolverParams<{ args: { id: Test["id"]; input: TestUpdateInput } }>) {
    const { id } = args;
    const { taskIds, ...input } = args.input;

    const access = await TestService.getAccess(context.user!.id, id);
    if (!access) throw new NotFoundError("Test not found!");
    if (!access.canEdit) throw new ForbiddenError("Nincs szerkesztési jogod ehhez a teszthez!");

    return await TestService.update(id, access.categoryId, input, taskIds);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Delete
  //*------------------------------------------------------------------------------------------------------------------
  // Csak a tulajdonos törölheti
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async delete({ args, context }: GraphQLResolverParams<{ args: { id: Test["id"] } }>) {
    const test = await TestService.getOwned(context.user!.id, args.id);
    if (!test) throw new NotFoundError("Test not found!");

    return await TestService.delete(args.id);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Self: Tasks (Test.tasks)
  //*------------------------------------------------------------------------------------------------------------------
  // A teszthez rögzített feladatok (a teszthez való hozzáférés már ellenőrizve van, különben a szülő sem jönne le)
  @GraphQL("Self")
  async tasks({ parent, context }: GraphQLResolverParams<Parent>) {
    return await context.loaders.tasksByTest.load(parent.id);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Self: Category (Test.category)
  //*------------------------------------------------------------------------------------------------------------------
  // A teszt kategóriájának alapadatai (a teszt megosztásakor a kategória nem feltétlenül elérhető, ezért csak
  // az azonosító és a név)
  @GraphQL("Self")
  async category({ parent, context }: GraphQLResolverParams<Parent>) {
    const category = await context.loaders.categoryById.load(parent.categoryId);
    if (!category) throw new NotFoundError("Category not found!");

    return { id: category.id, name: category.name };
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Self: Creator (Test.creator)
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Self")
  async creator({ parent, context }: GraphQLResolverParams<Parent>) {
    return await context.loaders.userById.load(parent.createdBy);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Self: Is Owner (Test.isOwner)
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Self")
  @GraphQL.Auth()
  async isOwner({ parent, context }: GraphQLResolverParams<Parent>) {
    return parent.createdBy === context.user!.id;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Self: Can Edit (Test.canEdit)
  //*------------------------------------------------------------------------------------------------------------------
  // A tulajdonos mindig szerkesztheti; a megosztottnál a hozzáférése dönt
  @GraphQL("Self")
  @GraphQL.Auth()
  async canEdit({ parent, context }: GraphQLResolverParams<Parent>) {
    const userId = context.user!.id;
    if (parent.createdBy === userId) return true;

    return await context.loaders.testCanEdit(userId).load(parent.id);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Self: Share Code (Test.shareCode)
  //*------------------------------------------------------------------------------------------------------------------
  // A megosztási kódot csak a tulajdonos látja
  @GraphQL("Self")
  @GraphQL.Auth()
  async shareCode({ parent, context }: GraphQLResolverParams<Parent>) {
    return parent.createdBy === context.user!.id ? parent.shareCode : null;
  }
}

export default TestResolvers.resolvers;
