import assert = require("node:assert/strict");
import driver = require("cubrid-client");
import adapter = require("drizzle-cubrid");
import migrations = require("drizzle-cubrid/migrator");
import { connection } from "../src/connection.cjs";

async function main() {
  assert.equal(typeof adapter.drizzle, "function");
  assert.equal(typeof migrations.migrate, "function");
  const pool = driver.createPool(connection);
  try {
    const rows = await pool.query<{ id: number }>("SELECT 42 AS id FROM db_root");
    assert.deepEqual(rows, [{ id: 42 }]);
  } finally {
    await pool.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
