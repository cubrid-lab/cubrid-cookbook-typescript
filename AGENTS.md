# AGENTS.md

## What this repository is

Runnable TypeScript recipes for CUBRID, and a verifier that the exact published or candidate `cubrid-client` and `drizzle-cubrid` packages work for an external consumer. It does not own driver or ORM behavior: fix those in [cubrid-client](https://github.com/cubrid-lab/cubrid-client) or [drizzle-cubrid](https://github.com/cubrid-lab/drizzle-cubrid), not with workarounds here.

## Read first

- [`package.json`](package.json) and [`package-lock.json`](package-lock.json): the pinned package versions
- [`README.md`](README.md): the reader flow
- [`ROADMAP.md`](ROADMAP.md): scope and what counts as an addition
- [`CONTRIBUTING.md`](CONTRIBUTING.md): checks, candidate testing and the release gate
- [`tests/expectations.mts`](tests/expectations.mts): which published versions carry which fixes
- [`.github/workflows/consumer.yml`](.github/workflows/consumer.yml) and [`release-consumer.yml`](.github/workflows/release-consumer.yml): the CI matrix and the reusable release gate

These files are the current contract. Do not copy versions or status from them into other documents; the one exception is the check descriptions in [`CONTRIBUTING.md`](CONTRIBUTING.md), which are updated together with the pins.

## Commands

```sh
npm ci
npm run build                     # tsc, strict Node16 resolution
node scripts/wait.mjs             # wait for a CUBRID 11.4 broker
npm run first:connection
npm run migrate -- --dry-run
npm run migrate
npm start                         # order API on 127.0.0.1:3000; runs until stopped, so stop it or use another terminal for what follows
TZ=Asia/Seoul npm run verify      # build, first connection, CommonJS consumer, smoke test
TZ=America/New_York npm run verify
```

`COOKBOOK_PROFILE` selects `released` (default), `candidate`, `driver-release` or `adapter-release`. Only `released` with npm packages verifies a published version. A tarball, tag, open pull request or candidate run is not a verified published combination.

## Rules

- Run against a disposable CUBRID 11.4 database only. The checks create, insert into and drop tables. Use the `dba` account with an empty password only for a local disposable container.
- Run `npm run verify` in both `Asia/Seoul` and `America/New_York`. The order API needs `timezone: "utc"` on the pool. The checks compare DATETIME wall clocks and NUMERIC keys above 2^53 exactly; do not loosen them to pass.
- A change to a recipe, a package baseline or a verified support claim updates the README, `docs/order-api.md`, `tests/expectations.mts` and the expected output in `tests/smoke.mts` in the same pull request, as applicable.
- Do not add frameworks, applications, workflows, test gates or agent infrastructure, and do not change publication permissions, unless an issue asks for it.
- Follow the CUBRID Lab [PR review standard](https://github.com/cubrid-lab/.github/blob/main/docs/PR_REVIEW_STANDARD.md): check automated review results (CodeRabbit, Greptile and, where enabled, CodeQL) and reply to every review comment, including late ones, before merging; library code, public API, CI/publish workflow (including the release gate) and release-note changes also need an independent (agent or human) review; the author does not approve their own pull request. AI and bot findings stay advisory, but each one still gets a reply.
- Work from an issue, open one pull request that references it, and record the commands, time zones, package sources and workflow runs you used. A maintainer reviews and merges.
- The driver and adapter release workflows pin `release-consumer.yml` to a Cookbook commit SHA. Say in the pull request whether the change requires them to repin.
