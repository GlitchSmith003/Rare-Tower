import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

function readDatabaseUrlFromEnvFile() {
  if (!existsSync(".env")) return "";
  for (const raw of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    if (line.slice(0, eq).trim() !== "DATABASE_URL") continue;
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    return value.trim();
  }
  return "";
}

const databaseUrl = process.env.DATABASE_URL?.trim() || readDatabaseUrlFromEnvFile();
if (!databaseUrl) {
  console.log("migrate: DATABASE_URL is not set, skipping prisma migrate deploy");
  process.exit(0);
}

const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: databaseUrl },
});
process.exit(result.status ?? 1);
