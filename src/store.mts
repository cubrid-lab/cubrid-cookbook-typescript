import { createPool } from "cubrid-client";
import { connection } from "./connection.cjs";
import { drizzle } from "drizzle-cubrid";
import * as schema from "./schema.mjs";

export function openStore() {
  const pool = createPool({
    ...connection,
    timezone: "utc",
    max: 4,
  });
  const db = drizzle(pool, { schema });

  function byCustomer(customer: string, limit = 20, offset = 0) {
    return pool.queryPrepared<{ id: number; customer: string }>(
      "SELECT id, customer FROM cb_orders WHERE customer = ? ORDER BY id LIMIT ?, ?", [customer, offset, limit],
    );
  }

  function page(limit: number, offset: number) {
    return db.query.orders.findMany({
      orderBy: (order, { asc }) => asc(order.id), limit, offset,
      with: { items: { orderBy: (item, { asc }) => asc(item.id) } },
    });
  }

  async function place(id: number, customer: string, itemId: number, product: string) {
    await db.transaction(async (tx) => {
      await tx.insert(schema.orders).values({ id, customer, placed: new Date() });
      await tx.insert(schema.items).values({ id: itemId, orderId: id, product });
    });
  }

  return { pool, db, byCustomer, page, place };
}
