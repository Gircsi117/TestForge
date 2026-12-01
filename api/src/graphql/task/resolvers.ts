import { Category } from "../../database/models/category.model";
import { Task, TaskOptions, TaskType } from "../../database/models/task.model";
import { User } from "../../database/models/user.model";
import GraphQL from "../../decorators/graphql.decorator";
import { ForbiddenError, NotFoundError } from "../../modules/error.module";
import Resolver from "../../modules/resolver.module";
import CategoryService from "../../services/category.service";
import TaskService, { TaskInput } from "../../services/task.service";
import type { GraphQLResolverParams } from "../../types/graphql.types";
import type { ListArgs } from "../../types/list.type";

type TaskCreateInput = {
  categoryId: Category["id"];
  type: TaskType;
  description: string;
  options?: TaskOptions;
};

//*--------------------------------------------------------------------------------------------------------------------
//* Get Editable Task
//*--------------------------------------------------------------------------------------------------------------------
// A feladat, ha a felhasználó módosíthatja: a saját feladata, vagy szerkesztési joga van a kategóriához
async function getEditableTask(userId: User["id"], id: Task["id"]) {
  const task = await TaskService.getById(id);
  if (!task) throw new NotFoundError("Task not found!");

  if (task.createdBy !== userId) {
    const access = await CategoryService.getAccess(userId, task.categoryId);
    if (!access) throw new NotFoundError("Task not found!");
    if (!access.canEdit) throw new ForbiddenError("Nincs szerkesztési jogod ehhez a feladathoz!");
  }

  return task;
}

class TaskResolvers extends Resolver {
  //*------------------------------------------------------------------------------------------------------------------
  //* Get All
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Query")
  @GraphQL.Auth()
  async all({
    args,
    context,
  }: GraphQLResolverParams<{ args: ListArgs & { categoryId: Category["id"] } }>) {
    const { categoryId, ...listArgs } = args;

    const access = await CategoryService.getAccess(context.user!.id, categoryId);
    if (!access) throw new NotFoundError("Category not found!");

    return await TaskService.getAllByCategory(categoryId, listArgs);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get One
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Query")
  @GraphQL.Auth()
  async one({ args, context }: GraphQLResolverParams<{ args: { id: Task["id"] } }>) {
    const task = await TaskService.getById(args.id);
    if (!task) throw new NotFoundError("Task not found!");

    const access = await CategoryService.getAccess(context.user!.id, task.categoryId);
    if (!access) throw new NotFoundError("Task not found!");

    return task;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Create
  //*------------------------------------------------------------------------------------------------------------------
  // Csak szerkesztési joggal (vagy a kategória tulajdonosaként) lehet feladatot létrehozni
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async create({ args, context }: GraphQLResolverParams<{ args: { input: TaskCreateInput } }>) {
    const user = context.user!;
    const { categoryId, ...input } = args.input;

    const access = await CategoryService.getAccess(user.id, categoryId);
    if (!access) throw new NotFoundError("Category not found!");
    if (!access.canEdit)
      throw new ForbiddenError("Nincs szerkesztési jogod ehhez a kategóriához!");

    return await TaskService.create(user.id, categoryId, input);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Update
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async update({
    args,
    context,
  }: GraphQLResolverParams<{ args: { id: Task["id"]; input: TaskInput } }>) {
    const task = await getEditableTask(context.user!.id, args.id);

    return await TaskService.update(task.id, args.input);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Delete
  //*------------------------------------------------------------------------------------------------------------------
  @GraphQL("Mutation")
  @GraphQL.Auth()
  async delete({ args, context }: GraphQLResolverParams<{ args: { id: Task["id"] } }>) {
    const task = await getEditableTask(context.user!.id, args.id);

    return await TaskService.delete(task.id);
  }
}

export default TaskResolvers.resolvers;
