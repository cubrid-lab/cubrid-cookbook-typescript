# AGENTS.md

## Pull request preparation and writing

- Before starting, verify the repository's current default branch (`main`), the owning issue/assignee, and existing open or recently merged PRs. Keep one coherent, independently reviewable change; coordinate overlap instead of duplicating work or rewriting a contributor's branch.
- Open ready PRs against the current default branch. A maintainer-approved release/backport or other integration branch is an explicit, documented exception. If work depends on an unmerged PR, keep it local or draft, name the prerequisite, and rebuild/rebase on the updated target after it merges (including squash merges); check the actual diff and rerun applicable final-head checks before requesting review.
- Follow this repository's existing PR title convention. Describe the concrete behavior or outcome in plain English, not a vague update, internal task ID, unexplained acronym, or agent narration.
- Write a concise, self-contained body: problem and before/after behavior, why the approach is needed, focused changes and non-goals, related issue/acceptance criteria and dependencies, and user-facing compatibility/risk when relevant. Use a closing keyword only when the change actually completes its linked issue.
- Report commands actually run, observed results (including failures/skips), applicable versions and final-head CI links; identify unrun checks and remaining limitations. Distinguish offline/mock checks from real system evidence. Never invent test, review, or approval results, or mark pending work complete. Disclose material agent involvement and actual human verification without generated boilerplate.
- For feature proposals, claimed gaps or significant design changes, separate observed behavior from inference. Test the strongest plausible existing alternative or counterexample, using the actual supported environment for environment-dependent claims where feasible. Prefer the least new contract; stop implementation and correct the issue if its premise is disproved.
- For maintainer-directed changes that add a stable public contract, runtime dependency, or material compatibility/support commitment, record the user need, alternatives, continuing maintenance cost and an explicit local product decision before implementation. Triage or green CI is not product approval; research is not implementation authorization. This does not restrict human-led outside contributors from proposing changes under local contribution rules or add a blanket approval gate for ordinary fixes.
- For a bug fix, include the minimal reproduction and a durable regression check when feasible, or explain why not. Report the environment and classify product, upstream/server or environment limitations; do not hide failures through broad skips or suppressions. For claims about another project, link its evidence as context; keep acceptance, validation and ownership local.
- If adding temporary tooling, identify its purpose, owner, local issue, evidence location and removal/review trigger. Prefer one-off manual execution over permanent CI for one-off work; justify new ongoing CI/test cost. Preserve stable supported tools and existing required checks.
- Before readiness and merge, recheck the base, head, focused diff, dependencies, actual CI/review results and unresolved findings. A skipped/stale/rate-limited bot review is not evidence of review. Preserve the repository's existing CI, security, contributor, independent review and release requirements; this guidance adds no new required check or merge authority.

**Verify the PR on GitHub.** Compare the base selector with the repository's
current default branch and inspect Files changed. With GitHub CLI, use
`gh repo view OWNER/REPO --json defaultBranchRef` and
`gh pr view NUMBER --repo OWNER/REPO --json baseRefName,headRefOid,isDraft`.
If the base differs, stop and confirm the documented exception. If the PR is
a draft or a prerequisite is open, wait. Repeat after retargeting or a new
commit and verify the diff, checks and review on the displayed commit.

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

## Try it on a real CUBRID

Before you change SQL, connections, types or transactions in an example, reproduce the current behavior on a real server. Run the same thing again after the change.

```bash
make try                             # start CUBRID in Docker and wait for it
make csql SQL="SELECT VERSION()"     # run one statement; without SQL it opens the shell
```

Reproduce by running the example, and use `make csql` to look at the data. If `CUBRID_HOST`, `CUBRID_PORT` or `CUBRID_DATABASE` is set, make sure that it names this server.

- If a command fails, for example because port 33000 is taken, stop and report it. Do not test another server instead.
- Start both runs from the same data: use tables of your own, and recreate them in between. Check first which tables your run drops or rewrites, because the database may already hold the person's tables.
- Show the person you work with the command, the CUBRID version and both results, and suggest that they run it themselves.
- While the server is running, also try the cases next to your change: NULL, empty and Korean values, the smallest and largest values, and a second run on the same connection. For a problem outside your task, follow "Report problems you find along the way" below.
- If Docker is not available, say that this was not run. Offline tests do not replace it.
- Changes to documentation only do not need it.
- When both runs are done, `make docker-down` stops CUBRID and keeps the data. If CUBRID was already running before you started, leave it running. Do not delete the Docker volumes unless the person asks: the data may be theirs.

## Report problems you find along the way

When you find a problem outside your current task, do not fix it in the same pull request, and do not leave it only in the chat. Reproduce it on a real CUBRID, then file an issue in the repository whose code or documentation must change.

1. **Ask once, before the first issue.** Ask the person you work with whether you may file the problems you find in this task as issues from their account. A yes covers the whole task. If they already asked you to file issues, do not ask again.
2. **Reproduce it on a real server.** Use the commands in "Try it on a real CUBRID", and run the reproduction twice, each time from fresh tables of your own.
3. **Search for duplicates.** Look at open and closed issues and pull requests, including merged ones. If it is already open, show the person that link instead. If a fixed problem is back, file a new issue that links the old one.
4. **File it and show the link.** Give a minimal reproduction, the expected and actual results, and the CUBRID, Node.js and package versions you used. Say that an AI agent found it and that it was reproduced on a real server.

Show a draft instead of filing when the person has not said yes, when you could not run CUBRID, or when the two runs differ. Mark what you did not run as "not verified". If nobody can answer, put the draft in your final report.

- Worth an issue: a bug, documentation that does not match the real behavior, or something that works differently on a supported CUBRID version. Style preferences, guesses and general refactoring ideas are not.
- When the cause is in CUBRID itself or in another project outside cubrid-lab, show the person a draft instead of filing it. Those projects have their own process.
- File at most three issues per task, the ones that affect users most. List the others in your final report.
- Never put a vulnerability in a public issue, including a server crash or a way around a safety check; follow [the organization security policy](https://github.com/cubrid-lab/.github/blob/main/SECURITY.md).
- Leave out passwords, connection details, and private code or data.

## Verify before you claim

"Reproduced", "fixed" and "works" need output from a real CUBRID in the current task. Reading the code or passing offline tests is not enough for a claim about database behavior.

### Check an issue

Someone other than the finder should do this: another person, or an agent in a new session.

1. **Use only what the issue says.** Run its reproduction on fresh tables. If you need a step that is not written there, note it.
2. **Find where it goes wrong.** Read the SQL that the example sends. If it does not match what the example teaches, the cause is the example. If it does, run it with cubrid-client alone and with `make csql`. If those results are right, look at how the example or a library handles them. First check that the example and `make csql` use the same server and database: `make csql` ignores settings such as `CUBRID_HOST`.
3. **Check what is expected.** Compare with this repository's documentation and with a supported CUBRID version. A documented limit is not a bug.
4. **Give one result:** reproduced, not reproduced, or not enough information, with the evidence below. Comment on the issue only if the person agreed. For an existing `good first issue`, give the result to the person instead.

A maintainer decides what happens next. Do not close, relabel or prioritize the issue because of your result.

### Check a fix

- Show that the new test fails without the fix and passes with it. Run both.
- Write the value, commit, and read it back on a new connection.
- Cause the error once, then show that the same connection still works after a rollback.
- Run the cases next to the change again, not only the one from the issue.

### Evidence

Give the commit, the exact commands, the output of `SELECT VERSION()`, the package versions, and the output of both runs. Copy the output as it is. You may cut it with `...`, and you must remove passwords and private data. For anything that you did not run, write "not verified" and why.

### A separate server for checking

Use this for a clean database, so that the person's database is not touched. Never open existing data with another CUBRID version.

Choose a random number for this check and write it instead of `NNNN` in every command below, so that two checks at the same time never share a server. Docker Compose rejects the name if you leave `NNNN` in it. If port 33114 is taken, use another free port everywhere.

Then check that the name is free. Both commands must print nothing; otherwise choose another number.

```bash
docker ps -aq --filter label=com.docker.compose.project=cubrid-cookbook-typescript-verify-NNNN
docker volume ls -q --filter label=com.docker.compose.project=cubrid-cookbook-typescript-verify-NNNN
```

Start it, and repeat the settings on every command. `CUBRID_VERSION=11.4` is written out because a value left in the shell could start another version, and this cookbook runs its examples only on CUBRID 11.4.

```bash
make try COMPOSE_PROJECT_NAME=cubrid-cookbook-typescript-verify-NNNN CUBRID_TEST_PORT=33114 CUBRID_VERSION=11.4
make csql COMPOSE_PROJECT_NAME=cubrid-cookbook-typescript-verify-NNNN CUBRID_TEST_PORT=33114 CUBRID_VERSION=11.4 SQL="SELECT VERSION()"
```

For scripts and tests, set the whole connection, because a value left in the shell can point to another server: `CUBRID_HOST=127.0.0.1 CUBRID_PORT=33114 CUBRID_DATABASE=testdb CUBRID_USER=dba CUBRID_PASSWORD=`.

When all checks are done, remove the server that you started, and only that one. This deletes its data:

```bash
docker compose -p cubrid-cookbook-typescript-verify-NNNN down -v
```

## Rules

- Run against a disposable CUBRID 11.4 database only. The checks create, insert into and drop tables. Use the `dba` account with an empty password only for a local disposable container.
- Run `npm run verify` in both `Asia/Seoul` and `America/New_York`. The order API needs `timezone: "utc"` on the pool. The checks compare DATETIME wall clocks and NUMERIC keys above 2^53 exactly; do not loosen them to pass.
- A change to a recipe, a package baseline or a verified support claim updates the README, `docs/order-api.md`, `tests/expectations.mts` and the expected output in `tests/smoke.mts` in the same pull request, as applicable.
- Do not add frameworks, applications, workflows, test gates or agent infrastructure, and do not change publication permissions, unless an issue asks for it.
- Follow the CUBRID Lab [PR review standard](https://github.com/cubrid-lab/.github/blob/main/docs/PR_REVIEW_STANDARD.md): check automated review results (CodeRabbit, Greptile and, where enabled, CodeQL) and reply to every review comment, including late ones, before merging; library code, public API, CI/publish workflow (including the release gate) and release-note changes also need an independent (agent or human) review; the author does not approve their own pull request. AI and bot findings stay advisory, but each one still gets a reply.
- Work from an issue, open one pull request that references it, and record the commands, time zones, package sources and workflow runs you used. A maintainer reviews and merges.
- The driver and adapter release workflows pin `release-consumer.yml` to a Cookbook commit SHA. Say in the pull request whether the change requires them to repin.

## Issue difficulty (separate from size)

Alongside any existing priority and size review, maintainers and authorized
triagers apply **one difficulty label only when the evidence supports it**:

- `difficulty: beginner`: basic repository skills and clear, bounded checks.
- `difficulty: intermediate`: project-specific implementation or focused
  integration and failure-case validation.
- `difficulty: advanced`: specialist protocol, concurrency, data integrity,
  security, compatibility or architecture knowledge and correctness risk.

Consult the affected current default-branch source, issue evidence, acceptance
criteria, dependencies and overlapping PRs; do not infer difficulty from size,
priority, the title or keywords. If evidence is insufficient, leave difficulty
unset and record why. Re-fetch the saved labels and verify the difficulty or
the recorded reason it remains unset; where an intake label is used, remove it only after
overall triage is complete. Do not change unrelated labels, priority, size,
ownership or triage status solely to classify difficulty.

Autonomous agents must never relabel existing newcomer-reserved issues; only
human maintainers may classify them without changing the reservation. Difficulty
does not authorize implementation, workflow execution, merging or release.
See the [shared difficulty rubric](https://github.com/cubrid-lab/.github/blob/main/docs/ISSUE_DIFFICULTY.md)
for examples. Existing repository-specific review and validation rules remain
unchanged.

## Human-led and bounded autonomous contributions

Human-only and human-directed AI-assisted contributions are equally welcome under the existing unclaimed-work path; no agent tool or tool-specific reviewer is required.

`good first issue` and any newcomer-reserved task are exclusively for human-led contributors, including people who direct AI assistance. Autonomous agents (external or maintainer-operated) must never claim, comment on, edit, assign, relabel, close, implement, submit PRs for, or otherwise take over or bypass existing newcomer-reserved issues. There are no exceptions, even with specific maintainer authorization. Human maintainers manage any newcomer issue lifecycle; agents may discover and report new opportunities without taking ownership or touching existing newcomer-reserved issues.

External or maintainer-operated autonomous agents may participate only on explicitly authorized, narrowly scoped, non-reserved local issues with an accountable human operator and a verified GitHub assignee. Check ownership and overlapping PRs, record acceptance criteria, affected files, non-goals and stop conditions before work, and stop when scope, permission, safety or evidence is uncertain. This is not authorization for other work, workflow privileges, merge or release. Report material agent involvement, actual checks and results, omitted checks, residual risks and the extent of human verification truthfully. No evaluation score or author/self-review replaces applicable CI, independent review or required human approval; a separate agent review may satisfy an existing independent-review requirement only where local policy permits, never a required human approval.

Preserve the copy-and-run recipe scope, documented setup/versions and real CUBRID recipe evidence; no unverified support claims. Existing local engineering, testing, security, review and release requirements remain unchanged. Record and review actual evidence from a bounded pilot before expanding autonomous participation.
