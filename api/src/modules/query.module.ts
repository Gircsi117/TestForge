import { count, type SQL } from "drizzle-orm";
import type { PgTableWithColumns } from "drizzle-orm/pg-core";

import db from "../database/db";

class Query {
  //*------------------------------------------------------------------------------------------------------------------
  //* Get Record Count
  //*------------------------------------------------------------------------------------------------------------------
  // A tábla feltételnek megfelelő sorainak száma (a listák totalCount mezőjéhez)
  static async getRecordCount(table: PgTableWithColumns<any>, where?: SQL) {
    const [row] = await db
      .select({ count: count() })
      .from(table as any)
      .where(where);

    return row?.count ?? 0;
  }
}

export default Query;
