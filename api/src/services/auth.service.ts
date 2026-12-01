import type { FastifyReply, FastifyRequest } from "fastify";
import { eq, getTableColumns } from "drizzle-orm";

import { ACCESS_TOKEN_COOKIE } from "../consts";
import db from "../database/db";
import { User, UserTable } from "../database/models/user.model";
import { UnauthorizedError } from "../modules/error.module";
import Server from "../modules/server.module";

class AuthService {
  //*------------------------------------------------------------------------------------------------------------------
  //* Check Auth
  //*------------------------------------------------------------------------------------------------------------------
  // A bejelentkezett felhasználó az access_token süti alapján (a jelszó nélkül)
  static async checkAuth(request: FastifyRequest, _reply?: FastifyReply): Promise<User> {
    const accessToken = request.cookies[ACCESS_TOKEN_COOKIE];
    if (!accessToken) throw new UnauthorizedError("No access token found!");

    const payload = Server.app.jwt.verify(accessToken) as { id?: string } | null;
    if (!payload?.id) throw new UnauthorizedError("Invalid access token!");

    // A jelszó hash-t le sem kérdezzük (minden védett kérésnél lefut)
    const { password: _password, ...columns } = getTableColumns(UserTable);
    const [user] = await db.select(columns).from(UserTable).where(eq(UserTable.id, payload.id)).limit(1);
    if (!user) throw new UnauthorizedError("User not found!");

    return { ...user, password: "" };
  }
}

export default AuthService;
