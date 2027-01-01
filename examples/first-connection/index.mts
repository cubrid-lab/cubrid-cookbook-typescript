import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createPool, TransactionError } from "cubrid-client";
import { drizzle } from "drizzle-cubrid";
import { sql } from "drizzle-orm";

function parsePort(raw: string | undefined): number {
  if (raw === undefined) return 33000;
  if (!/^\d+$/.test(raw)) {
    throw new Error(`Invalid CUBRID_PORT=${JSON.stringify(raw)}: expected an integer from 1 to 65535`);
  }
  const port = Number(raw);
  if (port < 1 || port > 65535) {
    throw new Error(`Invalid CUBRID_PORT=${JSON.stringify(raw)}: expected an integer from 1 to 65535`);
  }
  return port;
}

const pool = createPool({
  host: process.env.CUBRID_HOST ?? "127.0.0.1",
  port: parsePort(process.env.CUBRID_PORT),
  database: process.env.CUBRID_DATABASE ?? "testdb",
  user: process.env.CUBRID_USER ?? "dba",
  password: process.env.CUBRID_PASSWORD ?? "",
  timezone: "utc",
  max: 2,
});

// The temporary name contains only a fixed prefix and generated hexadecimal digits.
const table = `cb_first_${randomBytes(6).toString("hex")}`;
type Note = { id: number; message: string };

try {
  console.log(`CUBRID ${await pool.getServerVersion()}`);
  const greeting = await pool.queryPrepared<{ message: string }>(
    "SELECT ? AS message FROM db_root", ["Hello, CUBRID!"],
  );
  assert.deepEqual(greeting, [{ message: "Hello, CUBRID!" }]);
  console.log(greeting[0]?.message);

  await pool.execute(`CREATE TABLE ${table} (id INTEGER PRIMARY KEY, message VARCHAR(40) NOT NULL)`);
  try {
    await pool.transaction(async (tx) => {
      await tx.executePrepared(`INSERT INTO ${table} (id, message) VALUES (?, ?)`, [1, "Saved"]);
    });
    const committed = await pool.queryPrepared<Note>(
      `SELECT id, message FROM ${table} WHERE id = ?`, [1],
    );
    assert.deepEqual(committed, [{ id: 1, message: "Saved" }]);
    console.log("Commit verified: row 1 was saved.");

    const cancel = new Error("Cancel this example transaction");
    await assert.rejects(
      pool.transaction(async (tx) => {
        await tx.executePrepared(`INSERT INTO ${table} (id, message) VALUES (?, ?)`, [2, "Cancelled"]);
        throw cancel;
      }),
      (error: unknown) => error instanceof TransactionError && error.cause === cancel,
    );
    const rolledBack = await pool.queryPrepared<Note>(
      `SELECT id, message FROM ${table} WHERE id = ?`, [2],
    );
    assert.deepEqual(rolledBack, []);
    console.log("Rollback verified: row 2 is absent.");

    const db = drizzle(pool);
    const fromDrizzle = await db.execute(
      sql`SELECT id, message FROM ${sql.identifier(table)} WHERE id = ${1}`,
    );
    assert.deepEqual(fromDrizzle, committed);
    console.log("Drizzle read the same saved row.");
  } finally {
    await pool.execute(`DROP TABLE ${table}`);
  }
} finally {
  await pool.close();
}
