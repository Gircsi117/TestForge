import { desc, eq } from "drizzle-orm";

import db from "../database/db";
import { CreateHistoryArgs, History, HistoryTable } from "../database/models/history.model";
import { User } from "../database/models/user.model";
import { ValidationError } from "../modules/error.module";
import Query from "../modules/query.module";
import { EMPTY_LIST, ListArgs, type List } from "../types/list.type";

class HistoryService {
  //*------------------------------------------------------------------------------------------------------------------
  //* Get All by User
  //*------------------------------------------------------------------------------------------------------------------
  // A felhasználó eredményei, a legújabbal kezdve
  static async getAllByUser(userId: User["id"], listArgs: ListArgs = {}): Promise<List<History>> {
    try {
      const { limit, offset } = listArgs;
      const where = eq(HistoryTable.userId, userId);

      const [items, totalCount] = await Promise.all([
        db
          .select()
          .from(HistoryTable)
          .limit(limit!)
          .offset(offset!)
          .orderBy(desc(HistoryTable.createdAt), desc(HistoryTable.id))
          .where(where),
        Query.getRecordCount(HistoryTable, where),
      ]);

      return { items, totalCount };
    } catch (error) {
      console.error(error);
      return EMPTY_LIST;
    }
  }

  //*------------------------------------------------------------------------------------------------------------------
  //* Create
  //*------------------------------------------------------------------------------------------------------------------
  static async create(values: CreateHistoryArgs) {
    if (!values.testName?.trim()) throw new ValidationError("A teszt neve kötelező!");

    for (const key of ["score", "maxScore", "timeTaken"] as const) {
      const value = values[key];
      if (value !== undefined && value < 0)
        throw new ValidationError(`A(z) ${key} értéke nem lehet negatív!`);
    }

    const [entry] = await db.insert(HistoryTable).values(values).returning();

    if (!entry) throw new Error("Failed to create history entry!");
    return entry;
  }
}

export default HistoryService;
