import { Category } from "../../database/models/category.model";
import GraphQL from "../../decorators/graphql.decorator";
import { ForbiddenError, NotFoundError } from "../../modules/error.module";
import Resolver from "../../modules/resolver.module";
import CategoryService from "../../services/category.service";
import TaskService from "../../services/task.service";
import type { GraphQLResolverParams } from "../../types/graphql.types";
import type { ListArgs, Ownership } from "../../types/list.type";

type CategoryCreateInput = { name: string; description?: string | null };
type CategoryUpdateInput = { name?: string | null; description?: string | null };

type Parent = { parent: Category };

class CategoryResolvers extends Resolver {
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
    return await CategoryService.getAll(context.user!.id, listArgs, ownership);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get One
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Query")
  @GraphQL.Auth()
  async one({ args, context }: GraphQLResolverParams<{ args: { id: Category["id"] } }>) {
    const category = await CategoryService.getById(context.user!.id, args.id);
    if (!category) throw new NotFoundError("Category not found!");

    return category;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Create
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async create({ args, context }: GraphQLResolverParams<{ args: { input: CategoryCreateInput } }>) {
    return await CategoryService.create(context.user!.id, args.input);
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
  }: GraphQLResolverParams<{ args: { id: Category["id"]; input: CategoryUpdateInput } }>) {
    const { id, input } = args;

    const access = await CategoryService.getAccess(context.user!.id, id);
    if (!access) throw new NotFoundError("Category not found!");
    if (!access.canEdit)
      throw new ForbiddenError("Nincs szerkesztési jogod ehhez a kategóriához!");

    return await CategoryService.update(id, input);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Delete
  //*------------------------------------------------------------------------------------------------------------------
  // Csak a tulajdonos törölheti
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async delete({ args, context }: GraphQLResolverParams<{ args: { id: Category["id"] } }>) {
    const category = await CategoryService.getOwned(context.user!.id, args.id);
    if (!category) throw new NotFoundError("Category not found!");

    return await CategoryService.delete(args.id);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Self: Tasks (Category.tasks)
  //*------------------------------------------------------------------------------------------------------------------
  // A kategória feladatai (a kategóriához való hozzáférés már ellenőrizve van, különben a szülő sem jönne le)
  @GraphQL("Self")
  async tasks({ parent, args }: GraphQLResolverParams<Parent & { args: ListArgs }>) {
    return await TaskService.getAllByCategory(parent.id, args);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Self: Creator (Category.creator)
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Self")
  async creator({ parent, context }: GraphQLResolverParams<Parent>) {
    return await context.loaders.userById.load(parent.createdBy);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Self: Is Owner (Category.isOwner)
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Self")
  @GraphQL.Auth()
  async isOwner({ parent, context }: GraphQLResolverParams<Parent>) {
    return parent.createdBy === context.user!.id;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Self: Can Edit (Category.canEdit)
  //*------------------------------------------------------------------------------------------------------------------
  // A tulajdonos mindig szerkesztheti; a megosztottnál a hozzáférése dönt
  @GraphQL("Self")
  @GraphQL.Auth()
  async canEdit({ parent, context }: GraphQLResolverParams<Parent>) {
    const userId = context.user!.id;
    if (parent.createdBy === userId) return true;

    return await context.loaders.categoryCanEdit(userId).load(parent.id);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Self: Share Code (Category.shareCode)
  //*------------------------------------------------------------------------------------------------------------------
  // A megosztási kódot csak a tulajdonos látja
  @GraphQL("Self")
  @GraphQL.Auth()
  async shareCode({ parent, context }: GraphQLResolverParams<Parent>) {
    return parent.createdBy === context.user!.id ? parent.shareCode : null;
  }
}

export default CategoryResolvers.resolvers;
