import "./modules/log.module";

import * as dotenv from "dotenv";

dotenv.config({ quiet: true });

import Server from "./modules/server.module";

async function main() {
  console.clear();

  await Server.initPlugins();
  await Server.initRoutes();

  await Server.start();
}

["SIGTERM", "SIGINT"].forEach((signal) => {
  process.on(signal, async () => {
    try {
      await Server.stop(signal);
      process.exit(0);
    } catch (err) {
      process.exit(1);
    }
  });
});

main();
