import { migrate } from "drizzle-cubrid/migrator";
import { openStore } from "./store.mjs";

const store = openStore();
try {
  const result = await migrate(store.db, {
    migrationsFolder: "./migrations", migrationsTable: "cb_migrations",
    dryRun: process.argv.includes("--dry-run"),
  });
  console.log({ applied: result.applied.map(m => m.fileName), pending: result.pending.map(m => m.fileName) });
} finally {
  await store.pool.close();
}
