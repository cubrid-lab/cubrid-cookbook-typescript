import assert from "node:assert/strict";
import { once } from "node:events";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { createClient } from "cubrid-client";
import { connection } from "../src/connection.cjs";
import { migrate, CubridMigrationError } from "drizzle-cubrid/migrator";
import { openStore } from "../src/store.mjs";
import { orderServer } from "../src/http.mjs";
import { expectations } from "./expectations.mjs";

const { driver, adapter } = expectations();
const store = openStore();
const { db, pool } = store;
const options = { migrationsTable: "cb_migrations", migrationsFolder: "./migrations" };
const folder = await mkdtemp(join(tmpdir(), "cb-migrations-"));
const server = orderServer(store);
try {
  assert.deepEqual(await pool.query<{ id: number }>("SELECT 42 AS id FROM db_root"), [{ id: 42 }]);
  // April 2 at 02:30 exists in 2024 New York, but fell in the spring gap in 2000.
  const local = createClient(connection);
  try {
    const [row] = await local.query<{ ordinary: Date }>(
      "SELECT DATETIME'2024-04-02 02:30:00' AS ordinary FROM db_root");
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone === "America/New_York" || zone === "Asia/Seoul") {
      assert.equal(row.ordinary.getHours(), !driver.fixed && zone === "America/New_York" ? 3 : 2);
      assert.equal(row.ordinary.getMinutes(), 30);
      console.log(`Default-local DATETIME in ${zone}: ${row.ordinary.getHours()}:30`);
    }
  } finally {
    await local.close();
  }
  const preview = await migrate(db, { ...options, dryRun: true });
  const table = () => pool.query("SELECT class_name FROM db_class WHERE class_name = 'cb_orders'");
  if (preview.pending.length) {
    assert.deepEqual(preview.pending.map(m => m.id), [1, 2]);
    assert.deepEqual(await table(), []);
  }
  const result = await migrate(db, options);
  assert.deepEqual(result.applied.map(m => m.id), preview.pending.map(m => m.id));
  assert.deepEqual((await migrate(db, options)).applied, []);

  // The duplicate key must undo the table creation and insert in the same file.
  await cp("./migrations", folder, { recursive: true });
  await writeFile(join(folder, "0003_refused.sql"), [
    "CREATE TABLE cb_failed_example (id INTEGER PRIMARY KEY);",
    "INSERT INTO cb_items VALUES (99, 1, 'Temporary');",
    "INSERT INTO cb_items VALUES (10, 1, 'Duplicate');",
  ].join("\n"));
  await assert.rejects(migrate(db, { ...options, migrationsFolder: folder }), error => {
    assert.ok(error instanceof CubridMigrationError);
    assert.equal(error.code, "statement-failed");
    assert.equal(error.statement?.index, 3);
    assert.equal(error.statement?.line, 3);
    assert.match(error.message, /0003_refused\.sql/);
    assert.match(error.message, /transaction (?:is|was) rolled back/);
    return true;
  });
  assert.deepEqual(await pool.query("SELECT class_name FROM db_class WHERE class_name = 'cb_failed_example'"), []);
  assert.deepEqual(await pool.query("SELECT id FROM cb_items WHERE id = 99"), []);
  assert.deepEqual(await pool.query("SELECT id FROM cb_migrations WHERE id = 3"), []);

  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/orders`;
  const page = await fetch(url + "?limit=1&offset=1");
  assert.equal(page.status, 200);
  assert.deepEqual(await page.json(), [{
    id: 2, customer: "O'Brien", placed: "2025-01-03T03:04:05.000Z",
    items: [{ id: 20, orderId: 2, product: "Pen" }],
  }]);
  assert.deepEqual(await (await fetch(url + "?customer=O%27Brien")).json(), [{ id: 2, customer: "O'Brien" }]);
  assert.equal((await fetch(url + "?limit=0")).status, 400);
  assert.equal((await fetch(url + "?customer=Ada&limit=101")).status, 400);
  for (const query of ["?limit=", "?offset=", "?offset=%20", "?customer=", "?customer=%20%20"]) {
    assert.equal((await fetch(url + query)).status, 400, query);
  }
  assert.deepEqual(await (await fetch(url + "?customer=Ada&offset=1&limit=1")).json(), []);
  assert.equal((await fetch(url, { method: "POST", body: "order" })).status, 415);
  const post = (itemId: number) => fetch(url, {
    method: "POST", headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ id: 99, customer: "Smoke", itemId, product: "Pencil" }),
  });
  const blank = { id: 99, customer: "  ", itemId: 99, product: "Pencil" };
  assert.equal((await fetch(url, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(blank),
  })).status, 400);
  assert.equal((await post(10)).status, 409);
  assert.deepEqual(await store.byCustomer("Smoke"), []);
  assert.equal((await post(99)).status, 201);
  try {
    assert.deepEqual(await store.byCustomer("Smoke"), [{ id: 99, customer: "Smoke" }]);
    assert.deepEqual(await pool.query("SELECT product FROM cb_items WHERE order_id = 99"), [{ product: "Pencil" }]);
  } finally {
    await pool.transaction(async tx => {
      await tx.execute("DELETE FROM cb_items WHERE id = 99");
      await tx.execute("DELETE FROM cb_orders WHERE id = 99");
    });
  }
  console.log("Order API, UTC dates, transactional rollback and migrations passed.");

  const rows = await db.query.batches.findMany({
    orderBy: (batch, { asc }) => asc(batch.id),
    with: { labels: { columns: { id: true } } },
  });
  const childIds = rows.map(row => row.labels.map(label => label.id));
  assert.ok(adapter.fixed, `No NUMERIC relation expectation for drizzle-cubrid@${adapter.version}`);
  assert.deepEqual(childIds, [[1], [2]], "Each batch must load its own label");
  console.log(`Distinct exact NUMERIC keys loaded their own labels with drizzle-cubrid@${adapter.version}.`);
} finally {
  if (server.listening) await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
  await pool.close();
  await rm(folder, { recursive: true, force: true });
}
