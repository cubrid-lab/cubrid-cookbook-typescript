# Your first CUBRID connection from TypeScript

Run [one TypeScript file](index.mts) to connect to a local CUBRID broker, send a bound query, and read back the results of a commit and a rollback. You will also query the saved row with Drizzle on the same pool. You need Node.js 22 or later, npm, Git, and Docker.

## Prepare the database

Start a disposable CUBRID 11.4 database in Docker. The example uses the broker at `127.0.0.1:33000`, database `testdb`, and its local `dba` account with an empty password. The container publishes the port only to your machine. Use these credentials only for this disposable database.

```sh
git clone https://github.com/cubrid-lab/cubrid-cookbook-typescript.git
cd cubrid-cookbook-typescript
docker run -d --name cookbook-db --shm-size=512m -e CUBRID_DB=testdb \
  -p 127.0.0.1:33000:33000 cubrid/cubrid:11.4
npm ci
npm run build
node scripts/wait.mjs
```

If the broker does not become ready, inspect `docker logs cookbook-db`. For a disposable database you already started, set `CUBRID_HOST`, `CUBRID_PORT`, `CUBRID_DATABASE`, `CUBRID_USER`, or `CUBRID_PASSWORD` as needed before running the example. `CUBRID_PORT` defaults to `33000` and accepts only decimal integers from `1` to `65535`.

## Run the example

```sh
npm run first:connection
```

The first line varies with the server build. The remaining lines show what the database returned.

```text
CUBRID 11.4.7.1995
Hello, CUBRID!
Commit verified: row 1 was saved.
Rollback verified: row 2 is absent.
Drizzle read the same saved row.
```

`queryPrepared()` and `executePrepared()` bind values to the `?` placeholders. When the first `transaction()` callback returns, the driver commits its insert. The second callback throws after its insert, so the driver rolls it back. Both readback queries run on the pool outside those callbacks.

`drizzle(pool)` lets the ORM use the same pool. The Drizzle `sql` template quotes the generated table name through `sql.identifier()` and binds the row ID as a value. The example checks that Drizzle returns the same row as the direct driver query.

The script drops its generated table and closes the pool. When you are done, delete the container you started with `docker rm -f cookbook-db`, or keep it running for the [order API](../../README.md#start-the-api).
