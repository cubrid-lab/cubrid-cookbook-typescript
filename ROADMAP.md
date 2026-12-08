# Roadmap

The Cookbook owns copyable usage flows for CUBRID from TypeScript and the evidence that the exact published or candidate packages work for an external consumer. [cubrid-client](https://github.com/cubrid-lab/cubrid-client) and [drizzle-cubrid](https://github.com/cubrid-lab/drizzle-cubrid) own their APIs, API reference, compatibility contracts and implementation. Recipes build on the first-connection and order examples rather than adding parallel applications.

This roadmap has no release dates and no recipe-count target. Each item is complete when its criteria can be observed in this repository.

## Existing examples

Complete.

- [First connection](examples/first-connection/README.md): one file that connects, binds parameters, commits, rolls back and reads the saved row with Drizzle.
- [Order API](README.md#start-the-api): a typed driver pool, Drizzle relations, a transactional insert, SQL migrations and their rollback, and ESM and CommonJS consumers.

Criteria: both run from the README commands against a disposable CUBRID 11.4 database, and `npm run verify` runs both in CI.

## Published-package verification

Complete for the pair verified in [#1](https://github.com/cubrid-lab/cubrid-cookbook-typescript/issues/1) by [#3](https://github.com/cubrid-lab/cubrid-cookbook-typescript/pull/3). The verified versions are the ones pinned in [`package.json`](package.json), recorded in [`tests/expectations.mts`](tests/expectations.mts) and installed by the [workflows](.github/workflows); [CONTRIBUTING.md](CONTRIBUTING.md#published-package-checks) describes the matrix.

Criteria: the push workflow passes on `main` for the minimum and current peers in both CI time zones, each published version has a recorded expectation, and the driver and adapter release workflows call the reusable gate at the merged Cookbook commit.

A newer published version, or a tag, open pull request or candidate run, is not a verified published combination until a pull request updates the pins and expectations and those checks pass.

## Reader adoption

Complete in [#2](https://github.com/cubrid-lab/cubrid-cookbook-typescript/issues/2).

- The README covers prerequisites, the first connection, starting the order API, expected output and next steps.
- [Adapt the order API](docs/order-api.md) maps the sample tables onto another schema and explains the sample's ID, UTC datetime, conflict and pool assumptions.
- [CONTRIBUTING.md](CONTRIBUTING.md) holds the candidate, release-gate and workflow instructions.

Criteria: every command in these pages runs as written against a disposable database, and a reader can name the files to change for a different schema without reading the tests.

## Future additions

Added only when an issue describes a reader need that the existing examples do not meet, such as a question the adaptation guide cannot answer or a package behavior a consumer cannot reach from the current recipes.

Criteria for an addition: it extends the first-connection or order example, it runs in `npm run verify` against CUBRID 11.4, and its documentation and expected output change in the same pull request.

Out of scope: other web frameworks, a second application, authentication, deployment platforms, a documentation site, a generic schema-mapping layer, a wider version matrix, and copies of upstream test suites.
