# Contributing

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

This repository holds runnable TypeScript recipes for CUBRID and checks that the exact published or candidate `cubrid-client` and `drizzle-cubrid` packages work for an external consumer. Driver and adapter behavior, their API reference and their compatibility contracts belong to [cubrid-client](https://github.com/cubrid-lab/cubrid-client) and [drizzle-cubrid](https://github.com/cubrid-lab/drizzle-cubrid). Report a driver or adapter defect there; report a recipe or consumer-check problem here. The [roadmap](ROADMAP.md) describes the scope.

## Workflow

1. Open or pick an issue that states the problem and acceptance criteria.
2. Make the change on a branch and open one pull request that references the issue.
3. In the pull request, record what you ran: commands, time zones, package versions and their source (npm or a tarball), and workflow run links.
4. A maintainer reviews and merges. Release workflows in the driver and adapter call this repository at a pinned commit, so a merged change to the release gate reaches them only after they are repinned (see [below](#reusable-release-gate)).

A change to a recipe, a package baseline or a verified support claim updates the matching documentation and expected output in the same pull request: the README, the [adaptation guide](docs/order-api.md), [expectations](tests/expectations.mts) and the assertions in [`tests/smoke.mts`](tests/smoke.mts). Versions and status live in [`package.json`](package.json), [`package-lock.json`](package-lock.json), [`tests/expectations.mts`](tests/expectations.mts) and the [workflows](.github/workflows); update those files rather than copying versions into new places.

This repository also follows the CUBRID Lab [PR review standard](https://github.com/cubrid-lab/.github/blob/main/docs/PR_REVIEW_STANDARD.md): check automated review results and reply to every review comment before merging, get an independent review for library code, public API, CI/publish workflows and release notes, and never approve your own PR. Where another rule in this guide asks for less, the standard applies.

## Run CUBRID locally

You need Docker with Compose v2 and `make`.

```bash
make try                             # start CUBRID, wait for it and run a first query
make csql                            # open CUBRID's SQL shell; ;exit leaves it
make csql SQL="SELECT VERSION()"     # run one statement
make docker-down                     # stop it and keep the data
```

If port 33000 is taken, add `CUBRID_TEST_PORT=33522`, or any free port, to each command.
Tests and examples that connect to this server need the same port in their own setting.
The database is `testdb`, the user is `dba` and the password is empty.

## Run the checks

You need Node.js 22 or later, npm and Docker. Start a disposable CUBRID 11.4 database as in the [first-connection example](examples/first-connection/README.md), then:

```sh
npm ci
npm run build
node scripts/wait.mjs
TZ=Asia/Seoul npm run verify
TZ=America/New_York npm run verify
```

The first start of the container initializes the database and can outlast `scripts/wait.mjs`; run it again while `docker logs cookbook-db` shows `Initializing database`.

`npm run verify` builds the recipes, runs the first-connection example, checks the CommonJS consumer and calls the HTTP API against the database. Use a dedicated database with no existing cookbook tables for first-run migration checks. The smoke test can also run again against its own seeded database. The example migration folder contains only valid migrations. The test creates the failing migration in a temporary directory.

TypeScript checks recipe code in strict Node16 module-resolution mode. ESM and CommonJS resolve from the installed packages without path aliases. The compiler skips checking third-party declaration internals because Drizzle ORM ships declarations for optional database drivers.

## Published-package checks

Pushes and pull requests run the published adapter 0.4.0 at the minimum driver/ORM peers (1.4.0 / 0.44.1) and the pinned current versions (1.7.2 / 0.45.4). Each combination runs on a real CUBRID 11.4 broker in Asia/Seoul and America/New_York. The workflow verifies npm registry signatures, and provenance attestations where published, then records each installed version, registry URL and integrity in the run summary.

[Expectations](tests/expectations.mts) are recorded for each published version, and each package is judged only on the fixes it owns. The current pair must compile the CommonJS consumer under TypeScript Node16 resolution, read the valid 02:30 wall clock on April 2, 2024 in New York as 02:30, and load a distinct label for each of two NUMERIC batch IDs above the safe integer boundary. Driver 1.4.0 predates the first two fixes, so the minimum combination still expects TS1471 and a 03:30 reading in New York, while the adapter must still load distinct NUMERIC labels. Both module formats also read the same broker fixture. A different failure, an unexpected fix or a version without a recorded expectation fails the run.

A newly published version is verified only after a pull request records its expectation, updates the pins and passes these checks. Until then, the versions above are the verified published combination.

## Test release candidates locally

For local candidate validation, build each upstream package with `npm ci && npm run build && npm pack` in its own checkout. From this cookbook, install both archives together and require the fixes:

```sh
npm ci
npm install --no-save --package-lock=false /absolute/path/cubrid-client-VERSION.tgz /absolute/path/drizzle-cubrid-VERSION.tgz
TZ=Asia/Seoul COOKBOOK_PROFILE=candidate npm run verify
TZ=America/New_York COOKBOOK_PROFILE=candidate npm run verify
```

A candidate passing here is not a verified published release. Run `npm ci` afterwards to return to the pinned packages.

## Consumer workflows

The manual **CUBRID consumer** workflow accepts two full reviewed upstream commit SHAs and builds their npm tarballs. It runs the same quickstart and order suite three ways: both candidates together, the driver candidate with published Drizzle, and the adapter candidate with published driver peers. Each run covers minimum and current ORM versions in both time zones. The paired run requires typed CommonJS, correct local DATETIME and exact NUMERIC relationships.

### Reusable release gate

The [reusable release gate](.github/workflows/release-consumer.yml) takes the npm tarball from the calling release run and verifies its SHA-512 before installing it. The installed package must carry that same integrity, and its version may be newer than any published release. It verifies every fix owned by the package being released, whatever version it declares. The companion is the published package above: drizzle-cubrid 0.4.0 for a driver release, and for an adapter release cubrid-client 1.7.2 (current) or, on the minimum leg, the `cubrid-client` floor that the candidate tarball declares in `peerDependencies` (one interval, `>=X.Y.Z`, `>=X.Y.Z <V` or `^X.Y.Z`; 1.4.0 for drizzle-cubrid 0.4.x). Any other range, such as one with `||` or a prerelease bound (`<2.0.0-0`), or a floor without a recorded expectation, fails the run. Each companion is held to its recorded expectations, so the two libraries can still publish independently. Update the companion pins and expectations together after new versions ship, then advance both release workflows to the reviewed Cookbook commit.

The driver and adapter release workflows call this gate at a full Cookbook commit SHA. A change that affects what the gate installs or checks (the workflow, `package.json`, the lockfile, `scripts/`, `tests/` or the recipes) takes effect for them only after they move to the merged commit. A documentation-only change does not need a new pin.

## Database safety

The recipes and tests create tables, insert rows and drop a table. Point `CUBRID_*` at a disposable database only. The README and examples publish the broker port to `127.0.0.1` and use the `dba` account with an empty password; use those settings only for that disposable container.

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
