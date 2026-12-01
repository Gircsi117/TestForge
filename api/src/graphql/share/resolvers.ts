import { Category } from "../../database/models/category.model";
import { Test } from "../../database/models/test.model";
import { User } from "../../database/models/user.model";
import GraphQL from "../../decorators/graphql.decorator";
import { NotFoundError } from "../../modules/error.module";
import Resolver from "../../modules/resolver.module";
import CategoryService from "../../services/category.service";
import ShareService from "../../services/share.service";
import TestService from "../../services/test.service";
import type { GraphQLResolverParams } from "../../types/graphql.types";

type IdArgs<T> = { id: T };
type AccessArgs<T> = { id: T; userId: User["id"] };
type UpdateAccessArgs<T> = AccessArgs<T> & { canEdit: boolean };

//*--------------------------------------------------------------------------------------------------------------------
//* Owned Checks
//*--------------------------------------------------------------------------------------------------------------------
// A megosztást csak a tulajdonos kezelheti
async function getOwnedCategory(userId: User["id"], id: Category["id"]) {
  const category = await CategoryService.getOwned(userId, id);
  if (!category) throw new NotFoundError("Kategória nem található!");
  return category;
}

async function getOwnedTest(userId: User["id"], id: Test["id"]) {
  const test = await TestService.getOwned(userId, id);
  if (!test) throw new NotFoundError("Teszt nem található!");
  return test;
}

//*--------------------------------------------------------------------------------------------------------------------
//* Share Info
//*--------------------------------------------------------------------------------------------------------------------
async function categoryShareInfo(id: Category["id"], code: string | null) {
  return { code, users: await ShareService.categoryUsers(id) };
}

async function testShareInfo(id: Test["id"], code: string | null) {
  return { code, users: await ShareService.testUsers(id) };
}

class ShareResolvers extends Resolver {
  //*------------------------------------------------------------------------------------------------------------------
  //* Category
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Query")
  @GraphQL.Auth()
  async category({ args, context }: GraphQLResolverParams<{ args: IdArgs<Category["id"]> }>) {
    const category = await getOwnedCategory(context.user!.id, args.id);
    return await categoryShareInfo(category.id, category.shareCode);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Test
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Query")
  @GraphQL.Auth()
  async test({ args, context }: GraphQLResolverParams<{ args: IdArgs<Test["id"]> }>) {
    const test = await getOwnedTest(context.user!.id, args.id);
    return await testShareInfo(test.id, test.shareCode);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Accept
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async accept({ args, context }: GraphQLResolverParams<{ args: { code: string } }>) {
    return await ShareService.accept(context.user!.id, args.code.trim());
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Category Code
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async createCategoryCode({
    args,
    context,
  }: GraphQLResolverParams<{ args: IdArgs<Category["id"]> }>) {
    const category = await getOwnedCategory(context.user!.id, args.id);

    const code = await ShareService.setCategoryCode(category.id, true);
    return await categoryShareInfo(category.id, code);
  }

  @GraphQL("Mutation")
  @GraphQL.Auth()
  async deleteCategoryCode({
    args,
    context,
  }: GraphQLResolverParams<{ args: IdArgs<Category["id"]> }>) {
    const category = await getOwnedCategory(context.user!.id, args.id);

    const code = await ShareService.setCategoryCode(category.id, false);
    return await categoryShareInfo(category.id, code);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Category Access
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async updateCategoryAccess({
    args,
    context,
  }: GraphQLResolverParams<{ args: UpdateAccessArgs<Category["id"]> }>) {
    const category = await getOwnedCategory(context.user!.id, args.id);

    await ShareService.updateCategoryAccess(category.id, args.userId, args.canEdit);
    return await categoryShareInfo(category.id, category.shareCode);
  }

  @GraphQL("Mutation")
  @GraphQL.Auth()
  async deleteCategoryAccess({
    args,
    context,
  }: GraphQLResolverParams<{ args: AccessArgs<Category["id"]> }>) {
    const category = await getOwnedCategory(context.user!.id, args.id);

    await ShareService.deleteCategoryAccess(category.id, args.userId);
    return await categoryShareInfo(category.id, category.shareCode);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Test Code
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async createTestCode({ args, context }: GraphQLResolverParams<{ args: IdArgs<Test["id"]> }>) {
    const test = await getOwnedTest(context.user!.id, args.id);

    const code = await ShareService.setTestCode(test.id, true);
    return await testShareInfo(test.id, code);
  }

  @GraphQL("Mutation")
  @GraphQL.Auth()
  async deleteTestCode({ args, context }: GraphQLResolverParams<{ args: IdArgs<Test["id"]> }>) {
    const test = await getOwnedTest(context.user!.id, args.id);

    const code = await ShareService.setTestCode(test.id, false);
    return await testShareInfo(test.id, code);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Test Access
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async updateTestAccess({
    args,
    context,
  }: GraphQLResolverParams<{ args: UpdateAccessArgs<Test["id"]> }>) {
    const test = await getOwnedTest(context.user!.id, args.id);

    await ShareService.updateTestAccess(test.id, args.userId, args.canEdit);
    return await testShareInfo(test.id, test.shareCode);
  }

  @GraphQL("Mutation")
  @GraphQL.Auth()
  async deleteTestAccess({ args, context }: GraphQLResolverParams<{ args: AccessArgs<Test["id"]> }>) {
    const test = await getOwnedTest(context.user!.id, args.id);

    await ShareService.deleteTestAccess(test.id, args.userId);
    return await testShareInfo(test.id, test.shareCode);
  }
}

//*--------------------------------------------------------------------------------------------------------------------
//* Shared User
//*--------------------------------------------------------------------------------------------------------------------
type SharedUser = { userId: User["id"]; canEdit: boolean };

class SharedUserResolvers extends Resolver {
  // A felhasználó neve (a hozzáférések listájában)
  @GraphQL("Self")
  async name({ parent, context }: GraphQLResolverParams<{ parent: SharedUser }>) {
    const user = await context.loaders.userById.load(parent.userId);
    return user?.name ?? "";
  }
}

export default { ...ShareResolvers.resolvers, ...SharedUserResolvers.resolvers };
