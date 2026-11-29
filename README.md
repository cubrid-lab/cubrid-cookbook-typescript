# CUBRID TypeScript Cookbook

Start with a single TypeScript file that connects to CUBRID 11.4, commits a row, verifies a rollback, and reads the committed row with Drizzle. Then run a small order API that uses a typed driver pool and Drizzle relations with the same seed data.

## Get started

Follow [your first CUBRID connection from TypeScript](examples/first-connection/README.md) to start a disposable database and run the example. The same file runs in the Cookbook's live verification.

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
| Connect, bind parameters, commit, roll back, and compare a driver query with Drizzle | [First connection](examples/first-connection/index.mts) |
| Bind a customer's name, fetch an ordered page with items, insert an order and its item atomically | [Order store](src/store.mts) |
| Parse and bound HTTP pagination, close the server and pool | [Request handler](src/http.mts) and [server](src/server.mts) |
| Define tables and relations, create and seed them | [Schema](src/schema.mts) and [migrations](migrations) |
| Preview and apply SQL migrations, including a second run | [Migration CLI](src/migrate.mts) |
| Check the migration error against the catalog, stored rows, and migration journal after rollback | [Live tests](tests/smoke.mts) |
| Consume public package exports from TypeScript ESM and CommonJS | [ESM](src/store.mts) and [CommonJS](tests/imports.cts) |

## Verify a release or candidate

`npm run verify` builds the recipes, runs the first-connection example, checks the CommonJS consumer and calls the HTTP API against the database. Use a dedicated database with no existing cookbook tables for first-run migration checks. The smoke test can also run again against its own seeded database. The example migration folder contains only valid migrations. The test creates the failing migration in a temporary directory.

TypeScript checks recipe code in strict Node16 module-resolution mode. ESM and CommonJS resolve from the installed packages without path aliases. The compiler skips checking third-party declaration internals because Drizzle ORM ships declarations for optional database drivers.

Pushes and pull requests run the published adapter 0.3.2 at the minimum driver/ORM peers (1.4.0 / 0.44.1) and the pinned current versions (1.6.0 / 0.45.4). Each combination runs on a real CUBRID 11.4 broker in Asia/Seoul and America/New_York. The released profile expects three specific gaps: the driver CommonJS import produces TS1471 under TypeScript Node16 resolution, the default local DATETIME decoder returns 03:30 for a valid 02:30 wall clock on April 2, 2024 in New York, and two NUMERIC batch IDs above the safe integer boundary load the same label. Both module formats also read the same broker fixture. A different failure or an unexpected fix fails the pinned baseline.

For local candidate validation, build each upstream package with `npm ci && npm run build && npm pack` in its own checkout. From this cookbook, install both archives together and require the fixes:

```sh
npm ci
npm install --no-save --package-lock=false /absolute/path/cubrid-client-VERSION.tgz /absolute/path/drizzle-cubrid-VERSION.tgz
TZ=Asia/Seoul COOKBOOK_PROFILE=candidate npm run verify
TZ=America/New_York COOKBOOK_PROFILE=candidate npm run verify
```

The manual **CUBRID consumer** workflow accepts two full reviewed upstream commit SHAs and builds their npm tarballs. It runs the same quickstart and order suite three ways: both candidates together, the driver candidate with published Drizzle, and the adapter candidate with published driver peers. Each run covers minimum and current ORM versions in both time zones. The paired run requires typed CommonJS, correct local DATETIME and exact NUMERIC relationships.

The [reusable release gate](.github/workflows/release-consumer.yml) takes the npm tarball from the calling release run and verifies its SHA-512 before installing it. It verifies every fix owned by the package being released. The companion stays pinned to the older npm versions above, so its documented gaps can still be asserted while the two libraries publish independently. Update the companion pins and expectations together after new versions ship, then advance both release workflows to the reviewed Cookbook commit.

This repository exercises the external consumer coverage tracked by [cubrid-client #305](https://github.com/cubrid-lab/cubrid-client/issues/305). Licensed under [MIT](LICENSE).
