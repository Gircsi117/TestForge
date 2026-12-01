import { and, asc, eq, inArray, notInArray, sql } from "drizzle-orm";

import db from "../database/db";
import { Category } from "../database/models/category.model";
import { Task, TaskOptions, TaskTable, TaskType } from "../database/models/task.model";
import { TestTaskTable } from "../database/models/test-task.model";
import { Test } from "../database/models/test.model";
import { User } from "../database/models/user.model";
import { ValidationError } from "../modules/error.module";
import Query from "../modules/query.module";
import { EMPTY_LIST, ListArgs, type List } from "../types/list.type";

const MAX_DESCRIPTION_LENGTH = 1024;

export type TaskInput = {
  type?: TaskType | null;
  description?: string | null;
  options?: TaskOptions;
};

type TaskValues = {
  type?: TaskType;
  description?: string;
  options?: TaskOptions;
};

class TaskService {
  //*------------------------------------------------------------------------------------------------------------------
  //* Get All by Category
  //*------------------------------------------------------------------------------------------------------------------
  static async getAllByCategory(
    categoryId: Category["id"],
    listArgs: ListArgs = {},
  ): Promise<List<Task>> {
    try {
      const { limit, offset } = listArgs;
      const where = eq(TaskTable.categoryId, categoryId);

      const [items, totalCount] = await Promise.all([
        db
          .select()
          .from(TaskTable)
          .limit(limit!)
          .offset(offset!)
          .orderBy(asc(TaskTable.createdAt), asc(TaskTable.id))
          .where(where),
        Query.getRecordCount(TaskTable, where),
      ]);

      return { items, totalCount };
    } catch (error) {
      console.error(error);
      return EMPTY_LIST;
    }
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get by Id
  //*------------------------------------------------------------------------------------------------------------------
  static async getById(id: Task["id"]) {
    const task = await db.query.TaskTable.findFirst({ where: eq(TaskTable.id, id) });
    return task ?? null;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get by Test
  //*------------------------------------------------------------------------------------------------------------------
  // A teszthez rögzített feladatok
  static async getByTest(testId: Test["id"]) {
    const rows = await this.getByTests([testId]);
    return rows.map((row) => row.task);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get by Tests
  //*------------------------------------------------------------------------------------------------------------------
  // Több teszt rögzített feladatai egy lekérdezéssel (DataLoader)
  // Join helyett két lekérdezés: a kapcsolótábla sorai, majd a hozzájuk tartozó feladatok
  static async getByTests(testIds: Test["id"][]) {
    if (testIds.length === 0) return [];

    const links = await db
      .select()
      .from(TestTaskTable)
      .where(inArray(TestTaskTable.testId, testIds));
    if (links.length === 0) return [];

    const tasks = await db
      .select()
      .from(TaskTable)
      .where(inArray(TaskTable.id, [...new Set(links.map((link) => link.taskId))]))
      .orderBy(asc(TaskTable.createdAt), asc(TaskTable.id));

    // A feladatok sorrendjében, a tesztjükkel
    const testIdsByTask = new Map<Task["id"], Test["id"][]>();
    for (const link of links) {
      testIdsByTask.set(link.taskId, [...(testIdsByTask.get(link.taskId) ?? []), link.testId]);
    }

    return tasks.flatMap((task) =>
      (testIdsByTask.get(task.id) ?? []).map((testId) => ({ testId, task })),
    );
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get Random
  //*------------------------------------------------------------------------------------------------------------------
  // Véletlenszerű feladatok a kategóriából, a kihagyandók nélkül (limit nélkül az összes)
  static async getRandom(categoryId: Category["id"], excludeIds: Task["id"][], limit?: number) {
    const where =
      excludeIds.length > 0
        ? and(eq(TaskTable.categoryId, categoryId), notInArray(TaskTable.id, excludeIds))
        : eq(TaskTable.categoryId, categoryId);

    let query = db.select().from(TaskTable).where(where).orderBy(sql`RANDOM()`).$dynamic();
    if (limit !== undefined) query = query.limit(limit);

    return await query;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Filter Ids in Category
  //*------------------------------------------------------------------------------------------------------------------
  // A megadott azonosítók közül azok, amelyek a kategória feladatai
  static async filterIdsInCategory(categoryId: Category["id"], ids: Task["id"][]) {
    if (ids.length === 0) return [];

    const rows = await db
      .select({ id: TaskTable.id })
      .from(TaskTable)
      .where(and(eq(TaskTable.categoryId, categoryId), inArray(TaskTable.id, ids)));

    return rows.map((row) => row.id);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Create
  //*------------------------------------------------------------------------------------------------------------------
  static async create(userId: User["id"], categoryId: Category["id"], input: TaskInput) {
    const values = this.validate(input);
    if (!values.type) throw new ValidationError("A feladat típusa kötelező!");
    if (!values.description) throw new ValidationError("A feladat leírása kötelező!");

    const [task] = await db
      .insert(TaskTable)
      .values({
        type: values.type,
        description: values.description,
        options: values.options ?? null,
        categoryId,
        createdBy: userId,
      })
      .returning();

    if (!task) throw new Error("Task creation failed!");
    return task;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Update
  //*------------------------------------------------------------------------------------------------------------------
  static async update(id: Task["id"], input: TaskInput) {
    const values = this.validate(input);
    if (Object.keys(values).length === 0)
      throw new ValidationError("Legalább egy módosítandó mezőt meg kell adni!");

    const [task] = await db.update(TaskTable).set(values).where(eq(TaskTable.id, id)).returning();

    if (!task) throw new Error("Task update failed!");
    return task;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Delete
  //*------------------------------------------------------------------------------------------------------------------
  static async delete(id: Task["id"]) {
    const [task] = await db.delete(TaskTable).where(eq(TaskTable.id, id)).returning();

    if (!task) throw new Error("Task delete failed!");
    return task;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Validate
  //*------------------------------------------------------------------------------------------------------------------
  private static validate(input: TaskInput) {
    const result: TaskValues = {};

    if (input.type != null) result.type = input.type;

    if (input.description != null) {
      const description = input.description.trim();
      if (!description) throw new ValidationError("A feladat leírása nem lehet üres!");
      if (description.length > MAX_DESCRIPTION_LENGTH)
        throw new ValidationError(
          `A leírás legfeljebb ${MAX_DESCRIPTION_LENGTH} karakter hosszú lehet!`,
        );
      result.description = description;
    }

    if (input.options !== undefined) result.options = input.options;

    return result;
  }
}

export default TaskService;
