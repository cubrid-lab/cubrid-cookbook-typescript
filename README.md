# CUBRID TypeScript Cookbook

Run a small order API against CUBRID 11.4. The customer lookup uses a typed driver pool and prepared parameters. The paginated order list uses Drizzle relations. Both read the same seed orders.

## Start the API

Use Node.js 22+, npm and a disposable CUBRID 11.4 database. To start one locally:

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

In another terminal:

```sh
curl 'http://127.0.0.1:3000/orders?limit=1&offset=1'
curl -G 'http://127.0.0.1:3000/orders' --data-urlencode "customer=O'Brien"
```

To place an order and its first item in a single transaction:

```sh
curl -i 'http://127.0.0.1:3000/orders' -H 'Content-Type: application/json' \
  -d '{"id":3,"customer":"Grace","itemId":30,"product":"Pencil"}'
```

A successful write returns HTTP 201. A duplicate order or item ID returns HTTP 409 and rolls back the transaction.

The first GET request returns order 2 with its pen item and UTC timestamp. The second returns that customer's order ID and name. Stop the API with Ctrl+C. Remove the disposable database with `docker rm -f cookbook-db` when finished.

Configuration defaults to `CUBRID_HOST=127.0.0.1`, `CUBRID_PORT=33000`, `CUBRID_DATABASE=testdb`, `CUBRID_USER=dba`, an empty `CUBRID_PASSWORD`, and HTTP `PORT=3000`. The driver uses `timezone: "utc"` so the DATETIME seed reads consistently across process time zones.

## Recipes

| Task | Copy from |
| --- | --- |
| Bind a customer's name, fetch an ordered page with items, insert an order and its item atomically | [Order store](src/store.mts) |
| Parse and bound HTTP pagination, close the server and pool | [Request handler](src/http.mts) and [server](src/server.mts) |
| Define tables and relations, create and seed them | [Schema](src/schema.mts) and [migrations](migrations) |
| Preview and apply SQL migrations, including a second run | [Migration CLI](src/migrate.mts) |
| Verify a duplicate item rolls back an order and a failed migration rolls back its first write and journal entry | [Live tests](tests/smoke.mts) |
| Consume public package exports from TypeScript ESM and CommonJS | [ESM](src/store.mts) and [CommonJS](tests/imports.cts) |

## Verify a release or candidate

`npm run verify` builds the ESM recipes, checks the CommonJS consumer and calls the HTTP API against the database. Use a dedicated database with no existing cookbook tables for first-run migration checks. The smoke test can also run again against its own seeded database. The production migration folder contains only valid migrations. The test creates the failing migration in a temporary directory.

TypeScript checks recipe code in strict Node16 module-resolution mode. ESM and CommonJS resolve from the installed packages without path aliases. The compiler skips checking third-party declaration internals because Drizzle ORM ships declarations for optional database drivers.

Pushes and pull requests run the published adapter 0.3.2 at the minimum driver/ORM peers (1.4.0 / 0.44.1) and the pinned current versions (1.6.0 / 0.45.4). Each combination runs on a real CUBRID 11.4 broker in Asia/Seoul and America/New_York. The released profile expects three specific gaps: the driver CommonJS import produces TS1471 under TypeScript Node16 resolution, the default local DATETIME decoder returns 03:30 for a valid 02:30 wall clock on April 2, 2024 in New York, and two NUMERIC batch IDs above the safe integer boundary load the same label. Both module formats also read the same broker fixture. A different failure or an unexpected fix fails the pinned baseline.

For local candidate validation, build each upstream package with `npm ci && npm run build && npm pack` in its own checkout. From this cookbook, install both archives together and require the fixes:

```sh
npm ci
npm install --no-save --package-lock=false /absolute/path/cubrid-client-VERSION.tgz /absolute/path/drizzle-cubrid-VERSION.tgz
TZ=Asia/Seoul COOKBOOK_PROFILE=candidate npm run verify
TZ=America/New_York COOKBOOK_PROFILE=candidate npm run verify
```

The manual **CUBRID consumer** workflow accepts two full reviewed upstream commit SHAs, builds their npm tarballs, then runs the same public consumer against both supported ORM endpoints and both time zones. It requires a successful typed CommonJS compile and runtime import, the correct local 02:30 wall clock, and an independent label for each NUMERIC key. It does not publish packages.

This repository exercises the external consumer coverage tracked by [cubrid-client #305](https://github.com/cubrid-lab/cubrid-client/issues/305). Licensed under [MIT](LICENSE).
