# TRACKER archive — dated notes before 2026-10-22

These are the dated notes that used to sit at the top of [`TRACKER.md`](../TRACKER.md),
moved here **verbatim** on 2026-12-27 so that file opens on what is current. Newest first,
2026-09-26 back to 2026-08-02. Nothing here is a live instruction: it is the narrative and
the evidence behind what `TRACKER.md` §3 and [`ADAPTATION.md`](ADAPTATION.md) §8 summarise.

- A reference elsewhere to "the dated note near the top of TRACKER" for a date in this
  range means the note below with that date.
- Section numbers (§0 to §7) inside a note refer to `TRACKER.md` as it stood when the note
  was written. Item numbers in §4 have not been renumbered since, but §5 and §6 are
  rewritten as tasks finish, so read those references as history.
- When `TRACKER.md` collects more than about three dated notes, move the oldest here, at
  the top of the list below, unchanged (`TRACKER.md` §7 step 11).

---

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
