#!/usr/bin/env node
import { execSync } from "child_process";
import { Command } from "commander";

const program = new Command();
const SCRIPTS_PATH = "src/cli/scripts";

//*------------------------------------------------------------------------------------------------------------------
//* Exec
//*------------------------------------------------------------------------------------------------------------------
function exec(command: string, useDocker = false) {
  const finalCommand = useDocker ? `docker compose exec api ${command}` : command;
  console.log(`\n→ ${finalCommand}\n`);

  const start = performance.now();
  try {
    execSync(finalCommand, { stdio: "inherit" });
  } catch {
    process.exitCode = 1;
  } finally {
    console.log(`\n⏱  Script runtime: ${((performance.now() - start) / 1000).toFixed(2)}s`);
  }
}

function run(command: string, runInDocker = true) {
  return (_options: unknown, cmd: Command) => {
    const { docker } = cmd.optsWithGlobals();
    exec(command, runInDocker && Boolean(docker));
  };
}

program
  .name("cli")
  .description("TestForge CLI - Manage your development workflow")
  .version("1.0.0")
  .option("-d, --docker", "Run command inside Docker container");

//*------------------------------------------------------------------------------------------------------------------
//* Docker Commands
//*------------------------------------------------------------------------------------------------------------------
const docker = program.command("docker").description("Docker management");

docker
  .command("up")
  .description("Start the docker containers")
  .action(run(`docker compose up -d --build`, false));

docker
  .command("restart")
  .description("Restart the docker containers")
  .action(run(`docker compose restart`, false));

docker
  .command("down")
  .description("Stop the docker containers")
  .action(run(`docker compose down`, false));

docker
  .command("logs")
  .description("Show the api container logs")
  .action(run(`docker compose logs -f --no-log-prefix api`, false));

//*------------------------------------------------------------------------------------------------------------------
//* Database Commands
//*------------------------------------------------------------------------------------------------------------------
const db = program.command("db").description("Database management");

db.command("push")
  .description("Push the database changes to the database")
  .action(run(`pnpm drizzle-kit push`));

db.command("migrate").description("Apply the database changes").action(run(`pnpm drizzle-kit migrate`));

db.command("generate")
  .description("Generate the database migrations")
  .action(run(`pnpm drizzle-kit generate`));

db.command("studio").description("Start the database studio").action(run(`pnpm drizzle-kit studio`));

db.command("dev")
  .description("Fill the db with dev data (deletes the existing data)")
  .action(run(`pnpm tsx ${SCRIPTS_PATH}/db-dev.script.ts`));

db.command("clear")
  .description("Delete every row from every table")
  .action(run(`pnpm tsx ${SCRIPTS_PATH}/db-clear.script.ts`));

program.parse();
