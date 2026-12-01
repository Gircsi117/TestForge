import { and, asc, eq, inArray, or } from "drizzle-orm";

import db from "../database/db";
import { CategoryAccessTable } from "../database/models/category-access.model";
import { Category, CategoryTable, UpdateCategoryArgs } from "../database/models/category.model";
import { User } from "../database/models/user.model";
import { ValidationError } from "../modules/error.module";
import Query from "../modules/query.module";
import { EMPTY_LIST, ListArgs, Ownership, type List } from "../types/list.type";

const MAX_NAME_LENGTH = 255;
const MAX_DESCRIPTION_LENGTH = 1024;

type CategoryInput = { name?: string | null; description?: string | null };

class CategoryService {
  //*------------------------------------------------------------------------------------------------------------------
  //* Ownership Where
  //*------------------------------------------------------------------------------------------------------------------
  // A felhasználó által elérhető kategóriák feltétele: a sajátjai (createdBy) és / vagy a vele megosztottak
  // (az azonosítójuk szerepel a hozzáférései között). Join helyett alkérdés.
  static ownershipWhere(userId: User["id"], ownership = Ownership.ALL) {
    const own = eq(CategoryTable.createdBy, userId);
    const shared = inArray(
      CategoryTable.id,
      db
        .select({ categoryId: CategoryAccessTable.categoryId })
        .from(CategoryAccessTable)
        .where(eq(CategoryAccessTable.userId, userId)),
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
  // A felhasználó saját és / vagy vele megosztott kategóriái
  static async getAll(
    userId: User["id"],
    listArgs: ListArgs = {},
    ownership = Ownership.ALL,
  ): Promise<List<Category>> {
    try {
      const { limit, offset } = listArgs;
      const where = this.ownershipWhere(userId, ownership);

      const [items, totalCount] = await Promise.all([
        db
          .select()
          .from(CategoryTable)
          .limit(limit!)
          .offset(offset!)
          .orderBy(asc(CategoryTable.createdAt), asc(CategoryTable.id))
          .where(where),
        Query.getRecordCount(CategoryTable, where),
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
  static async getById(userId: User["id"], id: Category["id"]) {
    const category = await db.query.CategoryTable.findFirst({
      where: and(eq(CategoryTable.id, id), this.ownershipWhere(userId)),
    });
    return category ?? null;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get by Ids
  //*------------------------------------------------------------------------------------------------------------------
  // Több kategória egy lekérdezéssel (DataLoader, pl. a tesztek kategóriája); hozzáférés-ellenőrzés nélkül
  static async getByIds(ids: Category["id"][]) {
    if (ids.length === 0) return [];
    return db.select().from(CategoryTable).where(inArray(CategoryTable.id, ids));
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get Owned
  //*------------------------------------------------------------------------------------------------------------------
  // A kategória, ha a felhasználó a tulajdonosa
  static async getOwned(userId: User["id"], id: Category["id"]) {
    const category = await db.query.CategoryTable.findFirst({
      where: and(eq(CategoryTable.id, id), eq(CategoryTable.createdBy, userId)),
    });
    return category ?? null;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get Access
  //*------------------------------------------------------------------------------------------------------------------
  // A felhasználó jogai a kategóriához; null, ha nincs hozzáférése (vagy nem létezik).
  // A tulajdonosnál nem kell a megosztásokat lekérdezni.
  static async getAccess(userId: User["id"], categoryId: Category["id"]) {
    const category = await db.query.CategoryTable.findFirst({
      where: eq(CategoryTable.id, categoryId),
      columns: { createdBy: true },
    });
    if (!category) return null;
    if (category.createdBy === userId) return { isOwner: true, canEdit: true };

    const access = await db.query.CategoryAccessTable.findFirst({
      where: and(
        eq(CategoryAccessTable.userId, userId),
        eq(CategoryAccessTable.categoryId, categoryId),
      ),
      columns: { canEdit: true },
    });
    if (!access) return null;

    return { isOwner: false, canEdit: access.canEdit };
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Get Shared Accesses
  //*------------------------------------------------------------------------------------------------------------------
  // A felhasználóval megosztott kategóriák hozzáférései (DataLoader: a canEdit mező a listákban)
  static async getSharedAccesses(userId: User["id"], categoryIds: Category["id"][]) {
    if (categoryIds.length === 0) return [];

    return db
      .select({ categoryId: CategoryAccessTable.categoryId, canEdit: CategoryAccessTable.canEdit })
      .from(CategoryAccessTable)
      .where(
        and(
          eq(CategoryAccessTable.userId, userId),
          inArray(CategoryAccessTable.categoryId, categoryIds),
        ),
      );
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Create
  //*------------------------------------------------------------------------------------------------------------------
  static async create(userId: User["id"], input: CategoryInput) {
    const values = this.validate(input);
    if (values.name === undefined) throw new ValidationError("A név megadása kötelező!");

    const [category] = await db
      .insert(CategoryTable)
      .values({ name: values.name, description: values.description ?? "", createdBy: userId })
      .returning();

    if (!category) throw new Error("Category creation failed!");
    return category;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Update
  //*------------------------------------------------------------------------------------------------------------------
  static async update(id: Category["id"], input: CategoryInput) {
    const values = this.validate(input);
    if (Object.keys(values).length === 0)
      throw new ValidationError("Legalább egy módosítandó mezőt meg kell adni!");

    const [category] = await db
      .update(CategoryTable)
      .set(values)
      .where(eq(CategoryTable.id, id))
      .returning();

    if (!category) throw new Error("Category update failed!");
    return category;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Delete
  //*------------------------------------------------------------------------------------------------------------------
  static async delete(id: Category["id"]) {
    const [category] = await db.delete(CategoryTable).where(eq(CategoryTable.id, id)).returning();

    if (!category) throw new Error("Category delete failed!");
    return category;
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Validate
  //*------------------------------------------------------------------------------------------------------------------
  // A név kötelező, ezért ott a null-t úgy vesszük, mintha nem adták volna meg; a leírásnál a null kiüríti
  private static validate(input: CategoryInput) {
    const result: UpdateCategoryArgs = {};

    if (input.name != null) {
      const name = input.name.trim();
      if (!name) throw new ValidationError("A név nem lehet üres!");
      if (name.length > MAX_NAME_LENGTH)
        throw new ValidationError(`A név legfeljebb ${MAX_NAME_LENGTH} karakter hosszú lehet!`);
      result.name = name;
    }

    if (input.description !== undefined) {
      const description = (input.description ?? "").trim();
      if (description.length > MAX_DESCRIPTION_LENGTH)
        throw new ValidationError(
          `A leírás legfeljebb ${MAX_DESCRIPTION_LENGTH} karakter hosszú lehet!`,
        );
      result.description = description;
    }

    return result;
  }
}

export default CategoryService;
