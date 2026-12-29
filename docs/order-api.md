# Adapt the order API to your schema

The [order API](../README.md#start-the-api) reads and writes two tables, `cb_orders` and `cb_items`. This guide shows where each table, column and assumption lives, and maps the sample onto a different pair of tables. Start from a checkout where `npm run verify` or the README flow already works.

Four places must change together when you point the API at other tables, and none of them updates the others:

| File | What it holds |
| --- | --- |
| [`src/connection.cts`](../src/connection.cts) | Host, port, database, user and password, read from `CUBRID_*` environment variables |
| [`src/schema.mts`](../src/schema.mts) | Drizzle table, column and relation mappings used by `db.query` and `db.insert` |
| [`src/store.mts`](../src/store.mts) | The pool options, a handwritten SQL query, and the transaction that inserts an order and its item |
| [`migrations/`](../migrations) | The SQL that creates and seeds the sample tables |

[`src/http.mts`](../src/http.mts) also repeats the 100-character length limit in its request validation, as one check applied to both text fields.

Changing `src/schema.mts` changes only what Drizzle generates. It does not rewrite the SQL string in `src/store.mts`, and it does not create, alter or drop any table. The Cookbook has no schema diffing, catalog introspection or Drizzle Kit integration. drizzle-cubrid documents what its migrator does and does not do in [MIGRATIONS.md](https://github.com/cubrid-lab/drizzle-cubrid/blob/main/docs/MIGRATIONS.md).

## Choose a database

**The disposable sample database.** `npm run migrate` applies `migrations/0001_orders.sql` and `0002_seed.sql`. They create and seed `cb_orders`, `cb_items`, `cb_batches` and `cb_labels`, and the migrator records them in a `cb_migrations` table. Use this only on a disposable database, as in the README.

**A database that already has your tables.** Set the `CUBRID_*` variables to point at it and do not run `npm run migrate`. The sample migrations would add the `cb_` tables, the seed rows and the `cb_migrations` journal to that database. They do not describe or change your tables. Try the mapping on a disposable database first, as below, before you point it at a database you care about.

`npm run verify`, `tests/smoke.mts` and `scripts/verify.mjs` check the sample tables and seed rows. They do not test a mapped schema. Keep them for the unchanged Cookbook.

## Example: map orders and items to your tables

Suppose your database already has these tables:

```sql
CREATE TABLE shop_order (order_no INT PRIMARY KEY, buyer VARCHAR(80) NOT NULL, created_at DATETIME NOT NULL);
CREATE TABLE shop_order_line (line_no INT PRIMARY KEY, order_no INT NOT NULL, sku VARCHAR(40) NOT NULL, FOREIGN KEY (order_no) REFERENCES shop_order(order_no));
```

| Sample | Your schema |
| --- | --- |
| `cb_orders` | `shop_order` |
| `cb_orders.id` | `shop_order.order_no` |
| `cb_orders.customer VARCHAR(100)` | `shop_order.buyer VARCHAR(80)` |
| `cb_orders.placed DATETIME` | `shop_order.created_at DATETIME` |
| `cb_items` | `shop_order_line` |
| `cb_items.id` | `shop_order_line.line_no` |
| `cb_items.order_id` | `shop_order_line.order_no` |
| `cb_items.product VARCHAR(100)` | `shop_order_line.sku VARCHAR(40)` |

To try it without touching your own database, create the two tables in the disposable database from the README. If you named the container differently, use your name in place of `cookbook-db`:

```sh
docker exec cookbook-db csql -u dba testdb -c "CREATE TABLE shop_order (order_no INT PRIMARY KEY, buyer VARCHAR(80) NOT NULL, created_at DATETIME NOT NULL)"
docker exec cookbook-db csql -u dba testdb -c "CREATE TABLE shop_order_line (line_no INT PRIMARY KEY, order_no INT NOT NULL, sku VARCHAR(40) NOT NULL, FOREIGN KEY (order_no) REFERENCES shop_order(order_no))"
```

### 1. Table and column names in `src/schema.mts`

Give each builder the database name and keep the TypeScript property names. The relations, the Drizzle code in `src/store.mts` and the JSON fields of the API then stay the same:

```ts
export const orders = cubridTable("shop_order", {
  id: integer("order_no").primaryKey(),
  customer: varchar("buyer", { length: 80 }).notNull(),
  placed: datetime("created_at").notNull(),
});
export const items = cubridTable("shop_order_line", {
  id: integer("line_no").primaryKey(),
  orderId: integer("order_no").notNull().references(() => orders.id),
  product: varchar("sku", { length: 40 }).notNull(),
});
```

Leave `orderRelations` and `itemRelations` as they are. `cb_batches` and `cb_labels` exist for the NUMERIC check in `tests/smoke.mts`; the order API does not use them.

### 2. Handwritten SQL in `src/store.mts`

`byCustomer()` sends its SQL directly to the driver, so the schema change does not reach it. Rename the table and columns, and alias them to the property names the API returns:

```ts
"SELECT order_no AS id, buyer AS customer FROM shop_order WHERE buyer = ? ORDER BY order_no LIMIT ?, ?"
```

`page()` and `place()` use Drizzle and follow the new mappings.

### 3. Request validation in `src/http.mts`

`validText()` limits text to 100 because both sample text columns are `VARCHAR(100)`. It uses `value.length`, which counts UTF-16 code units, so an emoji counts as two. Give it your column lengths and, for a UTF-8 database, count code points instead:

```ts
function validText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && [...value].length <= max;
}
```

and call it as `validText(value.customer, 80)` and `validText(value.product, 40)` in `isOrder()`, and `validText(customer, 80)` for the `customer` query parameter. An empty, whitespace-only or longer value then returns HTTP 400. Without this change it reaches the database, which rejects it, and the API returns HTTP 500.

In an ISO-8859-1 database, including the one the README's `docker run` command creates (`en_US`), the column length counts bytes. Use `Buffer.byteLength(value) <= max` there.

`validId()` accepts only 1 to 2147483647. CUBRID `INT` also holds zero and negative values, so change that check if your keys use them.

### 4. Build and run

```sh
npm run build
npm start
```

Skip `npm run migrate`: the tables already exist. In another terminal, place an order and read it back:

```sh
curl -i 'http://127.0.0.1:3000/orders' -H 'Content-Type: application/json' \
  -d '{"id":1,"customer":"Grace","itemId":1,"product":"PENCIL-HB"}'
curl 'http://127.0.0.1:3000/orders?limit=1'
curl -G 'http://127.0.0.1:3000/orders' --data-urlencode 'customer=Grace'
```

The POST returns HTTP 201. The first GET returns the order with its line and a `placed` time in UTC, and the second returns `[{"id":1,"customer":"Grace"}]`. The row is stored in `shop_order` and `shop_order_line`.

Only `GET` and `POST` are supported on `/orders`. Other methods return HTTP 405 with `Allow: GET, POST`; an unknown path returns HTTP 404.

## Assumptions in the sample

**IDs.** The client supplies both IDs in the POST body; the database does not generate them. Both columns are `INT`, but `validId()` accepts only their positive values. For `AUTO_INCREMENT` or `BIGINT` keys, change the validation and the insert in `place()`. How the driver returns BIGINT and NUMERIC values is documented in [cubrid-client TYPES.md](https://github.com/cubrid-lab/cubrid-client/blob/main/docs/TYPES.md), and the adapter's numeric modes in [drizzle-cubrid SCHEMA.md](https://github.com/cubrid-lab/drizzle-cubrid/blob/main/docs/SCHEMA.md#numeric-types).

**UTC datetimes.** `openStore()` creates the pool with `timezone: "utc"`. `place()` writes `new Date()` to the DATETIME column as UTC fields, and reads return the same instant whatever the process time zone. The stored value has no zone. A row that another application wrote as a local wall clock reads back as that clock time in UTC: the seed's `2025-01-03 03:04:05` is returned as `2025-01-03T03:04:05.000Z`. Check how your existing DATETIME values were written before you rely on `placed`. drizzle-cubrid refuses Drizzle reads of `datetime()` columns through a client that does not decode in UTC, so keep the option. See [cubrid-client date and time values](https://github.com/cubrid-lab/cubrid-client/blob/main/docs/TYPES.md#date-and-time-values) and [drizzle-cubrid date and time columns](https://github.com/cubrid-lab/drizzle-cubrid/blob/main/docs/SCHEMA.md#date-and-time-columns).

**Duplicate conflicts.** `place()` inserts the order and then its item inside one `db.transaction()`. If either insert fails, the transaction rolls back, so neither row is stored. `src/http.mts` returns HTTP 409 for an error whose `kind` is `"unique-violation"`, a duplicate primary key. A duplicate item ID with a new order ID also returns 409 and leaves the new order absent. Any other database error returns HTTP 500. Error kinds are listed in the [cubrid-client API reference](https://github.com/cubrid-lab/cubrid-client/blob/main/docs/API_REFERENCE.md).

**Pool ownership.** `openStore()` creates one pool with at most four connections, and Drizzle uses the same pool. `src/server.mts` closes the pool after the HTTP server closes on SIGINT or SIGTERM. `src/migrate.mts` opens its own store and closes the pool when it finishes. Create the store once per process and close its pool on shutdown, rather than opening a pool per request.

For the supported driver, ORM and server versions, see [cubrid-client SUPPORT_MATRIX.md](https://github.com/cubrid-lab/cubrid-client/blob/main/docs/SUPPORT_MATRIX.md) and [drizzle-cubrid COMPATIBILITY.md](https://github.com/cubrid-lab/drizzle-cubrid/blob/main/docs/COMPATIBILITY.md). The versions this Cookbook installs are in [`package.json`](../package.json).
