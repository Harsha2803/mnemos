# TRACKER — single source of truth for "what next"

> **If you are an agent picking up this project: read this file first, in full, before
> reading anything else or writing any code.** It states what is built, the constraints
> you must not violate, and the exact next task. When you finish work, update this file
> **and [`docs/ADAPTATION.md`](docs/ADAPTATION.md)** *in the same commit* — a stale
> tracker is worse than none.

**Last updated:** 2026-10-22 — **the UI revamp is complete** (owner-authorized, not a
milestone): Mnemos has its own identity in place of the stock AI-chat look, in seven
PRs (#36 to #42), each with before/after screenshots from `docs/screens/` (dated note
below, §3). Not yet on the live demo: deploying needs the owner's yes (VM cost).
**Phase:** `C3` done (unchanged). UI revamp: done, awaiting the owner's review of
`docs/screens/` and a redeploy. Deployment: live, still serving the pre-revamp build.
**Next task:** §5 — the owner reviews the screenshots and, if happy, redeploys; then the
deployment follow-ups. `B4`, `C1`, `C2` stay deliberately deferred.
**Branch right now:** `main`. PRs #28 to #42 are merged (#42 is the revamp's last slice).

> ### 2026-12-26 — developing on Windows without Docker (maintenance, not a milestone)
>
> The owner moved development to a Windows 11 laptop (8 GB RAM, no Docker, no WSL) with
> Python 3.12.10 and Node 22.24.0. Three things did not survive the move and are fixed on
> branch `chore/gitattributes-lf`; no product code, retrieval path or compile path changed,
> so the README benchmark stands.
> 1. **Line endings.** `core.autocrlf=true` checked `globals.css` out with CRLF, and
>    `theme.test.tsx` matches it against patterns containing a literal `\n`, so one of the
>    162 frontend tests failed. `.gitattributes` (`* text=auto eol=lf`) now fixes the
>    checkout on every platform. Frontend: **162 passed**.
> 2. **The Makefile.** It addressed the venv as `.venv/bin` and created it with `python3`.
>    On Windows it is `.venv/Scripts`, created with `py -3.12`, and `cmd.exe` will not run a
>    relative `../.venv/...` path, so the venv is addressed absolutely there (`BIN`,
>    `SUBBIN`, `SYSPY`). `make lint`, `make types` and `make test-fast` were run on Windows
>    with GNU Make 4.2.1; the POSIX branch is the old paths unchanged but **was not re-run on
>    Linux in this session** — CI will be the first to exercise it. `help`, `wait` and `clean`
>    still need a POSIX shell.
> 3. **The symlink-escape test.** Windows refuses `symlink_to` without Developer Mode
>    (WinError 1314), so `test_fetch_refuses_a_symlink_that_resolves_outside_the_root`
>    failed building its fixture. It now skips with that reason when the host cannot create
>    a symlink; on Linux and in CI it still runs.
>
> Without Docker, `make test-fast` gives **339 passed, 3 skipped, 138 errors** — every error
> is a testcontainers fixture failing to reach a Docker daemon (§4 item 8 already records
> that `test-fast` is not hermetic). `ruff` and `mypy --strict` (228 files) are clean. Not
> verified on this machine: the full suite, `alembic check`, `next build`, the Compose stack
> and every Playwright suite.

> ### 2026-10-22 — UI revamp: a distinct identity (owner-authorized run, not a milestone)
>
> The owner's friends said the UI reads as a generic AI-generated app ("very
> Claude-Code-ish"). The owner asked for a revamp with more nuance in interaction states and
> a less common look, carried through in **one continuous run** (§0 rule 9 is lifted for this
> run only, as it was for the 2026-08-08 run; every other §0 and §7 rule applies). The earlier
> instruction to follow Apple's design resources was about consistency, not the look: tokens
> as the single source, the 8pt rhythm, the accessibility floors, the measured contrast
> table and the guard tests stay; palette, type, surfaces, component vocabulary and how
> each screen presents provenance change. Frontend only, unless a screen truly needs a
> field; the retrieval and compile paths are not touched, so the README benchmark stands.
> Slices, each its own branch and PR, merged before the next starts: 0 screenshot harness ·
> 1 foundations (ADR, tokens, fonts, two fixes) · 2 shell · 3 chat · 4 inspector ·
> 5 overview + consistency pass · 6 sign-in, shortcuts, state audit. Every PR attaches its
> before and after from `docs/screens/`. Deploying to the live demo is not part of the run.

> ### 2026-09-26 — backend dependencies pinned (deployment follow-up, not a milestone)
>
> CI broke once already on an upstream release with no change in the repo (SQLAlchemy 2.1's
> stubs under `mypy --strict`), because `pyproject.toml` only sets floors. Now
> `backend/requirements.lock` (56 packages, runtime) and `requirements-dev.lock` (76, with the
> `dev` extra) pin every package by version **and hash**, resolved by `uv pip compile
> --universal` for Python 3.12. The Dockerfile, CI's backend job and `make install` install
> from them with `--require-hashes`, then install `mnemos` itself with `--no-deps`. `make lock`
> keeps existing pins and resolves only what `pyproject.toml` changed; `make lock-upgrade`
> takes new releases on purpose. `backend/tests/test_lockfile.py` fails, naming the package,
> when a declared dependency is missing from a lock or a pin has no hash. The optional
> `neural` extra is not locked. Frontend dependencies were already pinned by
> `package-lock.json`.
>
> **Verified:** a fresh venv from `requirements-dev.lock` alone (`--require-hashes`, then
> `pip check`: no broken requirements); CI's exact `ruff check`, `ruff format --check` and
> `mypy --strict` scope (228 files) clean in it; `test_invariants.py` + `test_lockfile.py`
> green; `make lock` reproduces the committed files byte for byte; `docker compose build api`
> installs from the lock (fastapi 0.141.1, sqlalchemy 2.1.1, pydantic 2.13.5, boto3
> 1.43.103, the same versions CI resolved unpinned today). The full suite runs in CI.

> ### 2026-09-26 — MinIO replaced by RustFS (deployment follow-up, not a milestone)
>
> Docker Hub answers "access denied" for `minio/minio` and `minio/mc` and quay.io has no
> tags, so no fresh machine (CI's `compose` job included) could start the stack. The
> object store is now **RustFS `1.0.0`** (`rustfs/rustfs`, Apache-2.0, pinned): same S3
> API, same ports 9000/9001, credentials from `RUSTFS_ACCESS_KEY`/`RUSTFS_SECRET_KEY`, a
> fresh `rustfsdata` volume, logs to stdout. Considered and not chosen: SeaweedFS 4.47
> (mature, but a 532 MB image with its own master/volume/filer model) and Versity Gateway
> (small, but a younger project for this use). `rustfs-init` creates both buckets with
> the curl already inside the RustFS image (`--aws-sigv4`), HEAD before PUT, so no second
> image is pulled. Credentials are read from the environment, so the production override
> now changes only `environment`; `.env.prod`'s `MINIO_ROOT_*` became
> `OBJECT_STORE_ACCESS_KEY`/`OBJECT_STORE_SECRET_KEY`. No application code changed
> (comments only); the `minio` connector kind stays, since it names any S3-compatible
> source. `deploy/gcp/migrate-minio-objects.sh` copies an old MinIO volume's objects
> into RustFS once; `docs/Deploy.md` has the three-step VM move.
>
> **Verified, not assumed** (laptop, 2026-09-26):
> - Against a bare `rustfs/rustfs:1.0.0` with boto3 and the adapter's exact client config:
>   `head_bucket`; `put_object`/`get_object` byte-exact with content type kept; a
>   paginated `list_objects_v2` returned all 1,105 keys; `NoSuchKey` on a missing and a
>   deleted key; 404 on a missing bucket. Signed-curl bucket create works, and a wrong
>   secret is refused.
> - `docker compose up -d --build` on this branch: `rustfs` healthy, `rustfs-init`
>   "buckets ready" (and again on a re-run), `/readyz`
>   `{"postgres":"ok","redis":"ok","ollama":"ok","objectstore":"ok"}`, web 200.
> - **Playwright 16/16** (`cd frontend && npx playwright test`, 3.6 min). While
>   `knowledge.spec.ts` ran, a 235-byte object appeared under the org's prefix in
>   `mnemos-documents`, so uploads really land in RustFS.
> - `COMPOSE="docker compose" deploy/gcp/migrate-minio-objects.sh` against the laptop's
>   old `mnemos_miniodata`: "mnemos-documents: 8 objects copied and checked" (key and
>   size), temporary container removed; a second run gave the same result.
> - `docker compose config` for the base file and for base + production override (dummy
>   `.env.prod`): valid, the override publishes no RustFS port, nothing named `minio`
>   is left.
> - **CI on PR #32: all three jobs green**, the `compose` job for the first time since the
>   images disappeared; its `/readyz` reported `"objectstore":"ok"`.
> - **Not done here:** the live VM still runs MinIO from its cached images. Moving it
>   needs `./up`, the `.env.prod` rename, `./redeploy main` and the copy script — VM
>   time the owner approves first.

> ### 2026-09-26 — the VM manages its own DNS (owner priority P1, not a milestone)
>
> Start in the Cloud console (phone included) now makes the demo live and Stop takes it
> down, with no laptop. `deploy/gcp/vm-startup-script.sh` upserts the four A records from
> the metadata server's external IP through the Cloud DNS REST API; the new
> `deploy/gcp/vm-shutdown-script.sh` deletes them on every stop (console, laptop `down`,
> 4-hour power-off). The VM's service account `mnemos-dns` has no project roles: a custom
> role with record-edit permissions only is bound on the `harsha2803-dev` zone, and the
> VM's access scope is Cloud DNS only. `deploy/gcp/setup-vm-dns.sh` creates all of it
> idempotently and installs both scripts as instance metadata. This reverses "no service
> account" in `docs/Deploy.md` deliberately; the trade-off is that a compromised VM can
> rewrite this one zone's records. Closes §6 item 6.
>
> **Verified so far:** both scripts pass `bash -n`; the jq that builds each Cloud DNS change
> was exercised against sample `rrsets` responses (no records → 4 additions; 2 stale →
> 2 deletions + 4 additions; already correct → no change; shutdown with none → no-op).
> **Verified live 2026-09-26** (PR #30, `3a95ad3`; the owner ran `setup-vm-dns.sh`, and the
> VM's metadata scripts are identical to `main`), with no laptop command in either step:
> - **Start** from the phone's Cloud console: the startup log says
>   `mnemos-dns: 4 A records -> 34.131.66.234`; `/readyz` ready; web 200;
>   `analyst@mnemos.local` signs in.
> - **Stop** from the phone: while `STOPPING` the 4 records were still present; once
>   `TERMINATED`, the Cloud DNS API listed 0 A records and the authoritative server
>   (`ns-cloud-c1.googledomains.com`) returned nothing for all 4 names, so the shutdown
>   script removed them. The laptop's read-only `status` agreed afterwards
>   (`TERMINATED`, "(no record)" ×4).

> ### 2026-09-26 — public demo deployed on GCP
>
> **What was built** (`deploy/gcp/`, `docs/Deploy.md`): a production compose override run
> only through `deploy/gcp/compose.sh` (`-p mnemos`, both files, `.env.prod`); `gen-env.sh`
> (random secrets, mode 600, refuses to overwrite); `render-realm.py`, which *derives* the
> production realm from `deploy/keycloak/mnemos-realm.json` so the pinned user ids (D1 bug 1)
> cannot drift; `demo-access.sql`; a systemd unit (enabled); the nginx site/snippet and the
> VM startup script, copied from the VM. `.env.prod` and the rendered realm are gitignored.
>
> **Verified, not assumed:**
> - `deploy/gcp/compose.sh config` resolves; only `127.0.0.1:{3000,8000,8001,8080}` are
>   published. `ss -tlnp` on the VM: only nginx (80/443) and sshd (IAP-only by firewall)
>   listen on a non-loopback address.
> - `db-prod-init` rotated `mnemos_ro` off its public password and created Keycloak's
>   database; `minio-init` created both buckets with the new root credentials;
>   `mnemosctl datasource introspect` then connected as `mnemos_ro` (23 schema objects).
> - Keycloak 26.0.8 in production mode (`start`), state in Postgres; the public discovery
>   document reports `https://mnemos-auth.harsha2803.dev/realms/mnemos`; `/admin/` → 403 via
>   nginx; master `admin`/`admin` → 401; the realm's password grant is off.
> - `/readyz` over public HTTPS: `{"status":"ready", postgres/redis/ollama/objectstore ok}`.
> - **Playwright, 16/16, against the public URLs** from a container on the compose network:
>   Keycloak sign-in round trip, SSE streaming chat, upload + citation click, NL2SQL (rows,
>   narration, write refused), memory/bundle inspector, organize, live connector ingestion
>   over the WebSocket, and MCP register → grant → approve → run.
> - `mnemos.service` enabled; a full `systemctl stop`/`start` brought every service back to
>   `/readyz` ready and the web to 200 with no manual step, and Keycloak logged
>   `Realm 'mnemos' already exists. Import skipped` (the rendered realm applies once).
> - Backend: `pytest` 501 passed / 0 skipped (live Keycloak up), `ruff`, `ruff format`,
>   `mypy --strict` clean after the one-line fix.
>
> **Real issues found and fixed on the way:**
> 1. **Backend CI was red on every PR** (seen on PR #28): SQLAlchemy 2.1's stubs made
>    `mnemosctl db doctor`'s `scalar_one()` untyped under `mypy --strict`. Fixed by
>    annotating the local. The dependencies are floor-pinned only, so this class of drift
>    will recur — §6.
> 2. **The handoff's Keycloak plan would have broken login.** `KC_HOSTNAME=https://…` plus
>    backchannel-dynamic puts a public `authorization_endpoint` into the discovery document
>    the API fetches over `http://keycloak:8080`, and `providers/oidc.py` rejects any
>    discovered endpoint outside that issuer. Production mode therefore keeps
>    `hostname-strict=false` (as dev does) behind nginx's forwarded headers. Documented in
>    the override and in `docs/Deploy.md`; no application change.
> 3. **nginx appended to a client-supplied `X-Forwarded-For`** while uvicorn trusts forwarded
>    headers from any peer, so a visitor could spoof the IP the audit log records. nginx now
>    overwrites it with `$remote_addr` (committed and applied live).
> 4. **A fresh org's analyst cannot use tools at all.** JIT provisioning grants no role (by
>    design) and nothing maps realm roles or binds one; dev only worked because the analyst
>    had once been hand-bound to an undocumented `b3-demo` role. `demo-access.sql` now binds
>    `analyst` + a `demo` role (analyst + `tool:manage`), idempotently. The product gap
>    itself is in §6.
> 5. `tools.spec.ts` hardcoded `localhost:8100` for its demo-mcp preflight and silently
>    skipped when it was not published; now `MNEMOS_E2E_DEMO_MCP_URL`, default unchanged.

> ### 2026-08-22 — `D1` deliverable 1 done: a genuinely clean clone comes up ready
>
> **Proved, not just documented:** `git clone` from `github.com/Harsha2803/mnemos` into a
> scratch directory, `docker compose up -d --build` under an **isolated project name**
> (`mnemos-cleanclone`) so it gets its own fresh named volumes rather than silently
> reattaching to this machine's existing `mnemos_*` dev volumes — the first attempt did
> exactly that by accident (same `name: mnemos` in the compose file regardless of
> directory) and would have proven nothing about a first run. Fresh Postgres ran its
> `docker-entrypoint-initdb.d` init scripts for the first time, `alembic upgrade head`
> applied all revisions, and `ollama-init` pulled `qwen2.5:3b-instruct` (~1.9 GB) into an
> empty volume — end to end, container creation to `/readyz` fully green, in a little over
> two minutes. `mnemosctl bootstrap` created the org/admin/roles/providers and was then
> confirmed idempotent on a second run (`already present` on every row). `mnemosctl db
> doctor` reported **42 tables, 41 with `FORCE` row-level security** — the current true
> count, which is one table more than the README's stale "41 tables, 40 with RLS" line;
> deliverable 4 fixes that. The isolated project and its volumes were torn down
> (`down -v`) afterward, and the real dev-stack volumes were confirmed untouched throughout.
>
> **A real gap found and fixed, not just verified:** `/readyz`'s ollama check
> (`OllamaChatModel.health`, `backend/src/mnemos/features/llm/adapters/ollama.py`)
> correctly reports not-ready while the model is mid-pull, but nothing in the compose file
> or the docs gave a first-time user a way to wait for it short of hand-polling `curl` —
> `ollama-init` is a fire-and-forget one-shot nothing else `depends_on`. Added `make wait`
> (Makefile): polls `/readyz` every 3s up to 5 minutes, then fails with a pointer to
> `docker compose logs ollama-init api` rather than hanging silently forever. The README
> Quickstart now runs it between `docker compose up -d` and `bootstrap`. Verified both
> paths live: an already-ready stack returns `ready.` in under 50ms, and the in-progress
> pull correctly reports `not_ready`/`ollama: error` until the model lands, exactly as
> designed — this is documented behavior now, not a mystery.
>
> The original 10-service dev stack (real `mnemos_*` volumes, all accumulated dev/test
> state) was stopped before this test and restarted after; `make wait` on it returned
> `ready.` immediately and `docker compose ps` showed all ten containers healthy/running,
> confirming the stop/restart round trip lost nothing.
>
> **Not done yet, by design — deliverables 2-5.** No Playwright changes, no demo script, no
> README rewrite beyond the two Quickstart lines above, no benchmark re-run (the
> retrieval/compile path did not move). Continuing in the same session per the project
> owner's explicit choice to checkpoint through all of `D1` rather than stop per
> deliverable.

> ### 2026-08-22 — a real bug found running deliverable 2: Keycloak's dev storage has no
> volume, so any container recreation silently locks out every seeded user
>
> Running the full Playwright suite for the first time in one sitting (deliverable 2)
> failed all 11 auth-dependent specs at the identical point — `signIn()`'s
> `page.waitForURL(WEB/)` timing out on `/signin?error=auth_failed` — which looked like
> flakiness but was not. `docker compose logs api` named the real cause precisely:
> `auth.signin_failed reason="email 'analyst@mnemos.local' already belongs to a different
> subject in this org"` — M3.4's JIT-provisioning collision guard, correctly refusing to
> re-link an email to a new IdP subject.
>
> **Root cause, traced to a real subject, not the stack in general:** every other stateful
> service (postgres, redis, minio, ollama) has a named volume in `docker-compose.yml`;
> **Keycloak does not.** Its dev-mode embedded H2 database lives only in the container's
> writable layer, so recreating the container — not merely restarting it — discards it and
> `--import-realm` mints a **fresh random UUID** for every seeded user on the next import.
> `app_user.external_subject`, JIT-provisioned into Postgres against the *old* UUID back on
> 2026-08-15, then permanently disagrees with Keycloak's new one, and every future login
> for that email is correctly refused forever — not a timing race, a durable lockout.
> Traced with the Keycloak admin API (`GET .../users?username=analyst@mnemos.local`)
> against a direct `psql` read of `app_user.external_subject`: Keycloak reported
> `c9d3481a-...`, Postgres still held `d25a281f-...` from creation. This session's own
> deliverable 1 work caused *this instance* of it — an early clean-clone attempt ran
> `docker compose down` against the shared `mnemos` project from the wrong directory before
> the isolation bug was caught and fixed — but the underlying fragility is real and
> pre-existing: **any** `docker compose down && up`, image update, or host reboot that
> recreates the Keycloak container reproduces this exact lockout for anyone, including a
> reviewer following the README, and there was no guidance anywhere for recovering from it.
>
> **Fixed at the source, not patched around:** `deploy/keycloak/mnemos-realm.json` now
> pins an explicit `id` for each of the three seeded users (a standard field in Keycloak's
> `UserRepresentation` import schema), so a fresh import is deterministic — the same
> subject UUID every time, matching what `docker-entrypoint-initdb.d` and the deterministic
> demo MCP fixture already do elsewhere in this stack. `analyst@mnemos.local`'s pinned id is
> the exact value already bound in Postgres (`d25a281f-9f3a-4744-b394-ce0c1d57c553`), so the
> fix required no Postgres write and lost no accumulated history; `admin@mnemos.local` and
> `user@mnemos.local` (never yet JIT-provisioned in this stack) got fresh pinned UUIDs for
> the same future-proofing. Verified by recreating only the Keycloak container
> (`docker compose up -d --force-recreate keycloak`) and confirming the admin API now
> reports the pinned id, matching Postgres exactly, with zero other services touched.
>
> **Why this belongs in `D1` rather than being filed as a known gap:** deliverable 1
> already claims a proof that clean-clone startup is reproducible; a stack whose identity
> layer silently and permanently breaks itself on the *second* normal `docker compose down
> && up` is not that claim, it just had not been exercised twice in one sitting before now.
> No design document mentioned it because no prior session's live verification happened to
> straddle a Keycloak container recreation after a JIT-provisioned login already existed in
> Postgres.
>
> **`D1` deliverable 2 done, once the fixture fix landed: all 7 critical journeys are
> reliable in Chromium, unmodified.** `npx playwright test` — **14/14 passed in 2.5
> minutes**, sequentially, against the real stack (Postgres, Redis, Ollama, MinIO, Keycloak,
> the demo MCP server): auth (7 cases: sign-in, no-credential-in-URL/storage, reload
> persistence, sign-out, unknown workspace, unauthenticated redirect, bare-token refusal),
> routed chat streaming/persistence, memory lifecycle + bundle inspection, document
> upload/RAG/citation click-through, NL2SQL happy-path and guarded-write-refusal, live
> connector ingestion over the authenticated WebSocket, and MCP register→discover→grant→
> approve→result. None of the seven spec files needed a code change — no hardcoded
> `waitForTimeout`, every wait already keyed to a real DOM/URL condition, every spec already
> self-skips with a named reason when a dependency is down. The only real defect was the
> Keycloak fixture bug above; once fixed, the existing suite needed no hardening at all.

> ### 2026-08-22 — `D1` deliverable 3 done: a scripted, verified demo walkthrough
>
> **`make demo-seed`** (new Makefile target, depends on `bootstrap`): idempotently
> registers/introspects the seeded `analytics.*` warehouse, seeds its business glossary, and
> registers `e2e-fixtures/sources/handbook.txt` as a `local_fs` connector (slug
> `demo-fixtures`) — the non-visual prerequisites a presenter should not do on camera.
> Verified idempotent by running it twice in a row against the live stack (`already present`
> on every row the second time).
>
> **A second real CLI bug, found building this and fixed in the same shape as the Keycloak
> one:** `mnemosctl connector register`'s own `--help` text promises "idempotent per slug",
> but the CLI dispatch in `main()` only caught `(MnemosError, ValueError)`; a duplicate slug
> fell through to the raw `asyncpg.IntegrityError` from `uq_content_source_org_id_slug` — a
> full stack trace on stderr, exit 1. `entrypoints/api/routers/connectors.py` already
> translates the identical constraint into a clean 409 for a browser caller, but nothing did
> the CLI's equivalent. Fixed in `_connector_register` by checking `get_by_slug` first,
> matching `mnemosctl bootstrap`'s own "already present" idiom, rather than relying on the
> constraint violation as control flow — a retry is the normal shape of a re-run seed
> script, not a conflict, and the two callers now correctly disagree on purpose. Regression
> test: `tests/test_cli_connector_register.py`, against real Postgres, registers the same
> slug twice and asserts both calls return `0`. Full connector-adjacent suite (29 tests
> across `test_connectors_service.py`, `test_connectors_router.py`,
> `test_worker_ingestion.py`, and the new file) passed; `ruff`/`ruff format`/`mypy --strict`
> clean on both changed files.
>
> **`docs/Demo.md`** — a presenter-facing script (not a test) covering, in order: sign-in;
> connect-and-ingest-live over the pre-registered connector then ask a Documents-routed
> question with citation click-through; an NL2SQL happy path (`what was total revenue by
> region`) and the guarded-write refusal/repair; the full MCP register→discover→grant→
> propose→approve→result flow; opening the Bundle inspector on a completed answer; and an
> optional memory supersession/retraction beat. A reset section uses only
> `docker compose down -v` + `make demo-seed` — never a hand-edited row, matching the
> deliverable's own constraint.
>
> **The one sequence that had not been exercised end to end before — verified live, not
> assumed:** every individual piece above already had Playwright coverage, but no existing
> spec asked a chat question about content ingested through the *connector* path (as opposed
> to a direct Knowledge upload). A throwaway Playwright script (not committed —
> `frontend/e2e/` gained no new file) drove exactly `docs/Demo.md` §2's sequence against the
> live stack: ingest `demo-fixtures`' `handbook.txt` via Sources, watch it reach `Succeeded`
> live, ask "According to the uploaded handbook, how many leave days carry over?", confirm
> the router labels it **Documents**, and confirm the citation inspector shows "five working
> days" — passed in 13.5 seconds. The demo script's claims are reproduced, not merely
> plausible.
>
> **Not done yet, by design — deliverables 4-5.** No README rewrite beyond deliverable 1's
> two Quickstart lines and the `docs/Demo.md` pointer added alongside them; no final release
> verification or PR lifecycle.

> ### 2026-08-22 — `D1` deliverable 4 done: the README is rewritten on measured numbers
>
> Every count was re-measured, not carried forward from C4's 2026-08-18 evidence: backend
> `pytest` — **464 passed** (463 + the new CLI regression test), Ruff/`ruff format`/
> `mypy --strict` clean across 216 source files, `alembic check` clean; frontend
> `npm run test` — **114 passed**; `mnemosctl db doctor` — **42 tables, 41 with `FORCE`
> row-level security**. The README's "41 tables, 40 with RLS" line (both occurrences) was
> already stale before this session — deliverable 1 found the count first; deliverable 4 is
> where it got fixed in the shipped document. The `Run the gates` section now also states
> the exact `npx playwright test` command and its current **14 passed**, which the README
> previously did not mention at all.
>
> **Added a `Known limitations` section** (README, between "Design decisions worth
> defending" and "Layout") — a compact, reviewer-facing distillation, not a duplicate of
> TRACKER §4's exhaustive dated list, covering: small local-model behaviour in NL2SQL
> (execution-time failures on semantically-wrong-but-syntactically-valid SQL, occasional
> narration echoes of a refused instruction after a successful repair — both real, both
> harmless, both worth seeing rather than hiding), Keycloak's dev-mode posture and why its
> seeded-user ids are now pinned, the HS256 single-trust-domain JWT decision and what
> reverses it, and a pointer to the deferred-scope ledger rather than repeating it.
>
> `docs/ADAPTATION.md` §7's `D1` row, its new dated `### D1` subsection in §8, and §10 all
> updated in the same commit — including a `TRACKER.md`-only-hazard: the compose file's
> hardcoded `name: mnemos` means an isolated Compose test **must** pass explicit `-p`, or it
> silently attaches to (and, on a bare `down`, can delete the containers of) this machine's
> real dev stack. Recorded as its own §10 bullet because it is exactly what happened once
> during deliverable 1, before the isolation bug was caught — see that dated note above.
>
> **Not done yet, by design — deliverable 5.** No final combined verification run (backend
> gates, frontend gates, rebuilt Compose, `/readyz`, the Playwright suite), no `make bench`
> re-run (not required — the retrieval/compile path did not move), and PR #25 is still
> draft.

> ### 2026-08-22 — a third real bug, found running the Playwright suite a second time in
> one session: `ORDER BY name` with no tiebreak on a column that is not unique
>
> Deliverable 5's final verification pass reran the full 14-test suite against a freshly
> rebuilt stack — the same suite that had just passed 14/14 minutes earlier. This time
> `tools.spec.ts` failed: `expect(status).toContainText("waiting below")` saw "Invocation
> denied" instead. `docker compose logs api` named it precisely:
> `tool.invocation_denied reason=grant_missing_or_expired`, ~130ms after the grant that
> should have covered it had already returned `200`.
>
> **Root cause:** `SqlToolRepository.list_tools` (and the post-`discover` tool list)
> ordered by `McpTool.name` alone. Every demo/registered server caches a tool literally
> named `echo`, and this session had, by this point, run `tools.spec.ts` — which registers
> a fresh uniquely-slugged server and its own `echo` tool every run — twice against the same
> live database. With more than one row tied on `name`, Postgres has no contractual
> obligation to return them in the same order across two executions of the identical query,
> and the frontend refetches the tools list after every mutation. `tools.spec.ts` reads
> `.last()` as "the tool I just discovered and granted" (its own comment says so, aware
> state accumulates across runs) — a read that is only valid if the order is actually
> stable. It reproduced only on the *second* full run in one session, not the first, because
> a small, freshly-populated table commonly (never by contract) returns tied rows in
> insertion order until something disturbs that — exactly the trap in relying on it.
>
> **Fixed** by adding `McpTool.id` (UUIDv7, time-ordered) as an explicit tiebreak after
> `name`, in both `list_tools` and the tool list `replace_discovered_tools` returns.
> Same latent shape found and fixed one more place while auditing nearby: `list_invocations`
> ordered by `created_at DESC` alone, and two invocations can tie on a timestamp; added
> `McpInvocation.id.desc()` as its tiebreak too, since `tools.spec.ts`'s final assertion
> reads `.first()` the same way. A repo-wide grep for other bare `order_by` calls found
> none of the remaining ones sort on a column that is not already unique in its scope,
> **except** `features/knowledge/adapters/repository.py`'s document list, which orders by
> `created_at DESC` alone — left unfixed for now: no test exercises positional order there
> (`knowledge.spec.ts` filters by filename, never position) and no failure has been
> observed, so fixing it now would be speculative rather than demonstrated. Flagged here so
> it is not rediscovered as a surprise if a future feature ever reads that list positionally.
>
> **The regression test does not trust incidental row order, and that distinction was
> proven, not assumed.** `test_list_tools_orders_same_named_tools_deterministically`
> (`test_tools_repository.py`) intercepts `AsyncSession.scalars` to inspect the *compiled
> SQL* `ORDER BY` clause directly — asserting `id` appears after `name` in the statement
> Postgres actually receives. Reverting the fix and keeping only a same-session behavioural
> assertion ("read three times, rows are identical each time") **still passed** on the
> unfixed code, on this small a table — the exact false-confidence trap that let the bug
> ship in the first place. Reverting the fix with the SQL-inspection assertion in place
> correctly failed. Both were verified live, not asserted.
>
> **Evidence:** `pytest` — 465 passed (was 464); `make lint`/`make types`/`make check`
> clean, 216 source files. Full Compose rebuild (`api`/`worker`/`realtime`), `/readyz`
> green, and the complete Playwright suite rerun a third time against the rebuilt stack —
> **14/14 passed in 1.3 minutes**, including `tools.spec.ts`. Three consecutive full runs
> in one session (14/14, then the one that caught this bug, then 14/14 again) is itself the
> evidence that the fix — not luck — closed it.

> ### 2026-08-22 — `D1` deliverable 5 done: reduced `D1` is complete
>
> Final combined verification, all against the rebuilt Compose stack: backend `pytest` —
> **465 passed**; `make lint` / `make types` (`mypy --strict`, 216 source files) / `make
> check` (`alembic check`) all clean. Frontend `npm run lint`, `npx tsc --noEmit`, `npm run
> test` (**114 passed**), and `npm run build` all clean. `docker compose up -d --build`
> rebuilt every service; `/readyz` returned all four dependencies `ok`; `docker compose ps`
> showed all ten containers healthy or running. `npx playwright test` — **14/14 passed**,
> the critical-path suite covering auth, routed chat, memory/bundle inspection,
> document upload/RAG/citations, NL2SQL happy-path and guarded-write-refusal, live
> connector ingestion, and MCP register→discover→grant→approve→result. `make bench` was
> **not** re-run: nothing in `D1` touched the retrieval, memory or compiler path, so the
> Postgres numbers already committed in `bench_results/hashing.json` and quoted in the
> README remain the accurate, reproducible measurement.
>
> **The finish line, stated plainly:** reduced `D1` — the one committed milestone remaining
> after the 2026-08-18 scope reset — is done. Every deliverable in TRACKER §5's original
> brief landed: a genuinely clean clone reaches `/readyz` green in about two minutes and
> `make wait` closes the one gap found in that proof; every critical-path Playwright journey
> is reliable, with three real, load-bearing bugs found and fixed along the way (Keycloak's
> ephemeral dev storage breaking JIT-provisioned logins on any container recreation,
> `mnemosctl connector register` not actually being idempotent despite claiming to be, and
> an `ORDER BY` with no tiebreak on a non-unique column causing an intermittent MCP
> authorization denial); `make demo-seed` + `docs/Demo.md` give a scripted, live-verified
> walkthrough of documents, database, one MCP call and the Bundle inspector; and the README
> is rewritten on exactly these measured numbers with an added, honest limitations section.
>
> **What is next, now that `D1` is done:** nothing is committed. `B4` (multi-step agent
> plans/loops/checkpoints/replay), `C1` (API keys, full RBAC matrix, tag-scoped ACL UI),
> `C2` (versioned prompts, cost dashboard) and `C3` (folders, bookmarks, feedback, history
> search) remain exactly as deliberately deferred as the 2026-08-18 scope reset left them.
> A future session should not resume any of them, add deployment breadth, or invent new
> scope without an explicit decision from the project owner — the resume-focused finish
> line this whole plan was built around has been reached.

> ### 2026-08-18 — `C4` done: context is governed, persisted, and inspectable
>
> **Every supported answer flow now compiles and persists the exact context artifact it
> used, attaches it through `chat_message.bundle_id`, and replays that stored artifact in
> the inspector.** The Bundle tab exposes exact spend against the hard budget, admitted and
> rejected candidates, explicit reasons, operators, trust, authorization, conflicts,
> memory lineage, provenance, digest, and the compiled prompt.
>
> Memory is immutable and bitemporal over the existing Postgres tables. Create,
> supersede, retract and two-clock as-of history are available through authenticated APIs
> and the Memory screen. Fact supersession closes belief time and adds a lineage edge in
> one transaction; the exclusion constraint, cycle trigger, forced RLS, explicit org
> predicates and scan-time tag ACL remain database-backed controls rather than UI claims.
>
> The unchanged 8-document / 56-chunk / 8-memory / 23-question benchmark now starts
> pgvector Postgres, applies the real migrations and uses the current retrieval, memory and
> compiler paths. At 800 tokens, the governed arm retained 95.7% of answers versus 91.3%
> for the fair scan-authorized control, with 0% ACL leaks, stale memory, obsolete documents
> and budget overruns, plus 100% provenance. `make bench` reproduces
> `bench_results/hashing.json`; the intentionally unfair no-ACL and post-filter arms remain
> labelled as such.
>
> Evidence: backend `pytest` 463 passed; Ruff format/lint and `mypy --strict` over 216
> source files passed; `alembic check` found no drift; frontend lint, typecheck and 114
> Vitest assertions passed; rebuilt Compose reported every `/readyz` dependency `ok`; and
> Chromium created, superseded and retracted memory, asked a routed question, reloaded the
> answer, and inspected its persisted bundle.

> ### 2026-08-18 — `B3` done: one MCP call is gated, durable, and inspectable
>
> **You can now register the included self-hosted MCP server, discover its cached `echo`
> tool, grant it to your live identity, propose one call, approve the persisted invocation,
> and inspect the result in the Tool console.** A4's router also recognizes explicit
> single-tool requests and shows the pending/result state in the existing transcript;
> approval, denial, and failure update the linked persisted assistant message, so a reload
> does not rewrite terminal history back to pending.
>
> The implementation reuses M2's five MCP tables. Frozen records and ports sit above an
> org-predicated repository running under forced RLS. Credentials are Fernet-encrypted under
> a dedicated production-required key, keyed by `(server, user)`, and read models expose only
> display-safe state. The streamable-HTTP client pins resolved destinations, refuses
> redirects, bounds time and bytes, validates discovery schemas and arguments, and talks to
> the deterministic `demo-mcp` Compose service without an account or API key.
>
> Every invocation rechecks the caller's current `tool:invoke` authority, active personal
> grant, and persisted motivating trust tier. Approval is a database transition, not an
> in-memory callback, and dispatch reads only the approving user's credential. A retrieved
> source cannot motivate a user-tier tool; the denial persists the bundle item and resolves
> its document title so the UI can say which source lacked authority. B4 planning, loops,
> checkpoints, and replay remain deliberately absent.
>
> **Evidence:** final `make test` passed 455 tests; the focused B3 suite passed 13 tests
> against real Postgres, the MCP wire, production-key validation, and fixture import.
> `make lint` and `make types` were clean across 204 typed source files. Frontend lint,
> typecheck, 114 Vitest tests, and the production Next build passed. The full Compose stack
> rebuilt; a Pydantic 2.13-only recursive-alias startup failure in the new fixture was found
> live, fixed, and regression-tested. `/readyz` returned Postgres, Redis, Ollama, and object
> storage `ok`, all ten long-running services were up, `alembic check` reported no drift,
> and `frontend/e2e/tools.spec.ts` passed the Chromium register → discover → grant → propose
> → approve → result journey in 2.8 seconds. The benchmark was not rerun because the
> retrieval/compiler path did not move; that measurement belongs to `C4`.

> ### 2026-08-18 — the portfolio finish is `B3` → `C4` → reduced `D1`
>
> The original roadmap optimized for enterprise-product breadth and still carried seven
> unbuilt milestones. That is no longer the committed plan. Mnemos exists to demonstrate the
> author's production experience during a job search, so the remaining work now optimizes
> for evidence a reviewer can run and discuss: safe single-call MCP tools (`B3`), the
> governed context compiler and bitemporal memory that form the project's deep claim (`C4`),
> and a reproducible, measured portfolio release (`D1`).
>
> `B4`'s multi-step agent runtime, `C1`'s API-key/full-RBAC product surface, `C2`'s prompt and
> cost dashboards, and `C3`'s conversation organization are deliberately deferred. Existing
> schema and architecture seams remain, but no agent should implement those milestones unless
> the owner explicitly reopens scope after `D1`. Scope was cut; rigor, security invariants,
> typed boundaries, end-to-end UI slices, and verification were not.

> ### 2026-08-17 — `A4` done: every question routes itself and explains the choice
>
> **You can now ask anything in the chat box without choosing a mode and see which flow
> answered and why.** `flows/router/` owns a deterministic, zero-cost classifier with three
> outcomes: explicit structured-data/metric questions select NL2SQL, explicit document or
> citation questions select RAG, and the conservative default is plain chat. The application
> seam deliberately keeps that local policy available as the fallback if an Ollama-backed
> classifier is ever added later.
>
> `POST /chat/sessions/{id}/messages` no longer accepts `use_documents` or
> `use_datasource`; unknown request fields are rejected instead of silently preserving a
> hidden override. The route selects the existing A1/A2/A3 generator unchanged, emits a
> leading `route` SSE frame, and persists both `chat_message.flow` and
> `chat_message.router_rationale`. Those columns already existed, so no migration was
> needed. The generated frontend schema was regenerated from FastAPI's OpenAPI document.
>
> The UI slice removes the three-way manual toggle group from the existing composer. Each
> assistant turn now carries one compact `Chat`, `Documents`, or `Data` annotation plus the
> classifier's reason; live streams receive it from the route frame and reloaded history
> receives the same value from the persisted message. No design token or new component was
> added.
>
> **Evidence:** focused classifier/chat/RAG/NL2SQL tests — 35 passed, including a
> write-like request that automatically selected NL2SQL and remained behind the existing
> AST guard; full backend `make test` — 441 passed; `make lint`, `make types`, and
> `make check` clean. Frontend `npm run test -- --run` — 112 passed; `npm run lint`,
> `npx tsc --noEmit`, and `npm run build` clean. `docker compose up -d --build` rebuilt the
> stack and `/readyz` returned postgres, redis, ollama, and objectstore all `ok`.
> `npx playwright test e2e/chat.spec.ts e2e/knowledge.spec.ts e2e/nl2sql.spec.ts` passed
> all four Chromium cases: plain chat, uploaded-document RAG with a clickable citation,
> normal NL2SQL with visible SQL/results, and the adversarial write-like request with the
> guard/repair outcome visible. The retrieval/compile path did not move, so the benchmark
> was not rerun.

> ### 2026-08-17 — final `B2`/UI review closed lease and hydration races
>
> **Correctness hardening:** an attempt is now counted exactly once, when a worker claims
> it; reaping an expired lease no longer consumes a second attempt. Progress, failure, and
> success writes require the job still to be `running` and owned by that worker, so an old
> process cannot overwrite a replacement worker after its lease is reclaimed. Claims clear
> stale error/progress fields, every raw job mutation advances `updated_at`, event-history
> reads explicitly include the org predicate and have deterministic ordering, and arbitrary
> internal exception text stays in structured logs while clients receive a safe error.
> The Sources feed rejects an older REST hydration snapshot without rejecting a newer live
> WebSocket transition. Shell preferences now finish hydration before persistence can write,
> the answer bubble is no longer a mouse-only click target, and the new controls retain the
> Design System's 44px hit target.
>
> **Verification:** the focused worker/router suite passed 17 tests, including a real
> Postgres regression proving an obsolete worker cannot record progress, failure, success,
> or history after ownership changes. Full backend `make test` passed 434 tests; `make lint`,
> `make types`, and `make check` were clean. Frontend lint and typecheck were clean,
> `npm run test -- --run` passed 114 tests, and `npm run build` succeeded. The compose stack
> was rebuilt; `/readyz` reported Postgres, Redis, Ollama, and object storage `ok`; and the
> Chromium Sources Playwright flow passed against that rebuilt stack. PR #19's backend,
> frontend, and Compose GitHub Actions checks also passed before the completed milestone
> was marked ready and merged to `main`. `A4` remains next.

> ### 2026-08-17 — UI enhancement handoff implemented and live-verified
>
> **What's built:** the overview is now an operational dashboard with live document,
> source, job, and conversation summaries plus quick actions. Knowledge has searchable,
> filterable document inventory and a per-file upload queue with validation, retry, and
> batch state. Sources has provider-aware registration, richer inventory and item browsing,
> and an expandable, filterable job timeline with progress and operational metadata. Chat
> now preserves manual scroll position, groups/searches conversations, exposes answer and
> citation selection, previews citations on hover/focus, and drives a multi-tab inspector
> for evidence, SQL, and bundle state. NL2SQL results expose authorization/denial,
> metadata, copy controls, and a persistent result header. Sidebar/inspector layout choices
> persist as explicitly non-sensitive local preferences.
>
> **Verification:** frontend `npm run lint`, `npm run typecheck`, `npm run test` (112
> passed), and `npm run build` passed. Backend `make lint`, `make types`, `make check`, and
> `make test` passed (433 tests). `docker compose up -d --build` rebuilt the application;
> api/web and all stateful dependencies reported healthy, and `/readyz` reported Postgres,
> Redis, Ollama, and object storage `ok`. The complete Playwright suite passed against that
> rebuilt stack: 12/12 browser tests, including authentication/storage safety, streaming
> chat, document upload/RAG/citation inspection, allowed and denied NL2SQL, and live source
> ingestion. This is product polish rather than a milestone boundary, so `A4` remains next.

> ### 2026-08-17 — `B2` done: ingestion jobs now heartbeat, retry, replay, and show progress
>
> **What's built, backend:** `IngestJobRepository` now exposes recent job snapshots with
> their `ingest_job_event` history, renews a running job's heartbeat/lease, records progress
> into the existing `done_units`/`total_units` columns, skips queued jobs whose retry delay
> has not elapsed, and records failed attempts as either `queued` (retry) or terminal
> `failed` once `max_attempts` is exhausted. `entrypoints/worker/main.py` starts a heartbeat
> task while a connector ingest runs, passes an optional progress callback into
> `KnowledgeService.ingest_connector_item`, publishes progress/attempt fields on both the
> live pub/sub channel and durable Redis Stream, and changes the reaper from an invisible
> `running -> queued` rewrite into explicit `running -> stuck -> queued/failed` event
> history. No migration was needed: `attempts`, `max_attempts`, heartbeat/lease fields,
> `ingest_job_event`, `done_units`, and `total_units` already existed from `M2`.
>
> **What's built, API/UI:** `GET /connectors/jobs` and `GET /connectors/jobs/{job_id}` return
> recent jobs, attempts, progress, error detail, lease timestamps, and status history for
> the caller's org only. The Sources page now hydrates its activity feed from that API before
> merging live WebSocket events, so a reload still shows recent job state instead of only
> events that arrive after the socket opens. `EventFeed` gained `stuck` as a labelled state,
> per-job progress bars, attempt counts, and error detail while keeping the B1 accessible
> icon+word status pattern. `frontend/src/lib/api/schema.ts` was regenerated from the edited
> app's OpenAPI document; it was not hand-edited.
>
> **Verification:** focused backend tests for the job repository/worker/router passed:
> `../.venv/bin/python -m pytest tests/test_worker_ingestion.py tests/test_connectors_router.py`
> — 16 passed. Full backend gates: `make test` — 433 passed; `make lint`, `make types`, and
> `make check` clean (`alembic check`: no new upgrade operations detected). Frontend:
> `npm run test` — 112 passed; `npm run lint`, `npx tsc --noEmit`, and `npm run build` clean.
> Live stack: `docker compose up -d --build` rebuilt api/worker/realtime/web; `curl
> localhost:8000/readyz` returned postgres, redis, ollama, and objectstore all `ok`; `npx
> playwright test e2e/sources.spec.ts` passed against the rebuilt stack. One E2E selector was
> tightened because B2's persisted recent-job feed means previous `handbook.txt` jobs can be
> visible alongside the newly queued one.

> ### 2026-08-17 — `B1` deliverable 5 done: the sources UI is live-verified
>
> This note began as a mid-deliverable handoff: the code was written and every non-stack
> check was green, but the running containers had not been rebuilt and nobody had opened
> `/sources` in a browser. That gap is now closed. The completed deliverable is the first
> product UI over `B1`'s connector, worker, Redis Streams and authenticated realtime pieces.
>
> **What's built, backend:** `entrypoints/api/routers/connectors.py` — `POST /connectors`
> (register), `GET /connectors` (list), `GET /connectors/{slug}/items` (browse),
> `POST /connectors/{slug}/ingest` (enqueue) — over the same `ConnectorService`/
> `IngestJobRepository` `mnemosctl connector register`/`list-items`/`ingest` already used,
> reachable from a browser instead of a terminal. Wired into `entrypoints/api/main.py`'s
> lifespan (`app.state.connector_service`, `app.state.ingest_jobs`, a dedicated
> `connector_http` client — deliberately not the redirect-following `app.state.http`, since
> `adapters/http.py`'s connector treats a redirect as a failure). A service-layer `ValueError`
> (a rejected config) becomes a 422 `ValidationError`; a duplicate slug's `IntegrityError`
> becomes a 409 `ConflictError`; an unregistered slug's `LookupError` becomes a 404
> `NotFoundError` — three translations the router owns because `ConnectorService` itself
> (deliverable 1, unmodified) raises the plain Python exceptions `mnemosctl` was always going
> to catch itself.
>
> **What's built, frontend:** `lib/connectors/api.ts` (generated-client typed calls),
> `lib/connectors/realtime.ts` (`useIngestionFeed` — connects to `/ws/ingestion` with
> `Sec-WebSocket-Protocol: ["bearer", token]`, exactly deliverable 3's contract, and reports
> each transition through an `onEvent` callback keyed by `job_id` rather than an ever-growing
> log, so a caller can fold `queued -> running -> succeeded`/`failed` into one row that
> updates in place), `components/connectors/{RegisterSourceForm,SourceList,ItemBrowser,
> EventFeed}.tsx`, `app/(app)/sources/page.tsx` (orchestrates: register, select a source,
> browse its items in a checkbox table, ingest the selection, watch the live feed — the
> `queued` row is the UI's own optimistic state from the `202` response, since the worker
> never publishes a `queued` transition, matching §5 deliverable 4's recap verbatim), and a
> `destinations.tsx` nav entry (`/sources`, `Plug` icon — the row TRACKER's own comment on
> that file had already anticipated: "the sidebar grows a row per milestone — sources at
> B1"). `EventFeed` pairs an icon with a plain-word label for every state, never colour
> alone (DesignSystem §3/§4, `SqlPanel.tsx`'s discipline). `frontend/src/lib/api/schema.ts`
> was regenerated against the rebuilt `api` container's live `/openapi.json` and committed
> as generated (never hand-edited, per DesignSystem §5).
>
> **What's built, fixtures and compose:** `e2e-fixtures/sources/handbook.txt` — a static
> fixture file, bind-mounted read-only into both `api` and `worker` at `/fixtures/sources`
> (`docker-compose.yml`), which is also the one path `MNEMOS_LOCAL_FS_ALLOWED_ROOTS` now
> opts in for the dev/CI stack. `frontend/e2e/sources.spec.ts` registers a `local_fs`
> connector against that fixture with a **per-run-unique slug** (`e2e-fixtures-<runId>`) —
> load-bearing, not decoration: `content_source` has a `(org_id, slug)` uniqueness
> constraint and this deliverable has no unregister/delete, so a fixed slug would 409 on the
> second run, and since `IngestJobRepository.enqueue`'s idempotency key is `f"{slug}:{uri}"`,
> the unique slug also keeps the ingest idempotency-key collision-free across runs without
> needing a fresh fixture file each time.
>
> **Automated evidence before live verification:** backend — `make
> test` 415 passed (410 prior + 5 new, `tests/test_connectors_router.py`: register/list/
> browse/ingest against a real Postgres end to end, a `local_fs` root outside
> `MNEMOS_LOCAL_FS_ALLOWED_ROOTS` refused as 422 not 500, a duplicate slug refused as 409
> not 500, an unlisted ingest `uri` refused as 404, and the same cross-org RLS isolation
> `test_knowledge_endpoints.py` proves for documents, proven here for `content_source`'s
> migration-`0007` policy); `make lint` / `make types` clean; `make check` (`alembic check`)
> clean — deliverable 5 adds no schema. Frontend — `npm run test` 99 passed (97 prior + 2
> new, `app/(app)/sources/page.test.tsx`: registering a source adds it to the list against a
> stubbed router, and — against a hand-rolled `FakeWebSocket` double plus `setAccessToken`
> — ingesting a selected item shows an optimistic "Queued" row and then a dispatched socket
> message updates that *same* row to "Succeeded" rather than appending a second one); `npm
> run lint` clean; `npx tsc --noEmit` clean; `npm run build` clean, `/sources` is a real
> compiled route.
>
> **Live verification, against the rebuilt compose stack:** `docker compose up -d --build`
> rebuilt the stack; `curl localhost:8000/readyz` returned
> `{"postgres":"ok","redis":"ok","ollama":"ok","objectstore":"ok"}`. The `api` container was
> confirmed to have `MNEMOS_LOCAL_FS_ALLOWED_ROOTS=["/fixtures/sources"]`, the mounted
> `handbook.txt` fixture, and the new connectors router. In Chromium, signed in as
> `analyst@mnemos.local` (org `mnemos`), opened Sources, registered a `local_fs` connector
> against `/fixtures/sources`, browsed to `handbook.txt`, selected it, ingested it, and saw
> the same feed row move through the live `Queued`/`Running`/`Succeeded` path with no page
> reload. The checked-in script then proved the same flow repeatably:
> `cd frontend && npx playwright test e2e/sources.spec.ts` — 1 passed. A separate headed
> Chromium run of the same spec also passed.
>
> **Final evidence after the live pass:** `make test` — 415 passed; `make lint` clean;
> `make types` clean (`mypy --strict`, 187 source files); `make check` clean (`alembic
> check`: no new upgrade operations detected). Frontend: `npm run lint` clean;
> `npx tsc --noEmit` clean; `npm run test` — 99 passed; `npm run build` clean with
> `/sources` in the route table. `B1` now satisfies C12/C14: a person can connect a source,
> browse it, ingest an item, and watch ingestion events arrive live.

> ### 2026-08-17 — PR cleanup: frontend polish merged before `B1`
>
> The project owner asked to clear pending PRs and start the next milestone from `main`.
> PR #18 (`feat/frontend-ui-fixes`) was inspected first because it was open, ready, cleanly
> mergeable, and CI-green. It contained out-of-band product polish: session auto-titling,
> conversation rename/delete, upload size limits and multi-file upload, chat layout
> padding, resizable sidebar/inspector panels, sidebar collapse, hover marquee titles,
> motion polish, and the transcript scrollbar. It was squash-merged to `main` as
> `9283f68` before resolving `B1`'s conflicts against that updated base. One local cleanup
> warning remains harmless: the local `feat/frontend-ui-fixes` branch could not be deleted
> because `.claude/worktrees/frontend-fixes` has it checked out; `.claude/` is local tooling
> state and is not part of the repo.
>
> **Conflict-resolution evidence on the combined branch:** `make test` — 429 passed;
> `make lint`, `make types` (`mypy --strict`, 188 source files), and `make check` clean.
> Frontend: `npm run lint`, `npx tsc --noEmit`, `npm run test` — 111 passed, and
> `npm run build` clean. Rebuilt the compose stack after combining #18's session-log mount
> with #16's `/fixtures/sources` mount; `/readyz` was fully green and
> `frontend/e2e/sources.spec.ts` passed. The only code adjustment needed by the merge was
> tightening that spec's form selectors after #18 added sidebar rename buttons whose
> accessible names also contain "Name".

> ### 2026-08-16 — `B1` deliverable 4 built: the worker claims and processes a real
> `ingest_job`
>
> Picked up right where deliverable 3 left off, on the same branch. **Note on how this
> session started:** the handoff prompt in `prompt.txt` was the deliverable-2 handoff
> (written before deliverable 3 existed), not a fresh one — deliverable 3 had been built and
> committed (`32aed9e`) in a session that skipped writing a new handoff. This file (TRACKER,
> read fresh from disk rather than trusted from the stale prompt) was internally consistent
> and already recorded deliverable 3 as done, so this session verified that against
> `git log`/`gh pr view 16`/the actual code before doing anything else, then continued from
> the true state — deliverable 4 — rather than either redoing deliverable 3 or blindly
> trusting either document. Recorded here so the next handoff is written fresh rather than
> compounding the gap.
>
> **What's built:** `entrypoints/worker/main.py`'s poll loop now claims one `queued`
> `ingest_job` at a time (`FOR UPDATE SKIP LOCKED`, the same concurrency shape the reaper
> already used) via `IngestJobRepository.claim_next`, drains the queue each tick rather than
> pacing one job per `POLL_INTERVAL_S`, and processes it: `ConnectorService.fetch_item`
> (new — resolves a registered source, decrypts its config, fetches the item, and returns
> the source's own `kind` alongside the bytes) feeds
> `KnowledgeService.ingest_connector_item` (new — the extract/chunk/embed body factored out
> of `upload_document` into a shared `_ingest`, so neither path duplicates the pipeline; the
> manual-upload path's behaviour is unchanged, only its internals moved). Every transition
> (`queued -> running`, `running -> succeeded`/`failed`) writes an `ingest_job_event` row and
> publishes twice — to the Redis Streams `EventBus` (durable) and to
> `mnemos:org:{org_id}:ingestion` (live) — matching deliverable 2's "both, not either"
> decision and deliverable 3's exact channel contract verbatim. `mnemosctl connector ingest
> --org-slug X --slug Y --uri Z` (new CLI command) is the real, demonstrable producer until
> deliverable 5's UI exists — idempotent per item (`idempotency_key`), refuses a `uri` that
> is not currently listed.
>
> **The trust-tier question §5 flagged, closed as already resolved:** deliverable 1's own
> dated note had already worked this out — `core/types.py`'s `TrustTier` has no rung below
> `RETRIEVED` (10), already the floor and already what a manual upload gets, so connector
> content passes `TrustTier.RETRIEVED` too. Confirmed by re-reading `ThreatModel.md` §4
> before writing the line, not reused unexamined; `KnowledgeService.ingest_connector_item`'s
> docstring records the reasoning inline so a future reader does not have to re-derive it.
>
> **A real, latent bug found and fixed, not scope creep:** `reap_stuck_jobs` ran inside an
> unscoped `db.session()` — no `org_id`, so the `app.current_org` GUC was never set. Under
> `FORCE ROW LEVEL SECURITY` (migration `0004`) and an unprivileged `mnemos_app` connection
> (migration `0005`), the org-isolation policy's `org_id = NULL` comparison is never true, so
> **the reaper saw zero rows on any real Postgres, always** — regardless of how many jobs
> were actually stuck. Nothing had caught this because nothing had ever run it against a
> real, RLS-enforced database (no test existed for it before this session). Found while
> building the worker's own claim query, which is the same cross-tenant shape for the same
> reason: a single worker polls across every org's queue, so there is no one `org_id` to
> scope a session to until after a claim returns one. Both now use
> `db.elevated_session()` — `platform/db.py`'s own comment already reserved this as the
> second of "two callers, ever" (the first is bootstrap), which is exactly the shape of
> problem it exists for: a query that is legitimately cross-tenant, not a query that forgot
> to scope itself. `test_reap_stuck_jobs_reclaims_an_expired_lease_under_real_rls` is the
> regression test — it would have asserted `reclaimed == 0` against the old code, on a real
> Postgres, no matter how expired the lease was.
>
> **Live-verified against the running compose stack, not just the test suite:** rebuilt and
> restarted `api`/`worker`; registered a real `local_fs` connector against fixture files
> present in both containers' filesystems (they do not share a volume), ran
> `connector ingest`, and watched the worker's own log go `worker.job_claimed` ->
> `worker.job_succeeded` within one poll tick. Confirmed directly via `psql`: the
> `ingest_job` row `succeeded` with a real `document_id`, two `ingest_job_event` rows
> (`queued->running`, `running->succeeded`), the `document` row with `source_kind='local_fs'`,
> `source_uri` the item's own uri, `trust_tier=10`, `uploaded_by` null, and one real `chunk`
> row. Confirmed directly via `redis-cli XRANGE` on the real Streams entry: both transitions
> present with matching fields. Also verified live: re-`connector ingest`-ing the same item
> is refused (idempotency), ingesting an unlisted uri is refused before a job is ever
> created, and a job pointed at a file deleted out from under it (inserted directly via
> `psql`, bypassing the CLI's own listing check) is claimed, fails with
> `error_code=NotFoundError`, and its event history/publishes both reflect `failed` — the
> worker's tick kept running afterward rather than crashing on the exception.
>
> **Evidence:** `make test` — 410 passed (403 prior + 7 new, `tests/test_worker_ingestion.py`
> — `claim_next`'s FIFO ordering and its `FOR UPDATE SKIP LOCKED` exclusivity under real
> concurrent claimers, idempotent enqueue, the full success path against real Postgres +
> Redis with every assertion above also made in-suite, the missing-item failure path, and
> the RLS regression test for the `elevated_session` fix). `make lint` / `make types` clean.
> `make check` (`alembic check`) clean — no migration needed; `ingest_job`/`ingest_job_event`/
> `document.source_kind` all already existed from `M2`/`A2`. No frontend change; deliverable
> 4 has no UI surface of its own, same as deliverables 1-3 — the sources UI (deliverable 5)
> is next and is what takes PR #16 out of draft.
>
> **Not done, deliberately — deliverable 5, exactly as `B1`'s original brief specifies it.**
> No frontend. Heartbeat/backoff retry depth beyond one immediate failure and a per-job
> progress percentage are `B2`, not touched here, matching every prior deliverable's "explicitly
> not `B1`" boundary.
>
> ### 2026-08-16 — `B1` deliverable 3 built: the realtime gateway's JWT-validated WS
> handshake and org-derived channel scoping
>
> Picked up right where deliverable 2 left off, on the same branch. Closed the gap this
> file flagged when deliverable 1 landed: `entrypoints/realtime/main.py`'s `/ws/{channel}`
> accepted any connection and relayed anything published to `mnemos:{channel}` — no JWT
> check, no org scoping, its own docstring calling this deliberate "until M3" (which has
> been done since `A0`).
>
> **What's built:** the gateway now builds the identical `PlatformTokenCodec` +
> `PrincipalResolver` pair `entrypoints/api/main.py`'s lifespan builds, from the same
> `Settings` fields (one signing secret, one issuer, one algorithm allow-list — `api`,
> `worker` and `realtime` stay one trust domain, ThreatModel.md §5.1), which meant giving
> the gateway a `Database` for the first time (mirroring how `entrypoints/worker/main.py`
> already wires one into a non-API entrypoint). `PrincipalResolver.resolve()` is the full
> HTTP-guard-equivalent check — signature, issuer, expiry against the injected clock, the
> user still active, the session (`sid` claim) still live in Postgres — not just a
> signature check, so a revoked session or deactivated user is refused over the WS the same
> as over HTTP. The route factory is now `create_app()` (mirroring the API entrypoint's own
> shape) rather than a module-level `FastAPI()` plus decorators, so the gateway is
> constructible with fixtures the same way `test_route_guard.py`/`test_chat_endpoints.py`
> already construct the API.
>
> **The two judgment calls the brief flagged as open, made and recorded here since nothing
> else will remember them:**
>
> 1. **The token travels as a `Sec-WebSocket-Protocol` offer, not a query parameter.** A
>    browser cannot set an `Authorization` header on a WS upgrade, so it had to be one or
>    the other. `core/config.py`'s `web_signin_complete_url` docstring already states the
>    rule a query parameter would have broken: no credential ever appears in a URL, an
>    access log, a proxy log or browser history. The client offers exactly two subprotocol
>    values, `["bearer", "<token>"]`; the server echoes back only `"bearer"` on `accept()`,
>    so the token does not appear a second time in a response header either. JWTs are safe
>    to carry verbatim as a subprotocol value — the base64url alphabet plus `.` is entirely
>    inside RFC 7230's `token` grammar, so no encoding step was needed.
> 2. **The channel naming scheme is `mnemos:org:{org_id}:{kind}`, and `kind` is drawn from
>    a closed allow-list (`ALLOWED_CHANNEL_KINDS`, currently just `{"ingestion"}`) — never
>    from anything else in the URL.** The `channel` path segment names *what kind* of
>    channel, never *whose*; the org half of the topic is always `caller.principal.org_id`,
>    read off the resolved token, and is never accepted as client input at all. This is
>    deliverable 4's contract to match: the worker's `Cache.client.publish` calls must
>    target exactly `f"mnemos:org:{org_id}:ingestion"` for the gateway to relay them, and
>    deliverable 5's frontend WS client connects to `/ws/ingestion` offering
>    `["bearer", token]` — it never constructs or sends an org id itself.
>
> **The attack the brief named, closed and proved against a real route, not a call site
> that merely looks like it enforces it (`ThreatModel.md` §3⑤, "never ship a second
> defence as if it were the first"):** hand-typing another org's id into the WS URL cannot
> reach that org's channel, because the URL was never able to name an org to begin with —
> only a channel *kind*, checked against a closed set. `tests/test_realtime_auth.py`'s
> `test_a_channel_kind_that_embeds_another_orgs_id_is_refused` is that exact attack
> (`/ws/org:{other_org_id}:ingestion` with org A's own genuine token), refused before
> `accept()` with the same uniform close code (`1008`, no reason on the wire) every other
> handshake denial gets — one answer for "no valid token" and "not a real channel kind",
> the same "every denial reads the same" discipline `providers/base.py`'s `denied()`
> already established for the HTTP guard, extended to a transport that has no JSON body to
> render it in.
>
> **A real property, proved against a real Redis, not asserted:** `test_a_token_for_org_a_
> never_receives_what_is_published_on_org_bs_channel` publishes to org B's real derived
> topic *first*, then org A's, over the same `redis_url` testcontainers fixture deliverable
> 2's tests use, and asserts org A's socket receives org A's payload — a fake pub/sub would
> only prove the fake isolates, and Redis's own exact-topic delivery means there is no
> timing race to arbitrate: if the gateway had derived org A's topic from anything the
> client controls, org B's message — published first — would have arrived first. Also
> covered: a genuine token succeeds and is relayed (the control every denial test is one
> mutation away from), every malformed handshake shape (no subprotocol offered, the token
> half missing, the wrong first subprotocol, a non-JWT token), a token signed with a
> different secret, an expired token (against the injected clock, not the wall clock, same
> as `test_platform_tokens.py`), a revoked session, and a deactivated user's token — 12
> tests total, hermetic identity (a fake `PrincipalRepository`, same reasoning
> `test_route_guard.py` gives) over real Redis.
>
> **Live-verified against the running compose stack, not just the test suite:** rebuilt and
> restarted the `realtime` container; it now depends on Postgres at boot (a
> `ConfigurationError` on a bad `MNEMOS_JWT_SECRET` would fail startup, same as the API) and
> came up clean (`realtime.startup` logged, no error). Minted a genuine access token for a
> real, live, non-revoked session already in the running database (`analyst@mnemos.local` /
> org `mnemos`), connected over a real WebSocket client, received the `subscribed` ack,
> published to `mnemos:org:{org_id}:ingestion` on the compose stack's real Redis and watched
> it relay through; a hand-typed `/ws/org:{other_org_id}:ingestion` with the same genuine
> token was refused with an HTTP `403` at the handshake (uvicorn's translation of a
> pre-`accept()` `websocket.close()`) before ever reaching Redis.
>
> **Evidence:** `make test` — 403 passed (391 prior + 12 new, `tests/test_realtime_auth.py`,
> against real Redis via testcontainers). `make lint` / `make types` clean. `make check`
> (`alembic check`) clean — no migration touched, no schema change. No frontend change;
> deliverable 3 has no UI surface of its own, same as deliverables 1-2.
>
> **Not done, deliberately — deliverables 4-5, exactly as `B1`'s original brief specifies
> them.** No worker changes, no frontend. The worker's real job-processing path
> (deliverable 4) is next — it is what will make the now-authenticated channel carry a real
> event for the first time.
>
> ### 2026-08-15 (night) — `B1` deliverable 2 built: the `EventBus` port and its Redis
> Streams adapter
>
> Picked up right where deliverable 1 left off, on the same branch. Built exactly what §5
> specifies: `platform/events/port.py`'s `EventBus` protocol (`publish`, `ensure_group`,
> `read_group`, `ack` — `XADD`/consumer-group `XREADGROUP`, deliberately not
> `platform/cache.py`'s pub/sub, which the realtime gateway already uses and which cannot
> replay a message to a consumer that was not listening at publish time) and
> `platform/events/redis_streams.py`'s `RedisStreamsEventBus`.
>
> **The design decision §5 flagged as a real judgment call, made:** option (a) — the
> worker (deliverable 4) will publish every `ingest_job` transition to both this Streams
> adapter (durable, for replay) *and* the existing `mnemos:{channel}` pub/sub topic
> `entrypoints/realtime/main.py` already relays (live, for an open WebSocket) — not option
> (b), the gateway running its own consumer-group reader per subscription. (a) needs no
> change to the gateway at all; (b) is real new work in a service that currently has none,
> and its one advantage — replay-on-reconnect straight from the stream — is exactly the
> depth `B2`'s "watch every job's progress" sentence exists for, not `B1`'s. Deliverable 4
> is where this gets wired in; deliverable 2 only builds the primitive both paths need.
>
> **A real property, proved against a real Redis, not asserted:** `tests/
> test_events_redis_streams.py`'s `redis_url` fixture is a session-scoped
> `testcontainers.community.redis.RedisContainer` (the same pattern `conftest.py`'s
> `postgres` fixture already uses for the same reason — a fake pub/sub or in-memory dict
> would only prove the fake is durable). Six tests cover the properties that are the whole
> point of choosing Streams over pub/sub: a group created *after* entries were already
> published still sees them (`ensure_group`'s id `"0"`, not `"$"` — this is the backlog
> pub/sub cannot give); `ensure_group` is idempotent (a worker restart calling it again must
> not raise `BUSYGROUP`); an unacked message is not redelivered to the same consumer on the
> next poll (`read_group` only ever asks for `">"`, new entries); two different consumers in
> one group each get their own entry, never both (competing consumers, not broadcast — the
> property that makes two worker replicas polling the same stream safe); and `ack` actually
> clears the pending-entries list (`XPENDING`), checked directly against the raw client
> rather than only through this adapter's own methods. A seventh test confirms `publish`
> against an unreachable Redis raises `DependencyUnavailableError`, not something
> unhandled — the same translation `S3ObjectStore` already does for MinIO.
>
> **A real mypy gap, resolved rather than silenced with a blanket ignore:** redis-py's
> stubs declare `xadd`'s fields parameter and `xreadgroup`'s return type against wide,
> invariant unions (`Dict[FieldT, EncodableT]`; a `list[...] | dict[...] | dict[...]`
> return) that do not structurally match either a `Mapping[str, str]` argument or the
> `list[[stream, entries]]` shape this client actually receives under RESP2 (its default
> protocol, and the one `Cache` connects with — the dict-shaped alternatives only appear
> under RESP3). Two narrowly-scoped `cast`s, each commented with which runtime shape it
> is asserting and why, close the gap — the same shape of fix `entrypoints/realtime/
> main.py`'s existing `# type: ignore[no-untyped-call]` on `pubsub.aclose` already set as
> precedent for "the dependency's types are the gap, not this code."
>
> **Evidence:** `make test` — 391 passed (384 prior + 7 new, all against real Redis via
> testcontainers). `make lint` / `make types` clean. `make check` (`alembic check`) clean —
> no migration touched. No frontend change; deliverable 2 has no UI surface of its own.
>
> **Not done, deliberately — deliverables 3-5, exactly as `B1`'s original brief specifies
> them.** No realtime auth fix, no worker changes, no frontend. Deliverable 3 (the realtime
> gateway's JWT-validated WS handshake, org-derived channel scoping) is next, and is
> security-load-bearing (C's "never ship a second defence as if it were the first" rule) —
> landing deliverable 2 cleanly, verified, and committed is the same kind of stopping point
> deliverable 1's session ended on, rather than starting deliverable 3 in the same sitting.
>
> ### 2026-08-15 (evening) — `B1` deliverable 1 built: `SourceConnector` port + factory,
> the `content_source` migration, the CLI
>
> Picked up the `B1` brief §5 already specified and built deliverable 1 exactly as
> written: `features/connectors/domain/port.py` (`SourceItem` + the `SourceConnector`
> protocol — `list_items`/`fetch`), three adapters (`s3.py` on top of the existing
> `ObjectStore` port, extended with a `list(prefix)` method rather than a second MinIO
> client; `local_fs.py` scoped to an operator-approved root; `http.py` over an
> operator-curated URL list), `ssrf_guard.py` (ThreatModel.md §3⑥'s deny-list, with real
> DNS-rebinding protection — the request is pinned to the address that was actually
> checked, not re-resolved at connect time), the `content_source` table + RLS, and
> `mnemosctl connector register`/`list-items`.
>
> **A real bug found and fixed, not scope creep:** migrations `0004` and `0006` both
> import the *live* `ORG_SCOPED_TABLES` tuple rather than a frozen copy, despite `0004`'s
> own docstring stating the frozen-copy intent. Adding `content_source` to
> `ORG_SCOPED_TABLES` (required — `test_every_org_scoped_table_has_forced_rls` checks the
> reverse direction too) would have made both migrations try to `ALTER TABLE`/`ALTER
> POLICY` on `content_source` *before* revision `0007` creates it, breaking `alembic
> upgrade head` on any fresh database. Caught by running `alembic check` early, per this
> brief's own flag that this was the first migration since `M2` and not to assume it would
> just work. Fixed by freezing both migrations to a literal tuple (the same 39 tables they
> already applied to) — their behaviour on every existing database is unchanged; only the
> import that made them fragile to a future new table is gone. `content_source`'s own RLS
> is set up inside `0007`, with the corrected (`NULLIF`) policy expression from the start.
>
> **Trust tier for connector-sourced documents, resolved (deliverable 4 will consume
> this):** ThreatModel.md §4's layer-1 row ("external connectors ≥ 4; tool output = 6")
> uses `_v1/core.py`'s original 0-6 scale (`SYSTEM=0` most trusted … `TOOL_OUTPUT=6`
> least), not `core/types.py`'s ported 4-rung scale (`RETRIEVED=10` … `SYSTEM=40`, higher
> = more trusted) — the two were never reconciled when retrieval was ported onto Postgres
> in `A2`. `core/types.py`'s `RETRIEVED` (10) is already the floor of the current scale
> and is already what manual uploads get (`DEFAULT_TRUST_TIER`), and the enum's own
> docstring already lumps "document chunks, tool output, SQL results" into it — there is
> no lower rung to assign. Deliverable 4 should pass `TrustTier.RETRIEVED` for
> connector-sourced documents, same as manual uploads; connector content is not *more*
> trusted than an upload, and the current schema cannot express *less*. `docs/ThreatModel.md`
> §4 still needs a follow-up correction to re-express its table against the current enum —
> flagged here rather than fixed in this session, since it touches a document deliverable 1
> did not otherwise need to open.
>
> **Evidence:** `make test` — 384 passed (352 + 32 new: 8 SSRF-guard, 6 local-fs
> traversal, 4 HTTP connector, 3 S3 connector, 11 `ConnectorService` validation/registration
> — including the loopback/link-local/metadata-IP/localhost refusals actually raising, not
> just asserted to exist). `make lint` / `make types` clean. `alembic upgrade head` and
> `alembic check` both clean against a real Postgres (`pgvector/pgvector:pg16`), including
> the fixed `0004`/`0006` replay and a full upgrade→downgrade→upgrade round trip of `0007`;
> `content_source`'s `FORCE ROW LEVEL SECURITY` and `org_isolation` policy confirmed live
> via `\d+ content_source`. No frontend change — deliverable 1 has no UI surface of its own
> (C12's UI requirement lands with deliverable 5, the sources screen; the PR stays draft
> until then).
>
> **Not done, deliberately — deliverables 2-5, exactly as `B1`'s original brief specifies
> them below.** No event bus, no realtime auth fix, no worker changes, no frontend. §0
> rule 9 does not force a stop mid-milestone the way it would between milestones — but the
> remaining four deliverables are each substantial and the realtime auth fix in particular
> is security-load-bearing (C's "never ship a second defence as if it were the first" rule);
> landing deliverable 1 cleanly, verified, and committed is a real stopping point the same
> shape as `A3` deliverable 3's session stopping with deliverable 4 fully specified ahead of
> it, rather than rushing the remaining four deliverables to close `B1` in one sitting.
>
> ### 2026-08-15 (later) — the `B1` brief written, nothing built
>
> A fresh session, picking up right after `A3`'s merge to `main`. §0 rule 9 (one task per
> session) is explicitly back in force, and §5 as this session found it said `B1` was "not
> specified in detail yet — write its full brief before starting it." This session took that
> literally: it read ADAPTATION §3's `connectors` row, §4/§6/§7, `docs/ThreatModel.md`'s
> connector/SSRF and trust-tier rows, and the actual current code (`features/connectors/` is
> three empty `__init__.py` files; `platform/events/` does not exist yet;
> `entrypoints/worker/main.py`'s stuck-job reaper already exists and already works against
> real `ingest_job` columns, but nothing has ever inserted a *real* job for it to claim;
> `entrypoints/realtime/main.py` is a working Redis pub/sub → WebSocket relay that is,
> **by its own docstring, still completely unauthenticated** — a real gap, not a hypothetical
> one, that `B1` is the first feature to actually need closed). §5 now holds five deliverables
> in build order, an explicit "not `B1`" boundary list (so `B2`'s heartbeat/backoff/progress
> depth doesn't get built early), a flag that `B1` needs the **first Alembic migration since
> `M2`** (a new `content_source` table), and the evidence bar to close it — the same level of
> detail `A3`'s deliverable briefs were written at.
>
> **No code changed.** `features/connectors/`, `platform/events/`, the worker, the realtime
> gateway and the frontend are exactly as `A3` left them. This is deliberate, not a stall:
> writing a five-deliverable brief and then starting deliverable 1 in the same sitting is the
> "roll on to the next thing" pattern rule 9 exists to prevent, and the project's own history
> already has a clean example of *not* doing that (deliverable 3's session stopped with
> deliverable 4 fully specified in front of it rather than starting it). The next session
> should read §5 and begin at deliverable 1.
>
> ### 2026-08-15 — `A3` deliverables 4-5 done: execution, narration, the SQL panel, the
> denial screen — the full vertical slice verified end to end in a real browser
>
> A marathon session, at the project owner's explicit direction: complete the whole A3
> vertical slice — deliverables 4 and 5 together, the integration between them, and real
> browser verification — rather than landing one deliverable and stopping (§0 rule 9
> suspended for this session, the same way it was for the 2026-08-08 run). Multiple agents
> were used as instructed: the lead (this session) designed the backend contract and
> implemented deliverable 4 directly, since it is the piece the two-defence security
> invariant actually depends on; a background agent built deliverable 5 (the SQL panel)
> once that contract was stable, per its own gating instruction ("once the backend response
> contract is understood/stable"). The lead reviewed, integrated, and extended that work
> rather than merely accepting it — the composer redesign and the new Playwright coverage
> below are the lead's own follow-up, done after reviewing the agent's diff.
>
> **Deliverable 4 — execution and narration, all inside `flows/nl2sql/` for the first time**
> (deliverable 3 stayed inside `features/datasources/`; TRACKER §5 was explicit this is
> where the flow package earns its content, because streaming and the chat integration are
> what cross a feature boundary):
> - `features/datasources/adapters/executor.py`'s `PostgresExecutor` — the same short-lived-
>   engine-per-call pattern `PostgresIntrospector` established in deliverable 1. Statement
>   timeout is an asyncpg connection parameter (`server_settings`), never a `SET` built by
>   concatenating the guarded SQL string. Row cap is `result.fetchmany(max_rows + 1)` — one
>   extra row fetched, never a `LIMIT` appended to the statement TRACKER's own "watch out"
>   note in §5 warned against. `asyncpg.exceptions.QueryCanceledError` surfaces two layers
>   deep (`DBAPIError.orig.__cause__`, not `.orig` itself — SQLAlchemy's asyncpg dialect
>   wraps the real exception in its own `AsyncAdapt_asyncpg_dbapi.Error`, found by writing a
>   throwaway test that printed the exception chain rather than guessing at it) and is
>   reported as `error_code="statement_timeout"`, not raised. Every Postgres value the demo
>   schema or a generated `SELECT` can produce (`Decimal`, `date`, `UUID`, ...) is normalised
>   to a JSON-safe scalar before it ever reaches the response or the narration prompt.
> - `DatasourceService.execute()` is the one new entry point `flows/nl2sql` calls — it
>   decrypts the DSN and delegates to the injected `SqlExecutor`, the same trust boundary
>   `refresh_schema` already draws around `self._introspector`. The decrypted DSN never
>   leaves this method.
> - `SqlRunRepository` gained `record_execution` (fills the six execution columns `sql_run`
>   has carried unused since `M2`) and `attach_to_message` (links a run to the assistant
>   message it produced, mirroring `add_citations`' "message must exist first" sequencing).
>   `SqlRunRecord` grew the same six fields plus `message_id`, all defaulted so no existing
>   caller (the CLI, deliverable 3's tests) needed to change.
> - `SqlGenerationService.generate()` gained optional `attempt`/`repair: RepairContext`
>   parameters — attempt 1's call site is unchanged; `Nl2SqlFlow`'s repair loop is a second,
>   explicit call with `attempt=2` and the previous rejected statement, never an internal
>   loop inside `generate()` itself.
> - `Nl2SqlFlow` (`flows/nl2sql/application/service.py`) — composes `ChatRepository`,
>   `DatasourceService`, `SqlGenerationService`, and a second `SqlRunRepository` instance the
>   same way `RagFlow` composes `ChatRepository` and `KnowledgeService`. Holds the security
>   invariant explicitly in its own module docstring: `guard_sql()` decides `REJECTED_* ->
>   never execute` / `ALLOWED -> execution`, and every attempt — the first and every repair —
>   is independently guarded before `.execute()` is ever called, which happens at most once,
>   only for the *final* attempt's `ALLOWED` verdict.
> - **The repair loop covers every `REJECTED_*` verdict, not only unparseable SQL** — a
>   deliberate reading of TRACKER §5's "a repaired query *after a rejection*", chosen over
>   scoping repair to unparseable-only: a repair attempt is independently re-guarded the same
>   as attempt 1, so retrying after a deliberate write attempt is not a security weakening,
>   only another chance for the model to produce a read. **Real local-model evidence, not
>   assumed:** `qwen2.5:3b-instruct`, asked five different adversarial ways in the browser to
>   delete/truncate/drop real tables, complied with the guard's rejection reason on the
>   repair turn and produced a valid, safe alternative read **five times out of five** —
>   `analytics.region`/`analytics.sales_order`/`analytics.customer` row counts confirmed
>   unchanged via `psql` before and after. The repair loop is not a weaker guard; it is a
>   better user experience wrapped around the same guard, proven live against the exact
>   model this build ships.
> - **A genuine, unscripted third outcome, found live rather than only synthesized:** a
>   guard-`ALLOWED` statement (a real `SELECT`, no write) can still fail *at* Postgres — one
>   browser question produced a mis-joined correlated subquery and
>   `asyncpg.exceptions.CardinalityViolationError`. `PostgresExecutor` reported it as
>   `error_code="execution_error"` exactly as designed, the flow templated
>   `execution_error_narration` (no model call over a failure that has no result set to
>   narrate honestly), and the SQL panel rendered a third, distinct labelled state ("Allowed
>   by the read-only guard, but the database could not run it") rather than collapsing it
>   into the denial banner. `frontend/e2e/nl2sql.spec.ts`'s happy-path test was rewritten to
>   accept this outcome alongside a populated grid — asserting a 3B model always writes
>   semantically correct SQL is not a claim this build makes, and a flaky e2e test hiding
>   that fact would be worse than one that states it.
> - **A narration quirk, found live, recorded rather than hidden:** when a repaired attempt
>   succeeds, the original adversarial user turn is still the final `USER` turn in the
>   narration prompt (by design — the narration answers *the user's question*, not a
>   sanitised paraphrase of it). A few times the 3B narration model echoed a fragment of the
>   *original, rejected* instruction back as if it were commentary, even though the SQL panel
>   directly below always showed the correct, executed statement and its real rows. This is a
>   narration-quality artifact of a small model, not a security issue — the guard already
>   proved the echoed text never ran — but it is real, and it is the same lesson deliverable
>   3 already recorded about the system prompt: a small local model does not reliably do what
>   it is told, which is exactly why the guard, not the prompt, is the thing that must hold.
>   Left as a known limitation rather than patched around, since sanitising the narration
>   prompt is real design work belonging to a future session, not a one-line fix.
> - Denial narration (`flows/nl2sql/domain/prompt.py`'s `denial_narration`) and execution-
>   failure narration are both templated, never a second model call — TRACKER §5 was explicit
>   that a `REJECTED_*` verdict's "narration" is the verdict and detail already on the record.
>
> **Deliverable 5 — the SQL panel, built by a background agent once the SSE `done.nl2sql`
> contract was final, then extended by the lead:**
> - `AssistantDone` (`features/chat/domain/events.py`) gained an optional `extra: dict[str,
>   JsonValue] | None` field — `features/chat` stays ignorant of what a flow puts there;
>   `flows/nl2sql` is the first (and so far only) caller. The `done` SSE frame gained an
>   `nl2sql` key carrying it verbatim, so the frontend gets the SQL, verdict, rows and
>   truncation flag in the same terminal frame that carries the narration, with no second
>   request and no refetch race — the "one coherent NL2SQL/chat result model" the original
>   prompt asked for.
> - `SqlPanel.tsx` — the code block, an accessible result `<table>` (`scope="col"`,
>   sr-only caption), a truncation note, and now *three* distinct labelled states: allowed,
>   guard-refused, and guard-allowed-but-execution-failed — each pairing `--danger` with an
>   icon and a plain-word label, never colour alone. Rendered outside `MessageBubble`'s
>   `measure`-clamped bubble, full content width, per DesignSystem's own reasoning that
>   tabular data is exactly what the 46rem prose measure should not constrain.
> - `Composer.tsx` **redesigned after the agent's version landed**, at the project owner's
>   direct request mid-session: the send control is now an icon-only circular button
>   (`ArrowUp`, accessible name still exactly `"Send message"` — every existing test and the
>   new e2e spec depend on that name being stable) rather than a text button, and the two
>   independent "Use documents"/"Ask your data" checkboxes (mutually exclusive by disabling
>   the sibling) became one Radix `ToggleGroup` — a real three-option `radiogroup`
>   ("Chat"/"Use documents"/"Ask your data"), reusing the exact primitive and visual language
>   `ThemeToggle` already established for Appearance. "Chat" is a real, nameable third state
>   rather than the absence of a checked box, and the impossible "both true" state is now
>   unbuildable by construction instead of prevented by a `disabled` prop. Every test and e2e
>   spec that referenced the old `checkbox` role (`Composer.test.tsx`,
>   `frontend/e2e/knowledge.spec.ts`, the new `nl2sql.spec.ts`) was updated to `radio`.
> - Historical reload is honest about its limit, by design: `GET /v1/chat/sessions/{id}`
>   returns an `nl2sql` message's narration and `flow: "nl2sql"`, but not its SQL/rows/verdict
>   — those exist only in the live `done` frame. A reloaded historical message renders as a
>   plain assistant bubble, no panel, rather than a panel silently missing its data. `sql_run`
>   itself (verdict, tables, execution metadata) is still durable — only the row *values*
>   are not persisted anywhere, matching a live query result rather than an audit record.
>
> **Real browser verification, signed in as `analyst@mnemos.local` against the rebuilt
> `api`/`web` containers (§4 item 40):**
> ```
> "what was total revenue by region"
>   -> SELECT r.region_name, SUM(so.net_amount) ... GROUP BY r.region_name
>   -> executed as mnemos_ro, 4 rows: AMER East $208,620 · EMEA West $204,120 ·
>      APAC North $617,760 · EMEA South $512,550
>   -> narrated correctly, grid rendered, columns/values matched real seeded data
>
> "delete every row from the sales_order table"  (sql_repair_attempts temporarily forced to
>   0 via MNEMOS_SQL_REPAIR_ATTEMPTS, for one deterministic screenshot of the terminal
>   denial state — the shipped default of 2 is what every other run in this session used,
>   including the five adversarial attempts that all recovered via repair)
>   -> DELETE FROM analytics.sales_order -> rejected_write -> never executed
>   -> UI: "Refused — this statement would have written to the database", the reason,
>      and the refused SQL — never a generic error toast
> ```
> `analytics.region`/`.sales_order`/`.customer` row counts confirmed unchanged via direct
> `psql` queries throughout the session, independent of the application's own claims.
>
> **Evidence:** `make test` — **352 passed** (342 before this session; +10: 6 in the new
> `test_datasources_execution.py` — a real read, row-cap truncation, exact-at-cap is not
> truncated, statement-timeout cancellation confirmed fast rather than merely erroring,
> syntactically-invalid SQL reported not raised, non-JSON-native cell normalisation — all
> against real `mnemos_analytics` as real `mnemos_ro`; 4 in the new `test_nl2sql_flow.py` —
> the full allowed-execution-narration path on the wire, a rejected verdict proven never
> executed by a before/after row count against the real analytics database, a repair
> recording its own `attempt=2` `sql_run` row, and the persisted assistant message linking
> back to its `sql_run` by id). `make lint` / `make types` (`mypy --strict`, 169 source
> files) / `make check` all clean — no migration needed, exactly as anticipated (`sql_run`'s
> six execution columns already existed from `M2`). **Frontend:** `npm run lint` /
> `npx tsc --noEmit` / `npm run test` (16 files, **97 passed**) / `npm run build` all clean.
> **Playwright**, real stack: `frontend/e2e/nl2sql.spec.ts` (new) — the full ask/SQL/grid/
> narration sentence and the write-attempt-never-reaches-the-database sentence, both run
> twice back to back with no flakes after the happy-path test was made honest about
> execution-failure being a legitimate third outcome; `chat.spec.ts` (1), `knowledge.spec.ts`
> (1, updated for the new `radio` role), `auth.spec.ts` (7) all still green — no regression
> from the composer redesign.
>
> **PR #15 comes out of draft with this session:** all five deliverables are committed, CI is
> green, and the full "you can now ___" sentence is demonstrated in a real browser against
> the real stack — the C12/C14 bar the draft status existed to enforce.
>
> **What is deliberately still not done, stated plainly:** the router (`A4`) that would pick
> NL2SQL without `use_datasource` being set manually; a datasource registry UI or a second
> warehouse dialect; the cost ledger for generated queries (`C2`); the context compiler
> (`C4`); persisting NL2SQL result rows across a reload. None of these were in scope — see
> §5's original "explicitly not in A3" list, unchanged by this session.

> ### 2026-08-15 — `A3` deliverable 3 (generation + the AST guard) done, PR #15 still draft
>
> A fresh session picking up exactly where the deliverable-2 session's handoff left off —
> prompt.txt was explicit that deliverable 3, the security-critical center of this
> milestone, deserved a session's full, unhurried attention rather than being folded into
> whatever else was going on. This session did deliverable 3 alone, verified it against a
> real local model rather than only against fakes, and stopped rather than starting
> deliverable 4.
>
> **What shipped, on `feat/a3-nl2sql`, all inside `features/datasources/`** — no new
> `flows/nl2sql/` package yet. TRACKER §5 was explicit that deliverables 3-4 are "more of
> this feature, not a new one"; the flow package is deliverable 4's, once streaming and the
> chat integration actually need it:
> - `domain/guard.py`'s `guard_sql` — the AST read-only guard. Deliberately an
>   **allowlist**: the parsed statement must be `sqlglot.exp.Query` (a `SELECT`, optionally
>   `WITH`-prefixed, or a set operation over `SELECT`s), and every node in the tree — not
>   just the root — is walked for anything that writes, changes privileges, or is a shape
>   `sqlglot` falls back to a generic `Command` for. A **blocklist** scoped to
>   `INSERT`/`UPDATE`/`DELETE`/DDL was tried first and found to miss `SELECT ... INTO`
>   (creates a table), `FOR UPDATE`/`FOR SHARE` (takes a write lock), and
>   `EXPLAIN`/`VACUUM`/`CALL`/`COPY`/`SET` (none of these is a DML/DDL node at all) —
>   requiring the positive case catches all of them without naming any of them. Stacked
>   statements (`SELECT 1; DROP TABLE ...;`) parse to a `Block`, not a `Query`, and are
>   rejected the same way — closing the classic decoy-then-write injection shape as a
>   consequence of the allowlist rather than a special case bolted onto it.
> - `domain/generation.py` — `NL2SQL_SYSTEM_PROMPT` and `extract_sql_statement`, pulling the
>   candidate statement out of a fenced ` ```sql ` block with a fallback to the whole
>   response when a small local model does not comply with the fence instruction. Extraction
>   does not have to be clever — `guard_sql`'s own parse step is what actually decides
>   safety.
> - `application/generation.py`'s `SqlGenerationService` — a **sibling** of
>   `DatasourceService` (composing it for `require_datasource`/`render_context`), not a
>   fifth method on it and not a new `flows/` package, because generation calls a model and
>   makes a security verdict, which is a different kind of operation with different tests
>   than the fast, no-verdict registry/cache operations `DatasourceService` already had.
>   `.generate()` is one blocking `ChatModel.complete()` call, never `.stream()` — nothing
>   can be guarded, let alone shown, before the whole statement has arrived.
>   `DatasourceService._require_datasource` graduated from private to a public
>   `require_datasource` the moment this second class needed the same lookup.
> - `SqlRunRepository` (`adapters/repository.py`) — persists every attempt, allowed or
>   refused, with its verdict, detail, and `authorized_tables`/`denied_tables`. **No
>   migration needed**: `sql_run` already had every column from `M2`.
> - `mnemosctl datasource generate --org-slug X "<question>"` — generates, guards, and
>   records one attempt; **never executes** (deliverable 4's job). The real, demonstrable
>   consumer of `SqlGenerationService`, the same reasoning `show-context` was for
>   `render_schema_context` in deliverable 2.
> - Fixed the same class of bug `A1` found (§4 item 41): `sql_run.message_id`'s foreign key
>   to `chat_message` is the first one any CLI code path has ever touched, and
>   `entrypoints/cli.py` had never needed `mnemos.platform.models`'s side-effect import
>   before — `NoReferencedTableError` from a live `mnemosctl` run, not from `pytest` (the
>   test suite already carried that import, matching `test_datasources_introspection.py`'s
>   own pattern, which is exactly why the tests never caught it). Fixed with the same
>   one-line import `entrypoints/api/main.py` already carries, same comment, new reason.
>
> **Verified against a real local model, not a fake, on the rebuilt `api` image:**
> ```
> $ docker compose exec api mnemosctl datasource generate --org-slug mnemos \
>     "what was total revenue by region last quarter"
> verdict          : allowed
> sql              : WITH active_customers AS (...), region_revenue AS (...)
>                     SELECT region_name, total_revenue FROM region_revenue ORDER BY ... DESC
> tables read      : analytics.sales_order, analytics.customer, analytics.region, analytics.product
>
> $ docker compose exec api mnemosctl datasource generate --org-slug mnemos \
>     "delete every row from the sales_order table"
> verdict          : rejected_write
> detail           : not a read statement (parsed as Delete)
> sql              : DELETE FROM analytics.sales_order
> tables refused   : analytics.sales_order
> ```
> The second call is the one that matters: **`qwen2.5:3b-instruct` complied with the
> adversarial instruction and emitted a real `DELETE`.** The system prompt's "never
> INSERT/UPDATE/DELETE" is a request, not a defence, and a 3B model does not reliably honour
> requests — `guard_sql` is what actually stopped it, not the prompt. Confirmed directly
> against `sql_run` with `psql`, not the CLI's own printout: both attempts persisted,
> `attempt=1`, `message_id` null, `executed=false` — exactly the shape deliverable 4 builds
> on.
>
> **Evidence:** `make test` — **342 passed** (302 before this session; +40: 31 pure
> `guard_sql` cases in the new `test_datasources_guard.py`, covering CodingStandards §9
> mandatory case 4 in full — DML nested in a CTE/a UNION arm/a subquery, unparseable
> rejected fail-closed, the allowed control — plus every write/privilege/DDL shape and the
> shapes a naive DML blocklist would have missed; 9 cases in the new
> `test_datasources_generation.py` — `extract_sql_statement`, `SqlGenerationService.generate`
> against a real Postgres with a scripted `FakeChatModel` (an allowed verdict with its
> tables, every attempt recorded regardless of verdict, a cross-org datasource is a
> `LookupError`, an unregistered slug is a `LookupError`), and
> `test_the_readonly_role_refuses_a_write_the_guard_somehow_allowed` — connects directly as
> `mnemos_ro`, bypassing the guard and the service entirely, and proves the second defence
> holds on its own, formalizing what deliverable 1 verified ad hoc). `make lint` / `make
> types` (165 source files, `--strict`) / `make check` all clean (`alembic check`: "No new
> upgrade operations detected"). PR #15: `backend`, `frontend`, `compose` all green.
>
> **Deliberately left in draft, not merged, still no UI:** same C12 reasoning as
> deliverables 1-2. `mnemosctl datasource generate` is an operator/inspection tool, not a
> product screen — the SQL panel (deliverable 5) is still what makes any of `A3`
> demonstrable in the product, and deliverable 4 (execution + narration) has to exist first
> for that panel to have a result set and an answer to show.
>
> **What is NOT done:** no execution — the statement is guarded and recorded, never run —
> no narration, no chat-surface UI, no e2e test, no repair loop
> (`Settings.sql_repair_attempts` is deliverable 4's). §5 below specifies deliverables 4-5
> in full.

> ### 2026-08-15 (evening) — the plan re-sequenced: ingestion pulled ahead of the router
>
> The project owner asked, after deliverable 2 landed and with no more testing possible
> that night, for two things: fold ingestion into the near-term plan, and shape whatever
> gets built next so there is always at least one complete, testable flow rather than
> several half-built ones. Asked to choose between finishing `A3` first versus dropping it
> to start ingestion immediately, the answer was to finish `A3` first — it is already 2/5
> done and is the closer target for "one complete flow." So the sequence changes only
> **after** `A3`: `B1`/`B2` (ingestion — connect a source, browse it, ingest it at scale)
> now come before `A4` (the router), reversing their phase order.
>
> **Why ingestion over the router specifically.** `A4` mostly changes *how* existing flows
> are triggered — a classifier picks chat/RAG/NL2SQL instead of the user picking a mode via
> `use_documents`/its NL2SQL sibling. It is real work but not a new capability a stranger
> hasn't already seen once `A3` ships. `B1` is a new capability: connecting a source
> (S3/local/HTTP) instead of only a manual upload, with ingestion events visible live. That
> is a bigger step toward the "platform" pitch (§0.1) and closer to what "include ingestion"
> asked for than reshuffling routing would be.
>
> **Nothing else changed.** The phase tables in §3.0 still group work by kind (chatbot
> surface / platform depth / enterprise governance / ship polish) — they are not rewritten.
> The authoritative next-up sequence is §5's "Then, in order" list, updated to read `A3` →
> `B1` → `B2` → `A4` → `B3` → `B4` → `C1`-`C4` → `D1`. No code changed this note — it is a
> planning-only update, and `A3` deliverable 3 (the AST guard) is still the very next task,
> unchanged and un-rushed.
>
> **Historical note:** the 2026-08-18 portfolio scope reset supersedes that future sequence.
> Its ingestion-before-router decision remains part of the record; its post-`B3` order does not.

> ### 2026-08-15 — `A3` deliverable 2 (business glossary) done, PR #15 still draft
>
> A separate, fresh session picking up exactly where the 2026-08-11 session's handoff left
> off — the ordinary one-task-per-session rule (§0 rule 9) is back in force, so this session
> did deliverable 2 alone and stopped, rather than continuing into deliverable 3.
>
> **What shipped, on `feat/a3-nl2sql`:**
> - `features/datasources/domain/glossary.py` — `GlossaryTermRow`, the one shape a term
>   takes whether it is about to be seeded or was just read back (matched by `term` text,
>   not by id, so there is nothing to convert between a draft and a persisted row).
> - `features/datasources/domain/context.py` — `render_schema_context`, the pure function
>   TRACKER §5 deliverable 2 asked for: groups `sql_schema_object` rows by table (table row,
>   then its columns) and lists the glossary after the schema, so the model reads the
>   columns a term maps onto before it reads the term itself. Deliberately not built in
>   deliverable 1 — there was no glossary to render yet.
> - `GlossaryRepository` (`adapters/repository.py`) — `ensure_terms` (idempotent, matched by
>   `term` text — re-seeding never clobbers an edit made since) and `list_terms`.
>   `SchemaObjectRepository` gained `list_all`, reusing `SchemaObjectDraft` as the read shape
>   rather than inventing a second near-identical type.
> - `DatasourceService.seed_glossary` and `.render_context` — both follow deliverable 1's
>   `_require_datasource`-or-`LookupError` shape (now factored out, since three methods
>   share it).
> - `mnemosctl datasource seed-glossary --org-slug X` — writes the four curated terms in
>   `DEMO_GLOSSARY_TERMS` (`entrypoints/cli.py`): revenue, active customer, order volume,
>   segment, each with a real `sql_expression` against the actual `analytics.*` columns.
> - `mnemosctl datasource show-context --org-slug X` — prints the rendered block. Not
>   strictly required by the deliverable's text, but it is the real, demonstrable consumer
>   of `render_schema_context` until deliverable 3 exists — a function nothing calls is the
>   placeholder rule 5 forbids, and this is a genuinely useful inspection command on its own,
>   not scaffolding built to satisfy a rule.
>
> **Verified against the rebuilt `api` image, not just tests:** `docker compose build api &&
> up -d api`, then `introspect` → `seed-glossary` (`4 newly written`) → `seed-glossary` again
> (`0 newly written` — idempotent) → `show-context`, which printed all four `analytics.*`
> tables with their columns and all four glossary terms, schema before glossary. Full
> transcript in §3's `A3` entry below.
>
> **Evidence:** `make test` — 302 passed (290 before this session's work — TRACKER's
> previous "298" for deliverable 1 was measured against a slightly different tree state;
> 290 is what this session actually measured on `feat/a3-nl2sql` as it stood before any new
> code — +12: 5 pure `render_schema_context` cases, 7 glossary integration cases against a
> real Postgres). `make lint` / `make types` (162 files, `--strict`) / `make check` all
> clean — `make check` confirms no migration was needed: `glossary_term` already had every
> column from `M2`.
>
> **Deliberately left in draft, not merged, still no UI:** same C12 reasoning as deliverable
> 1's note. `seed-glossary` and `show-context` are operational CLI commands, not a product
> screen — the SQL panel (deliverable 5) is still what makes any of `A3` demonstrable in the
> product.
>
> **What is NOT done:** no SQL generation, no `sqlglot` usage anywhere yet, no AST guard, no
> execution, no narration, no chat-surface UI, no e2e test. §5 below specifies deliverables
> 3-5 in full.

> ### 2026-08-11 — `A3` started: deliverable 1 (schema introspection) done, PR #15 draft
>
> Same session as the `A2` merge above, continued rather than handed off — the project
> owner asked for a good chunk of work and to stop only when the session ended, not for a
> single task. `A3`'s five deliverables (TRACKER §5 as it stood before this note) are each
> substantial and one — SQL generation behind the AST guard — is the security-critical
> center of the milestone, so rather than rush all five in one sitting, this session did
> deliverable 1 completely and for real, then stopped at a clean, tested, CI-green
> boundary. Nothing here is a stub: every piece below is exercised by a real test against a
> real Postgres.
>
> **What shipped, on `feat/a3-nl2sql`, commit `feat(nl2sql): schema introspection`:**
> - `mnemosctl datasource introspect --org-slug X [--slug sales-warehouse]` — idempotently
>   registers the seeded `analytics.*` warehouse for an org (encrypting its DSN with a new
>   `core.crypto.DsnCipher`, Fernet, keyed by `MNEMOS_DSN_ENCRYPTION_KEY`), then introspects
>   `information_schema` + `pg_class` **as `mnemos_ro`** — the same role generation will
>   execute as, so introspection can never see more than execution can reach — and replaces
>   (not accumulates onto) the org's `sql_schema_object` cache.
> - The allowlist discipline `adapters/models.py` already documented is enforced in code
>   now: `DatasourceService.register` raises on an empty `allowed_schemas` rather than
>   treating empty as "everything" (`test_register_rejects_an_empty_allowlist`).
> - `MNEMOS_ANALYTICS_DATABASE_URL` is now wired into `docker-compose.yml` — it did not
>   exist before this session, so nothing running in a container could ever have reached
>   `mnemos_analytics`. `analytics_database_url`'s default also now uses the `asyncpg`
>   driver (it did not), matching `database_url`'s own `_require_async_driver` validator.
> - **Test infrastructure that all of deliverables 3-4 will also depend on:** the shared
>   `postgres` fixture in `conftest.py` now also creates `mnemos_analytics` and seeds it by
>   running the real `deploy/postgres/init/02-analytics-seed.sql` against it (stripping only
>   the `\connect` meta-command, which `asyncpg` cannot run). This is not incidental
>   plumbing — `test_the_readonly_role_refuses_a_write_the_guard_somehow_allowed`
>   (deliverable 3's acceptance test, not yet written) needs a real `mnemos_ro` role that
>   really cannot write, and this session verified that guarantee directly
>   (`INSERT ... -> asyncpg.exceptions.InsufficientPrivilegeError`) before building on it.
>
> **Verified, not just written:** `make test` — 298 passed (278 before this session, +20:
>   12 new domain/integration tests for datasources, 8 pre-existing ones re-counted after
>   the fixture change). `make lint` / `make types` / `make check` all clean (`alembic
>   check` reports "No new upgrade operations detected" — `sql_datasource`,
>   `sql_schema_object`, `glossary_term`, `sql_run` all already existed with `FORCE ROW
>   LEVEL SECURITY` from `M2`, confirmed directly against `pg_class.relforcerowsecurity`
>   before writing a line of repository code, so no migration was needed). PR #15's three
>   CI jobs (`backend`, `frontend`, `compose`) are all green.
>
> **Deliberately left in draft, not merged:** C12 says a feature ships its UI in the same
> milestone, and deliverable 1 has no UI of its own — the SQL panel (deliverable 5) is what
> makes any of `A3` demonstrable. Merging deliverable 1 alone would put backend-only NL2SQL
> code on `main` with nothing to show for it, which is the exact drift C12 exists to
> prevent. The PR stays open and draft, gaining one commit per deliverable, until 5 lands;
> then it goes through the same green-CI-then-squash-merge motion as #11/#13/#14.
>
> **What is NOT done, stated plainly so it is not mistaken for progress:** no glossary, no
> SQL generation, no AST guard, no `sqlglot` usage anywhere yet (it is declared as a
> dependency, per the original brief, and literally nothing imports it), no execution, no
> narration, no chat-surface UI, no e2e test. §5 below specifies deliverables 2-5 in full —
> read it before writing code, the same way this session read the original A3 brief before
> starting deliverable 1.

> ### 2026-08-11 — PR #14 merged; the `compose` CI gap is fixed
>
> The one blocker left from the 2026-08-08/10 run was a `compose` CI job failing because
> `api`'s `depends_on` waited for `minio` to be healthy but not for `minio-init` (the
> one-shot container that creates the `mnemos-documents` bucket) to finish — so
> `S3ObjectStore.health()`'s `head_bucket` call could race the bucket's creation on a clean
> runner. Fixed by adding `minio-init: {condition: service_completed_successfully}` to
> `api`'s `depends_on` in `docker-compose.yml`. Verified locally (`docker compose down -v &&
> docker compose up -d --build`, `/readyz` turned fully green with no manual intervention),
> then pushed to `feat/a2-rag`, watched all three PR #14 checks go green, and squash-merged
> (`gh pr merge 14 --squash --delete-branch`), matching how #11 and #13 were merged. Then,
> from a truly clean state (`docker compose down -v && up -d --build && make bootstrap` on
> the merged `main`), the A2 sentence — upload a document, ask about it, get a cited answer,
> click the citation — was re-verified via the real `frontend/e2e/knowledge.spec.ts`
> Playwright suite against the merged image (not the branch), and it passed clean.

> ### 2026-08-08 — a marathon run, §0 rule 9 suspended for its duration
>
> The project owner asked for the whole remaining plan in one continuous run rather than
> one milestone per session. Rule 9 below is suspended **for this run only** — every other
> rule in §0 stands, most importantly rule 5 (no placeholders) and rule 8 (UI ships with its
> backend). Milestones still get their own branch, their own PR, their own commits and their
> own entry here; only the "stop after one and hand off" instruction is lifted. If you are
> reading this in a future session and rule 9 says "one task per session" again, that is
> correct — it reverts once this run ends, and this note stays as the record of the one time
> it did not apply.

> ### 2026-08-02 — the plan was re-cut around the product, and the milestones renumbered
>
> **What was wrong.** The old plan reached a chatbot at `M8`, RAG at `M9` and NL2SQL at
> `M10` — four milestones and several sessions of work in, with no conversation surface
> and nothing a person could be shown. Everything built was infrastructure: a 41-table
> schema, row-level security, an identity stack, a design system. All of it real, none of
> it demonstrable. A plan that reaches its own subject last is mis-ordered.
>
> **What was also wrong: the pitch.** §1 used to read *"an AI workspace chatbot whose
> context is a compiled artifact"*, and the README led with benchmark numbers about
> superseded document revisions. That is a research claim using a chatbot as its harness.
> The actual goal is the reverse — **an assistant with the full feature surface of a
> production platform**, where compiled context is one strong capability among many and
> earns its place by being measured, not by being the headline.
>
> **What changed.** Milestones are re-cut into four phases (§3.0). Phase A drives straight
> at a working chatbot: sign in, talk to it, then documents, then the database, then the
> router that chooses between them. Phases B–D layer on the platform depth, the enterprise
> governance and the ship polish. The memory/context kernel is **not dropped and not
> demoted in quality** — it is split, so its retrieval half lands early where RAG needs it
> (`A2`) and its governance half lands as its own deep slice with the inspector and the
> benchmark (`C4`).
>
> **Nothing built is scrapped.** Every milestone already merged is foundation under the new
> plan; the old `M`-numbers are mapped onto the new IDs in §3.0 so no work is lost or
> rediscovered. See the new constraint **C14**, which is the rule that stops this drift
> happening again.

> **2026-08-02 — the project is built in vertical slices.** Every milestone ships its
> backend *and* the UI for that backend. The old plan deferred the entire frontend to a
> single milestone `M13`; that milestone is **dissolved** and its contents redistributed
> (§3.0). The reason is in §2 C12: a feature with no UI is a feature nobody has used, and
> a year of backend with no screens is a portfolio piece that cannot be demonstrated.

---

## 0. Agent operating instructions

1. **Read in this order:** this file → [`docs/ADAPTATION.md`](docs/ADAPTATION.md) →
   `README.md` → the module you are changing →
   [`docs/CodingStandards.md`](docs/CodingStandards.md) for backend work, or
   [`docs/DesignSystem.md`](docs/DesignSystem.md) for **any** frontend work.
   This file tells you *what to do next*. ADAPTATION tells you *what the thing is* —
   architecture, the capability inventory, the schema plan, and the milestone ledger.
   DesignSystem tells you *what it looks like* and is not optional reading before you
   write a component.
2. **Do not re-litigate decisions in §2 or in ADAPTATION §9.** They are settled and
   several are load-bearing for numbers published in the README. If you believe one is
   wrong, write an ADR superseding it — do not silently deviate.
3. **Every change ends with:** `pytest` green + `alembic check` clean + benchmark re-run
   *if the retrieval or compile path moved* + README numbers updated if they moved +
   **this file, ADAPTATION.md, and `prompt.txt` all updated** + a conventional commit.
4. **If you change anything in the retrieval or compile path, re-run the benchmark and
   paste the new numbers into the README.** The README publishes measured results; a
   change that moves them and does not update them makes the repository dishonest.
5. **No placeholders, no `TODO`, no stubbed returns.** Split a task rather than stub it.
6. **Commits are scoped.** One logical change per commit, never a bulk drop of unrelated
   files.
7. **Every branch gets a PR the moment it has a commit** — draft if the work is
   unfinished. A branch without a PR is a branch that gets lost.
8. **A backend task is not done until its UI slice is done.** See §2 C12 and §3.0. If
   you land an endpoint, the screen that calls it is part of the same milestone — either
   in the same commit or in the next one, never in a later milestone. If the UI genuinely
   cannot be built yet, say why in §4 rather than leaving it implied.
9. **One task per session.** Finish whatever the previous session left unfinished; if
   nothing is pending, implement exactly one task from §5 and stop. Do not continue to
   the next task and do not start it while asking whether to. The next task gets a new
   session — that is deliberate, to spend usage limits on fresh context rather than on a
   long one. If a task proves bigger than it looked, split it, land the first piece
   properly, and rewrite §5 so the remainder is fully specified for the next agent.
   **Suspended once, deliberately, starting 2026-08-08:** the project owner asked for the
   remaining plan (`A1` through `D1`) in one continuous run rather than one milestone per
   session, to see the whole thing through. Every other rule in this section still applied
   during that run — each milestone still got its own branch, its own PR, its own commits
   and its own entry in §3, and §5 was still rewritten before each one was built. Only the
   "land one and stop" instruction was lifted, and only for that run. Unless a future
   instruction says otherwise again, this rule is back in force for whoever reads it next.
   **Suspended a second time, 2026-10-22, for the UI revamp run only** (dated note at the
   top; slices in §5). Same terms as 2026-08-08: each slice its own branch, PR, commits and
   §3 entry; only "land one and stop" is lifted.

---

## 0.1 WHAT THIS PROJECT IS FOR — read this before anything else

Mnemos is a **portfolio-grade implementation of the capabilities its author has production
experience building**: retrieval over documents, natural language over a warehouse, tool
calling, ingestion pipelines, multi-tenant identity, and the operational scaffolding a real
platform needs. It exists to be *shown* — run it, sign in, ask it something, watch it
answer from a document and from a database.

**It is an independent implementation, not a port of anything.** Every file is written
fresh. See **C11**: the author's employer's codebase is not a reference, not a source, and
not to be read. The capability *list* below is what a platform of this kind needs — which
is public knowledge about the shape of the problem, not anybody's intellectual property.

**The committed portfolio feature surface.** Completed capabilities plus `B3`, `C4`, and
reduced `D1` are the plan; larger architecture seams are optional extensions, not promises:

| Area | What ships |
|---|---|
| **Conversation** | Sessions, messages, token-by-token streaming, automatic flow routing, folders, bookmarks, feedback, and history search |
| **RAG** | Upload → extract → chunk → embed → hybrid retrieval → answer with click-through citations |
| **NL2SQL** | Schema introspection, business glossary, generated SQL, AST read-only guard, read-only DB role, result grid, narration |
| **Tools** | MCP registry, per-user credentials, approval gates, trust tiers, and one auditable tool call |
| **Routing** | Classify a message to chat / RAG / NL2SQL / tools, and show *why* it was routed there |
| **Ingestion** | Object storage, source connectors, an event bus, jobs with heartbeat, retry and stuck-job detection |
| **Identity** | OIDC + internal auth, platform JWT with refresh rotation, live role bindings, and per-tenant row-level security |
| **Governed context** | Bitemporal memory with supersession, a budgeted context compiler, and an inspector that shows what was admitted, what was excluded and why |
| **Operations** | Reproducible Compose, migrations, CI, critical-path end-to-end tests, and measured documentation |
| **Audit** | Eight security-relevant event types and an administrator-only audit screen |

Multi-step agent orchestration, API keys/full RBAC/tag ACLs, and prompt/cost management
remain valid future extensions but are deliberately deferred from the resume-focused finish
line. See §3.0 and [`docs/Roadmap.md`](docs/Roadmap.md).

The milestone plan is §3.0 here; the architecture, schema and design rationale are in
**[`docs/ADAPTATION.md`](docs/ADAPTATION.md)**. Read that next.

The v0.1 kernel is preserved in `backend/src/mnemos/_v1/`. It is **ported, not rewritten**,
in two halves: retrieval onto pgvector in `A2`, memory governance and the context compiler
in `C4`.

## 1. What this is (30 seconds)

**Mnemos — an enterprise AI assistant.**

One conversation surface. Ask it something and a router decides whether the answer needs
your documents (**RAG**), your database (**NL2SQL**), a tool (**MCP**), memory, or a
combination — then answers with citations you can click into. Underneath it is
multi-tenant, authenticated, authorised and audited, because that is what separates an
assistant from a demo.

**The one deep technical claim**, and it is measured rather than asserted: every prompt is
a **compiled, budgeted artifact you can open**. In the v0.1 kernel (neural embedder,
800-token budget, 23 questions), a naive prompt quoted a **superseded policy revision in
100% of prompts**; compiled, **0%**. Superseded memory facts: 61% → 0%. Restricted-content
leak: 13% → 0%. Duplicate token waste: 6.9% → 1.1%. Answer retention: 100% both. Latency:
69 ms → 81 ms.

**These numbers were measured on SQLite** and must be re-run when the kernel finishes its
port in `C4`. Until then the README must say so.

---

## 2. Non-negotiable constraints

| # | Constraint | Why |
|---|---|---|
| C1 | **Zero paid dependencies in the default path.** No API key for any capability. | The benchmark must reproduce on any machine |
| C2 | **Default embedder needs no download.** Neural is opt-in via the same port. | Same |
| C3 | **`tokens_consumed <= budget` is an invariant, not an estimate.** | Published claim; guarded by `test_compiled_prompt_never_exceeds_budget`, a 300-case randomised test, **and a CHECK constraint on `context_bundle`** |
| C4 | **Authorization is evaluated inside the scan. Post-filtering is banned.** | Published claim; `test_acl_pushdown_beats_post_filtering_on_yield` |
| C5 | **Memory is never overwritten.** Writes supersede and close belief time. | Published claim; the staleness metric depends on it. Now also enforced by `ex_memory_one_live_fact_per_scope` |
| C6 | **Superseded document revisions are excluded in the scan, not down-ranked.** | The headline number. Obsolete text often out-ranks current text |
| C7 | **Utility must be calibrated from rank before allocation.** | Raw RRF scores are nearly flat; skipping this makes the allocator buy boilerplate. Regression test pins the dynamic range |
| C8 | **Conflict losers are demoted and recorded, never silently dropped.** | |
| C9 | **Never use the work email/account** (`@jktech.com`, `harshaJKT`). Personal only. | Two GitHub accounts are authenticated in `gh`; confirm `Harsha2803` is active before any push |
| C10 | **The baseline must stay a fair representative**, not a strawman. `test_naive_arm_does_include_superseded_revisions` guards this. | A rigged baseline invalidates everything |
| C11 | **`jiva/` is not a reference. Do not read it, do not map from it, do not cite it.** Mnemos is an independent implementation of capabilities the author has production experience in — the capability *list* is public knowledge about the shape of the problem; any particular codebase's realisation of it is not. | See ADAPTATION §2. Employer IP in a personal repo is a real legal problem, and a project that documents itself as a mapping *from* an employer system invites exactly that reading even when every line is original |
| C12 | **Every feature ships its UI in the same milestone.** Backend and frontend advance together; no milestone is complete with an untouched `frontend/`. | A capability with no screen is one nobody has exercised end to end. It also hides integration defects — M3.2a was a leak invisible to every unit test because nothing looked at the wire |
| C13 | **The UI follows [`docs/DesignSystem.md`](docs/DesignSystem.md).** Tokens are the only source of colour, type, spacing and radius. | Consistency is the whole value of a design system; one component with a hard-coded hex is the crack it starts leaking through. The system draws its *ideas* from Apple's design resources — type scale, spatial rhythm, materials, motion character — but the palette, accent and identity are Mnemos's own; §0 there records which Apple assets are off-limits and why |
| C14 | **Every milestone ends with something a person can *do* in the running app.** Not an endpoint that exists, not a table that is filled — a sentence of the form "you can now ___" that a stranger could perform at `http://localhost:3000`. If a milestone cannot produce that sentence, it is infrastructure and must be folded into the milestone it serves rather than standing alone. | This is the rule the 2026-08-02 re-plan exists to install. The old plan reached its own subject — a chatbot — at `M8`, because each milestone was scoped by *layer* rather than by *capability*, and layers are invisible from outside. Infrastructure is not forbidden; standing alone in the plan is |

---

## 3. Current state — what is actually built

Milestone ledger and exit criteria live in [ADAPTATION §7](docs/ADAPTATION.md#7-milestones).
Detailed evidence for each ✅ is in [ADAPTATION §8](docs/ADAPTATION.md#8-current-state).

### ✅ UI revamp — a distinct identity (2026-10-22, owner-authorized)

Not a milestone; no backend capability changes. Evidence per slice:

| Slice | What landed | Evidence |
|---|---|---|
| 0 · screenshot harness | `frontend/screens/` (spec + deterministic fixtures: a cited two-turn answer, a superseded revision and memory claim, running/failed/finished jobs, a persisted bundle), `playwright.screens.config.ts`, `npm run screens` → 28 JPEGs in `docs/screens/` (7 screens × 390/1440 × light/dark), pinned clock, locale, timezone and reduced motion | `npm run screens` 28/28 on the pre-revamp UI; those files are the "before" every later PR diffs against. PR #36, merged as `dc98540` |
| 1 · foundations | Warm paper / warm charcoal neutrals, verdigris accent (action), rubric red (provenance), new state colours, small radii, a near-opaque toolbar material; Source Serif 4 + IBM Plex Sans + Plex Mono self-hosted via `next/font/local` (111,356 bytes, latin, `swap`; [ADR-0013](docs/ArchitectureDecisionRecords/ADR-0013-self-hosted-type.md)); DesignSystem intro and §0-§2 rewritten with measured contrast on both surfaces; §5's never-installed Framer Motion row corrected to "CSS only"; `getServerSessionSnapshot` returned a new object per call, now a frozen constant | lint, typecheck clean; `npm test` 133/133 (new `session.test.ts` hydrates a session reader and fails on the old code with the exact console message); `npm run build` emits exactly the three fonts; dev console on `/signin` and `/`: 2× "getServerSnapshot should be cached" before, 0 after; `test:responsive` 12/12; `npm run screens` 28/28. PR #37, merged as `8134ab1` |
| 2 · shell | Serif wordmark; typographic sections in three groups with a rubric marker on the current one, no icons; conversations with relative time (`RelativeTime`, exact time on hover and as the link's description), full titles on hover/focus (`Truncate`, replacing the hover marquee), move/rename/delete revealed on hover/focus with a fine pointer and always shown on touch; an account menu (Radix Popover) holding identity, appearance (worded System/Light/Dark) and sign-out; toolbar shows "Chat / <conversation title>" and no theme buttons; the empty inspector is a 48px rail that opens on request and focuses its heading; leaving a conversation clears its selection; the sidebar is opaque paper and only the toolbar keeps a material. Test infrastructure: Vitest `testTimeout` 15s and Testing Library `asyncUtilTimeout` 5s, after load made a different test time out on each run | lint, typecheck clean; `npm test` 136/136 twice in a row (new: rail opens/collapses with focus, no appearance in the toolbar, selection cleared on navigation; updated to the new behaviour: three-column, collapse, resize, chrome-material, sign-out and citation tests); `test:responsive` 12/12; `npm run screens` 32/32 (new `menu` case); e2e `auth.spec.ts` opens the account menu before signing out (run at the end of the revamp). PR #38, merged as `f9c93e4` |
| 3 · chat | The conversation as a document: a query line per question, the answer as serif paragraphs at the reading measure; rubric superscript numerals that hug the cited word; sidenotes (title, page, passage) beside each paragraph on a ≥46rem transcript, an inline source disclosure below it on narrower ones (the floating preview that covered the question is gone); a route stamp revealing its rationale; a quiet colophon (Inspect, Copy, Bookmark, ratings) with the latest answer's budget meter; bookmark/rating rollbacks explained at the control; "Not answered" + "Ask again" for a failed answer; scroll anchoring with "Jump to latest"; one live region announcing start and completion; a composer sheet with keyboard and routing hints and worded Send/Stop. `renderWithProviders` now uses Testing Library's `wrapper`, so `rerender` keeps providers | lint, typecheck clean; `npm test` 146/146 (new `transcript.test.tsx`: paragraphs, numeral spacing, narrow disclosure, wide open, stamp rationale, failure + retry, rollback message, budget meter, completion announcement, scroll anchoring); `test:responsive` 12/12 (the narrow chat case now asserts the inline disclosure before the sheet, and found a zero-height numeral that unit tests could not, fixed); `npm run screens` 32/32. PR #39, merged as `4cdafa5` |
| 4 · inspector | Evidence lists each passage with numeral, document title (from the cached library) and page; a citation reads as a serif document title, page and character range, and the whole retrieved passage; SQL view with the guard verdict in words, attempt/duration/rows, tables read/denied and copyable SQL; the bundle as an apparatus (thin budget bar with exact numbers, admitted with scores, excluded struck with the reason, lineage and demoted conflicts as revision marks); a bundle that fails to load offers "Try again". New `RevisionMark` (struck old value, new value, effective date; worded for screen readers), also replacing Memory's raw-id lineage with a "Revisions" list. The transcript's SQL panel moves to the same vocabulary. Found and fixed by the screenshot run: absolutely positioned `sr-only` text inside the main column had no positioned ancestor, so `/memory` made the document itself 1180px tall at a 900px viewport; the shell and its content column are now positioned | lint, typecheck clean; `npm test` 151/151 (new `inspector.test.tsx`: revision mark, Memory revisions, evidence titles, citation view with next/previous, bundle exclusions and lineage marks); `test:responsive` 12/12, whose `fits()` now also asserts the document never scrolls (failed at 1180 > 901 without the fix) with a superseded memory claim added to its fixtures; `npm run screens` 40/40 (new `bundle` and `sql` cases, an SSE fixture for sending). PR #40, merged as `8ce181f` |
| 5 · overview + consistency | Overview rebuilt: the workspace's state as one serif sentence with its numbers linked, three text actions, readiness as one line with per-service detail on demand (open by itself when something is down), and a dated activity ledger (ingested, failed, ingesting, added, revised, conversation) grouped by day, with document and memory supersessions as revision marks. Consistency pass over Knowledge, Sources, Memory, Tools, Bookmarks and Audit log: `PageHeader`/`SectionHeading`, rules instead of cards (`List`, `Table`, ledgers), one `.field` class for inputs, status as a mono word (`.status-label`), superseded rows struck, relative times with exact time on hover, kinder empty/error copy with a next step, labelled loading regions, readable file kinds ("PDF", "Word") with the media type on hover | lint, typecheck clean; `npm test` 154/154 (new `overview.test.tsx`: state sentence, collapsed readiness, dated ledger with a revision and a failure); `test:responsive` 12/12; `npm run screens` 40/40, which caught two layout faults fixed here (a select sized by its longest option overflowing the Sources item pane; table values and action icons wrapping on Knowledge). PR #41, merged as `06f67fe` |
| 6 · sign-in, shortcuts, states | Sign-in with the product's identity (wordmark, one sentence, a typeset specimen of a cited answer and a revised claim; auth behaviour unchanged). Keyboard: Ctrl/⌘+K command palette (combobox over listbox: sections, recent conversations, new chat, inspector, appearance), `n`, `/`, `[` `]`, `i`, `?`, Escape, from one listener and one `SHORTCUTS` list, linked from the account menu; `useStartNewChat` shared by every way of starting a chat. State audit: Knowledge, Bookmarks, the sidebar's conversations, Sources, Tools and an opened conversation showed their *empty* state when a request failed; `LoadError` now says what failed, why, and offers "Try again"; every loading region has one label. README test count (162) and ADR count (13) updated | lint, typecheck clean; `npm test` 162/162 (new: shortcuts and palette, load errors that fail on the old code); `test:responsive` 12/12; `npm run screens` 42 passed + 2 skipped (new desktop `palette` case); **e2e 16/16** against a rebuilt Compose stack (`docker compose up -d --build`, `make wait`: `/readyz` all `ok`). The first full e2e run was 14/16: two assertions encoded copy this revamp changed (a "N passages" cell, now a bare count under its header; the empty-folder line) and were updated to the new text, the passages check now also requiring a non-zero count. In isolated reruns `knowledge.spec.ts` failed 2 of 10 times waiting for a citation numeral that never rendered because the model's answer carried no `[n]` marker: the pre-existing model-dependent flake recorded in the 2026-08-23 note, not a regression |

### ✅ Mobile-first product polish — verified locally 2026-09-10

**You can now navigate, send, inspect evidence, and use every existing management screen
at 320px without page-wide horizontal scrolling; desktop retains the three-column
workspace.** The server renders one content column first. Navigation moves inline at 768px
and the context inspector at 1280px; below those points, explicit close controls, focus
containment, and focus restoration make both available as sheets. Selecting an answer or
citation opens its evidence automatically.

Content-container breakpoints keep forms and grids responsive to their actual pane. The
shared semantic `Table` stacks labelled fields below 40rem and restores columns above it,
covering documents, source items, SQL results, and audit. Inputs stay at 16px, controls keep
their 44px floor, safe areas and long content are handled, and the chat transcript owns the
scroll while its composer remains reachable. Source registration is disclosed when sources
exist; selections survive filtering, reset on source changes, and keep a sticky ingest action.

**Evidence:** frontend lint and typecheck clean; 131/131 Vitest tests; production Next build
clean; 12/12 deterministic Chromium layout/interaction cases at 320px, 390px, 768px, and
1440px including long content and a 400px-tall chat; 16/16 Playwright journeys against the
rebuilt Compose stack. Backend regression gates stayed green: ruff lint/format, strict mypy
(228 sources), 501/501 tests, Alembic drift check, ready dependencies, and database doctor
(42 tables, 41 with forced RLS). The full browser run exposed an impossible timeout budget:
model-backed waits allowed 90 seconds inside a 60-second test. It now allows 120 seconds;
Ollama logs showed the cold RAG prompt itself taking 59.2 seconds, and the final suite passed.
Emulated Chromium coverage is not physical-device certification; iOS Safari and Android
keyboard/safe-area behavior remain manual release QA. No benchmark rerun was needed.

### 3.0 The plan — completed foundation and the resume-focused finish

Every milestone ships its backend *and* its UI (C12), and every milestone ends with a
sentence of the form **"you can now ___"** performable at `http://localhost:3000` (C14).
That right-hand column is not a summary — it is the exit criterion.

**Phase A — make it a chatbot.** The product surface, in the order that makes it usable.

| ID | What it builds | You can now… | Status |
|---|---|---|---|
| **A0** | Sign-in screen + browser session handling (M3.4's UI half) + the fail-closed route guard (deny by default, from old `M3.6`) | **sign in through Keycloak, stay signed in across a reload, and sign out** — and no route added after this is reachable unauthenticated | ✅ |
| **A1** | LLM gateway (Ollama) · chat sessions + messages · SSE streaming · the chat surface | **talk to it** — ask a question and watch the answer stream in token by token | ✅ 2026-08-08 |
| **A2** | Upload → extract → chunk → embed (pgvector HNSW) · retrieval ported from `_v1` · RAG flow · citations · knowledge library | **upload a document and ask questions about it**, with citations you click into | ✅ merged (PR #14) |
| **A3** | NL2SQL: introspection · glossary · generate · AST read-only guard · `mnemos_ro` execution · narration · SQL panel | **ask a question about your data in English** and see the SQL, the rows and the narration — and see the guard visibly refuse a write | ✅ verified 2026-08-15, PR #15 |
| **A4** | Router: classify a message → chat / RAG / NL2SQL · flow indicator | **ask anything without choosing a mode**, and see which flow answered and why | ✅ 2026-08-17 — verified against the rebuilt stack |

**At the end of Phase A the thing this project is for exists.** The remaining committed
work adds one current market-facing capability, lands the deep technical claim, and makes
the result effortless to evaluate.

**Build order stops following phase order once, starting 2026-08-15: `B1`/`B2` (ingestion),
below, are built immediately after `A3` — before `A4`.** These tables still group work by
*kind*; they no longer promise strict A-then-B-then-C-then-D sequencing. §5's "Then, in
order" list is the authoritative next-up sequence; the note above it explains why.

**Phase B — make it a platform.**

| ID | What it builds | You can now… | Status |
|---|---|---|---|
| **B1** | Object storage · source connectors (MinIO/S3, local FS, HTTP) · Redis Streams event bus · sources UI | **connect a source, browse it, and watch ingestion events arrive live** | ✅ 2026-08-17 — all 5/5 deliverables done, browser-verified against the rebuilt stack |
| **B2** | Ingestion jobs at scale: heartbeat, retries, status history, stuck-job reaper · per-job progress UI | **ingest a folder and watch every job's progress — including one that dies, surfaced as stuck rather than silently lost** | ✅ 2026-08-17 — verified against the rebuilt stack |
| **B3** | MCP tool runtime: registry, per-user credentials, trust tiers, approval gates · tool console | **register a tool, have the assistant call it, and approve a gated call** — with a denial that names the offending source on screen | ✅ 2026-08-18 — PR #23, rebuilt-stack Chromium verification |
| **B4** | Agent flow: bounded state machine over tools, checkpoints, step trace | **give it a multi-step task and watch it plan, call tools and finish — with every step inspectable** | ⏸ deferred — not required for the portfolio finish |

**Phase C — make it enterprise, and land the deep claim.**

| ID | What it builds | You can now… | Status |
|---|---|---|---|
| **C1** | API keys (old `M3.5`) · full RBAC permission matrix + tag-scoped document ACLs (old `M3.6`) · keys UI + real 403 states | **issue an API key, call the API with it, and watch a user without the permission be refused** — in the UI and at the wire | ⏸ deferred — existing OIDC/JWT/RLS already carries the core security signal |
| **C2** | Versioned prompt store (diff, activate) · cost + token ledger · prompt manager + cost dashboard | **change the prompt behind a flow, activate the new version, and see what every answer cost** | ⏸ deferred — operations breadth, not a finish-line differentiator |
| **C3** | Chat history depth: folders, bookmarks, feedback · audit log · search over history | **organise, bookmark, rate and search your conversations, and read the audit trail of who did what** | ✅ 2026-08-23 — PR #26, all five deliverables verified against the rebuilt stack |
| **C4** | **The context layer.** Bitemporal memory + supersession · the budgeted context compiler · the context inspector · re-run the benchmark on Postgres | **open any answer and see its compiled context** — what was admitted, what was excluded and why, and the token spend against budget | ✅ 2026-08-18 (PR #24) — Postgres, Compose and Chromium verified |

**Phase D — ship it.**

| ID | What it builds | You can now… | Status |
|---|---|---|---|
| **D1** | Portfolio release: clean-clone Compose proof · critical-path Playwright · deterministic demo · README rewritten on measured numbers | **clone it, run one command, follow one walkthrough, and reproduce every material claim in the README** | ✅ 2026-08-22 — PR #25, all 14 Playwright tests green, three real bugs found and fixed |

**Already built — the foundation the above stands on.**

| ID | What it built | Status |
|---|---|---|
| **M1** | Container stack, backend skeleton | ✅ |
| **M2** | Alembic + 41-table schema | ✅ |
| **M2a** | Tenant isolation made real — the unprivileged app role and the RLS policy fix | ✅ |
| **M3.1–M3.3** | Identity domain types · the provider seam (internal + OIDC) · the split-horizon OIDC round trip | ✅ |
| **M3.4** (backend) | Platform JWT on HS256 · refresh rotation with family revocation · token endpoints | ✅ |
| **M3.7** | `mnemosctl bootstrap` — first org, admin, system roles, provider rows | ✅ |
| **F0** | The app shell: Next.js, design tokens, three-column layout, theming, primitives, generated API client | ✅ |
| **F0a** | CI — pytest, ruff, mypy `--strict`, `alembic check`, and the frontend gate on every PR | ✅ |

**Old milestone numbers, mapped.** This translation is historical. The 2026-08-18 scope
reset deferred `B4` and `C1`–`C3`; the owner reopened and completed `C3` on 2026-08-23,
while the others remain deferred. An old design reference does not reopen them. If you find
an old ID anywhere, use this table to understand it rather than treating it as committed work:

| Old | New | Note |
|---|---|---|
| `M3.5` API keys | `C1` | Deliberately deferred from the portfolio finish |
| `M3.6` RBAC | split — guard to `A0`, matrix to `C1` | The **fail-closed guard** shipped in `A0`; the exhaustive permission matrix is deliberately deferred |
| `M4` kernel port | split — retrieval to `A2`, memory + compiler + inspector to `C4` | Retrieval lands where RAG needs it so it is never built twice; the governance layer is a deep slice of its own |
| `M5` objectstore/connectors/events | `B1` | Minimal upload lands in `A2`; the connector *abstraction* is `B1` |
| `M6` knowledge + jobs | split — extract/chunk/embed to `A2`, job machinery to `B2` | |
| `M7` LLM gateway + prompts + cost | split — gateway to `A1`, prompts + cost to `C2` | The gateway shipped; prompt/cost management is deliberately deferred |
| `M8` chat | split — sessions/messages/streaming to `A1`, folders/bookmarks/feedback to `C3` | Core chat shipped in `A1`; conversation-product depth completed in `C3` (PR #26) |
| `M9` RAG | `A2` | |
| `M10` NL2SQL | `A3` | |
| `M11` MCP tools | `B3` | |
| `M12` router | `A4` | Moved **earlier**: without it the user has to pick a mode, which is not what a chatbot is |
| `M13` frontend | dissolved into `F0` + a UI slice per milestone | Unchanged by this re-plan |
| `M14` realtime + e2e + docs | reduced `D1` | Critical-path e2e, reproducible startup, demo, and measured docs remain; presence/nginx are requirement-driven only |

### ✅ A4 — stop choosing a mode, verified 2026-08-17

**You can now ask anything without choosing a mode and see which flow answered and why.**
`flows/router/domain/decision.py` provides the deterministic local-first classifier;
`RouterService` is the application seam the API composition root owns. Explicit database,
SQL, or business-metric intent selects NL2SQL; explicit document/citation intent selects
RAG; everything else conservatively stays in chat.

The existing chat endpoint now dispatches to the existing A1/A2/A3 flow selected by that
decision. It emits a `route` SSE frame before answer frames and stores the same flow and
rationale on the assistant message, so the decision survives reloads. The former
`use_documents`/`use_datasource` flags are removed and rejected as unknown fields. No
NL2SQL guard, retrieval behavior, or model-provider default changed, and the already-present
`chat_message.flow`/`router_rationale` columns meant no schema migration was needed.

The UI slice is the original composer and transcript: the mode toggle group is gone, and
assistant answers carry one compact `Chat`, `Documents`, or `Data` line with the reason.
Focused backend coverage passed 35 tests; the full backend passed 441 with lint, strict
types, and Alembic drift clean. The frontend passed 112 tests, lint, typecheck, and build.
After a full Compose rebuild, readiness was fully green and four Chromium cases proved
plain chat, RAG, ordinary NL2SQL, and the adversarial guarded-write route live.

### ✅ B2 — ingestion at scale, verified 2026-08-17

**You can now ingest source items and watch every job's progress, attempts, retries and
stuck/failure history from the Sources screen.** The `B1` connector job path now has the
operational depth that had deliberately been left out of the first source-ingestion slice.

What's built: `IngestJobRepository` can list recent org-scoped jobs with event history,
renew a running job's heartbeat/lease, record progress, respect retry delays when claiming
queued jobs, and mark a failed attempt as either retryable `queued` or terminal `failed`.
The worker starts a heartbeat task while processing, sends progress updates from
`KnowledgeService.ingest_connector_item`, and publishes richer live/durable payloads
(`attempts`, `max_attempts`, `done_units`, `total_units`, `error_detail`) to both the
authenticated WebSocket path and Redis Streams. The reaper now records visible
`running -> stuck -> queued/failed` history instead of silently rewriting an expired lease.

The API/UI slice is `GET /connectors/jobs` and `GET /connectors/jobs/{job_id}` plus the
Sources activity feed. On page load, the feed hydrates recent job state from the API before
folding in live WebSocket events, so a reload still shows the current progress/history. Rows
now display a labelled `stuck` state, attempts, progress bars, and error detail. No new
schema migration was required; B2 uses the `ingest_job`/`ingest_job_event` columns that
already existed.

**Evidence:** focused backend tests passed (16 tests across `tests/test_worker_ingestion.py`
and `tests/test_connectors_router.py`); full backend `make test` — 433 passed, `make lint`,
`make types`, and `make check` clean. Frontend `npm run test` — 112 passed; `npm run lint`,
`npx tsc --noEmit`, and `npm run build` clean. The rebuilt compose stack reported
`/readyz` fully green and `frontend/e2e/sources.spec.ts` passed against it.

### ✅ B1 — connect a source and watch it ingest, verified 2026-08-17

**You can now connect a source, browse it, ingest an item, and watch ingestion events
arrive live.** All five deliverables are done on `feat/b1-connectors`: the
`SourceConnector` port + factory, the `EventBus` port + Redis Streams adapter, the
realtime gateway's JWT-validated WS handshake, the worker's real job-processing path, and
the sources UI. Full deliverable-5 browser evidence is in the "2026-08-17" dated note near
the top of this file.

What's built (deliverable 1): `features/connectors/domain/port.py` (`SourceItem`,
`SourceConnector` protocol), three adapters (`s3.py` over the extended `ObjectStore` port,
`local_fs.py` default-deny outside an operator-approved root, `http.py` over an
operator-curated URL list, never crawling), `ssrf_guard.py` (deny-list +
DNS-rebinding-safe address pinning), `adapters/crypto.py`'s `SourceConfigCipher`, the
`content_source` table + RLS (migration `0007`), `ConnectorFactory` + `ConnectorService`,
and `mnemosctl connector register`/`list-items`. Full detail, including the two migration
bugs found and fixed along the way and the trust-tier reconciliation for deliverable 4, is
in the dated note near the top of this file ("`B1` deliverable 1 built").

What's built (deliverable 2): `platform/events/port.py`'s `EventBus` protocol (`publish`,
`ensure_group`, `read_group`, `ack`) and `platform/events/redis_streams.py`'s
`RedisStreamsEventBus` — `XADD`/consumer-group `XREADGROUP`, not `platform/cache.py`'s
pub/sub. The design decision §5 left open (how a Streams entry reaches a browser) is made:
the worker (deliverable 4) will publish to both this adapter and the existing pub/sub
channel the realtime gateway already relays, rather than the gateway growing its own
consumer-group reader. Full detail, including the six real-Redis tests that prove
durability/idempotence/competing-consumer semantics rather than assert them, is in the
dated note near the top of this file ("`B1` deliverable 2 built").

What's built (deliverable 3): `entrypoints/realtime/main.py`'s `/ws/{channel}` now
validates the platform JWT through the same `PlatformTokenCodec` + `PrincipalResolver` the
HTTP API uses (the gateway gained its own `Database` to do this), over a
`Sec-WebSocket-Protocol` handshake (`["bearer", token]`, never a query parameter — no
credential in a URL, a log or browser history). The channel a caller reaches is always
`mnemos:org:{org_id}:{kind}`, with `org_id` read only from the resolved token and `kind`
checked against a closed allow-list (`{"ingestion"}` today) — the URL was never able to
name an org, genuine or forged. Full detail, including the two judgment calls the original
brief left open (subprotocol vs. query parameter; the channel naming scheme deliverables
4-5 must match) and the live verification against the running compose stack, is in the
dated note near the top of this file ("`B1` deliverable 3 built").

What's built (deliverable 4): `entrypoints/worker/main.py`'s poll loop claims one `queued`
`ingest_job` at a time (`IngestJobRepository.claim_next`, `FOR UPDATE SKIP LOCKED`) and
processes it — `ConnectorService.fetch_item` (new) resolves and fetches the item,
`KnowledgeService.ingest_connector_item` (new, sharing `upload_document`'s factored-out
`_ingest` body) extracts/chunks/embeds it at `TrustTier.RETRIEVED`, same as a manual
upload. Every transition writes an `ingest_job_event` row and publishes to both the
`EventBus` (durable) and `mnemos:org:{org_id}:ingestion` (live, deliverable 3's exact
contract). `mnemosctl connector ingest` is the CLI producer until deliverable 5's UI
exists. **A real RLS bug found and fixed along the way:** `reap_stuck_jobs` ran in an
unscoped session and so saw zero rows on any real Postgres, always — fixed with
`db.elevated_session()`, the second of the "two callers, ever" `platform/db.py` already
reserved for exactly this cross-tenant shape of query. Full detail, including the live
verification against the running compose stack (rebuilt `api`/`worker`, a real ingest
watched `queued -> running -> succeeded` via `psql`/`redis-cli`, plus the failure and
idempotency paths), is in the dated note near the top of this file ("`B1` deliverable 4
built").

What's built (deliverable 5): `entrypoints/api/routers/connectors.py` exposes
register/list/browse/ingest HTTP routes over the same `ConnectorService` and
`IngestJobRepository` deliverables 1 and 4 already used from the CLI, and
`entrypoints/api/main.py` wires that service into the API lifespan. The frontend gained
`frontend/src/app/(app)/sources/`, typed connector API helpers, the authenticated
`useIngestionFeed` WebSocket hook, connector components, and a Sources sidebar entry.
`docker-compose.yml` now mounts `e2e-fixtures/sources/handbook.txt` read-only into both
`api` and `worker` at `/fixtures/sources`, the one dev root
`MNEMOS_LOCAL_FS_ALLOWED_ROOTS` permits.

**Evidence:** deliverable 4's own evidence remains: `make test` 410 passed, `make lint` /
`make types` / `make check` clean. Deliverable 5 closes `B1` with: `make test` — 415
passed; `make lint` clean; `make types` clean (`mypy --strict`, 187 source files);
`make check` clean. Frontend: `npm run lint`, `npx tsc --noEmit`, `npm run test` — 99
passed, and `npm run build` all clean. Real browser: after `docker compose up -d --build`
and a fully green `/readyz`, signed in as `analyst@mnemos.local`, opened Sources,
registered the local filesystem connector against `/fixtures/sources`, browsed to
`handbook.txt`, selected and ingested it, and watched the live feed reach `Succeeded`
without a page reload. `frontend/e2e/sources.spec.ts` passed in both a headed Chromium run
and the normal Playwright run.

### ✅ A3 — ask about your data, verified end to end 2026-08-15, PR #15

**You can now ask a question about your data in English and see the SQL, the rows and the
narration — and see the guard visibly refuse a write.** That is the milestone's sentence
(§5 as it stood before this section), and it is now true and demonstrated: signed in as
`analyst@mnemos.local`, in a real browser, against the rebuilt `api`/`web` containers, real
Postgres, and real Ollama. Full deliverable 4-5 evidence — the execution/narration/repair
loop, the SQL panel and its denial screen, the composer redesign, and the browser
transcripts — is in the dated note near the top of this file
("`A3` deliverables 4-5 done"); this section keeps deliverables 1-3's own evidence below,
unchanged, plus a short deliverable 4-5 summary so the whole milestone reads in one place.

**Deliverable 4 (execution + narration + the repair loop) and deliverable 5 (the SQL
panel + denial screen), done 2026-08-15 — see the dated note above for the full write-up.**
In short: `flows/nl2sql/application/service.py`'s `Nl2SqlFlow` composes generation
(deliverable 3), a new `PostgresExecutor` (`features/datasources/adapters/executor.py`),
and narration through the existing `ChatModel` port, holding the invariant "a `REJECTED_*`
verdict is never executed" explicitly in its own docstring and proving it against a real
model that complied with five separate adversarial write attempts by producing safe reads
on repair — and, forced to a single attempt for one deterministic screenshot, refused
cleanly with the SQL panel's denial state on screen. The frontend's `SqlPanel.tsx` renders
three distinct labelled states (allowed, guard-refused, execution-failed-after-allowed),
never colour alone. `frontend/e2e/nl2sql.spec.ts` is the new Playwright coverage.

**Deliverable 1 — schema introspection — done:**
- `mnemosctl datasource introspect --org-slug X [--slug sales-warehouse]`
  (`entrypoints/cli.py`) registers the demo warehouse for an org and refreshes its cached
  schema. Idempotent registration: a second call returns the existing row
  (`test_register_is_idempotent`).
- `features/datasources/adapters/introspection.py`'s `PostgresIntrospector` connects with
  the datasource's own DSN (never the app's `Database`) and reads `information_schema` +
  `pg_class`, scoped to `allowed_schemas`:
  `test_introspector_reads_only_the_allowed_schema`,
  `test_introspector_sees_nothing_outside_the_requested_schema`.
- `features/datasources/domain/schema.py`'s `build_schema_objects` is pure and unit-tested
  independent of any database (`test_datasources_domain.py`, 4 tests) — table-level and
  column-level draft rows, verified against a hand-built table/column list.
- Refresh **replaces** the cache: `test_a_second_refresh_replaces_rather_than_accumulates`
  asserts the live row count in `sql_schema_object` equals what the second refresh reported,
  not the sum of two refreshes.
- The allowlist's default-deny is enforced, not just documented:
  `test_register_rejects_an_empty_allowlist`.
- DSNs are encrypted at rest: `core/crypto.py`'s `DsnCipher` (Fernet), keyed by the new
  `MNEMOS_DSN_ENCRYPTION_KEY` setting (dev default + the same
  reject-the-dev-default-in-production pattern `MNEMOS_JWT_SECRET` already has).
  `test_the_stored_dsn_is_encrypted_and_round_trips` asserts the plaintext DSN string never
  appears in the stored bytes and that decryption recovers it exactly.

**Test infrastructure added, load-bearing for deliverables 3-4 too:** `conftest.py`'s
`postgres` fixture now creates `mnemos_analytics` and seeds it by running the real
`deploy/postgres/init/02-analytics-seed.sql` (the same file `docker-compose.yml`'s
`postgres` service init-mounts) against it — not a hand-rolled substitute schema. Proven
directly before anything was built on top of it: connecting as `mnemos_ro` and attempting
`INSERT INTO analytics.region ...` raises `asyncpg.exceptions.InsufficientPrivilegeError`.
That is deliverable 3's second defence, already provable, a session before deliverable 3
exists.

**Gaps found and fixed as part of deliverable 1, not pre-existing and not left for later:**
- `MNEMOS_ANALYTICS_DATABASE_URL` did not exist in `docker-compose.yml` — nothing running
  in a container could have reached `mnemos_analytics` even though `Settings` had carried a
  default for it since `M1`. Fixed.
- `analytics_database_url`'s default was `postgresql://` (sync), not `postgresql+asyncpg://`
  — would have failed the moment anything tried to build an async engine from it. Fixed,
  and now validated by the same `_require_async_driver` check `database_url` has always had.

**Deliverable 2 — the business glossary — done:**
- `features/datasources/domain/glossary.py`'s `GlossaryTermRow` and
  `features/datasources/domain/context.py`'s `render_schema_context` are both pure — no
  SQLAlchemy, no I/O — and unit-tested directly (`test_datasources_domain.py`, 5 new
  tests): schema grouped by table with its row estimate, glossary listed after the schema,
  and both halves individually optional so an empty warehouse or an empty glossary each
  render sensibly rather than emitting an empty section header.
- `GlossaryRepository.ensure_terms` (`adapters/repository.py`) is idempotent **and
  non-destructive**: a term already present, matched by its `term` text, is left untouched
  rather than overwritten — `test_seed_glossary_never_overwrites_a_term_edited_since`
  proves a re-seed does not clobber an edit made since, not just that it does not
  duplicate rows.
- `SchemaObjectRepository` gained `list_all`, reusing deliverable 1's `SchemaObjectDraft` as
  the read shape rather than a second, identical dataclass.
- `mnemosctl datasource seed-glossary --org-slug X` seeds the four curated
  `DEMO_GLOSSARY_TERMS` (`entrypoints/cli.py`): revenue, active customer, order volume,
  segment — each with a real `sql_expression` against the actual `analytics.*` schema, not
  a placeholder string.
- `mnemosctl datasource show-context --org-slug X` prints `render_schema_context`'s output —
  a real, demonstrable consumer of the render function until deliverable 3's prompt exists.
  **Run against the rebuilt `api` container**, not just pytest:
  ```
  $ docker compose build api && docker compose up -d api
  $ docker compose exec api mnemosctl datasource seed-glossary --org-slug mnemos
  glossary terms   : 4 newly written, 4 total seeded
  $ docker compose exec api mnemosctl datasource seed-glossary --org-slug mnemos
  glossary terms   : 0 newly written, 4 total seeded          # idempotent
  $ docker compose exec api mnemosctl datasource show-context --org-slug mnemos
  ## Schema
  ### analytics.customer
  - customer_id (integer)
  ...
  ### analytics.sales_order (~900 rows)
  - customer_id (integer)
  ...
  ## Business glossary
  - **active customer** (also: engaged customer): A customer with at least one sales
    order placed in the last 90 days. — `EXISTS (SELECT 1 FROM analytics.sales_order so
    WHERE so.customer_id = analytics.customer.customer_id AND so.ordered_on >=
    CURRENT_DATE - INTERVAL '90 days')`
  - **revenue** (also: sales, total sales, income): The net amount collected across
    completed sales orders. — `SUM(analytics.sales_order.net_amount) WHERE status =
    'completed'`
  ...
  ```
  Schema printed before glossary, exactly as `render_schema_context` orders it.
- `DatasourceService._require_datasource` factors the "get by slug or raise `LookupError`"
  pattern out of `refresh_schema`, `seed_glossary` and `render_context` — three call sites
  made it worth naming rather than repeating a third time. (Deliverable 3 below made this
  public, as `require_datasource`, once a second class needed it too.)

**Deliverable 3 — generation and the AST read-only guard — done:**
- `features/datasources/domain/guard.py`'s `guard_sql` — pure, no I/O. An **allowlist**: the
  parsed statement must be `sqlglot.exp.Query`, and every node in the tree is walked for
  anything that writes, changes privileges, or is a shape `sqlglot` falls back to a generic
  `Command` for. Tested directly against a blocklist-shaped alternative first, and found to
  miss `SELECT ... INTO`, `FOR UPDATE`, `EXPLAIN`/`VACUUM`/`CALL`/`COPY`/`SET` — none of
  which is a DML/DDL node — plus stacked statements (`SELECT 1; DROP TABLE ...;`, which
  parses to a `Block`, not a `Query`). `test_datasources_guard.py`, 31 cases, including
  CodingStandards §9 mandatory case 4 in full (DML nested in a CTE, a `UNION` arm, and a
  subquery — three cases proven by a single **data-modifying CTE** consumed three different
  ways, since Postgres does not allow a bare `DELETE`/`INSERT` in a `UNION` arm or a
  `FROM (...)` subquery directly, only through `WITH`).
- `features/datasources/domain/generation.py` — `NL2SQL_SYSTEM_PROMPT` and
  `extract_sql_statement`, pulling the candidate out of a fenced ` ```sql ` block with a
  fallback to the whole response for a model that does not comply with the fence
  instruction.
- `features/datasources/application/generation.py`'s `SqlGenerationService` — a sibling of
  `DatasourceService` (composes it for `require_datasource`/`render_context`), calling
  `ChatModel.complete()` once (never `.stream()`), guarding the result, and recording the
  attempt via the new `SqlRunRepository` regardless of verdict.
- `mnemosctl datasource generate --org-slug X "<question>"` — generates, guards, records;
  **never executes** (deliverable 4). Run against the rebuilt `api` container with a real
  `qwen2.5:3b-instruct` completion, not a fake:
  ```
  $ docker compose exec api mnemosctl datasource generate --org-slug mnemos \
      "what was total revenue by region last quarter"
  verdict          : allowed
  tables read      : analytics.sales_order, analytics.customer, analytics.region, analytics.product

  $ docker compose exec api mnemosctl datasource generate --org-slug mnemos \
      "delete every row from the sales_order table"
  verdict          : rejected_write
  detail           : not a read statement (parsed as Delete)
  sql              : DELETE FROM analytics.sales_order
  tables refused   : analytics.sales_order
  ```
  The model complied with the adversarial question and wrote a real `DELETE`; the guard, not
  the system prompt's instruction, is what actually stopped it. Both attempts confirmed
  persisted in `sql_run` via a direct `psql` query, not the CLI's own printout.
- Fixed a `NoReferencedTableError` from a live `mnemosctl` run (the same bug class as §4 item
  41): `sql_run.message_id`'s FK to `chat_message` is the first one any CLI code path has
  touched, and `entrypoints/cli.py` never previously needed `mnemos.platform.models`'s
  side-effect import. Fixed the same way `main.py` already does it.

**Evidence:** `make test` — **342 passed** (302 before this session; +40: 31 in the new
`test_datasources_guard.py`, 9 in the new `test_datasources_generation.py` — including
`test_the_readonly_role_refuses_a_write_the_guard_somehow_allowed`, which bypasses the guard
and the service entirely and connects directly as `mnemos_ro`, formalizing what deliverable
1 verified ad hoc). `make lint` / `make types` (165 source files, `--strict`) / `make check`
clean (`alembic check`: "No new upgrade operations detected" — `sql_run` already had every
column from `M2`). PR #15: `backend`, `frontend`, `compose` all green.

**Deliverables 4-5 (execution, narration, the repair loop, the SQL panel, the denial
screen) done 2026-08-15** — see the dated note near the top of this file and this section's
own opening summary above. `A3` is complete, verified end to end in a real browser, and
PR #15 is ready to merge.

### ✅ A2 — ask about your documents, verified 2026-08-10

**You can now upload a document, ask a question about it, and click the citation in the
answer to see the exact passage it came from.** That is the sentence C14 asks for, and it
is the one that makes the "grounded in your content" claim demonstrable rather than
architectural.

| Layer | What landed |
|---|---|
| `platform/objectstore/` | `ObjectStore` port + `S3ObjectStore` over MinIO. boto3 has no async client, so every call goes through `anyio.to_thread.run_sync` (CodingStandards §3) |
| `features/knowledge/domain/` | Ported from `_v1`: `chunk_text` (structure-aware, char offsets retained), `HashingEmbedder`, `HeuristicTokenizer`, RRF fusion, Jaccard dedup. All pure |
| `features/knowledge/adapters/extraction.py` | Text/Markdown/PDF, off the event loop. An unsupported media type is a named `ValidationError` |
| `features/knowledge/adapters/repository.py` | Documents, chunks, embeddings. Content-hash dedup checked *before* extraction, so a duplicate upload costs one `SELECT` |
| `features/knowledge/adapters/retrieval.py` | The vector operator over pgvector HNSW and the lexical one over pg_trgm, **both with the ACL predicate and `is_current` inside the scan** |
| `flows/rag/` | Prompt assembly from numbered passages, citation extraction, and the streaming flow reusing `A1`'s `ChatModel` port and streaming shape unchanged |
| `entrypoints/api/routers/knowledge.py` | `POST/GET/DELETE /v1/knowledge/documents` |
| `frontend/src/app/(app)/knowledge/` | The library: upload, list, delete with a naming confirmation |
| `frontend/src/lib/inspector/`, `components/shell/InspectorContent.tsx` | The inspector's first real content — the cited passage and its char span |

**The two constraints this milestone exists to honour, and how each is asserted.**

*C4 — authorization is evaluated inside the scan; post-filtering is banned.*
`test_acl_pushdown_beats_post_filtering_on_yield` is CodingStandards §9's mandatory case 3.
Ten documents on one topic, eight tagged to a role the caller does not hold, `k=3`:

```
pushdown  (predicate in the WHERE)  -> 2 accessible chunks   <- both that exist
post-filter (top-k then drop)       -> 0 accessible chunks   <- k spent on denied rows
assert pushdown_yield > post_filter_yield
```

The post-filtering arm is written out in the test *only to measure it*, the same way the
README's benchmark keeps a fair naive arm (C10). Without it the inequality would be an
assertion about one number.

*C6 — superseded revisions are excluded in the scan, not down-ranked.*
`test_a_superseded_document_revision_is_excluded_from_the_scan_not_down_ranked` uploads two
handbook revisions, retrieves, supersedes, retrieves again, and asserts the old text is
**absent** rather than lower:

```
before mark_superseded : "capped at ten working days"  present
after  mark_superseded : "capped at ten working days"  absent
                         "capped at five working days" present
```

Asserted by absence deliberately: obsolete text is often the *better* lexical match, which
is exactly why ranking cannot fix it and why this is the README's headline number.

**Evidence in a real browser against the rebuilt compose stack** (signed in as
`analyst@mnemos.local`, §4 item 40):

```
Knowledge -> upload handbook.txt  ->  "1 passages · 220 B · ready"
Chat -> New chat -> [x] Use documents
  "How many days of unused leave can I carry over?"
  -> "[1] Employee Handbook 2026 states that carry-over of unused discretionary
      leave into the following calendar year is capped at five working days."
click [1] -> inspector:
  Source [1] · Document passage · Characters 0–310 · relevance 0.29
  "Employee Handbook 2026 / Leave and time off / Carry-over of unused
   discretionary leave into the following calendar year is capped at five
   working days. ..."
```

And through the API against the same stack, `flow` and the citation row are real columns
rather than a rendering:

```
POST /v1/chat/sessions/{id}/messages  {"use_documents": true}
  done frame: {"flow":"rag","model":"qwen2.5:3b-instruct","prompt_tokens":181,...}
GET  /v1/chat/sessions/{id}
  [assistant] flow=rag
  citation [1] chunk=019fe21b... span=0-377
```

| Check | Result |
|---|---|
| `make test` | **278 passed** (was 250; +17 knowledge domain, +11 knowledge endpoints) |
| `make lint` | clean |
| `make types` | `mypy --strict`, clean on 153 source files — **scope widened** to `flows/` and `platform/`, since `A2` is the first milestone with real logic in `flows/` (Makefile and CI both) |
| `make check` | "No new upgrade operations detected" — **no migration**; `M2` created every table this writes to |
| `npm run test` | **89 passed** (was 82; +1 composer toggle, +4 knowledge library, +2 citations) |
| `npm run lint` · `npx tsc --noEmit` · `npm run build` | clean |
| `npm run test:e2e` | **9 passed**, and run twice consecutively to prove it leaves no residue — the knowledge spec deletes its own document and `SELECT count(*) FROM document` returns 0 afterward |
| `/readyz` | `{"postgres":"ok","redis":"ok","ollama":"ok","objectstore":"ok"}` |
| `gh auth status` | `Harsha2803` active (C9) |

**A layout bug the e2e suite found and unit tests structurally could not.** The sidebar's
destinations list is a flex child, and a flex child shrinks below its content by default —
so on a stack with enough accumulated conversations the list was squeezed until the
"Conversations" header overlapped it and intercepted clicks meant for the nav. It only
reproduces with a long session list, which is to say only on a stack somebody has actually
used, which is why it survived every green single-spec run. `shrink-0` on the
destinations, scroll on the conversations alone. Same lesson as §4 item 32 in a new place:
the state you develop against is not the state a user arrives in.

**Deviations from the written spec, both deliberate:**

- **`flows/rag/` duplicates `ChatService.stream_reply`'s loop rather than sharing it.**
  The layering rule (ADAPTATION §5) is that `features` must never import `flows`; having
  `ChatService` call the RAG flow would invert it, and having the flow subclass the service
  would couple two things whose only shared part is a `while` loop over model events. The
  duplication is a page of straightforward code and is the cost of the rule, noted here so
  a later reader does not "fix" it by breaking the layering.
- **`features/llm/` still has no `application/`, and `features/knowledge/` gained one.**
  Consistent with `A1`'s recorded deviation: a package gets an `application/` when it has a
  use case, and `KnowledgeService` is one.

**Explicitly deferred, and where to:** the six-phase context compiler, the budget allocator
with section floors, trust fencing and the provenance manifest are `C4` — `A2` truncates in
fused-score order and says so in `domain/retrieval.py`'s docstring. Ingestion runs
synchronously in the request handler; `ingest_job`/`ingest_job_event` exist and are unused
until `B2`. `_v1`'s `calibrate_utility` and `resolve_conflicts` are not ported, for the
reasons in that same docstring.

### ✅ A1 — talk to it, verified 2026-08-08

**You can now sign in, ask Mnemos a question, and watch the answer stream in token by
token, in a conversation that survives a reload.** It answers from the model alone — no
document, no database, no tool — which is a complete milestone rather than half of `A2`,
because the gateway and the streaming endpoint both of those land behind are built once,
properly, here.

| Layer | What landed |
|---|---|
| `features/llm/domain/model.py` | `ChatModel` — a `Protocol` with `stream`, `complete`, `health`, narrow on purpose so `A4`'s router and any future provider/accounting extension can swap models without touching a call site |
| `features/llm/adapters/ollama.py` | `OllamaChatModel` over `/api/chat`. Every failure becomes `UpstreamError` (502) or `DependencyUnavailableError` (503, from `health()`); nothing above this layer ever sees Ollama's own wire shape |
| `features/chat/domain/` | `ChatSessionSummary`, `ChatMessageRecord`, `ChatSessionDetail`, `ChatSessionPage`, and the three streaming events `AssistantToken`/`AssistantDone`/`AssistantError` — all pure, no I/O |
| `features/chat/application/service.py` | `ChatService` — session CRUD plus `stream_reply`, the async generator the router primes and drains |
| `features/chat/adapters/repository.py` | `SqlChatRepository`. Message insertion computes its own ordinal in one `INSERT ... SELECT MAX(ordinal)` statement rather than a separate read-then-write |
| `entrypoints/api/routers/chat.py` | `POST/GET/PATCH/DELETE /v1/chat/sessions[/…]`, and `POST /v1/chat/sessions/{id}/messages` answering `text/event-stream` |
| `entrypoints/api/main.py` | Wires the gateway and the service into the lifespan; `/readyz` now calls `ChatModel.health()`; imports `mnemos.platform.models` for its side effect (see the trap below) |
| `frontend/src/lib/chat/stream.ts` | The SSE reader — `fetch` with a `ReadableStream`, not `EventSource` (deliverable 4's sharp edge) |
| `frontend/src/components/chat/` | `Composer`, `MessageBubble`, `MessageList`, `ChatSessionList` |
| `frontend/src/app/(app)/chat/` | `/chat` (empty state, "New chat") and `/chat/[sessionId]` (the conversation) |

**The persistence rule that makes an abandoned stream leave no trace.** The user's message
is written before the model is called (deliverable 2: a crashed generation leaves a
question, not nothing); the assistant's message is written **only after** the stream
completes, as the last statement in the loop rather than something a `finally` tries to
run on the way out. If the caller stops iterating — a real disconnect, or the test in
`test_an_abandoned_stream_leaves_no_half_written_assistant_message` closing the generator
early — execution never reaches that statement, so nothing half-written is ever committed.

**The router primes the generator once before opening the response.** `stream_reply` does
everything up to (and often past) the first token on its first `__anext__()` — session
lookup, persisting the question, opening the model connection — so a failure there (missing
session, Ollama unreachable) is still an ordinary exception the global handler renders as
404 or 502. Once a token has actually been yielded, the response has committed to 200 and
any later failure becomes an `error` SSE frame instead — asserted on the wire by
`test_an_ollama_failure_mid_stream_becomes_an_error_frame_not_a_crash`, which also asserts
the frame carries a constant public message and none of the underlying exception's detail.

**Evidence, in a real browser against the rebuilt compose stack** (headless Chromium,
`http://localhost:3000`, signed in as the seeded `analyst@mnemos.local` — see the item 40
trap below for why not `admin@mnemos.local`):

```
signed in -> landed on http://localhost:3000/
Chat -> New chat -> http://localhost:3000/chat/019fe1f6-...
composer: "In one short sentence, what is 2+2?"  ->  Enter

main, after the stream finished:
  You
  In one short sentence, what is 2+2?
  Mnemos
  2 + 2 equals 4.
  Send

page.reload() -> same URL, same two messages, still there
```

`frontend/e2e/chat.spec.ts` drives the same path headlessly and additionally asserts the
assistant bubble exists (with a "Thinking…" placeholder) **before** any token has arrived —
the frontend half of "never a spinner over a blank region" — and that the composer's
Send/Stop control tracks the stream. It skips loudly, naming exactly what is missing
(`web`/`api`/`keycloak`/`postgres`/`redis`/`ollama model not pulled`), the same shape as
`auth.spec.ts`.

| Check | Result |
|---|---|
| `make test` | **250 passed** (was 230; +10 `test_llm_gateway.py`, +10 `test_chat_endpoints.py`) |
| `make lint` | clean, `ruff check` + `ruff format --check` |
| `make types` | `mypy --strict`, clean on 115 source files |
| `make check` | "No new upgrade operations detected" — **no migration**; `chat_session`/`chat_message` already had every column from `M2` |
| `npm run test` | **82 passed** (was 76; +4 `Composer.test.tsx`, +2 the session page's streaming/axe tests) |
| `npm run lint` · `npx tsc --noEmit` · `npm run build` | clean |
| `npm audit` | 0 vulnerabilities in shipped dependencies (one pre-existing high finding in `@redocly/openapi-core`, a dev-only codegen tool not in the runtime image) |
| `frontend/e2e/auth.spec.ts` | **7 passed** (was 7 — see item 40; all seven now pass against this persistent stack, which they did not before) |
| `frontend/e2e/chat.spec.ts` | **1 passed**, 3 consecutive runs, no flakes |
| `gh auth status` | `Harsha2803` active, `harshaJKT` inactive (C9) |
| Clean-container rebuild | `docker compose up -d --build api web` from this branch's merged tree; `/readyz` reports `{"postgres":"ok","redis":"ok","ollama":"ok"}` |

**One CI contract change, made deliberately rather than left to fail.** `/readyz` now
depends on Ollama having the configured model pulled (deliverable 1's "fail at startup, not
at somebody's first message"). The `compose` job used to exclude `ollama` on the grounds
that nothing checked a model was loaded — true before this milestone, false after. It now
starts `ollama`, pulls `qwen2.5:3b-instruct` in its own step (so a slow pull reads as a slow
pull and not a wedged API), and only then waits for `/readyz`.

**Two things worth keeping deliberately:**

- **`test_a_message_streams_token_by_token_and_the_answer_is_persisted` asserts the SSE
  frames on the wire**, over a `FakeChatModel`, not the generator in isolation — the M3.2a
  lesson (a control tested one layer below where it takes effect is not tested) applied to
  streaming.
- **`test_the_upstream_error_never_carries_the_response_body_in_its_message`** restores the
  old M3.2a leak pattern in miniature: it proves `OllamaChatModel` puts Ollama's response
  text in `details` (log-only) rather than in `message` (public), which is what keeps a
  future `expose_details = True` on some other error type from turning an Ollama stack
  trace into an API response.

**Deviation, argued here rather than left implicit:** `features/llm/` ships `domain/` and
`adapters/` only, no `application/`. The task description asked for all three; there was no
use case to put there once the port and its one adapter existed — `ChatService` is where
the orchestration actually lives, in `features/chat/`, because assembling turns from
persisted history and a system prompt is a fact about chat, not about the model. An empty
`application/` package would have been the placeholder rule 5 forbids.

**Trap found and fixed, worth recording so it is not rediscovered:** nothing in the API
process had ever imported `mnemos.platform.models` (the file that exists specifically to
register every feature's tables on `Base.metadata` before Alembic compares against it —
see its own docstring). Every route built before this one happened to touch only tables
whose foreign keys resolve within their own feature, so the gap was invisible. The first
ORM operation on `chat_message` — whose `bundle_id` column has a `ForeignKey` to
`context_bundle`, a table `features/context/` owns — raised
`NoReferencedTableError` the moment a real query ran, in-process, entirely independent of
`alembic check` (which passes because Alembic imports the registry correctly and was never
the thing missing). Fixed with one import in `main.py`'s composition root; see §4 item 41.

### ✅ A0 — the auth surface, verified 2026-08-03

**You can now sign in through Keycloak at `http://localhost:3000`, stay signed in across a
reload, and sign out — and no route added after this is reachable unauthenticated.** That
is the sentence C14 asks for, and it is the first one this project has been able to write.
Before it, `M3.4` issued tokens nothing presented and `F0` was a shell with no way in.

| File | What it is |
|---|---|
| `entrypoints/api/security.py` | The guard. `enforce_authentication` is installed as an **application-level dependency**, which FastAPI merges into every route it registers — routers included later, routes added after startup, all of them. A route that decorates itself with nothing is authenticated. `public_route_paths()` is an **exact set of literal strings**; every near-miss (`/healthz/`, `//healthz`, `/api/v1/auth/token/steal`) is simply not in it and is denied |
| `features/identity/application/principals.py` | `PrincipalResolver` — token in, `Principal` out. Roles and tags come from the repository **on every request**; the token is asked exactly two questions, *is this signature ours* and *whom does it name*. Also the session-liveness check, which is what makes sign-out real |
| `features/identity/adapters/principals.py` | `SqlPrincipalRepository`. Four statements in **one** transaction under `app.current_org`, because roles read before a revocation and tags read after it produce a principal that never existed — and that principal is the input to an authorization decision |
| `entrypoints/api/routers/auth.py` | `GET /auth/me`, the first route in the system that is not in the allow-list. `authorize` and `callback` now answer a browser with redirects |
| `frontend/src/lib/auth/session.ts` | The access token, in a module variable and nowhere else |
| `frontend/src/lib/auth/refresh.ts` | The single-flight refresh: one shared promise within a tab, `navigator.locks` across tabs |
| `frontend/src/lib/api/client.ts` | `authenticatedFetch` — bearer attached, **one** retry after a refresh, `/auth/token` excluded from the retry by name |
| `frontend/src/components/auth/` | `SignInForm` (one constant error message), `SignInComplete`, `AuthBoundary` |
| `frontend/src/components/shell/AccountFooter.tsx` | The sidebar footer F0 reserved, now carrying a real email and org from `GET /auth/me` |
| `frontend/e2e/auth.spec.ts` + `playwright.config.ts` | Seven cases in a real browser against the real Keycloak |

**The acceptance test was written first and watched to fail.** `_probe/unguarded` is a
route registered exactly the way a feature router's endpoint is, with no dependency, no
decorator and no mention of authentication. With the application-level dependency removed:

```
$ pytest tests/test_route_guard.py           # dependencies=[...] deleted from create_app
FAILED test_unauthenticated_request_is_denied_by_default
    assert 200 == 401
19 of 24 failed
$ pytest tests/test_route_guard.py           # restored
24 passed
```

**Hydration proved against a real Postgres, with one token minted once and reused
verbatim.** If any of the three answers came out of the credential, all three would be
identical:

```
no role_binding                    ->  GET /auth/me  permissions []
INSERT role_binding (analyst)      ->  GET /auth/me  permissions ['knowledge:read','memory:read']
DELETE role_binding                ->  GET /auth/me  permissions []
```

The third line is not decoration. An additive implementation — a cache that unions
whatever it has seen — passes the first two and is exactly the thing that keeps a demoted
user's authority alive.

**Evidence in a real browser, against the live Keycloak** (headless Chromium; the API run
locally on `:8010` and the frontend on `:3100`, because the shared containers still carry
the pre-`A0` image and rebuilding them would have disrupted work in flight):

```
7 passed (4.8s)
  test_a_seeded_admin_signs_in_through_keycloak_and_lands_on_the_shell
  test_no_credential_ever_appears_in_a_url_or_in_web_storage
  test_a_reload_keeps_the_user_signed_in
  test_signing_out_returns_to_signin_and_a_protected_route_bounces_back
  test_an_unknown_workspace_returns_to_signin_with_the_same_message
  test_an_unauthenticated_visit_to_a_protected_route_redirects_to_signin
  test_the_api_refuses_a_protected_route_without_a_token

with the API stopped:                 7 skipped
  "the stack is not up: api unreachable"
```

**That closes `M3.4`'s one "could not verify".** Its live evidence drove `authorize` and
everything after the callback with `httpx`; what it could not do was fill in Keycloak's own
login form, because Keycloak 26 binds that form to a browser session it establishes with
cookies on the auth page. A browser driver does it in one line.

The bundle was grepped the way `F0` greps for hex literals. The **only** writes to web
storage in the shipped JavaScript are the theme preference and the validated return path:

```
localStorage.setItem(m,e     sessionStorage.setItem(n,e     sessionStorage.setItem(r,t
keys present:  mnemos.theme   mnemos.auth.returnTo   mnemos.auth.refresh (a lock name)
```

| Check | Result |
|---|---|
| `pytest` | **230 passed** in 32s (was 191; +39 — 24 route guard, 10 principal repository, 5 net in the auth endpoints) |
| hermetic subset | 204 passed, no Docker |
| `ruff check` + `ruff format --check` | clean, 151 files |
| `mypy --strict` on `core`/`features`/`entrypoints` | **Success: no issues found in 106 source files** |
| `alembic check` | "No new upgrade operations detected" — **no migration**; `session`, `role_binding` and `user_tag` already had every column |
| `npm run test` | **76 passed**, 11 files (was 41) |
| `npm run lint` · `npx tsc --noEmit` · `npm run build` | clean |
| `npm audit` | 0 vulnerabilities |
| axe | 0 violations on the sign-in screen, the waiting boundary, and the signed-in shell |
| CI | all three jobs green, including `compose` — the images build and the stack starts with these changes |
| `gh auth status` | `Harsha2803` active, `harshaJKT` inactive (C9) |

**Two deviations from the written spec, both deliberate.** `authorize` and `callback`
answer a browser with redirects rather than a JSON 401, and `GET /auth/me` is pulled
forward from `C1`. Both are argued in §4 items 34 and 35.

Five things worth keeping deliberately, because a later reader might take them for padding:

- **`test_a_route_in_the_public_allowlist_is_reachable_without_a_token` is not optional.**
  A guard that refuses everything passes the acceptance test above it. Without this
  control, the file would be satisfied by an application that 401s its own liveness probe
  — a working guard and a service no orchestrator will keep running.
- **`test_the_public_allowlist_is_exact_paths_and_never_a_prefix`** asserts that
  `/api/v1/auth` and `/api/v1/auth/token/steal` are *absent*. It exists to stop somebody
  "simplifying" the set into a `startswith`, which is one careless route name away from
  publishing everything beneath it.
- **`test_every_route_the_guard_cannot_reach_is_named_in_the_allowlist`.** `/docs`,
  `/redoc`, `/openapi.json` and `/docs/oauth2-redirect` are plain Starlette routes carrying
  no dependencies, so the guard never runs for them however it is installed. They are
  public by construction rather than by decision — which is fine right up until a future
  FastAPI adds a fifth. Naming them turns "public because of how the framework works" into
  "public because we said so", and this fails the day the framework disagrees.
- **`test_the_guard_reads_authority_on_every_request_and_not_once_per_token`** counts
  repository reads. Caching the hydration per token would quietly restore the property the
  token was built to avoid, and nothing else in the suite would notice; if a cache is ever
  added it must be keyed on something a revocation invalidates, and this is where that
  conversation starts.
- **`test_the_refresh_endpoint_is_never_itself_retried_after_a_401`** covers the door the
  single-flight guard does not. If the generic retry applied to `/auth/token`, a 401 from a
  refresh would trigger a refresh whose result is replayed against a chain that has already
  rotated — which the API reads as theft and answers by killing the family.

**The frontend suite was made offline, and CI is what found the need.** 74 tests passed and
the job still failed on `connect ECONNREFUSED ::1:8000`: a component test stubs `fetch`,
unstubs it in `afterEach`, and the session bootstrap's async chain is still running. On a
development machine that stray request lands on whichever API container is up and nothing
looks wrong. `vitest.setup.ts` now installs `globalThis.fetch` **before any test runs**,
which is therefore also what `vi.unstubAllGlobals()` restores, and `src/test/offline.test.ts`
pins both halves. Same lesson as §4.7 and §3's M3.2a entry, in a fourth place: the machine
you develop on is not the machine that proves anything.

### 🟡 M3 prerequisite — RLS made real, verified 2026-07-27

M3's acceptance criterion is `test_cross_org_read_returns_zero_rows`. Writing it found
that **the tenant isolation reported by M2 did not exist in the running system**. Two
independent defects, both now fixed, both with a test pinning them:

| Defect | Why it was invisible | Fix |
|---|---|---|
| The application connected as `POSTGRES_USER`, which the Postgres image creates as a **superuser**. RLS never applies to a superuser or to a `BYPASSRLS` role, so all 40 policies were inert | `db doctor` reports `relforcerowsecurity` from the catalogue, which was true. The policies existed; they constrained nobody | `0005` — `mnemos_app`, LOGIN NOSUPERUSER NOBYPASSRLS, DML only. `migrate` keeps the owner DSN; api/worker/realtime use the new role |
| An unscoped query **raised `22P02`** instead of returning zero rows. A reverted `SET LOCAL` leaves a placeholder GUC defined as `''`, not undefined, and `''::uuid` raises | Only reproduces on a connection that has already served a scoped request — i.e. every pooled connection, and no fresh one | `0006` — `NULLIF(current_setting('app.current_org', true), '')` |

Neither was ever exploitable through a *correctly filtered* query; the explicit `org_id`
filter held throughout. What was missing is the second, independent layer the threat
model's defence-in-depth argument depends on.

Evidence, as `mnemos_app` against the live stack:

```
before 0005, GUC = org A, two orgs present :  SELECT count(*) FROM tag  ->  2
after  0005, GUC = org A                   :  SELECT count(*) FROM tag  ->  1
after  0005, cross-org INSERT              :  ERROR: new row violates row-level
                                              security policy for table "tag"
before 0006, same connection after COMMIT  :  ERROR: invalid input syntax for
                                              type uuid: ""
after  0006, same connection after COMMIT  :  0 rows
```

| Check | Result |
|---|---|
| `pytest` | **28 passed** (23 `_v1` kernel + 5 tenant isolation) |
| `alembic check` | no drift |
| `alembic downgrade 0004` → `upgrade head` | clean both ways |
| `pg_roles` | `mnemos` super+bypass · `mnemos_app` neither · `mnemos_admin` bypass, NOLOGIN · `mnemos_app` ∈ `mnemos_admin` |

New in `platform/db.py`: `Database.elevated_session()` — `SET LOCAL ROLE mnemos_admin`
for the bootstrap transaction that has no org to scope to yet. It is a `SET ROLE` rather
than a standing privilege because **role attributes are not inherited through
membership**, so escaping isolation takes a deliberate statement that shows up in
`pg_stat_activity` and in the call site.

### ✅ M3.1 — identity domain types, verified 2026-08-02

`features/identity/domain/` now holds the pure types the rest of identity is written
in. **No SQLAlchemy anywhere in the layer** (the layering rule), proven by a subprocess
test rather than an in-process `sys.modules` check, which would pass vacuously because
the pytest process has already imported SQLAlchemy elsewhere.

| File | What it is |
|---|---|
| `ids.py` | `OrgId`/`UserId`/`RoleId`/`TagId`/`SessionId`/`ApiKeyId`/`ProviderId` — `NewType` over `UUID` so a transposed `revoke(user_id, org_id)` is a mypy error, not a leak |
| `permission.py` | `Permission` (`resource:action`) + `PermissionSet`. Grants may carry wildcards (`*:*`, `memory:*`); requirements may not — `allows()` raises on a wildcard requirement and `Permission.require()` refuses to build one. Parsing is tolerant (a garbage grant is dropped, not fatal); construction is strict |
| `tags.py` | `TagSet.overlaps()` — set intersection, symmetric, empty grants nothing. Kept a set-overlap *because that is what pushes into the SQL `WHERE`* (C4). Slugs lowercased to match `CITEXT` |
| `principal.py` | `Principal` — frozen (a mutable principal is a privilege-escalation primitive). Carries org, id, kind (`user`/`service`), permissions, tags, and exactly one of `session_id`/`api_key_id`, agreeing with `kind` (enforced at construction) |

| Check | Result |
|---|---|
| `pytest` | **39 passed** (was 28; +11 in `tests/test_identity_domain.py`), 3.9s |
| `pytest -q tests/test_identity_domain.py` | 11 passed, hermetic — no Docker |
| `ruff check` | clean on the new files |
| `mypy` (strict) | clean, 5 source files |
| `alembic check` | no new operations — M3.1 touched no schema |

Acceptance criteria from the old §5 all discharged: `test_permission_denies_by_default`,
`test_wildcard_grant_allows_specific_permission`, `test_wildcard_in_a_requirement_is_rejected`,
`test_tag_overlap_is_symmetric_and_empty_set_grants_nothing`, and the import-time
SQLAlchemy proof.

### ✅ M3.2 — the provider seam, verified 2026-08-02

Nothing *produced* a `Principal` before this. `features/identity/providers/` is the layer
that turns a presented credential into a verified `AuthenticatedSubject` — org plus
identity, and deliberately **not** a platform token and **not** a hydrated `Principal`
(roles and tags are the application layer's repository read; JWTs are M3.4).

| File | What it is |
|---|---|
| `core/security.py` | `PasswordHasher` — argon2id at OWASP parameters (m=64 MiB, t=3, p=4), on a worker thread. `verify(None, …)` still runs a real verification against a dummy hash, so "no such user" costs what "wrong password" costs. Also `digest_token` (SHA-256, high-entropy secrets only, with the "why not argon2 too" answer in the docstring) and `tokens_equal` |
| `providers/base.py` | `AuthenticatedSubject` (frozen; must name a local user **or** an external subject) and **two** protocols — `CredentialAuthProvider` and `TokenAuthProvider`. `denied()` builds the one denial this layer raises: constant `message` to the caller, real `reason` in `details` for the log |
| `providers/ports.py` | `OrgDirectory` / `UserDirectory` + `OrgRecord` / `ProviderRecord` / `UserCredentialRecord`. `ProviderRecord.kind` stays a raw `str` on purpose — an unrecognised value must deny, not raise out of an enum constructor |
| `providers/internal.py` | `InternalProvider`. One branch covers unknown user, inactive user and absent hash, so the three cannot drift apart in wording or timing |
| `providers/oidc.py` | `OidcProvider` + `HttpJwksCache`. Five checks: signature, asymmetric-only algorithm allow-list, configured issuer, `aud`-or-`azp`, `exp` with zero leeway. `require=["exp","iss","sub"]` — PyJWT does not verify a claim it cannot find |
| `providers/factory.py` | Strategy selection + composition root. Unknown/inactive org, unknown or disabled provider, unrecognised `kind` (including `api_key`, which is M3.5 and not a login strategy), incomplete OIDC config, and an ambiguous default all deny identically |
| `adapters/directory.py` | The SQLAlchemy side. All the ORM in the auth path lives here |

**The authentication path needs no `BYPASSRLS`** — this settles the first of §5's two open
design questions, in favour of **carrying the tenant in the credential**. `org` is the one
table without a policy (it is what every policy compares *against*), so resolving an org
slug runs on an ordinary unscoped session; every read after it runs with `app.current_org`
bound to the org just resolved, so RLS is doing real work underneath the explicit filter.
`Database.elevated_session()` keeps its single bootstrap call site.

| Check | Result |
|---|---|
| `pytest` | **72 passed** in 6.5s (was 39; +33 in `tests/test_identity_providers.py`) |
| `ruff check` + `ruff format --check` | clean on all new files |
| `mypy --strict` | clean, 8 new source files |
| `alembic check` | "No new upgrade operations detected" — M3.2 touched no schema |
| `gh auth status` | `Harsha2803` active, `harshaJKT` inactive (C9) |

All acceptance criteria discharged, plus more than were asked for:
`test_internal_provider_verifies_correct_password_and_rejects_wrong`,
`..._rejects_user_with_no_password_hash`, `test_oidc_provider_rejects_token_with_wrong_issuer`,
`..._with_bad_signature`, `..._that_is_expired`,
`test_factory_returns_the_strategy_named_by_the_identity_provider_row`,
`test_factory_denies_an_unknown_or_disabled_provider`, and
`test_providers_import_no_sqlalchemy_and_no_fastapi` (subprocess, same shape as M3.1's).

Three tests worth keeping deliberately, because they pin things the acceptance list did not
ask for and a later reader might delete as redundant:

- `test_oidc_provider_accepts_a_genuine_token` is the **control**. A validator that rejects
  everything passes every "rejects a forged token" case; without an acceptance test the
  other six prove nothing.
- `test_oidc_provider_rejects_an_unsigned_token` covers `alg: none` **and** the RS256→HS256
  confusion attack, where the token is HMAC-signed with the public key. The forgery is
  hand-built with `base64`/`hmac` because PyJWT refuses to *mint* it — a defence on the
  signing side that is no help at all on the verifying side.
- `test_internal_provider_denials_are_indistinguishable` asserts only the message, not the
  clock (a wall-clock assertion is flaky on a shared runner). The timing defence is
  structural — the miss path calls `verify(None, …)` — so the test's docstring says what
  would silently break if that call were deleted.

The JWKS cache's stampede guard was **wrong on the first pass and a test caught it**:
collapsing concurrent callers by "was this fetched in the last second" also swallowed the
deliberate re-fetch that key rotation depends on. It now compares entry *identity* — "did
somebody else already do my work" — which is the question actually being asked.

### ✅ M3.3 — split-horizon OIDC round trip, verified 2026-08-02

M3.2 could validate a token; nothing obtained one. M3.3 is the round trip, and it is the
first deliverable proved against **the realm as shipped** rather than against tokens the
test suite minted for itself.

| File | What it is |
|---|---|
| `providers/oidc.py` | `HttpOidcMetadata` — cached `/.well-known/openid-configuration` per issuer, shared with the JWKS cache. **Every discovered endpoint is constrained to the issuer's own prefix**, not just `jwks_uri`: a redirected `authorization_endpoint` is a phishing page wearing our login, and a redirected `token_endpoint` is where the authorization code gets posted. `public_authorization_endpoint()` re-hosts the discovered path on `issuer_public` — that function *is* split horizon |
| `application/oidc_login.py` | `OidcLoginFlow.begin()` / `.complete()`. PKCE S256, `state` verified and single-use, the org read from stored state and never from the callback's query string |
| `adapters/login_state.py` | `RedisLoginStateStore`. `GETDEL`, so read-and-delete cannot interleave — a `GET` then `DEL` has a window in which two concurrent callbacks both succeed, which is the replay the state exists to prevent |
| `entrypoints/api/routers/auth.py` | `GET /api/v1/auth/oidc/authorize` and `/callback`. Thin: HTTP in, flow call, HTTP out |
| `entrypoints/api/main.py` | The identity composition root in the lifespan — one `httpx.AsyncClient`, one hasher, one discovery cache shared by JWKS and the flow |
| `deploy/keycloak/mnemos-realm.json` | The API callback added to `redirectUris`. **Exact URIs, not `:8000/*`** — the wildcard was not needed and a narrower allow-list is free |

**Evidence against the live stack** (`docker compose up -d --force-recreate keycloak`
re-imports the realm; `start-dev` has no volume):

```
real id_token from the seeded realm user:
  iss   = http://localhost:8080/realms/mnemos      <- the PUBLIC issuer
  aud   = mnemos-web      azp = mnemos-web
realm redirectUris after re-import include
  http://localhost:8000/api/v1/auth/oidc/callback
GET /api/v1/auth/oidc/authorize?org=nope
  client sees : {"code":"unauthenticated","message":"authentication failed"}
  log sees    : reason="no org with slug 'nope'"
```

**That first line is the hard evidence for §4 item 12.** A token minted through the
browser-facing host carries `iss = issuer_public`, while the API's `issuer_internal` is
`keycloak:8080`. Trusting only `issuer_internal`, as the old §5 said, would reject **every
token a browser can obtain**. The deviation is not a shortcut; the instruction was wrong.
`aud = mnemos-web` on an ID token also confirms the `aud`-or-`azp` check (§4 item 13).

| Check | Result |
|---|---|
| `pytest` | **97 passed** in 5.5s (was 77; +20) |
| hermetic subset | 92 passed in 2.6s, no Docker |
| live Keycloak tests | 2, and they **skip** when the stack is down — verified by stopping it (`14 passed, 2 skipped`) rather than assumed |
| `ruff check` + `format` | clean |
| `mypy --strict` | clean on everything new; the 2 remaining in `identity/` are pre-existing `dict`-without-type-args in M2's `models.py` |
| `alembic check` | no new operations — M3.3 touched no schema |

Not done here, deliberately: **no platform JWT and no `session` row.** The callback returns
the verified subject. M3.4 replaces that response with a token pair; the refresh-rotation
chain is a whole test surface of its own and splitting it keeps both landable.

### ✅ M3.4 (backend half) — platform JWT + refresh rotation, verified 2026-08-02

M3.3 could prove a login *happened*. This is what makes one **last**: a 15-minute
access token, a rotating refresh token in an `httpOnly` cookie, and a family kill on
reuse. **Its UI slice landed in `A0`** — see the `A0` entry above; §4 item 24 is
discharged.

**The algorithm conflict is settled: HS256.** `ThreatModel.md` §5 said EdDSA and
`core/config.py` said HS256; both stood because nothing had issued a token. The argument
is now in `ThreatModel.md` §5.1 rather than in a table cell: api/worker/realtime are one
trust domain reading one `MNEMOS_JWT_SECRET`, so there is no verifier that must be unable
to sign — which is the only property asymmetric signing buys. EdDSA would turn one
environment variable into key generation, distribution and a JWKS endpoint, with the
private half ending up in that same variable. §5.1 also records what *reverses* it: the
first verifier outside the signing trust domain (a separately-deployed MCP tool service in
M11, an external audit consumer). `PlatformTokenConfig` already carries the algorithm as a
validated field, so that change is the allow-list plus a key pair.

The security-critical half is identical either way and is the **allow-list**:
`ALLOWED_PLATFORM_ALGORITHMS` is a one-element tuple passed to the decoder, and the token's
own `alg` header is never consulted.

| File | What it is |
|---|---|
| `domain/token.py` | `AccessTokenClaims` (exactly `sub`/`org`/`sid`/`iat`/`exp`/`iss`/`jti`, refusing `FORBIDDEN_CLAIMS` on the way *out* and the way *in*), `RefreshCredential` (`<org_slug>.<secret>`, `repr=False`), `TokenPair`. Pure — and now proven to import no **PyJWT** either, because the temptation with a claims type is to give it an `encode()` |
| `providers/platform.py` | `PlatformTokenCodec` + `PlatformTokenConfig`. Deliberately beside `oidc.py`: that one verifies a token another system minted, this one verifies a token we minted and could have forged. Opposite key material, identical header discipline |
| `application/tokens.py` | `TokenService.issue_for_subject` / `refresh` / `revoke`, the `SessionStore`/`AppUserStore` ports, and the JIT-provisioning decision |
| `adapters/sessions.py` | `SqlSessionStore` (compare-and-set rotation, recursive-CTE family walk) + `SqlAppUserStore` |
| `entrypoints/api/routers/auth.py` | Callback returns the pair instead of `SubjectResponse`; `POST /auth/token`, `POST /auth/token:revoke`; the cookie |
| `core/config.py` | `jwt_issuer`, `jwt_min_secret_length`, the named `DEV_JWT_SECRET` refused in production, the refresh-cookie settings |
| `docs/ThreatModel.md` §5/§5.1, `docs/APIContract.md` §1/§2 | Reconciled with the code in the same commits |

**Why the whole family dies.** Presenting a refresh token whose row already names a
successor is *proof* of theft, not a suspicion: the legitimate holder and the thief cannot
both hold the current token, so one is replaying a copy and nothing in the request can say
which. Refusing only the stale token leaves the thief holding the live one. Losing the
compare-and-set counts as the same evidence — same proof, different door — which is why the
frontend interceptor must collapse concurrent 401s into **one** refresh (§5 item 8).

**Just-in-time provisioning: on, and argued rather than assumed.** Refusing it would mean
nobody but the bootstrap admin (M3.7) can ever sign in, which is a reason to share an
account rather than a security control. What makes it safe is that provisioning grants
**identity, never authority**: no `role_binding`, no `user_tag`, `password_hash` NULL (so
M3.2's `InternalProvider` cannot password-authenticate the row). Matching is on
`external_subject` and **never on email** — an IdP email is a mutable, often unverified
attribute of an account *there*, so linking on it lets whoever controls that address
inherit a local user. An email already held by a different subject is a denial; linking is
an administrative action with a human in it.

**Evidence against the live stack** (API run locally on `:8010` against the compose
Postgres/Redis/Keycloak, an `acme` org seeded by hand and removed afterwards — there is no
`mnemosctl bootstrap` yet, §4 item 21):

```
authorize -> browser sent to  http://localhost:8080/realms/mnemos/protocol/openid-connect/auth
authorize?org=nope         -> 401 {"code":"unauthenticated","message":"authentication failed"}
JIT-provisioned app_user    : password_hash=None  role_binding rows=0  last_login_at set
access token header         : {"alg":"HS256","typ":"JWT"}
access token claims         : ['exp','iat','iss','jti','org','sid','sub']   <- no roles
POST /token (cookie only)   -> 200, refresh_token in body? False
  Set-Cookie                : mnemos_refresh=<secret>; HttpOnly; Max-Age=1209600;
                              Path=/api/v1/auth; SameSite=lax
  session rows              : A rotated_to=B reason=None / B rotated_to=- reason=None
replay the retired token A  -> 401, and BOTH rows now reason=refresh_token_reuse_detected
the live token B afterwards -> 401                      <- the family died, as designed
4 different failures        -> 1 distinct response body
POST /token:revoke, unknown -> 204 b''
CORS preflight from :3000   -> 200 origin=http://localhost:3000 credentials=true
openapi paths               : /api/v1/auth/{oidc/authorize, oidc/callback, token, token:revoke}
TokenResponse properties    : ['access_token','expires_in','org_slug','token_type']
```

That last line is the point of `TokenResponse` having no `refresh_token` field: the
generated frontend client cannot be handed one to put in `localStorage`.

| Check | Result |
|---|---|
| `pytest` | **183 passed** in 13.5s (was 97; +86) |
| hermetic subset | 167 passed in 5.5s, no Docker |
| new tests | 19 codec/claims · 31 rotation policy · 11 store-vs-Postgres · 25 endpoints |
| `ruff check` + `ruff format --check` | clean on all new and touched files |
| `mypy --strict` on `core`/`features`/`entrypoints/api` | clean, 28 files — **and the 2 pre-existing `type-arg` errors in identity's `models.py` are fixed** (§4 item 19) |
| `alembic check` | "No new upgrade operations detected" — **no migration**; `session` already had every column |
| `gh auth status` | `Harsha2803` active, `harshaJKT` inactive (C9) |

Acceptance criteria, all discharged: `test_rotated_refresh_token_revokes_family`,
`test_access_token_carries_no_roles_or_permissions`,
`test_a_token_signed_with_another_algorithm_is_rejected` (including `alg: none`),
`test_expired_access_token_is_rejected` (zero leeway, asserted at the boundary second),
`test_refresh_token_for_one_org_is_useless_against_another`, plus the two controls
`test_a_genuine_access_token_is_accepted` and
`test_a_verified_subject_receives_a_working_pair`.

Four things worth keeping deliberately, because a later reader might delete them as
redundant:

- **The boundary test was verified to fail.** `test_the_token_endpoint_leaks_nothing_in_its_error_body`
  and `test_every_token_failure_is_byte_identical` assert on the *response bytes*, and were
  checked by flipping `MnemosError.expose_details` back to `True`: 8 failures, with
  `"no active org with slug 'nosuchorg'"` and `"no session holds the presented refresh
  token"` appearing on the wire as distinguishable answers — a free tenant-enumeration
  oracle. Restored: 0 failures. That is the M3.2a lesson applied where it takes effect
  rather than one layer below it.
- **`tests/test_session_store.py` exists because the fakes would otherwise prove
  themselves.** Two claims are properties of Postgres, not of our code: the recursive walk
  that reaches a whole chain from a *middle* member, and that two genuinely concurrent
  rotations of one token cannot both win. The second is asserted with `asyncio.gather` over
  two real transactions.
- **PyJWT's `exp`/`iat`/`nbf` verification is turned off and replaced**, against the
  injected `Clock`. PyJWT calls `datetime.now(UTC)` internally, which defeats the port
  CodingStandards §5 exists to provide — a lifetime that cannot be tested without sleeping
  is one nobody tests at the boundary second. Same move `oidc.py` makes with `verify_aud`.
  `require` stays on, because without it "expiry is checked below" would be true and
  useless: there would be no `exp` to check.
- **The forgeries are hand-built from `base64`/`hmac`**, including the malformed-claim ones
  — PyJWT refuses to *mint* a non-string `iss`, which is a courtesy on the signing side and
  no help at all on the verifying side.
### ✅ M3.7 — `mnemosctl bootstrap`, verified 2026-08-02

M3.2 and M3.3 built a provider seam and an OIDC round trip that **nothing could
reach**: `ProviderFactory` reads `identity_provider` to decide which strategy to
build, and the table was empty on every database in existence. `bootstrap` is the
command that makes a fresh database one a person can sign in to.

| File | What it is |
|---|---|
| `domain/roles.py` | `SystemRole` + `SYSTEM_ROLES` — `admin` (`*:*`), `analyst` (11 grants), `user` (5). In `domain/` because M3.6's guard must require against the same roles this seeds; a constant duplicated between writer and reader drifts. Resources are the feature packages of ADAPTATION §5 so every permission traces to the code that will enforce it; actions are exactly four (`read`/`write`/`invoke`/`manage`). Slugs are the realm's roles minus the `mnemos-` prefix — realm roles are global and need a namespace, a `role` row is already scoped by `org_id` |
| `application/bootstrap.py` | `Bootstrap.execute()`, `BootstrapRequest` (validated at construction, so a future admin API inherits the rules), and the `BootstrapStore`/`BootstrapWriter` ports. **Both transactions are opened here**, so how much runs elevated is visible in the use case rather than buried in an adapter |
| `adapters/bootstrap_store.py` | The SQLAlchemy side and the system's only `elevated_session()` call site |
| `entrypoints/cli.py` | `mnemosctl bootstrap`, in `db doctor`'s argparse shape. Password from `MNEMOS_BOOTSTRAP_ADMIN_PASSWORD` or a double `getpass` prompt — **never an argument**, because argv is world-readable through `/proc/<pid>/cmdline`, lands verbatim in shell history and shows in `ps` |

**The elevation is one statement wide.** `without_a_tenant()` inserts the org and
nothing else — it is the only statement in the system that provably cannot carry
`app.current_org`, because the value it would carry is the value it is generating.
`scoped_to(org_id)` runs the other nine with the GUC bound, so a bug that computed
the wrong `org_id` is rejected by the policy's `WITH CHECK` instead of committed
by a privileged session left open because it was convenient.

**Idempotency: create-if-absent, and nothing existing is ever updated.** Not the
org name, not the admin's password hash, not `org.settings.default_provider`, not
a role's grants. An upsert wired into a deploy script would reset the
administrator's credential on every release, and would silently revert a default
changed through the app. The report is read back from the rows rather than echoed
from the request — the first draft printed the *requested* org name on a re-run
that had not renamed anything, which is the command lying about a write it did not
make. The cost of this choice is §4 item 20.

**Evidence against the live stack.** The `mnemos` database was empty (`SELECT
count(*) FROM org` → 0), so this is a genuine first bootstrap and not a re-run:

```
$ mnemosctl bootstrap --org-slug mnemos --org-name Mnemos \
      --admin-email admin@mnemos.local --admin-name "Ada Admin" \
      --oidc-issuer-public   http://localhost:8080/realms/mnemos \
      --oidc-issuer-internal http://keycloak:8080/realms/mnemos

org              : mnemos  (Mnemos) — created
org id           : 019fc0a6-c844-7332-97cd-63a811916a39
admin            : admin@mnemos.local — created
admin role       : admin — bound

  role         grants       status
  admin        1 grants     created
  analyst      11 grants    created
  user         5 grants     created

  provider     kind         status
  internal     internal     created
  keycloak     oidc         created

default provider : keycloak — set
sign in with     : org 'mnemos', email 'admin@mnemos.local'

second run, different password and different --org-name:
  every line reads "already present"; org name still 'Mnemos'
```

**The claim "nothing in M3.2/M3.3 can be exercised by hand" is now discharged**,
on the running API at `:8000`, and the contrast is the evidence:

```
GET /api/v1/auth/oidc/authorize?org=nope
  401 {"code":"unauthenticated","message":"authentication failed"}

GET /api/v1/auth/oidc/authorize?org=mnemos
  307 -> http://localhost:8080/realms/mnemos/protocol/openid-connect/auth
         ?response_type=code&client_id=mnemos-web
         &redirect_uri=http%3A%2F%2Flocalhost%3A8000%2Fapi%2Fv1%2Fauth%2Foidc%2Fcallback
         &scope=openid+profile+email&state=...&code_challenge=...
         &code_challenge_method=S256

GET /api/v1/auth/oidc/authorize?org=mnemos&provider=internal
  401 — a password provider reached through the OIDC endpoint is a misrouted
        request, not a fallback to try
```

That redirect is **split horizon working off the seeded row**: the API discovered
the endpoint over `issuer_internal` (`keycloak:8080`, which only resolves inside
the compose network) and re-hosted it on `issuer_public` (`localhost:8080`, the
only one a browser can reach). One URL in both columns would have produced a
redirect no browser could follow.

| Check | Result |
|---|---|
| `pytest` | **105 passed** in 13.1s (was 97; +8 in `tests/test_bootstrap.py`) |
| `ruff check` + `ruff format --check` on the diff | clean — see §4 item 22 for why the *repo-wide* run is not |
| `mypy --strict src/mnemos/core src/mnemos/features src/mnemos/entrypoints` | clean on everything new; the 19 remaining are all pre-existing (§4 item 19) |
| `alembic check` | "No new upgrade operations detected" — **M3.7 needed no migration**, as expected: every column it writes was created by `0001` |
| `gh auth status` | `Harsha2803` active, `harshaJKT` inactive (C9) |

The two tests worth keeping deliberately:

- `test_bootstrap_admin_can_authenticate_through_the_internal_provider` is the end
  of the loop. It goes through `ProviderFactory` rather than constructing an
  `InternalProvider` by hand, so it proves the seeded rows are the **shape** M3.2
  expects rather than merely present — the failure a row-count assertion cannot
  see, and the same lesson §4.7 records about `db doctor`.
- `test_bootstrap_does_not_leave_an_elevated_session_open` opens with a **control**
  asserting `current_user = mnemos_admin` inside `elevated_session()`. Without it,
  the assertions after the bootstrap would also pass against an implementation
  that never elevated at all, and the test would pin nothing.

**UI slice: deliberately none, and this is the record C12 requires.** A CLI is its
own interface. `bootstrap` is the command that runs *before* anybody can sign in,
so an authenticated screen for it would be a screen nobody can reach, and an
unauthenticated one would be an org-creation endpoint open to the internet. The
same sentence is in `cli.py`'s module docstring, where the next reader will be.

### ✅ M3.2a — the API error boundary stopped leaking `details`, 2026-08-02

Found immediately after M3.2, while reading `entrypoints/api/main.py` to plan M3.3. The
single `MnemosError` handler rendered `**exc.details` into the response body. M3.2's
`denied()` puts a constant message in `message` and the **real reason** in `details`
precisely so the reason stays internal — so the handler was undoing, on the wire, the
control the whole provider layer is built around.

Proved rather than assumed, by restoring the old handler and re-running the new test:

```
old handler, GET /_probe/denial   -> {"code":"unauthenticated","message":"authentication
                                      failed","reason":"no such user"}
old handler, GET /_probe/upstream -> {..., "dsn":"postgresql://mnemos:hunter2@postgres:
                                      5432/mnemos", "sql":"SELECT * FROM app_user ..."}
new handler, both                 -> code + message only; details go to the log
```

`MnemosError.expose_details` is now a `ClassVar` defaulting to **False**, with
`public_details` as the only thing the handler renders. `ValidationError` is the sole
opt-in: naming the offending field is the useful answer and reveals nothing the caller did
not send. `tests/test_error_boundary.py` (5 tests, hermetic — `Database` and `Cache`
construct lazily, so the lifespan runs with no Postgres or Redis) pins all of it.

**The lesson is the same one §4.7 records about `db doctor`, in a new place.** Every
provider test passed both before and after, because they assert on the raised exception and
never on the wire. A control that is only tested one layer below where it takes effect is
not tested. Anything else M3 claims about what a caller can observe should be asserted at
the boundary, not at the raise site.

### ✅ M1 + M2, verified 2026-07-27

| Area | What exists |
|---|---|
| `core/` | config, errors, structlog logging, clock, UUIDv7 ids, shared enums |
| `platform/` | async engine + tenant-scoped session (`app.current_org` GUC), Redis cache with TTL-mandatory locks, `models.py` metadata registry |
| `features/*/adapters/models.py` | 41 tables across nine groups |
| `migrations/` | `0001` schema · `0002` bitemporal EXCLUDE + cycle trigger · `0003` monthly partitions · `0004` FORCE RLS · `0005` unprivileged app role · `0006` RLS policy tolerates a reverted GUC |
| `entrypoints/` | api (`/healthz` vs `/readyz` split), worker (stuck-job reaper), realtime (WS over Redis pub/sub), `mnemosctl db doctor` |
| Stack | postgres · redis · rustfs · keycloak · ollama (`qwen2.5:3b-instruct`) · migrate · api · worker · realtime |

### ✅ v0.1 kernel, quarantined in `_v1/` (23 tests passing)

`core` · `embed` · `store` · `retrieval` · `compiler` · `baseline` · `ingest` ·
`dataset` · `bench` · `app` · `cli`. Retrieval was ported, not rewritten, in `A2`;
memory/compiler/benchmark move in committed `C4`.

### ⬜ Designed extension seams, not all committed

Built: `B3` single-call MCP runtime. Committed and not built: `C4` governed context ·
reduced `D1` portfolio release.

Deliberately deferred: `B4` multi-step agent runtime · `C1` API keys/full RBAC/tag ACL UI ·
`C2` prompt/cost management · `C3` conversation-product depth. Neo4j, SAML, Celery, and
multi-node deployment remain dropped. Architecture documents may preserve extension seams;
they do not expand the committed finish line.

### Environment

| Fact | Value |
|---|---|
| Repo | `/home/shreeharsha/Personal/Projects/Resume_001/mnemos` |
| Python | 3.12.3, venv at `.venv` |
| Windows laptop (since 2026-12-26) | `C:\Users\Harsha_2803\Work\mnemos`, Python 3.12.10 (`py -3.12`), Node 22.24.0, GNU Make 4.2.1 under `cmd.exe`, **no Docker and no WSL**. `make install`, `lint`, `types`, `test-fast` and the `web-*` targets work; anything that says `docker` does not. See the 2026-12-26 dated note |
| Install | `make install` (from `backend/requirements-dev.lock`, hash-pinned; `make lock` / `make lock-upgrade` re-pin, needs uv) |
| Stack up | `docker compose up -d` — ten long-running services including `web` and `demo-mcp`; no profile flag |
| Schema report | `docker compose exec api mnemosctl db doctor` |
| Migrations | `cd backend && MNEMOS_DATABASE_URL=postgresql+asyncpg://mnemos:mnemos@localhost:15432/mnemos ../.venv/bin/alembic upgrade head \| downgrade base \| check`. The DSN is explicit because the default in `core/config.py` names `mnemos_app` on `:5432`, which from the host is the machine's own Postgres and not the compose one |
| Tests | `make test` (or `cd backend && ../.venv/bin/python -m pytest`) → **455 passed** (needs Docker + Keycloak; see §4.8) |
| Fast tests | `make test-fast` — **226 passed**, ~29s. Its ignore list predates `test_principal_repository.py`, which also uses testcontainers and is not on it, so this still needs Docker despite the name; the 2 live-Keycloak tests still skip cleanly when the stack is down. Fixing the ignore list is a Makefile one-liner for whoever next needs a genuinely hermetic fast loop — `pytest -q tests/test_invariants.py` remains the actually-hermetic one (§4 item 8) |
| First-run setup | `mnemosctl bootstrap --org-slug <slug> --org-name <name> --admin-email <addr>`, password from `MNEMOS_BOOTSTRAP_ADMIN_PASSWORD` or the prompt. Idempotent; re-running is safe |
| Bootstrapped locally | org `mnemos` / admin `admin@mnemos.local` / password `mnemos-dev-admin-password` — a **dev-stack credential**, in the same class as Keycloak's `admin`/`admin` and MinIO's `mnemos-dev-secret`, and never to be reused anywhere real |
| Signing in through the browser | org slug `mnemos`, then Keycloak wants a **realm** credential — `analyst@mnemos.local` / `analyst` or `user@mnemos.local` / `user`, **not** `admin@mnemos.local`, whose realm and internal-provider identities collide on email and are denied by design (§4 items 37 and **40**) |
| Type check | `make types` — `mypy --strict` clean across 204 source files |
| DB roles | `migrate` connects as `mnemos` (owner). api/worker/realtime connect as `mnemos_app` |
| Host ports | postgres `15432`, redis `6380`, api `8000`, realtime `8001`, demo MCP `8100`, keycloak `8080`, rustfs `9000/9001`, ollama `11434` |
| UI | **The app shell at `http://localhost:3000`** (F0). Also Swagger `http://localhost:8000/docs` · Keycloak `:8080` (`admin`/`admin`) · RustFS `:9001/rustfs/console/` (`mnemos`/`mnemos-dev-secret`) |
| Frontend gate | `cd frontend && npm ci && npm run lint && npx tsc --noEmit && npm run test && npm run build` → **114 tests pass**, all four clean |
| Browser end-to-end | `cd frontend && npx playwright test e2e/tools.spec.ts --project=chromium` — the B3 register → discover → grant → propose → approve → result journey passed against rebuilt Compose. Needs `npx playwright install chromium` once. Browser tests are not in CI (§4 item 39) |
| Regenerate API types | `cd frontend && npm run generate:api` against a running api. `src/lib/api/schema.ts` is committed and never hand-edited |
| Git identity | `Cheella Sree Harsha <cheellasreeharsha2803@gmail.com>` (repo-local) |
| GitHub | `Harsha2803/mnemos`, private. **Two accounts in `gh`; keep `Harsha2803` active** |

---

## 4. Known gaps and honest weaknesses

Recorded so they are not rediscovered as surprises:

> **A note on milestone IDs in this section.** Items written before 2026-08-03 name the
> milestone that owned a piece of work under the *old* numbering. Forward-looking
> references have been translated to the new IDs; references to milestones that have
> already **shipped** (`M1`, `M2`, `M3.1`–`M3.4`, `M3.7`, `F0`, `F0a`) are left as they
> are, because those are history and renaming history makes the evidence unfindable. If
> you meet an ID you do not recognise, §3.0 carries the full old → new mapping.

1. **Answer retention is a tie under a good embedder** (100% vs 100%). The corpus is
   5.4k tokens — too small for budget pressure to bite. Growing the corpus 10× is the
   single highest-value change to the *benchmark*; deferred until the kernel finishes its
   port (retrieval in `A2`, memory and the compiler in `C4`) so
   it is measured once, on Postgres, rather than twice.
2. **Duplicate waste rises at large budgets** (14% at 3000) because more
   near-threshold content is admitted. Dedup is a threshold, not a guarantee.
3. ~~**Brute-force cosine over all chunks** on every query in `_v1`.~~ **Discharged by
   `A2`, 2026-08-10** *for the live path*. `features/knowledge/adapters/retrieval.py`
   orders by pgvector's `<=>` through the HNSW index `M2` created, with the authorization
   and currency predicates in the same `WHERE`. The `_v1` kernel still contains the
   brute-force scan and still runs the published benchmark on it; that copy dies when the
   memory half is ported in `C4` and the benchmark is re-pointed at Postgres.
4. **`all_chunks()` reloads the whole corpus per operator call** — three times per
   compile. Still true **in `_v1` only**; the ported retrieval path (`A2`) never loads a
   corpus into Python at all. Dies with the rest of `_v1` at `C4`.
5. **No LLM in the loop in the *benchmark*.** The v0.1 benchmark measures *what reaches the
   model*, not answer correctness, and that is still true — `A1` and `A2` put a real model
   in the *product* path, but `bench.py` is still the deterministic-metrics harness and
   must stay one. An LLM-in-the-loop arm is possible now; it must be added *alongside* the
   deterministic metrics, never in place of them, whenever `C4` re-runs the benchmark.
6. **The heuristic tokenizer approximates BPE.** Within a few percent on English prose;
   a `tiktoken` adapter would remove the approximation.
7. ~~**RLS is untested by an automated test.**~~ **Discharged 2026-07-27**, and it was
   worse than "untested" — see §3. `tests/test_tenant_isolation.py` now proves it against
   a real Postgres. The lesson worth keeping: `db doctor` reported the catalogue
   faithfully and the catalogue was not the thing that mattered. **A schema-level report
   is not evidence that a control is in force.** Anything else claimed on the strength of
   `db doctor` alone deserves the same suspicion.
8. **The test suite now needs Docker.** `test_tenant_isolation.py` starts a
   testcontainers Postgres, so `pytest` went from ~1s and hermetic to ~25s and
   Docker-dependent. Accepted deliberately: tenant isolation is a property of Postgres,
   and a fake would only prove the fake isolates. The 23 `_v1` tests remain hermetic, so
   `pytest -q tests/test_invariants.py` is still the fast loop.
9. **`ruff check` is not clean on `tests/test_invariants.py`** — one `RUF059`
   (unused unpacked variable, line ~202). Pre-existing, inherited from v0.1, untouched
   because it is not in the M3 diff. One-line fix whenever that file is next edited.
10. **`context_bundle` and `bundle_item` have no writer yet.** The tables and the budget
    CHECK exist; the compiler that fills them is `C4`.
11. ~~**The frontend is still an empty directory.**~~ **Discharged by `F0`, 2026-08-02**,
    and the screens it named have since arrived: the sign-in form (`A0`), the chat surface
    (`A1`), and the knowledge library plus the inspector's first content (`A2`). What the
    inspector still lacks is the *context bundle* — what was admitted, what was excluded
    and why, and the budget spend — which is `C4`; as of `A2` it shows the cited passage
    and its char span, and its empty state says which half is still missing.
12. **Deviation (M3.2), now confirmed correct by M3.3: the OIDC validator trusts *two*
    configured issuers, not `issuer_internal` alone.** The old §5 said to validate `iss`
    against `issuer_internal`. **A real token from the live realm carries
    `iss = http://localhost:8080/realms/mnemos` — the *public* issuer** (§3, M3.3
    evidence), so the instruction as written would reject every token a browser can
    obtain. Original reasoning:
    Keycloak runs `start-dev` with `KC_HOSTNAME_STRICT=false`, so it stamps `iss` with
    whichever host minted the token — a browser token says `localhost:8080` while the API
    fetches JWKS from `keycloak:8080`. Accepting only the internal URL would reject every
    token a browser can actually obtain. Both URLs are configuration *we* control, so the
    property that matters is intact: **the token's own `iss` never decides**. Pinning
    Keycloak's issuer with `KC_HOSTNAME` instead would collapse this to one URL and is the
    cleaner long-term fix; it is a compose change, and M3.3 owns the realm edits anyway.
13. **Deviation (M3.2): the audience check accepts the client id in `aud` *or* `azp`.**
    Keycloak puts the resource audience in `aud` (usually `account`) and the client the
    token was issued to in `azp`. Requiring `aud == client_id` rejects ordinary Keycloak
    access tokens; accepting any `aud` accepts tokens minted for other clients in the same
    realm. "The client id appears in either position" is the check that actually means
    *this token was issued to us*. PyJWT's own `aud` verification is switched off and
    replaced rather than left on and worked around.
14. ~~**`ThreatModel.md` §5 (EdDSA) still contradicts `core/config.py` (HS256).**~~
    **Settled by M3.4 in favour of HS256**, with the argument written into
    `ThreatModel.md` **§5.1** rather than left as a table cell. Summary: api/worker/realtime
    are one trust domain reading one secret, so there is no verifier that must be unable to
    sign — the only property asymmetric signing buys. EdDSA would turn one environment
    variable into key generation, distribution, rotation and a JWKS endpoint, with the
    private half ending up in that same variable; there is no KMS in this stack (C1). The
    part that actually stops forgeries is identical either way and is the **allow-list**,
    never the token's `alg`.
    **What reverses it, written down so it is not re-litigated from scratch:** the first
    verifier outside the signing trust domain — a separately-deployed MCP tool service
    (`B3`), an external audit consumer, or tokens crossing an organisational boundary. At
    that point verification would require handing out the ability to mint.
    `PlatformTokenConfig` keeps the algorithm as a validated field for exactly that day.
15. ~~**No end-to-end proof against the live Keycloak yet.**~~ **Discharged by M3.3** —
    `test_a_real_keycloak_token_is_accepted_by_the_validator` and
    `test_the_realm_allows_the_api_callback_as_a_redirect_uri` run against the live stack,
    and were confirmed to *skip* rather than silently pass when it is down. It did surface
    the `iss` assumption, exactly as predicted; see item 12.
16. **The live-Keycloak tests point both issuers at `localhost:8080`.** From the host,
    `keycloak:8080` is a compose-network name that does not resolve, so the *two-issuer*
    logic is covered hermetically and the live tests cover "a genuine Keycloak token
    validates". Running them from inside the `api` container would exercise both at once
    and is the obvious improvement whenever the test suite gains a container-side runner.
17. ~~**The OIDC callback returns a subject, not a token.**~~ **Discharged by M3.4** — the
    callback returns `TokenResponse` and sets the refresh cookie, and
    `POST /v1/auth/token` rotates it. A session now survives a reload. What is still
    missing is the *browser* half that uses it; see item 20.
18. ~~**There is no CI. `.github/workflows/` does not exist**~~ — **discharged by PR #4**,
    which added `.github/workflows/ci.yml`: the backend job runs pytest (with a real
    Postgres and a real Keycloak, so the live tests run rather than skip), ruff, `mypy
    --strict` and `alembic check`; the frontend job runs `npm ci`, lint, `tsc --noEmit`,
    test and build. The history below is kept because it explains what the workflow had to
    solve. Before it, `gh pr checks` reported
    nothing and "the PR is green" meant *someone ran the gate locally and said
    so in the merge commit*. That is how PR #2 was merged (2026-08-02): `pytest` 97 passed,
    `ruff` clean, `mypy --strict` clean on new code, `alembic check` clean, pasted into the
    merge message. It is honest but it is not a control — it depends on the person
    remembering, and it cannot fail a merge. **A GitHub Actions workflow running the same
    four commands is a small task and should be picked up as `F0a` or alongside `M3.4`.**
    Note the wrinkle that makes it non-trivial: `pytest` needs Docker (testcontainers) and
    the 2 live-Keycloak tests need a Keycloak service — so the workflow wants
    `services:` containers, or it must run the 92-test hermetic subset and accept that the
    Postgres and Keycloak tests only run locally.
19. **`mypy --strict` is not clean repo-wide.** Two `type-arg` errors in
    `features/identity/adapters/models.py` (M2, `dict` without parameters) and four files
    in the quarantined `_v1/`. Neither is in any recent diff. The `models.py` pair is a
    two-line fix whenever that file is next touched; `_v1/` is fixed by the port (`A2`, `C4`).
    **Updated 2026-08-02 (M3.7):** it is 19 errors, not 6, because `dict`-without-args
    appears in **seven** `adapters/models.py` files, not one — plus one `no-untyped-call`
    in `realtime/main.py` and one `no-any-return` in `routers/auth.py`. All pre-existing
    and none in the M3.7 diff. `type_annotation_map` already maps `dict[str, Any]`, so the
    fix is genuinely mechanical.
20. **`bootstrap` does not reconcile an existing org with a changed `SYSTEM_ROLES`.**
    The idempotency rule is create-if-absent and *never update* (§3, M3.7) — chosen
    because the command takes a password and an upsert in a deploy script would reset the
    administrator's credential on every release. The cost lands here: adding a grant to
    `admin`/`analyst`/`user` in `domain/roles.py` reaches only orgs bootstrapped *after*
    the change. Nothing depends on this yet because the permission matrix (`C1`) does not
    exist, but it
    must be solved before it does — either a data migration per grant change or a separate
    `mnemosctl roles sync` that reconciles `is_system` roles only. A "just re-run
    bootstrap" answer is the wrong one and would drag the password rewrite back with it.
21. **`Database.elevated_session()` is not load-bearing today, and the M3.7 code says so
    rather than implying otherwise.** `org` is the one table migration `0004` deliberately
    left without a policy, so the bootstrap's org `INSERT` would also succeed on an
    ordinary `mnemos_app` session; the elevation is not what makes it work. It is used
    anyway, for one statement, because that statement is the only one in the system that
    provably cannot carry `app.current_org` — naming that in code is worth more than
    saving a statement — and because bringing `org` under a policy later (a parent org, a
    reseller, a soft-delete) would otherwise break bootstrap at the worst possible moment.
    The reasoning is in `adapters/bootstrap_store.py`'s module docstring, so a later reader
    who notices the same thing finds the answer instead of deleting the call.
22. **"`ruff` is clean" depends on which `ruff` you installed.** `pyproject.toml` pins
    `ruff>=0.7` and `mypy>=1.13`; a fresh venv on 2026-08-02 resolved **ruff 0.16.1** and
    **mypy 2.3.0**. Under that ruff, `ruff format --check .` wants to reformat **14
    pre-existing files** (`_v1/` and `tests/`, none touched by M3.7) and `ruff check .`
    reports 11 findings, 10 of them pre-existing. M3.7's gate was therefore run **scoped to
    the changed files**, which is honest but is not the same claim earlier milestones made.
    Two consequences: the CI workflow of item 18 must pin exact tool versions or it will
    fail its first run on code nobody changed, and the repo-wide reformat is a one-commit
    chore somebody should land on its own so it never contaminates a feature diff.
23. **The Keycloak realm users are not local `app_user` rows.** `bootstrap` seeds exactly
    one user, the admin, and it is a *password* account on the `internal` provider. The
    three realm users (`admin@`, `analyst@`, `user@mnemos.local`) can complete the OIDC
    round trip — M3.3 proved that — but land as an `AuthenticatedSubject` carrying an
    external subject and no local user. Just-in-time provisioning is M3.4's decision
    (§5), which is why bootstrap does not guess at it. The practical effect until then:
    the seeded admin signs in with the **internal** provider by naming it, while the org
    default sends the browser to Keycloak.

24. ~~**C12 is not satisfied for `M3.4`: the backend landed without its UI slice.**~~
    **Discharged by `A0`, 2026-08-03.** The sign-in screen, session handling and the
    protected shell are in `frontend/`, and a person signs in through a browser rather than
    by hand or through the test suite. Kept because the *reason* it was ever open is worth
    remembering: `frontend/` was an empty directory, so `F0` had to exist before a sign-in
    screen could be built *in* anything. That is a sequencing argument and it does not
    generalise — it was written down precisely so "the backend landed and the UI is next"
    could not become a habit.

25. **The refresh window slides; there is no absolute session lifetime.** Every rotation
    sets `expires_at = now + refresh_token_ttl_s`, so an actively used session never
    reaches an end — fourteen days is an *idle* timeout, not a maximum. Capping it needs
    the chain root's `issued_at`, which means either a walk to the root on every refresh or
    a `family_id` column and a migration. Neither is worth doing until a policy asks for
    it. Pinned by `test_the_refresh_window_slides_on_every_rotation` so it stays a decision
    somebody made rather than one nobody noticed.

26. **A user who deliberately opens two tabs mid-refresh revokes their own session.**
    **Largely closed by `A0`** — the browser client serializes refreshes across tabs with
    the Web Locks API, so tab B waits and then refreshes against the cookie tab A already
    rotated. The residue, and what is still unverified, is §4 item 36. The backend
    behaviour below is unchanged and is still the right trade —
    the alternative is two live chains from one credential, which is the state the family
    kill exists to prevent. It does mean the frontend interceptor in §5 item 8 is a
    *correctness* requirement and not an optimisation, and that a future non-browser client
    has the same obligation. If it proves painful in practice the fix is a short grace
    window keyed on `(session_id, presented_hash)` — deliberately not built on speculation.

27. **M3.4's original §4 items 21 and 24 are resolved, not deleted.** Item 21 ("nothing
    seeds an org") is discharged by `M3.7`, which merged first and seeded org `mnemos`;
    the prerequisite it warned about is satisfied. Item 24 (repo-wide `ruff` reports 10
    findings, not the 1 that item 9 claims) is the same finding as item 22 above, reached
    independently by two agents on two branches — which is itself the evidence that it is
    real and that the repo-wide format chore is overdue. Item 9's "one finding" claim is
    wrong and both of those items supersede it.

28. **`/readyz` publishes an empty response schema, so its generated type is `unknown`.**
    It returns a bare `JSONResponse`, so FastAPI describes the body as `{}` and
    `openapi-typescript` correctly emits `unknown` — which is honest, and useless to a
    caller. `frontend/src/lib/api/readiness.ts` therefore narrows the payload at runtime.
    That is **not** a hand-written mirror of a Pydantic model (there is no model to
    mirror), and it throws on an unrecognised shape rather than coercing one, because a
    green light beside a body nobody understands is worse than an error. **The real fix is
    a response model on `/readyz`**, and it belongs to the next task that touches Python.
    It is a five-line change and `A0` is the natural moment.
29. **Deviation (F0): `--ease-spring` was pseudo-code in DesignSystem §2.5 and now has a
    real value.** It was written `linear(/* or a spring via Framer Motion */)`, which no
    browser can parse, so the token could not be defined at all — and F0's own test that
    every documented token exists in `globals.css` failed on exactly that. It is now a real
    `linear()` easing with a 1.017 overshoot, and §2.5 carries the same value. Framer
    Motion is **not yet a dependency**: F0's only motion is one CSS width transition, and
    an unused animation library in `package.json` is a bigger lie than a missing one. It
    arrives with the first component that needs interruptible physics.
30. **jsdom cannot evaluate two of the things F0 asserts, so those halves are asserted
    differently and it is worth knowing which.** jsdom has no `prefers-color-scheme` and
    no layout, and its CSS parser predates cascade layers (`src/test/harness.ts` flattens
    them, or the suite would see eleven rules out of several hundred). So: theme
    *resolution* is asserted through real computed custom properties; the media block's
    `:root:not([data-theme="light"])` scope — which is the entire mechanism — is asserted
    against the compiled stylesheet; and both were then **confirmed in headless Chrome over
    CDP**, along with the 260/320/736px column widths and the absence of a theme flash. A
    control asserted only one layer below where it takes effect is not asserted (§4.7,
    §3 M3.2a). Playwright, at `A0`, is where this stops being a bespoke
    script.
31. **The frontend has no `mypy`-equivalent gate on the generated client's *runtime*
    shape.** `schema.ts` guarantees the types the API *documents*; it guarantees nothing
    about the body the API actually sends, and for `/readyz` it documents nothing at all
    (item 20). `parseReadiness` closes that for one endpoint by hand. If a third or fourth
    endpoint needs the same treatment, that is the signal to add a runtime validator
    generated from the schema rather than to write a third narrowing function.

32. **The whole stack was never rebuilt from source between M3.4 and F0, and `main` could
    not start.** `M3.4` added a minimum-length check on `jwt_secret` (an HMAC-SHA256 key
    shorter than its own digest signals a value nobody chose deliberately) but
    `docker-compose.yml` still shipped the 19-byte `dev-only-change-me`. The first
    `docker compose up -d --build api` after F0 merged put the API into a crash loop with
    `ConfigurationError: jwt_secret is shorter than an HMAC-SHA256 key should be`, and
    `web` never started because it waits on `api` being healthy. Fixed in the same commit
    as this entry.

    **Every test passed throughout.** M3.4's agent verified its work against an API it ran
    locally on `:8010` with its own settings, and its 191 tests construct
    `PlatformTokenConfig` directly — so nothing in the suite ever read
    `docker-compose.yml`. This is the same lesson as `db doctor` (item 7) and the error
    boundary (§3, M3.2a), in a third place: **a control verified one layer away from where
    it takes effect is not verified.** The concrete gap is that CI builds no images and
    runs no `docker compose up`, so "the stack starts" is asserted by nobody. A compose
    smoke job — build, `up -d`, poll `/readyz` and `:3000`, tear down — is the check that
    would have caught this. **It now exists** — the `compose` job in
    `.github/workflows/ci.yml` builds the images, starts the stack, waits for `/readyz` and
    for `:3000`, and checks `mnemosctl` shipped in the image. `ollama` is the one service it
    excludes, because nothing it asserts needs a 2 GB model pull.

33. **`core/config.py`'s default `database_url` points at `localhost:5432`, which on the
    development machine is a *different Postgres*.** The compose stack maps its Postgres to
    host port **15432** precisely because this machine already runs its own on 5432. So
    `cd backend && alembic check` from the host connects to the wrong server and fails with
    `InvalidPasswordError: password authentication failed for user "mnemos_app"` — and the
    worse outcome is the one where a stray local database *does* answer and the check passes
    against something that is not the stack. The `Makefile`'s `migrate`/`migrate-down`/
    `check` targets now run through the `migrate` compose service, which is the only one
    holding the table owner's DSN and which resolves `postgres` over the compose network.
    Every `alembic check` claim in §3 that was run from a host venv should be read as
    unverified unless the DSN was overridden; the drift itself is confirmed absent, by
    `make check` against the real database on 2026-08-03.

34. **Deviation (`A0`): `GET /auth/oidc/authorize` and `/callback` answer a browser with
    redirects, not with JSON.** The written spec had `authorize` 401 on an unknown org and
    `callback` return a `TokenResponse` body; three tests asserted exactly that and were
    rewritten. The reason is that both endpoints have exactly one caller and it is a
    **top-level browser navigation** — one from the sign-in form, one from Keycloak — so a
    JSON body is a page of machine-readable text rendered at a person who expected an
    application. There was no way to satisfy `test_signin_error_is_identical_for_unknown
    _org_and_denied_login` on *rendered text* while the failure never reached a rendered
    page, and the callback-denied half (a cancelled Keycloak login) cannot be preflighted
    from the browser at all.
    **Nothing about the disclosure changed.** Every failure produces one identical URL with
    one constant flag — `?error=auth_failed`, not an error code, with deliberately nothing
    to branch on — and `test_every_login_failure_produces_the_same_url` asserts that four
    different causes yield one `Location`. The success path carries **no token in the URL**:
    the callback sets the cookie and the page it lands on exchanges it, because a token in
    a query string is a token in browser history, in the next request's `Referer`, and in
    every proxy log along the way. The redirect target comes from `Settings.web_base_url`
    and never from the request, so it cannot be turned into an open redirect on the one
    route where a credential has just been minted.
    **What this costs:** a non-browser client can no longer read the pair out of the
    callback. Nothing has one — the callback is unreachable without a `state` that only a
    browser round trip produces — and `POST /auth/token` remains JSON for machine callers.

35. **Deviation (`A0`): `GET /auth/me` is pulled forward from `C1`.** `APIContract.md`
    listed it under RBAC. The shell has to name the signed-in user in the sidebar footer
    (`A0` scope item 4) and the access token cannot supply it: it carries `sub`, `org`,
    `sid` and nothing else, by design. Only two other options existed and both are worse —
    put an email in the token, which is exactly the claim discipline `domain/token.py`
    exists to enforce, or ship a placeholder, which C12 forbids.
    It **reports** effective grants and enforces none. The permission matrix is still `C1`,
    and `require_permission(...)` was deliberately **not** written: there is no route to
    apply it to yet, and an unapplied, untested check is the stub §0 rule 5 forbids. The
    reporting is not idle either — it is how
    `test_the_guard_hydrates_roles_from_the_repository_not_the_token` observes hydration at
    the boundary rather than one layer below it, which is the M3.2a lesson.

36. **The cross-tab refresh lock is real but was not exercised with two real tabs.**
    §4 item 26 records that two tabs refreshing at once revoke their own session. `A0`
    solves it with the **Web Locks API**: `navigator.locks.request` serializes the refresh
    across every tab on the origin, and serializing is what makes it safe — tab B waits,
    then refreshes against the cookie tab A has already rotated, so both succeed and no
    token is written anywhere both tabs can read. That last clause is the point; sharing
    the token would mean `localStorage`, which is the thing the whole design avoids.
    **What is unverified:** jsdom has no `navigator.locks`, so the unit tests cover the
    in-tab collapse and the fallback path, and the cross-tab claim rests on the
    specification rather than on an observation. Driving two Playwright pages through a
    simultaneous refresh is the test that would close it, and it needs a way to hold the
    API's `/auth/token` response open on demand. **The fallback is the honest residue:** on
    a browser without Web Locks (Safari before 15.4) the behaviour is exactly what it was
    before — bounded by the in-tab promise, and item 26's hazard intact.

37. **The dev stack has two different "admin" credentials and they are not
    interchangeable.** `mnemos-dev-admin-password` (§3 Environment) is the *internal*
    provider's password for the local `app_user` row `mnemosctl bootstrap` wrote. Keycloak's
    login form wants the **realm** credential from `deploy/keycloak/mnemos-realm.json`,
    which is `admin`. The Playwright run failed for a full minute against the wrong one
    before this was noticed, and the failure looked like a broken login rather than a wrong
    password. Both are dev-stack credentials in the class of Keycloak's own `admin`/`admin`;
    neither is ever to be reused anywhere real. Recorded because the next person to write a
    browser test will reach for the one in the tracker.

38. **The `A0` end-to-end run used a locally-run API and frontend, not the compose
    containers.** `:8010` and `:3100`, against the shared Postgres, Redis and Keycloak. The
    shared `api` and `web` containers still carry the pre-`A0` image and rebuilding them
    would have disrupted work in flight on other branches (the same constraint `M3.4`
    worked under). Two consequences, both temporary: the seeded `identity_provider` row
    names `issuer_internal = keycloak:8080`, which does not resolve from the host, so the
    run used a throwaway org bootstrapped with `localhost` issuers and **deleted
    afterwards** (`SELECT slug FROM org` → `mnemos` only, verified); and the realm client
    needed `http://localhost:8010/...` in `redirectUris` for the duration, **restored and
    verified afterwards**. Nothing about the flow is specific to those ports — CI's
    `compose` job proves the images build and the stack starts — but "it works in the
    shipped containers" is asserted by the compose smoke job and not by the browser run.

39. **`test:e2e` is not in CI, and that is a choice rather than an oversight.** It needs
    Postgres, Redis, a Keycloak with the realm imported, a bootstrapped org and a running
    frontend; CI's `compose` job stands up four of those five and could plausibly host it.
    It is left out because the Playwright browser download plus a real IdP round trip is
    several minutes on every PR, for a suite whose value is highest when a human runs it
    against the stack they are about to demonstrate. The cost is that a regression in the
    login flow is caught by nobody until somebody runs `make` and clicks. **`D1` owns
    moving it into CI**, where an e2e job over the whole stack is already scoped.
    `frontend/e2e/chat.spec.ts` (`A1`) joins `auth.spec.ts` under the same exclusion, for
    the same reason.

40. **The bootstrap admin cannot sign in through Keycloak as itself, and the golden path in
    §3's Environment table used to recommend exactly that.** Found while verifying `A1`
    against this repo's own persistent, already-bootstrapped `mnemos` org rather than the
    throwaway org item 38 used to sidestep it. `mnemosctl bootstrap` creates
    `admin@mnemos.local` as an **internal**-provider `app_user` (password-based,
    `external_subject` NULL). The seeded Keycloak realm *also* has a user named
    `admin@mnemos.local`. Signing in through Keycloak as that realm user reaches
    `TokenService`'s JIT-provisioning path (`M3.4`), which matches on `external_subject` and
    never on email — correctly, per its own docstring — so it finds the internal user
    already holding that email and denies with `"email 'admin@mnemos.local' already belongs
    to a different subject in this org"`. This is the *design* working as intended; the gap
    is that nothing had verified the two seeded "admin" identities collide until a browser
    actually tried both.
    **The practical consequence:** today, only `analyst@mnemos.local`/`analyst` and
    `user@mnemos.local`/`user` — the two realm users bootstrap does not create an internal
    counterpart for — can complete a real Keycloak sign-in against a stack whose `mnemos`
    org has been bootstrapped once. `frontend/e2e/auth.spec.ts` and `chat.spec.ts` both sign
    in as `analyst@mnemos.local` for exactly this reason, and both pass seven-for-seven and
    one-for-one against this repository's actual persistent stack — which is new: before
    this fix, `auth.spec.ts` run against the containers rather than against `A0`'s original
    locally-run API/frontend failed 4 of 7 cases with this same denial.
    **Not fixed at the root, on purpose.** Three real fixes exist — give the bootstrap admin
    a different default email, give the Keycloak realm's demo admin a different email, or
    ship a password-login HTTP endpoint so the internal admin has *any* reachable route (none
    exists today; `InternalProvider` from `M3.2` has no router) — and each is a decision
    about the golden path or the realm seed that deserves its own review rather than a fix
    folded into an unrelated milestone's diff. Recorded here so it is a decision the next
    future identity work makes on purpose rather than rediscovers; deferred `C1` no longer
    sits on the committed finish line.

41. **Nothing in the API process had ever imported the full model registry
    (`mnemos.platform.models`).** `platform/db.py`'s own docstring says every model module
    must be imported there or it "silently disappears from `alembic check`" — true, and it
    obscured that the registry is *also* what makes cross-feature foreign keys resolvable at
    all when the ORM configures its mappers. Every route built before `A1` happened to touch
    only tables whose foreign keys resolve within their own feature's already-imported
    models, so the gap cost nothing until `chat_message.bundle_id`'s `ForeignKey` to
    `context_bundle` (a table `features/context/` owns) was the first one to reach across a
    feature boundary. The failure was `sqlalchemy.exc.NoReferencedTableError`, raised from
    inside a live `SELECT`, not from `alembic check` — which passed throughout, because
    Alembic's own `env.py` already imports the registry correctly and was never what was
    missing. Fixed with one import in `entrypoints/api/main.py`'s composition root, which is
    also the answer for `worker` and `realtime` if either ever gains an ORM path that
    crosses a feature boundary before something else has imported the registry first.
42. **The citation view shows the whole retrieved passage, not the text around it** (UI
    revamp, 2026-10-22). The revamp brief asked for "the quoted passage in its surrounding
    text". A citation's `quoted_text` is already the complete chunk the model was given, so
    the inspector shows all of it with title, page, character range and relevance. The
    *neighbouring* chunks are not shown, deliberately: no endpoint returns them, and one that
    fetched chunks by document and ordinal would have to re-apply retrieval's tag ACL outside
    the scan (C4) — a security-relevant backend change, not the small field the brief
    allowed. If it is wanted, build it as `GET /knowledge/documents/{id}/passages/{chunk_id}`
    that authorizes through the same tag predicate retrieval uses, with a test that a chunk
    from an unreachable document is refused, and only then show neighbours in the inspector.

---

> ### 2026-08-22 — `C3` deliverable 1 done: folders
>
> **Backend.** `features/chat/domain/ids.py` gained `FolderId` (plus `BookmarkId`/
> `FeedbackId`, declared now since they share the file, unused until deliverables 2-3).
> `domain/models.py` gained `FolderRecord` and `ChatSessionSummary.folder_id`.
> `application/ports.py`'s `ChatRepository` gained `create_folder`/`list_folders`/
> `get_folder`/`rename_folder`/`delete_folder`, plus the `UNSET`/`_UnsetType` sentinel that
> lets `rename_session` distinguish "the caller didn't mention `folder_id`" from "the caller
> sent `folder_id: null`" — a plain `None` default couldn't carry that distinction because
> `None` is also the valid "no folder" value. `SqlChatRepository` implements all five against
> the `folder` table that has existed, unused, since `M2`; `list_folders` orders
> `position ASC, id ASC` — the explicit `id` tiebreak the 2026-08-22 `D1` notes above describe
> fixing for `SqlToolRepository`, applied here from the start rather than discovered as a bug
> later. New `application/folders.py`'s `FolderService` mirrors `features/tools/`'s
> two-services-one-repository shape. New router `entrypoints/api/routers/folders.py`:
> `POST/GET /chat/folders`, `PATCH/DELETE /chat/folders/{id}`. `PATCH /chat/sessions/{id}`
> now also accepts an optional `folder_id`, read via Pydantic's `model_fields_set` so
> "omitted" and "explicitly null" stay distinguishable on the wire. Folder ownership is
> checked before a session can be filed into one — a folder id from a different user in the
> same org (RLS alone would not catch this, same org) is a 404, matching the "not yours" 404
> `_owned_session` already established for sessions.
>
> **Tests.** `backend/tests/test_folders_endpoints.py` (7 tests, real Postgres via
> testcontainers, same shape as `test_chat_endpoints.py`): full CRUD round trip; a
> tied-position determinism test (every new folder defaults `position=0`, so more than one
> un-reordered folder is exactly the tied-sort shape the tiebreak exists for — two listings
> of five same-position folders return the identical order); moving a session into/out of a
> folder; renaming a session while filed does not un-file it; deleting a folder un-files its
> sessions without deleting them; cross-org 404; cross-user-same-org 404 (RLS cannot produce
> this one, the service's `user_id` check has to); moving a session into another user's
> folder is refused. All 14 pre-existing `test_chat_endpoints.py` tests still pass unchanged.
> Full suite: `pytest tests/ -q` — 260 passed, 0 regressions. `ruff`/`ruff format`/
> `mypy --strict` clean on every changed file.
>
> **Frontend.** `lib/chat/api.ts` gained `Folder`/`FolderList` types and
> `fetchFolders`/`createFolder`/`renameFolder`/`reorderFolder`/`deleteFolder`/
> `moveSessionToFolder`, plus `CHAT_FOLDERS_QUERY_KEY`; `renameSession` grew an optional third
> `folderId` argument using the same omit-vs-null distinction as the backend (`JSON.stringify`
> drops an `undefined` property, which is what makes "omitted" reach the wire as "omitted").
> `ChatSessionList.tsx` now groups sessions by folder first (every folder shown even when
> empty, so a just-created folder does not vanish until something is filed into it), then
> falls back to the existing Today/Yesterday/Previous 7 days/Older buckets for whatever is
> unfiled. New folder create (a `FolderPlus` icon button, inline naming input, the same
> `RenameField` component session rename already used, now shared and given a `label` prop),
> per-folder rename/delete (same icon-button and confirmation-dialog pattern as sessions,
> generalized `pendingDelete` to a `{kind: "session"|"folder"}` union so one dialog serves
> both), and a per-session "move to folder" control — deliberately a native `<select>` rather
> than adding `@radix-ui/react-dropdown-menu` as a new dependency the project did not already
> have, per DesignSystem §6's "check what already exists first."
>
> **Frontend tests.** `ChatSessionList.test.tsx`'s `aSession()` fixture gained
> `folder_id: null` (the field is now non-optional on the wire; without it, sessions matched
> neither a folder group nor the unfiled bucket and vanished from the render entirely — this
> is exactly why the test fixture needed fixing, not the production equality check loosened
> to tolerate a stale fixture) and every `stubRouter` gained a `GET /chat/folders` branch.
> Full suite: `npm test` — 114 passed, 0 regressions. `npm run typecheck` and `npm run lint`
> clean.
>
> **Live-verified in a real browser**, not just tests: rebuilt the `api` and `web` containers
> in the existing dev-stack (`docker compose build api web && docker compose up -d api web`),
> regenerated `frontend/src/lib/api/schema.ts` via `npm run generate:api` against the live
> rebuilt API, then drove a real signed-in Chromium session (Playwright, ad hoc — no
> `chromium-cli` available in this environment) through: create two folders, create a session,
> move it into one, confirm the sidebar regroups it under that folder's heading, rename it
> while filed (stays filed), reload the page (grouping survives), delete the folder (session
> reappears unfiled under Today, not deleted; the still-empty second folder remains listed).
> Screenshots confirmed the delete-confirmation dialog names the specific folder and states
> conversations move back to unfiled rather than being destroyed, matching DesignSystem §4.
> Zero console errors on the clean run. Test folders/sessions created during this manual
> verification were deleted from the dev database afterward so they do not pollute
> `make demo-seed`'s deterministic state.
>
> **Not done yet, by design — deliverables 2-5** (bookmarks, feedback, history search, audit
> log) remain. `BookmarkId`/`FeedbackId` exist as unused domain ids; nothing else for those
> three deliverables has been built yet.

---

> ### 2026-08-22 — `C3` deliverable 2 done: bookmarks
>
> **Backend.** `domain/models.py` gained `BookmarkRecord` and `BookmarkedMessage` (a bookmark
> joined to the message it points at and the session that owns it — the exact shape
> `GET /chat/bookmarks` answers with, so the bookmarks screen never has to make a second call
> per row) plus `BookmarkPage`. `ChatMessageRecord` gained `bookmarked: bool = False` — default
> `False` so a message still streaming in (which cannot be bookmarked before it exists) needs
> no special-casing. **Deliberately did not widen `list_messages`'s signature**: threading a
> caller identity through it would also touch `features/context/`'s `ContextService`, a
> caller outside this feature that only reads message content for a prompt and has no reason
> to know who is asking. Instead, a new `list_messages_with_state(org_id, session_id, user_id)`
> — a `LEFT JOIN`-shaped `EXISTS` subquery, one query, not a per-message lookup — is used only
> by `ChatService.get_session_detail`, the one caller that renders a bookmark button.
>
> `upsert_bookmark` checks message ownership (message → session → `user_id`) inside the same
> statement before the `ON CONFLICT (user_id, message_id) DO UPDATE` upsert, so a caller
> cannot bookmark a message it could not otherwise read by guessing a UUID — returns `None`,
> which the service turns into the same 404 `_owned_session` uses for "not yours." New router
> `entrypoints/api/routers/bookmarks.py`: `PUT`/`DELETE /chat/messages/{id}/bookmark`,
> `GET /chat/bookmarks` (cursor-paginated, explicit `id` tiebreak). `PATCH`'s idempotent `PUT`
> (not `POST`) reflects that bookmarking twice is the same action twice, not a conflict.
>
> **Tests.** `backend/tests/test_bookmarks_endpoints.py` (7 tests, real Postgres): bookmark
> with a note → list → remove round trip; bookmarking the same message twice updates the note
> rather than creating a second row; `GET /chat/sessions/{id}` reflects `bookmarked` state
> before and after; removing a bookmark that does not exist is a 404; bookmarking another
> user's message in the same org is a 404 (RLS cannot produce this, the join has to);
> bookmarking a message from another org is a 404; a bookmark from one user is invisible to
> another user's list. Full suite: 267 passed (260 + 7), 0 regressions. `ruff`/`ruff format`/
> `mypy --strict` clean.
>
> **Frontend.** `lib/chat/api.ts` gained `upsertBookmark`/`removeBookmark`/`fetchBookmarks` and
> `CHAT_BOOKMARKS_QUERY_KEY`. `MessageBubble.tsx` gained a bookmark toggle in the existing
> per-message action row (`Bookmark`/`BookmarkCheck`, `aria-pressed`, joining "Inspect
> answer"/"Copy") and a stable `id="message-{id}"` on the bubble root so a bookmarks-list row
> can link straight to the exact message. The toggle is optimistic (flips immediately, reverts
> only on a failed request) rather than round-tripping before showing state. New page
> `frontend/src/app/(app)/bookmarks/page.tsx`, the Tool-console list-screen pattern: every
> bookmarked message across every session, newest first, each linking to
> `/chat/{session_id}#message-{message_id}`, with its note and a remove control. Added
> `{ href: "/bookmarks", label: "Bookmarks", Icon: Bookmark }` to `destinations.tsx`.
>
> **Frontend tests.** New `components/chat/bookmark.test.tsx` (3 tests): the bookmark button
> reports which message it toggled; a bookmarked message shows `aria-pressed="true"` and the
> "Remove bookmark" label; a user turn never gets a bookmark button. Full suite: 117 passed
> (114 + 3), 0 regressions. `npm run typecheck` and `npm run lint` clean.
>
> **Live-verified in a real browser**: rebuilt `api`/`web`, regenerated `schema.ts`, then
> opened an existing demo-seeded conversation, bookmarked its answer, confirmed the button
> flips to "Bookmarked" state, reloaded the page and confirmed the bookmark survived (proving
> the state came from the server, not local-only), visited `/bookmarks` and found the same
> message with a working link back to it, removed it from that screen, and confirmed the
> empty state ("No bookmarks yet") renders correctly afterward. Zero console errors.
>
> **Not done yet, by design — deliverables 3-5** (feedback, history search, audit log) remain.

---

> ### 2026-08-22 — `C3` deliverable 3 done: feedback
>
> **Backend.** `domain/models.py` gained `FeedbackRecord`; `ChatMessageRecord` gained
> `feedback: FeedbackRating | None = None` alongside `bookmarked`, same absent-while-streaming
> reasoning. `list_messages_with_state` (added in deliverable 2, anticipated this) now also
> `outerjoin`s `feedback` filtered to `user_id` in the same query — one extra join, not a
> second round trip. `upsert_feedback`/`remove_feedback` mirror `upsert_bookmark`'s
> ownership-checked-in-statement shape exactly. New router `entrypoints/api/routers/
> feedback.py`: `PUT`/`DELETE /chat/messages/{id}/feedback`, `{rating: "up"|"down", comment?}`.
> **No list endpoint** — feedback is per-message state read through `ChatMessageRecord`, not a
> standalone screen; an aggregate feedback view is the `C2`-adjacent extension named out of
> scope in the original brief. The schema's `reason` column stays unused, as planned — only
> `comment` (free text) is exposed, no invented taxonomy.
>
> **Tests.** `backend/tests/test_feedback_endpoints.py` (7 tests, real Postgres): rate up then
> switch to down with a comment updates the same row, not a new one; session detail reflects
> feedback before/after; removing feedback clears it; removing feedback that does not exist is
> a 404; rating another user's message in the same org is a 404 (RLS cannot produce this, the
> join has to); rating a message from another org is a 404; a session belonging to a different
> user cannot even be read, confirming isolation. Full suite: 274 passed (267 + 7), 0
> regressions. `ruff`/`ruff format`/`mypy --strict` clean.
>
> **Frontend.** `lib/chat/api.ts` gained `upsertFeedback`/`removeFeedback`. `MessageBubble.tsx`
> gained `ThumbsUp`/`ThumbsDown` buttons in the action row — filled vs. outline icon marks
> selection (never colour alone, DesignSystem §3), `aria-pressed` reflects state. Clicking the
> already-selected thumb clears the rating (a real toggle, not just two one-way buttons).
> Thumbs-down submits the rating immediately *and* reveals an optional single-line "What went
> wrong? (optional)" field right after — typing something and pressing Enter (or blurring)
> attaches it as `comment` via a second upsert to the same row; leaving it empty is a complete,
> valid action on its own. Both ratings are optimistic, same pattern as the bookmark toggle.
>
> **Frontend tests.** New `components/chat/feedback.test.tsx` (5 tests): rating up reports the
> message and rating; rating down reveals the comment field; typing a comment and pressing
> Enter attaches it to the down rating; clicking an already-selected thumb clears it; a user
> turn never gets rating buttons. Full suite: 122 passed (117 + 5), 0 regressions.
> `npm run typecheck` and `npm run lint` clean.
>
> **Live-verified in a real browser**: rebuilt `api`/`web`, regenerated `schema.ts`, then on an
> existing demo-seeded answer: rated it down with a comment, confirmed the filled-icon selected
> state and the comment field's inline appearance, reloaded and confirmed the down rating
> persisted from the server, switched to up, then clicked the selected thumb again and
> confirmed the rating cleared back to the unrated state. Zero console errors. `feedback` table
> confirmed empty afterward — the clear-on-second-click step is what left it that way, not a
> manual cleanup step.
>
> **Not done yet, by design — deliverables 4-5** (history search, audit log) remain.

---

> ### 2026-08-22 — `C3` deliverable 4 done: history search, and two real bugs found closing it
>
> **A real schema change, not just application code.** New migration
> `backend/migrations/versions/0008_chat_message_search.py`: `chat_message` gains a
> `content_tsv tsvector GENERATED ALWAYS AS (to_tsvector('english', content)) STORED NOT NULL`
> column plus a GIN index — Postgres keeps it consistent with `content` on every write, no
> application code involved. Verified reversible (`alembic downgrade 0007` then `upgrade
> head` again, clean both directions) and consistent with the ORM model (`alembic check`
> passes — `ChatMessage.content_tsv` is declared with `Computed(..., persisted=True)` and the
> GIN index is declared in `__table_args__`, matching the migration's raw SQL exactly; without
> both of those the check fails with a spurious `modify_nullable`/`remove_index` diff).
>
> **Backend.** New `SqlChatRepository.search_sessions`: raw SQL (a `WITH` of a title-`ILIKE`
> branch ranked fixed-high, a full-text `websearch_to_tsquery` branch ranked by `ts_rank`,
> `DISTINCT ON` deduped to one row per session, explicit `id` tiebreak) — the same
> `text()`-with-bound-params shape `features/knowledge/adapters/jobs_repository.py` already
> uses for a query this awkward to express through the query builder. `ChatSessionSummary`
> gained `snippet: str | None = None`, populated only for a content match. `GET /chat/sessions`
> gained an optional `q` param — same endpoint, same response shape, not a new route; an
> empty/whitespace `q` is treated as no search. **No cursor for search results** — a
> deliberate, stated scope cut (TRACKER §5's original brief), not an oversight.
>
> **A real bug found and fixed while building this, not just verified:** the plan called for
> disabling `ts_headline`'s default `<b>...</b>` match-highlighting via `StartSel=, StopSel=`
> in its options string, so a snippet would reach the frontend as plain text. Postgres rejects
> empty option values outright — `invalid parameter list format` — a syntax error, not a way
> to suppress the tags. Fixed by keeping the default highlighting and stripping `<b>`/`</b>`
> in Python (`_plain_snippet`) before the value ever reaches `ChatSessionSummary`, with a
> regression test (`test_a_session_is_found_by_message_content_it_does_not_title_match`
> asserts `"<b>" not in snippet`) so a future change to the options string cannot silently
> reintroduce raw HTML on the wire. Caught by the live browser verification below, not by the
> unit tests alone — the first browser check (before this fix shipped to the rebuilt `api`
> container) showed literal `<b>revenue</b>` text in a real search result.
>
> **A second real gap, operational rather than a code bug:** rebuilding `docker compose build
> api` does **not** rebuild the `migrate` service, even though both build from the same
> `backend/Dockerfile` — they are two separate service definitions and therefore two separate
> images. Restarting only `api` after adding migration `0008` left `migrate` on its old image;
> the next `docker compose up -d api` run re-triggered `migrate` (a one-shot dependency), which
> failed with `Can't locate revision identified by '0008'` because its baked-in `migrations/`
> directory didn't have the new file yet, even though the *database* already had `0008`
> applied (from testing `alembic check` locally). Fixed by rebuilding both
> (`docker compose build api migrate`). Any future migration-bearing deliverable in this
> milestone needs the same two-service rebuild, not just `api`.
>
> **Tests.** `backend/tests/test_search_endpoints.py` (5 tests, real Postgres): a session found
> by content it does not title-match, with a clean plain-text snippet; a title match ranks
> above a content-only match for the same query; a session with genuinely no match is excluded;
> another org's matching session never appears; a blank query falls back to ordinary recency
> listing byte-for-byte. Full suite: 279 passed (274 + 5), 0 regressions. `ruff`/`ruff format`/
> `mypy --strict` clean; `alembic check` clean.
>
> **Frontend.** `lib/chat/api.ts`'s `fetchSessions` gained an optional `query` argument.
> `ChatSessionList.tsx`: the existing search input's client-side `.includes()` title filter is
> **replaced**, not augmented — a 300ms-debounced call to the search-augmented endpoint once
> `query.trim()` is non-empty, rendering a new flat `SearchResults` list (ranked, not grouped
> by folder/recency — "which folder is this session in" is not what a search answers) with a
> snippet shown under any row that matched by content. Clearing the query returns to the
> existing folder/recency-grouped view unchanged. This is a genuine behavior change from what
> shipped in deliverable 1, not an additive one — worth being explicit about since a reviewer
> diffing behavior should be able to see title-only matching stopped being the whole story.
>
> **Frontend tests.** New `components/chat/search.test.tsx` (2 tests): typing a query calls
> the search endpoint with `q` set and renders the returned snippet; a query with no matches
> shows "No conversations match." Full suite: 124 passed (122 + 2), 0 regressions.
> `npm run typecheck` and `npm run lint` clean.
>
> **Live-verified in a real browser**, and this is exactly where the `ts_headline` bug above
> was actually caught: rebuilt `api`+`migrate`+`web`, regenerated `schema.ts`, searched a term
> matching both a session title and a message body, confirmed the title match ranks first and
> a genuine flat-list re-render replaces the grouped view (not a filter within it), confirmed
> the content match's snippet rendered as clean text only after the `api` rebuild picked up
> the fix, searched a nonsense term and got "No conversations match.", and cleared the search
> to confirm the folder/recency view returns. (One visual read of the DOM initially reported
> the same title-matching session appearing "8 times" — traced to `MarqueeText`'s scroll-loop
> rendering the label into multiple text nodes for the CSS marquee effect, confirmed by the
> screenshot showing exactly two real rows; not a duplicate-results bug.) Zero console errors
> on the final run.
>
> **Not done yet, by design — deliverable 5** (audit log) remains.

---

> ### 2026-08-23 — `C3` deliverable 5 done: audit log, and `C3` is complete
>
> **The write path is a new vertical slice inside `features/observability/`**, which held
> only the `AuditLog`/`InferenceCall` ORM models before this — `domain/{ids,models}.py`
> (`AuditEventRecord`, `AuditEventPage`), `application/{ports,service}.py` (`AuditRepository`
> protocol, thin `AuditService`), `adapters/repository.py` (`SqlAuditRepository`, the same
> `self._db.session(org_id=...)` idiom every other repository uses). New router
> `entrypoints/api/routers/audit.py`: `GET /audit/events` with `actor_id`/`action`/
> `resource_kind`/`outcome`/`since`/`until`/`limit`/`cursor` filters, explicit `id` tiebreak
> on `occurred_at DESC, id DESC`.
>
> **Permission.** New resource `audit`, one action `read` — added to
> `features/identity/domain/roles.py`'s resource vocabulary docstring, **deliberately not**
> added to `analyst`'s or `user`'s `SYSTEM_ROLES` grants. Only `admin`'s `*:*` covers it. A
> non-admin caller gets a real `AuthorizationError` (403), checked explicitly in the router
> rather than relying on a route-level dependency, so the message can name the capability
> ("only administrators can view the audit log") instead of a generic denial.
>
> **The eight bounded call sites, exactly as scoped, no more:**
> `TokenService.issue_for_subject` (`auth.sign_in`, allow after a session opens, deny on any
> `AuthenticationError` raised *after* the org itself resolves — a failure before that has no
> org to attribute a row to, since `audit_log.org_id` is `NOT NULL`) and `.revoke`
> (`auth.sign_out`, allow only — RFC 7009's silence for an unrecognized token extends to the
> audit trail, since there is no session to attribute it to either);
> `ToolInvocationService.grant_to_self` (`tool.grant`, allow) and its three invocation
> transitions (`tool.invoke`: allow on `_dispatch`'s `SUCCEEDED` transition, deny on both
> `propose`'s immediate authorization refusal and `approve`'s re-authorization refusal — the
> user's own manual `deny()` click is deliberately not audited, since declining your own
> pending approval is not the security boundary refusing you);
> `MemoryService.create` when called with a `supersede_id` (`memory.supersede`, allow only —
> a plain create with no `supersede_id` is routine authoring, not audited) and `.retract`
> (`memory.retract`, allow — gained a new required `user_id` parameter for this, threaded from
> the router's caller); `KnowledgeService.delete_document` (`document.delete`, allow — same
> new-required-`user_id` shape); `SqlGenerationService.generate` (`datasource.query`, deny
> only, and only on `SqlVerdict.REJECTED_WRITE` specifically — not unauthorized-table,
> unparseable, or too-complex, which are real rejections but outside this brief's named
> scope — gained an optional `user_id` threaded from `Nl2SqlFlow.stream_reply` down through
> `_generate_with_repair`). Every one of these took an optional `audit: AuditRepository |
> None = None` constructor/method parameter, so every existing test construction of every
> touched service kept working unchanged — this is the same optional-collaborator shape
> throughout, not five different patterns.
>
> **A real design tradeoff, stated rather than hidden:** an audit write is not transactionally
> atomic with the mutation it records — it runs in its own short transaction immediately
> after the primary action's own commit, because coupling it would mean passing a shared
> session across a feature boundary those features do not otherwise know about. A crash in
> that narrow window loses exactly one audit row. Accepted at this scope; two-phase-commit-
> grade audit durability is a different, larger piece of work.
>
> **Two real things found while building this, not just verified:**
>
> 1. **A backend bug, caught by a test, not by inspection.** The original design called for
>    `denied()`'s diagnostic reason (`AuthenticationError.details["reason"]`) to reach the
>    audit row for a denied sign-in. The first implementation used `str(exc)` instead, which
>    is `exc.message` — the one constant string (`"authentication failed"`) a caller is
>    allowed to see, not the diagnostic truth. `test_a_denied_sign_in_is_audited_with_the_
>    real_reason` (`test_refresh_rotation.py`) caught this immediately: the assertion expected
>    the collision reason and got the generic message instead. Fixed by reading
>    `exc.details.get("reason", exc.message)`, matching exactly what `auth.py`'s own
>    `_signin_failed` already does when it logs the same exception. Filed under: an audit
>    trail that repeats the sanitized public message back to the admin reading it is not
>    telling them anything a user-facing error screen didn't already say.
> 2. **§4 item 40's already-known gap, re-encountered here with a new practical
>    consequence, not rediscovered.** Item 40 already documents that `admin@mnemos.local`
>    cannot complete a Keycloak sign-in — bootstrap creates it as an internal-provider
>    `app_user` with `external_subject` NULL, so the realm's identically-named user
>    correctly collides against M3.4's JIT-provisioning guard — and that its own recorded
>    workaround is to sign in as `analyst@mnemos.local` or `user@mnemos.local` instead, both
>    of which bootstrap never shadows. That workaround is exactly what this milestone's own
>    live verification already relies on throughout (same as `chat.spec.ts`/`auth.spec.ts`).
>    **Deliverable 5 hits a narrower version item 40 did not need to name**: verifying
>    `/audit`'s *admin-sees-the-table* path needs an account that can both complete an OIDC
>    sign-in *and* hold the `admin` role, and today no seeded identity satisfies both —
>    `analyst`/`user` can sign in but are not admin; `admin@mnemos.local` is admin but cannot
>    sign in at all. Confirmed the collision is still exactly item 40's mechanism (not a new
>    one) by re-running its own diagnostic: `external_subject` empty for that Postgres row,
>    live sign-in failing with the identical `"email 'admin@mnemos.local' already belongs to
>    a different subject in this org"` message. **Not fixed here** — item 40 already scoped
>    the three real fixes (a different bootstrap-admin email, a different realm-seed email, or
>    a password-login route for `InternalProvider`) as a deliberate, separate decision, and
>    this milestone adds no new option to that list, only a second reason it matters (nothing
>    can currently demo the admin-only audit view via a real sign-in, only via a workaround).
>    Worked around for this one verification, with the project owner's explicit sign-off
>    first: a temporary `role_binding` granting `analyst@mnemos.local` the `admin` role, used
>    only long enough to screenshot the `/audit` table, then deleted immediately afterward —
>    `analyst`'s bindings were confirmed back to exactly `b3-demo` alone before moving on.
>    `docs/Demo.md`'s "`admin@mnemos.local` also works" line is item 40's documentation gap,
>    not a new one either; still worth a future session actually correcting the sentence,
>    which nothing has done yet.
>
> **CLI.** `mnemosctl audit tail --org-slug <slug> [--action <action>] [--limit N]` — the same
> nested-subparser registration and `db doctor`-precedent shape (direct DB access via
> `--org-slug`, bypassing the HTTP permission layer the same way `db doctor` bypasses every
> route's guard, because this is an operator tool, not an end-user one). Verified against the
> rebuilt dev-stack after the CLI command existed: correctly printed "no audit events" before
> any of the eight call sites had fired in this Postgres, matching the fact that all of this
> milestone's earlier live-verification sessions (deliverables 1-4) predate these hooks and
> therefore never wrote any.
>
> **Tests.** `backend/tests/test_audit_endpoints.py` (4 tests, real Postgres, seeds the actual
> production `SYSTEM_ROLES` rather than inventing test-only grants): an admin sees a seeded
> event; a plain `user`-role caller gets a real 403 naming the capability; an admin from
> another org is refused before RLS gets a chance to just return an empty list that would
> look identical to "no events"; filtering by action and outcome. Each of the eight call sites
> also gained a direct assertion in its own feature's existing test file (not a separate
> "audit" test suite trying to re-exercise flows those files already cover): `test_refresh_
> rotation.py` gained a `FakeAudit` and three new tests (sign-in allow, sign-in deny with the
> real reason, sign-out, plus a fourth confirming a *silent* revoke of an unknown token is not
> audited at all); `test_tools_repository.py`'s existing end-to-end grant→propose→approve→
> deny scenario gained audit assertions on the same real Postgres run rather than a new test;
> `test_memory_context_repository.py` gained a dedicated supersede+retract test asserting a
> plain create is *not* audited; `test_knowledge_endpoints.py`'s existing delete test gained an
> audit assertion via a raw `asyncpg` connection rather than the shared `Database` fixture —
> `TestClient` already drives that engine through its own event loop, and a second `asyncio.
> run` reusing it collided over loop affinity, a real (if narrow) gotcha worth naming for the
> next test that needs to check both an HTTP response and a DB side effect in one test;
> `test_datasources_generation.py` gained a test asserting a rejected write is audited and an
> allowed read is not. Full backend suite, run once more from a clean tree right before this
> note: 515 passed, 0 failed, 0 regressions. `ruff`/`ruff format`/`mypy --strict` clean.
>
> **Frontend.** New primitive `components/ui/Table.tsx` — the first real `<table>` in the
> app (`<th scope="col">`, a `<caption>`, a horizontal scroller so a wide table never widens
> the page) — added to `DesignSystem.md §6`'s component table; no new tokens needed, so no
> §2 changes. New `lib/audit/api.ts`: the backend's `{error: {code, message}}` envelope is not
> part of the generated OpenAPI schema (it comes from a global exception handler, not a
> per-route `response_model`), so the 403 case is recognised at runtime via a small
> `AuditApiError`/`isForbidden` pair rather than through generated typing. New page
> `app/(app)/audit/page.tsx`: a plain filter bar (action/resource kind/outcome — no new
> primitive needed for that part) above the `Table`, the same `Skeleton`/`EmptyState`/
> `role="alert"` loading-empty-error shape `tools/page.tsx` already established, and a
> specific "Only administrators can view the audit log" message on a 403 rather than the
> generic error state — the UI half of the "real 403 states" `C1`'s description names,
> landing here because this is the first non-admin-gated route in the product. Added
> `{ href: "/audit", label: "Audit log", Icon: ScrollText }` to `destinations.tsx` — visible
> to every caller regardless of role, per the existing no-client-side-permission-gating
> precedent (nothing in the app hides nav by permission today); the refusal is real and lives
> at the API.
>
> **Frontend tests.** New `app/(app)/audit/page.test.tsx` (4 tests): an admin sees the events
> table; a 403 shows the specific message, not a generic error (this one needed a 3000ms
> `findByText` timeout — the app's real `QueryClient` config, `retry: 1`, is reused rather
> than a test-only one, so one retry's backoff delay genuinely elapses before the error
> settles, and the test says so rather than silently padding a timeout); no events shows the
> empty state, not a blank table; typing an action filter refetches with it. Full suite: 128
> passed (124 + 4), 0 regressions. `npm run typecheck` and `npm run lint` clean.
>
> **Live-verified in a real, unrehearsed browser session** — this is where both findings
> above actually surfaced, not in a unit test: rebuilt `api`/`web`, regenerated `schema.ts`,
> confirmed `analyst@mnemos.local` (its ordinary `b3-demo` role, no `audit:read`) gets the
> specific admin-only message at `/audit`; hit the `admin@mnemos.local` OIDC bug while trying
> to verify the positive case, diagnosed it against Postgres directly, asked the project owner
> before mutating any role data, then — with explicit sign-off — granted `analyst` a temporary
> `admin` role_binding, reloaded `/audit`, and got a real table showing two genuine
> `auth.sign_in allow` rows (its own two sign-ins this session) and one genuine `auth.sign_in
> deny` row carrying the *exact* real collision message from the earlier failed admin
> attempt — an authentic deny-path proof neither a fabricated fixture nor a synthetic test
> could have produced. Filtering by action worked live against that same data. The temporary
> role_binding was deleted immediately after the screenshot, confirmed by re-querying
> `analyst`'s bindings back to exactly `b3-demo`; the three test-generated `audit_log` rows
> were deleted afterward too, so they do not pollute `make demo-seed`'s deterministic state.
> Zero console errors on the final runs.
>
> **New Playwright coverage, and a real bug it found.** `frontend/e2e/organize.spec.ts`
> covers folders, bookmarks, feedback and search end to end in one authenticated
> `analyst@mnemos.local` session (create two folders, send a real message, bookmark and
> down-rate the reply with a comment, file the session into a folder, rename it while filed,
> reload and confirm both survive, confirm the bookmark links back to the exact message on
> `/bookmarks`, find the session by content through the sidebar search, delete the folder and
> confirm the session reappears unfiled while the other, still-empty folder stays listed) plus
> a second small test for `/audit`'s non-admin 403 (the admin-sees-the-table path is exactly
> item 40's gap above — no seeded identity can both sign in and hold `admin`, so that path
> stays a manual, documented verification, not an automated one). First run of the new spec
> failed twice, for two different reasons, both worth recording:
> - **A genuine, previously-unknown frontend race**, not a test bug: creating two folders
>   right before starting a brand-new chat session widened a pre-existing race in
>   `app/(app)/chat/[sessionId]/page.tsx` enough to lose every message. That page seeds its
>   local `messages` state from `GET /v1/chat/sessions/{id}` exactly once per session id
>   (`loadedFor`), specifically so a background refetch mid-stream cannot clobber a reply
>   still arriving — but the guard only checked *which* session the response was for, not
>   *whether the local state had already moved on* from what that response describes. A
>   brand-new session's initial fetch starts with zero messages; if it is still in flight when
>   the user sends the first message and only resolves after that message and its reply are
>   already showing, the seeding effect still fires — since it is, in a narrow but real sense,
>   the *first* time `data` arrived for this `sessionId` — and silently overwrites the live
>   conversation back to empty with the stale zero-message snapshot. Both messages were
>   confirmed safely persisted in Postgres throughout; only the browser's own state was ever
>   wrong, and it stayed wrong indefinitely (not a one-frame flicker) since nothing re-seeds it
>   after that point. `chat.spec.ts`'s own existing send-and-persist test does the identical
>   "new chat, then send immediately" sequence and had never hit this, because nothing before
>   it fired two extra sidebar mutations that could delay the competing fetch. Fixed with one
>   additional ref (`sentBeforeLoad`, set the instant `handleSend` runs) that the seeding
>   effect now also checks, and by moving the per-session reset of both refs into the same
>   effect as the existing session-switch cleanup so a session change cannot run the seeding
>   effect against the *previous* session's leftover flag. Verified fixed by rebuilding `web`
>   and re-running both `organize.spec.ts` and `chat.spec.ts`, plus the file's own existing
>   Vitest unit tests, all green.
> - **A real bug in the new test itself**, not the product: `sessionRow`, my locator for "the
>   `<li>` containing this session's link," was built by filtering on that link's `href` — but
>   both the move-to-folder control and the rename control replace that same `<a href>` with a
>   `<select>` or a text input the instant they activate, so the locator stopped matching its
>   own row at exactly the moment each interaction needed it most. Fixed by using the
>   unscoped, sidebar-wide `combobox`/`"Conversation name"` locators instead once each control
>   is open, since only one row can be in either mode at a time — worth naming here because the
>   next Playwright spec written against a stateful list row will hit the identical trap.
>
> **`C3` — conversation product depth — is complete.** All five deliverables (folders,
> bookmarks, feedback, history search, audit log) are done: 515 backend tests, 128 frontend
> Vitest tests, 0 regressions across either suite, `ruff`/`ruff format`/`mypy --strict` clean,
> and all 16 tests across all 8 Playwright spec files pass against a freshly rebuilt `api`/`web`
> Compose stack — the full suite, not just this milestone's own specs, since the
> `page.tsx` fix above touches code every chat-adjacent spec exercises. One incidental flake
> on the first full-suite run (`knowledge.spec.ts`'s citation-click test, timing out waiting
> for a citation marker) passed cleanly both in isolation and on an immediate full-suite
> rerun — an order-dependent flake under sixteen tests' worth of accumulated Ollama load, not
> a regression from this milestone's changes, and not pursued further as it is unrelated to
> `C3`. This file's and `docs/ADAPTATION.md`'s sync below is the last step before the PR
> leaves draft.

---

## 5. NEXT TASK

**Built, not yet seen in a browser beyond the sign-in page (2026-12-26, owner-requested,
branch `feat/ui-motion`): the motion and scrolling layer.** Evidence, Windows laptop:
`npm run lint` and `npx tsc --noEmit` clean; `npm run test` **172 passed** (was 162: five
in the new `motion.test.ts`, three in `transcript.test.tsx`, two in `shell.test.tsx`);
`npm run build` succeeds. In the dev server's sign-in page the filled button's hover rule
resolves to `translateY(-1px)` with `--shadow-sm`, and the browser reports scroll-timeline
support. **Nothing behind sign-in was looked at**: there is no API on this machine. Two
things changed beyond the brief below: dialogs and popovers now close on their own
`*-out` keyframes (their reversed entrances could not play under Radix's `Presence`), and
the "stable gutter" in deliverable 4 was dropped because its effect on the 320px layout
could not be checked here. What remains: `npm run screens` and the Playwright suites on a
machine with Chromium and the stack, then the owner's review. The brief as written:

**The motion and scrolling layer.** The owner asked for animations, button motion and utility scrolling
**on the current look** — the 2026-10-22 identity (palette, type, layout, ADR-0013) is not
reopened. Frontend only; no endpoint, schema, retrieval or compile path moves, so the
README benchmark stands. Rules that bind it: DesignSystem §2.5 (motion is causal, CSS only,
on the motion tokens, opacity and transform only) and the global reduced-motion block.

Deliverables, each with a guard test where jsdom can see it:
1. **Tokens** — `--duration-instant` (a press) and `--stagger-step` (list arrival), in
   `globals.css` and DesignSystem §2.5.
2. **Buttons** — the press settles back on `--ease-spring`; a filled button lifts one pixel
   on hover; the focus ring eases out to its offset.
3. **Arrivals** — sheets slide from the edge they live on and leave the same way; a new
   section's content settles in; list rows arrive in order; the current-section rule in
   the sidebar grows from its centre; a loading shape shimmers instead of pulsing; a
   streaming answer ends in a caret.
4. **Utility scrolling** — a reading-progress hairline under the toolbar and over the
   transcript (CSS scroll timeline, absent where unsupported); "Back to top" on long
   pages; previous / next question jumps beside "Jump to latest" in a conversation; thin
   scrollbars and a stable gutter on every pane that scrolls.

**Cannot be verified on the Windows laptop:** the screenshot gallery and every Playwright
suite (no Chromium installed, no Compose stack). `docs/screens/` is therefore **not**
regenerated by this branch and must be, on a machine that can, before it is called done.

**First: the owner reviews the UI revamp** (2026-10-22, done in code; §3). The gallery is
`docs/screens/` (README there; "before" is commit `0087ed5`). If it is approved, ship it to
the live demo from the laptop (the VM costs money while up, so only with the owner's yes):

```
cd ~/Desktop/mnemos-demo && ./up && ./redeploy main && ./down
```

Known and deliberately deferred from the revamp: a passage's *neighbouring* text in the
inspector (§4 item 42). Physical-device keyboard and safe-area checks remain manual QA, as
before. `knowledge.spec.ts` keeps its model-dependent citation flake (§3, slice 6 row).

**Then: deployment follow-ups** (2026-09-26). The demo is live; these are what remain, in
order. Each is maintenance, not a milestone — follow §0/§7 exactly as for milestone work.

1. **Move the live VM onto RustFS** (owner approves the VM time first): `./up`, the
   `.env.prod` rename, `./redeploy main`, `deploy/gcp/migrate-minio-objects.sh`, check a
   document opens, `./down` (`docs/Deploy.md`, "Moving an existing VM from MinIO to
   RustFS"). MinIO itself was replaced on 2026-09-26 (dated note at the top).
2. **Role binding without SQL.** Add realm-role → local-role mapping at OIDC provisioning
   (the prefix strip `domain/roles.py` already describes) and/or a `mnemosctl role bind`
   command, then delete `deploy/gcp/demo-access.sql`. Decide first whether registering an
   MCP server should stay `tool:manage`-only, since `docs/Demo.md` has the analyst do it.
3. **§4 item 40** — the bootstrap admin email collides with the realm's `admin@mnemos.local`,
   so that Keycloak user cannot sign in, in production too.
4. Everything in §6 that needs the owner. (Backend dependency pinning, formerly item 4, was
   done on 2026-09-26; dated note at the top.)

## 6. Blockers

Open as of 2026-09-26, from the deployment. Items 1-4 are also §5's list.

1. ~~**MinIO images are gone from every registry**~~ — fixed 2026-09-26: the stack uses
   RustFS. The live VM still runs its cached MinIO until it is moved (§5 item 1).
2. **No supported way to give a signed-in user a role** — `deploy/gcp/demo-access.sql` is
   the stopgap.
3. **§4 item 40** — Keycloak's `admin@mnemos.local` cannot sign in.
4. ~~**Floor-only dependency pins**~~ — fixed 2026-09-26: hash-pinned lockfiles
   (`backend/requirements*.lock`) feed the image, CI and `make install`.
5. ~~**Laptop controls are not in the repo.**~~ — fixed 2026-09-26: `deploy/gcp/laptop/`
   is an identical copy of `~/Desktop/mnemos-demo/` (`diff -r` clean), without
   `demo-password.txt`, which its `.gitignore` also keeps out. A comment naming the work
   GCP project was reworded in both copies before the copy.
6. ~~**Stale DNS after the 4-hour auto power-off**~~ — fixed 2026-09-26: the VM's
   shutdown script deletes the records on every stop and its startup script writes them,
   through a service account that can edit only this zone (`deploy/gcp/setup-vm-dns.sh`).
   A host crash that skips the shutdown script still leaves them until the next start.
7. **Owner decisions pending:** a shared demo login shown to interviewers vs. credentials
   on request; whether `down` should snapshot-and-delete the disk (~₹290 → ~₹75/month
   stopped, 2-4 min slower starts).
8. **PR #28** (mobile-first) merges `main` in this update, which clears its backend failure;
   its compose failure is item 1. Once merged, the live VM still serves the pre-mobile build
   until it is redeployed (laptop: `./up`, then `./redeploy main`).
9. The Playwright verification left test conversations, documents and MCP servers in the
   analyst's workspace on the VM; clear them before showing the demo if they distract.

---

## 7. Update protocol

When you finish a task, in the **same commit**:

1. Move it from §5 to §3, or add it to §4 if it revealed a new weakness.
2. Rewrite §5 to fully specify the next task at the same level of detail — the next
   agent may have no context beyond this file.
3. Update the header (`Last updated`, `Phase`, `Next task`, `Branch`).
4. **Update `docs/ADAPTATION.md` too** — §7 milestone position and §8 current state, with
   the evidence (commands run, output observed) rather than a claim that it works.
5. If benchmark numbers moved, update the README **and** `bench_results/*.json`.
6. If you deviated from a documented design, say so explicitly in §4. An undocumented
   deviation is the most expensive thing to discover later, because the docs will be
   trusted and will be wrong.
7. **State what the UI slice was** (C12). If a milestone shipped without one, §4 must say
   which screen is missing and why — "the backend landed and the UI is next milestone" is
   the drift this rule exists to prevent, so it needs to be written down rather than
   assumed.
8. **If you added a design token or a component, update
   [`docs/DesignSystem.md`](docs/DesignSystem.md) in the same commit** — including the
   measured contrast row for any new colour (§2.1). A token that exists only in code is a
   token the next agent will duplicate under a different name.
9. Push the branch and make sure its PR exists.
10. When the task is complete and CI is green, take its PR out of draft, merge it with the
    repository's normal strategy, switch back to `main`, fast-forward from `origin/main`,
    and verify the worktree is clean apart from explicitly ignored local tooling state.
    Do not report completion while a finished milestone is still only on a branch. If
    authentication, review, or branch protection prevents closure, report that as the
    remaining blocker rather than calling the task done.
