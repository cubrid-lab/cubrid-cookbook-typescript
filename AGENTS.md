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
- If Docker is not available, say that this was not run. Offline tests do not replace it.
- Changes to documentation only do not need it.
- When both runs are done, `make docker-down` stops CUBRID and keeps the data. If CUBRID was already running before you started, leave it running. Do not delete the Docker volumes unless the person asks: the data may be theirs.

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
