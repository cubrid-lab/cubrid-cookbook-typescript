# CUBRID TypeScript Cookbook

Start with a single TypeScript file that connects to CUBRID 11.4, commits a row, verifies a rollback, and reads the committed row with Drizzle. Then run a small order API that uses a typed driver pool and Drizzle relations with the same seed data.

The recipes use the [`cubrid-client`](https://github.com/cubrid-lab/cubrid-client) driver and the [`drizzle-cubrid`](https://github.com/cubrid-lab/drizzle-cubrid) adapter at the versions pinned in [`package.json`](package.json). API reference and driver or adapter behavior are documented in those repositories.

## Prerequisites

- Node.js 22 or later, npm and Git
- Docker, to start a disposable CUBRID 11.4 database

The recipes create tables, insert rows and drop a table. Run them only against a disposable database.

## Get started

Follow [your first CUBRID connection from TypeScript](examples/first-connection/README.md) to start a disposable database and run the example. The same file runs in the Cookbook's live verification.

## Start the API

To start a disposable database locally and apply the sample schema:

```sh
docker run -d --name cookbook-db --shm-size=512m -e CUBRID_DB=testdb \
  -p 127.0.0.1:33000:33000 cubrid/cubrid:11.4
npm ci
npm run build
node scripts/wait.mjs
npm run migrate -- --dry-run
npm run migrate
npm start
```

If you kept the database from the first-connection example, skip `docker run`. The first start initializes the database and can outlast `node scripts/wait.mjs`; run it again while `docker logs cookbook-db` shows `Initializing database`. The dry run lists `0001_orders.sql` and `0002_seed.sql` as pending. `npm run migrate` applies them, creating and seeding the `cb_` tables. Running it again applies nothing.

In another terminal:

```sh
curl 'http://127.0.0.1:3000/orders?limit=1&offset=1'
curl -G 'http://127.0.0.1:3000/orders' --data-urlencode "customer=O'Brien"
```

The first request returns order 2 with its pen item and UTC timestamp:

```json
[{"id":2,"customer":"O'Brien","placed":"2025-01-03T03:04:05.000Z","items":[{"id":20,"orderId":2,"product":"Pen"}]}]
```

The second returns that customer's order ID and name:

```json
[{"id":2,"customer":"O'Brien"}]
```

To place an order and its first item in a single transaction:

```sh
curl -i 'http://127.0.0.1:3000/orders' -H 'Content-Type: application/json' \
  -d '{"id":3,"customer":"Grace","itemId":30,"product":"Pencil"}'
```

A successful write returns HTTP 201 and `{"id":3}`. Sending the same request again returns HTTP 409, because order 3 already exists, and rolls back the transaction.

Stop the API with Ctrl+C. Remove the disposable database with `docker rm -f cookbook-db` when finished.

Configuration defaults to `CUBRID_HOST=127.0.0.1`, `CUBRID_PORT=33000`, `CUBRID_DATABASE=testdb`, `CUBRID_USER=dba`, an empty `CUBRID_PASSWORD`, and HTTP `PORT=3000`. The driver uses `timezone: "utc"` so the DATETIME seed reads consistently across process time zones.

## Recipes

| Task | Copy from |
| --- | --- |
| Connect, bind parameters, commit, roll back, and compare a driver query with Drizzle | [First connection](examples/first-connection/index.mts) |
| Bind a customer's name, fetch an ordered page with items, insert an order and its item atomically | [Order store](src/store.mts) |
| Parse and bound HTTP pagination, close the server and pool | [Request handler](src/http.mts) and [server](src/server.mts) |
| Define tables and relations, create and seed them | [Schema](src/schema.mts) and [migrations](migrations) |
| Preview and apply SQL migrations, including a second run | [Migration CLI](src/migrate.mts) |
| Check the migration error against the catalog, stored rows, and migration journal after rollback | [Live tests](tests/smoke.mts) |
| Consume public package exports from TypeScript ESM and CommonJS | [ESM](src/store.mts) and [CommonJS](tests/imports.cts) |

## Next steps

- [Adapt the order API to your schema](docs/order-api.md): which files hold the connection, table mappings, handwritten SQL, transactions and migrations, and what the sample assumes.
- [Roadmap](ROADMAP.md): what this repository covers and what would extend it.
- [Contributing](CONTRIBUTING.md): run the full verification, test release candidates and understand the consumer workflows.

This repository exercises the external consumer coverage tracked by [cubrid-client #305](https://github.com/cubrid-lab/cubrid-client/issues/305). Licensed under [MIT](LICENSE).
