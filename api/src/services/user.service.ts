import { inArray } from "drizzle-orm";

import db from "../database/db";
import { User, UserTable } from "../database/models/user.model";

class UserService {
  //*------------------------------------------------------------------------------------------------------------------
  //* Get Public by Ids
  //*------------------------------------------------------------------------------------------------------------------
  // Több felhasználó nyilvános adatai (azonosító, név) egy lekérdezéssel (DataLoader: pl. a létrehozók)
  static async getPublicByIds(ids: User["id"][]) {
    if (ids.length === 0) return [];

    return db
      .select({ id: UserTable.id, name: UserTable.name })
      .from(UserTable)
      .where(inArray(UserTable.id, ids));
  }
}

export default UserService;
