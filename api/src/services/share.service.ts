import { and, eq } from "drizzle-orm";
import db from "../database/db";
import { CategoryAccessTable } from "../database/models/category-access.model";
import { Category, CategoryTable } from "../database/models/category.model";
import { User } from "../database/models/user.model";
import { Test, TestTable } from "../database/models/test.model";
import { TestAccessTable } from "../database/models/test-access.model";
import Code from "../modules/code.module";
import {
  AlreadyExistsError,
  ForbiddenError,
  MissingArgumentError,
  NotFoundError,
} from "../modules/error.module";

// Ennyiszer próbálunk új kódot generálni, ha a generált már foglalt
const MAX_CODE_ATTEMPTS = 5;

export enum ShareType {
  CATEGORY = "CATEGORY",
  TEST = "TEST",
}

class ShareService {
  //*------------------------------------------------------------------------------------------------------------------
  //* Accept
  //*------------------------------------------------------------------------------------------------------------------
  // Megosztási kód beváltása: a kód egy kategóriához vagy egy teszthez ad (olvasási) hozzáférést
  static async accept(userId: User["id"], code: string) {
    if (!code?.trim()) throw new MissingArgumentError("Kód megadása kötelező!");

    const category = await db.query.CategoryTable.findFirst({
      where: eq(CategoryTable.shareCode, code),
    });

    if (category) {
      if (category.createdBy === userId)
        throw new ForbiddenError("Saját kódat nem válthatod be!");

      const existing = await db.query.CategoryAccessTable.findFirst({
        where: and(
          eq(CategoryAccessTable.userId, userId),
          eq(CategoryAccessTable.categoryId, category.id),
        ),
      });
      if (existing)
        throw new AlreadyExistsError("Már van hozzáférésed ehhez a kategóriához!");

      await db
        .insert(CategoryAccessTable)
        .values({ userId, categoryId: category.id, canEdit: false });

      return {
        message: `Kategória sikeresen hozzáadva: ${category.name}`,
        type: ShareType.CATEGORY,
        id: category.id,
      };
    }

    const test = await db.query.TestTable.findFirst({
      where: eq(TestTable.shareCode, code),
    });

    if (test) {
      if (test.createdBy === userId)
        throw new ForbiddenError("Saját kódat nem válthatod be!");

      const existing = await db.query.TestAccessTable.findFirst({
        where: and(eq(TestAccessTable.userId, userId), eq(TestAccessTable.testId, test.id)),
      });
      if (existing) throw new AlreadyExistsError("Már van hozzáférésed ehhez a teszthez!");

      await db.insert(TestAccessTable).values({ userId, testId: test.id, canEdit: false });

      return {
        message: `Teszt sikeresen hozzáadva: ${test.name}`,
        type: ShareType.TEST,
        id: test.id,
      };
    }

    throw new NotFoundError("Érvénytelen megosztási kód!");
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Category Users
  //*------------------------------------------------------------------------------------------------------------------
  // A felhasználók, akikkel a kategória meg van osztva (a nevük a SharedUser.name mezőben, DataLoaderrel)
  static async categoryUsers(categoryId: Category["id"]) {
    return db
      .select({ userId: CategoryAccessTable.userId, canEdit: CategoryAccessTable.canEdit })
      .from(CategoryAccessTable)
      .where(eq(CategoryAccessTable.categoryId, categoryId));
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Test Users
  //*------------------------------------------------------------------------------------------------------------------
  // A felhasználók, akikkel a teszt meg van osztva (a nevük a SharedUser.name mezőben, DataLoaderrel)
  static async testUsers(testId: Test["id"]) {
    return db
      .select({ userId: TestAccessTable.userId, canEdit: TestAccessTable.canEdit })
      .from(TestAccessTable)
      .where(eq(TestAccessTable.testId, testId));
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Set Category Code
  //*------------------------------------------------------------------------------------------------------------------
  // Új (egyedi) megosztási kód a kategóriához; null esetén a kód törlődik
  static async setCategoryCode(categoryId: Category["id"], generate: boolean) {
    const code = generate
      ? await this.generateUniqueCode(async (code) =>
          Boolean(
            await db.query.CategoryTable.findFirst({
              where: eq(CategoryTable.shareCode, code),
              columns: { id: true },
            }),
          ),
        )
      : null;

    const [updated] = await db
      .update(CategoryTable)
      .set({ shareCode: code })
      .where(eq(CategoryTable.id, categoryId))
      .returning();

    if (!updated) throw new Error("Category has not been modified!");
    return updated.shareCode;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Set Test Code
  //*------------------------------------------------------------------------------------------------------------------
  // Új (egyedi) megosztási kód a teszthez; null esetén a kód törlődik
  static async setTestCode(testId: Test["id"], generate: boolean) {
    const code = generate
      ? await this.generateUniqueCode(async (code) =>
          Boolean(
            await db.query.TestTable.findFirst({
              where: eq(TestTable.shareCode, code),
              columns: { id: true },
            }),
          ),
        )
      : null;

    const [updated] = await db
      .update(TestTable)
      .set({ shareCode: code })
      .where(eq(TestTable.id, testId))
      .returning();

    if (!updated) throw new Error("Test has not been modified!");
    return updated.shareCode;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Update Category Access
  //*------------------------------------------------------------------------------------------------------------------
  static async updateCategoryAccess(
    categoryId: Category["id"],
    userId: User["id"],
    canEdit: boolean,
  ) {
    const [updated] = await db
      .update(CategoryAccessTable)
      .set({ canEdit })
      .where(
        and(eq(CategoryAccessTable.categoryId, categoryId), eq(CategoryAccessTable.userId, userId)),
      )
      .returning();

    if (!updated) throw new NotFoundError("Hozzáférés nem található!");
    return updated;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Delete Category Access
  //*------------------------------------------------------------------------------------------------------------------
  static async deleteCategoryAccess(categoryId: Category["id"], userId: User["id"]) {
    const [deleted] = await db
      .delete(CategoryAccessTable)
      .where(
        and(eq(CategoryAccessTable.categoryId, categoryId), eq(CategoryAccessTable.userId, userId)),
      )
      .returning();

    if (!deleted) throw new NotFoundError("Hozzáférés nem található!");
    return deleted;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Update Test Access
  //*------------------------------------------------------------------------------------------------------------------
  static async updateTestAccess(testId: Test["id"], userId: User["id"], canEdit: boolean) {
    const [updated] = await db
      .update(TestAccessTable)
      .set({ canEdit })
      .where(and(eq(TestAccessTable.testId, testId), eq(TestAccessTable.userId, userId)))
      .returning();

    if (!updated) throw new NotFoundError("Hozzáférés nem található!");
    return updated;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Delete Test Access
  //*------------------------------------------------------------------------------------------------------------------
  static async deleteTestAccess(testId: Test["id"], userId: User["id"]) {
    const [deleted] = await db
      .delete(TestAccessTable)
      .where(and(eq(TestAccessTable.testId, testId), eq(TestAccessTable.userId, userId)))
      .returning();

    if (!deleted) throw new NotFoundError("Hozzáférés nem található!");
    return deleted;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Generate Unique Code
  //*------------------------------------------------------------------------------------------------------------------
  private static async generateUniqueCode(exists: (code: string) => Promise<boolean>) {
    for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
      const code = Code.generateCode();
      if (!(await exists(code))) return code;
    }
    throw new Error("Nem sikerült egyedi megosztási kódot generálni!");
  }
}

export default ShareService;
