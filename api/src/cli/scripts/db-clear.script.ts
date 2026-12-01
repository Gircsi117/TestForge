import "../../modules/log.module";

import * as dotenv from "dotenv";

dotenv.config({ quiet: true });

import { sql } from "drizzle-orm";

import db from "../../database/db";
import Server from "../../modules/server.module";

async function main() {
  await Server.initPlugins(["env"]);

  const { rows } = await db.execute<{ tablename: string }>(
    sql`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
  );

  if (rows.length === 0) {
    console.log("No tables found.");
    return;
  }

  const tables = rows.map((r) => `"public"."${r.tablename}"`).join(", ");
  await db.execute(sql.raw(`TRUNCATE TABLE ${tables} RESTART IDENTITY CASCADE`));

  console.success(`${rows.length} table cleared.`);
  rows.forEach((r) => console.log(`  ${r.tablename}`));
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await Server.app.close();
    await db.$client.end();
  });
