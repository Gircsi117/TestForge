import { and, asc, eq, inArray, or } from "drizzle-orm";

import db from "../database/db";
import { Category } from "../database/models/category.model";
import { Task } from "../database/models/task.model";
import { TestAccessTable } from "../database/models/test-access.model";
import { TestTaskTable } from "../database/models/test-task.model";
import { Test, TestTable, UpdateTestArgs } from "../database/models/test.model";
import { User } from "../database/models/user.model";
import { ValidationError } from "../modules/error.module";
import Query from "../modules/query.module";
import { EMPTY_LIST, ListArgs, Ownership, type List } from "../types/list.type";
import TaskService from "./task.service";

const MAX_NAME_LENGTH = 255;

export type TestInput = {
  name?: string | null;
  questionCount?: number | null;
  time?: number | null;
  allowBack?: boolean | null;
};

class TestService {
  //*------------------------------------------------------------------------------------------------------------------
  //* Ownership Where
  //*------------------------------------------------------------------------------------------------------------------
  // A felhasználó által elérhető tesztek feltétele: a sajátjai (createdBy) és / vagy a vele megosztottak
  // (az azonosítójuk szerepel a hozzáférései között). Join helyett alkérdés.
  static ownershipWhere(userId: User["id"], ownership = Ownership.ALL) {
    const own = eq(TestTable.createdBy, userId);
    const shared = inArray(
      TestTable.id,
      db
        .select({ testId: TestAccessTable.testId })
        .from(TestAccessTable)
        .where(eq(TestAccessTable.userId, userId)),
    );

    switch (ownership) {
      case Ownership.OWN:
        return own;
      case Ownership.SHARED:
        return shared;
      default:
        return or(own, shared);
    }
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get All
  //*------------------------------------------------------------------------------------------------------------------
  // A felhasználó saját és / vagy vele megosztott tesztjei
  static async getAll(
    userId: User["id"],
    listArgs: ListArgs = {},
    ownership = Ownership.ALL,
  ): Promise<List<Test>> {
    try {
      const { limit, offset } = listArgs;
      const where = this.ownershipWhere(userId, ownership);

      const [items, totalCount] = await Promise.all([
        db
          .select()
          .from(TestTable)
          .limit(limit!)
          .offset(offset!)
          .orderBy(asc(TestTable.createdAt), asc(TestTable.id))
          .where(where),
        Query.getRecordCount(TestTable, where),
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
  // Csak akkor adja vissza, ha a felhasználónak van hozzáférése
  static async getById(userId: User["id"], id: Test["id"]) {
    const test = await db.query.TestTable.findFirst({
      where: and(eq(TestTable.id, id), this.ownershipWhere(userId)),
    });
    return test ?? null;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get by Ids
  //*------------------------------------------------------------------------------------------------------------------
  // Több teszt egy lekérdezéssel (DataLoader); csak azok, amelyekhez a felhasználónak van hozzáférése
  static async getByIds(userId: User["id"], ids: Test["id"][]) {
    if (ids.length === 0) return [];

    return db
      .select()
      .from(TestTable)
      .where(and(inArray(TestTable.id, ids), this.ownershipWhere(userId)));
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get Owned
  //*------------------------------------------------------------------------------------------------------------------
  // A teszt, ha a felhasználó a tulajdonosa
  static async getOwned(userId: User["id"], id: Test["id"]) {
    const test = await db.query.TestTable.findFirst({
      where: and(eq(TestTable.id, id), eq(TestTable.createdBy, userId)),
    });
    return test ?? null;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get Access
  //*------------------------------------------------------------------------------------------------------------------
  // A felhasználó jogai a teszthez; null, ha nincs hozzáférése (vagy nem létezik).
  // A tulajdonosnál nem kell a megosztásokat lekérdezni.
  static async getAccess(userId: User["id"], testId: Test["id"]) {
    const test = await db.query.TestTable.findFirst({
      where: eq(TestTable.id, testId),
      columns: { createdBy: true, categoryId: true, questionCount: true },
    });
    if (!test) return null;

    const base = { categoryId: test.categoryId, questionCount: test.questionCount };
    if (test.createdBy === userId) return { ...base, isOwner: true, canEdit: true };

    const access = await db.query.TestAccessTable.findFirst({
      where: and(eq(TestAccessTable.userId, userId), eq(TestAccessTable.testId, testId)),
      columns: { canEdit: true },
    });
    if (!access) return null;

    return { ...base, isOwner: false, canEdit: access.canEdit };
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get Shared Accesses
  //*------------------------------------------------------------------------------------------------------------------
  // A felhasználóval megosztott tesztek hozzáférései (DataLoader: a canEdit mező a listákban)
  static async getSharedAccesses(userId: User["id"], testIds: Test["id"][]) {
    if (testIds.length === 0) return [];

    return db
      .select({ testId: TestAccessTable.testId, canEdit: TestAccessTable.canEdit })
      .from(TestAccessTable)
      .where(and(eq(TestAccessTable.userId, userId), inArray(TestAccessTable.testId, testIds)));
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Create
  //*------------------------------------------------------------------------------------------------------------------
  // A taskIds közül csak a kategória feladatai kerülnek a tesztbe
  static async create(
    userId: User["id"],
    categoryId: Category["id"],
    input: TestInput,
    taskIds: Task["id"][] = [],
  ) {
    const values = this.validate(input);
    if (values.name === undefined) throw new ValidationError("A név megadása kötelező!");

    // Az ellenőrzés a tranzakció előtt fut, így az rövidebb ideig tart
    const validIds = await TaskService.filterIdsInCategory(categoryId, taskIds);

    return await db.transaction(async (tx) => {
      const [test] = await tx
        .insert(TestTable)
        .values({ ...values, name: values.name!, categoryId, createdBy: userId })
        .returning();

      if (!test) throw new Error("Test creation failed!");

      if (validIds.length > 0)
        await tx
          .insert(TestTaskTable)
          .values(validIds.map((taskId) => ({ testId: test.id, taskId })));

      return test;
    });
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Update
  //*------------------------------------------------------------------------------------------------------------------
  // Ha a taskIds meg van adva, a teszt rögzített feladatai lecserélődnek
  static async update(
    id: Test["id"],
    categoryId: Category["id"],
    input: TestInput,
    taskIds?: Task["id"][] | null,
  ) {
    const values = this.validate(input);
    if (Object.keys(values).length === 0 && !taskIds)
      throw new ValidationError("Legalább egy módosítandó mezőt meg kell adni!");

    // Az ellenőrzés a tranzakció előtt fut, így az rövidebb ideig tart
    const validIds = taskIds ? await TaskService.filterIdsInCategory(categoryId, taskIds) : [];

    return await db.transaction(async (tx) => {
      const [test] =
        Object.keys(values).length > 0
          ? await tx.update(TestTable).set(values).where(eq(TestTable.id, id)).returning()
          : await tx.select().from(TestTable).where(eq(TestTable.id, id));

      if (!test) throw new Error("Test update failed!");

      if (taskIds) {
        await tx.delete(TestTaskTable).where(eq(TestTaskTable.testId, id));

        if (validIds.length > 0)
          await tx.insert(TestTaskTable).values(validIds.map((taskId) => ({ testId: id, taskId })));
      }

      return test;
    });
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Delete
  //*------------------------------------------------------------------------------------------------------------------
  static async delete(id: Test["id"]) {
    const [test] = await db.delete(TestTable).where(eq(TestTable.id, id)).returning();

    if (!test) throw new Error("Test delete failed!");
    return test;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Practice
  //*------------------------------------------------------------------------------------------------------------------
  // A gyakorlás feladatai: a rögzített feladatok, kiegészítve a kategória véletlen feladataival a kérdésszámig
  // (0 kérdésszám esetén a kategória összes feladata), összekeverve
  static async practice(test: { id: Test["id"]; categoryId: Category["id"]; questionCount: number }) {
    const pinnedTasks = await TaskService.getByTest(test.id);

    const remaining =
      test.questionCount > 0 ? Math.max(0, test.questionCount - pinnedTasks.length) : undefined;

    const randomTasks =
      remaining === undefined || remaining > 0
        ? await TaskService.getRandom(
            test.categoryId,
            pinnedTasks.map((task) => task.id),
            remaining,
          )
        : [];

    return this.shuffle([...pinnedTasks, ...randomTasks]);
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Shuffle
  //*------------------------------------------------------------------------------------------------------------------
  // Fisher–Yates keverés
  private static shuffle<T>(items: T[]) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j]!, result[i]!];
    }
    return result;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Validate
  //*------------------------------------------------------------------------------------------------------------------
  // A null értékeket úgy vesszük, mintha nem adták volna meg (a mezők kötelezők az adatbázisban)
  private static validate(input: TestInput) {
    const result: UpdateTestArgs = {};

    if (input.name != null) {
      const name = input.name.trim();
      if (!name) throw new ValidationError("A név nem lehet üres!");
      if (name.length > MAX_NAME_LENGTH)
        throw new ValidationError(`A név legfeljebb ${MAX_NAME_LENGTH} karakter hosszú lehet!`);
      result.name = name;
    }

    if (input.questionCount != null) {
      if (input.questionCount < 0) throw new ValidationError("A kérdésszám nem lehet negatív!");
      result.questionCount = input.questionCount;
    }

    if (input.time != null) {
      if (input.time < 0) throw new ValidationError("Az idő nem lehet negatív!");
      result.time = input.time;
    }

    if (input.allowBack != null) result.allowBack = input.allowBack;

    return result;
  }
}

export default TestService;
