import { relations } from "drizzle-orm";
import { cubridTable, integer, numeric, varchar, datetime } from "drizzle-cubrid";

export const orders = cubridTable("cb_orders", {
  id: integer().primaryKey(),
  customer: varchar({ length: 100 }).notNull(),
  placed: datetime().notNull(),
});
export const items = cubridTable("cb_items", {
  id: integer().primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  product: varchar({ length: 100 }).notNull(),
});
export const orderRelations = relations(orders, ({ many }) => ({ items: many(items) }));
export const itemRelations = relations(items, ({ one }) => ({
  order: one(orders, { fields: [items.orderId], references: [orders.id] }),
}));

// The number projection rounds these IDs. The relation still needs the exact database key.
export const batches = cubridTable("cb_batches", {
  id: numeric({ precision: 20, mode: "number" }).primaryKey(),
});
export const labels = cubridTable("cb_labels", {
  id: integer().primaryKey(),
  batchId: numeric("batch_id", { precision: 20, mode: "number" }).notNull().references(() => batches.id),
});
export const batchRelations = relations(batches, ({ many }) => ({ labels: many(labels) }));
export const labelRelations = relations(labels, ({ one }) => ({
  batch: one(batches, { fields: [labels.batchId], references: [batches.id] }),
}));
