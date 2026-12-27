# Convenience targets. Every one of these is a command you would otherwise type,
# and none of them hide anything you would want to see — a Makefile that wraps a
# command in three layers is a Makefile nobody trusts when it fails.
#
# The layout moved at M1: the Python package lives in ./backend, the Next.js app
# in ./frontend, and the whole system runs in containers. Targets that assumed a
# root-level package are gone rather than kept limping.

VENV := .venv

# The virtualenv's layout and the interpreter that creates it differ by platform.
# On Windows the recipes run under cmd.exe, which will not execute a relative
# `../.venv/...` path, so the venv is addressed absolutely there. BIN is the venv's
# executables seen from the repo root; SUBBIN is the same directory seen from
# ./backend. `help`, `wait` and `clean` still need a POSIX shell (Git Bash, WSL).
ifeq ($(OS),Windows_NT)
SYSPY  := py -3.12
BIN    := $(CURDIR)/$(VENV)/Scripts
SUBBIN := $(BIN)
else
SYSPY  := python3
BIN    := $(VENV)/bin
SUBBIN := ../$(VENV)/bin
endif
PY  := $(BIN)/python
PIP := $(PY) -m pip

.DEFAULT_GOAL := help
.PHONY: help venv install install-neural lock lock-upgrade up wait down logs ps rebuild bootstrap demo-seed \
        doctor migrate migrate-down check test test-fast lint types web-install web-dev \
        web-test web-api web-build bench ask clean

help: ## Show available targets
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) \
	  | awk 'BEGIN{FS=":.*?## "}{printf "  \033[36m%-16s\033[0m %s\n",$$1,$$2}'

# ------------------------------------------------------------------ python env

venv: ## Create the virtualenv
	$(SYSPY) -m venv $(VENV)

install: venv ## Install the backend in editable mode with dev extras, from the lockfile
	$(PIP) install -q --upgrade pip
	$(PIP) install -q --require-hashes -r backend/requirements-dev.lock
	$(PIP) install -q --no-deps -e ./backend

install-neural: install ## Also install sentence-transformers (~2.5GB, optional; not locked)
	$(PIP) install -q -e "./backend[neural]"

# Pin every backend dependency by version and hash, for Python 3.12 on any platform.
# `lock` keeps existing pins and only resolves what changed in backend/pyproject.toml;
# `lock-upgrade` takes new releases. Run either on purpose, then run the gate and commit
# both files. Needs uv (https://docs.astral.sh/uv/).
LOCK := uv pip compile pyproject.toml --universal --python-version 3.12 --generate-hashes \
        --custom-compile-command "make lock" --quiet
lock: ## Re-pin backend dependencies into backend/requirements*.lock (needs uv)
	cd backend && $(LOCK) -o requirements.lock
	cd backend && $(LOCK) --extra dev -o requirements-dev.lock
lock-upgrade: ## Like lock, but move every pin to the newest version pyproject allows
	cd backend && $(LOCK) --upgrade -o requirements.lock
	cd backend && $(LOCK) --upgrade --extra dev -o requirements-dev.lock

# ------------------------------------------------------------------ the stack

up: ## Bring the whole stack up (ten services, web and demo MCP included)
	docker compose up -d

wait: ## Block until /readyz is fully green. First run also pulls the ~2GB Ollama model
	@echo "Waiting for postgres, redis, ollama (pulls the model on first run) and object storage..."
	@for i in $$(seq 1 100); do \
	  if curl -sf http://localhost:8000/readyz 2>/dev/null | grep -q '"status":"ready"'; then \
	    echo "ready."; exit 0; \
	  fi; \
	  sleep 3; \
	done; \
	echo "Still not ready after 5 minutes. Check: docker compose logs ollama-init api"; exit 1

down: ## Stop everything; volumes are preserved
	docker compose down

logs: ## Follow logs from every service
	docker compose logs -f

ps: ## Show service health
	docker compose ps

rebuild: ## Rebuild the images that build from source and restart them
	docker compose up -d --build api worker realtime web demo-mcp

bootstrap: ## First org + admin + system roles + provider rows. Idempotent.
	@echo "Password comes from MNEMOS_BOOTSTRAP_ADMIN_PASSWORD or an interactive"
	@echo "prompt — never from argv, which is world-readable in /proc."
	docker compose exec -e MNEMOS_BOOTSTRAP_ADMIN_PASSWORD api mnemosctl bootstrap \
	  --org-slug $(or $(ORG),mnemos) \
	  --org-name "$(or $(ORG_NAME),Mnemos)" \
	  --admin-email $(or $(EMAIL),admin@mnemos.local)

demo-seed: bootstrap ## Deterministic demo state for docs/Demo.md: warehouse + glossary + the fixture source. Idempotent.
	docker compose exec api mnemosctl datasource introspect --org-slug $(or $(ORG),mnemos)
	docker compose exec api mnemosctl datasource seed-glossary --org-slug $(or $(ORG),mnemos)
	docker compose exec api mnemosctl connector register \
	  --org-slug $(or $(ORG),mnemos) --slug demo-fixtures --name "Demo fixtures" \
	  --kind local_fs --root /fixtures/sources
	@echo "Demo state ready — follow docs/Demo.md."

doctor: ## Print what the database actually looks like right now
	docker compose exec api mnemosctl db doctor

# ------------------------------------------------------------------ migrations

# Run through the `migrate` service rather than the host venv. It is the only
# service whose DSN is the table owner's, and it resolves `postgres` over the
# compose network — whereas `core/config.py`'s default points at localhost:5432,
# which on a machine that already runs its own Postgres (this one does; compose
# maps the stack's to 15432) is a different server entirely. Running these from
# the host silently targets the wrong database or fails to authenticate.

migrate: ## Apply migrations to head
	docker compose run --rm migrate alembic upgrade head

migrate-down: ## Roll back one revision
	docker compose run --rm migrate alembic downgrade -1

check: ## Fail if the models and the migrations have drifted
	docker compose run --rm migrate alembic check

# ------------------------------------------------------------------ the gate
# These four are what CI runs (.github/workflows/ci.yml). Run them before you
# push and the pull request will not be the place you find out.

# Tests that start a container carry the `docker` marker, added at collection from
# the fixtures they use (backend/tests/conftest.py), so `test-fast` cannot go stale
# the way a list of files did. Without a Docker daemon `test` skips those tests and
# says why; in CI, or with MNEMOS_REQUIRE_DOCKER=1, a missing daemon fails the run.

test: ## Full backend suite (needs Docker: testcontainers + a live Keycloak)
	cd backend && $(SUBBIN)/python -m pytest

test-fast: ## Backend tests that need no container (no Docker required)
	cd backend && $(SUBBIN)/python -m pytest -m "not docker"

lint: ## Lint and format-check. _v1/ is quarantined until it is ported (A2/C4).
	cd backend && $(SUBBIN)/ruff check . --exclude src/mnemos/_v1
	cd backend && $(SUBBIN)/ruff format --check . \
	  --exclude src/mnemos/_v1 --exclude tests/test_invariants.py

types: ## mypy --strict over the non-quarantined tree
	cd backend && $(SUBBIN)/mypy --strict \
	  src/mnemos/core src/mnemos/features src/mnemos/entrypoints \
	  src/mnemos/flows src/mnemos/platform

# ------------------------------------------------------------------ frontend

web-install: ## Install frontend dependencies
	cd frontend && npm ci

web-dev: ## Run the Next.js dev server outside the container
	cd frontend && npm run dev

web-test: ## Vitest + Testing Library
	cd frontend && npm run test

# The OpenAPI document comes from the FastAPI app object, which builds without a
# database, so this needs neither Docker nor a running API. `npm run generate:api`
# in ./frontend does the same from a live API (MNEMOS_OPENAPI_URL, default :8000).
web-api: ## Regenerate frontend/src/lib/api/schema.ts from the backend code
	cd backend && $(SUBBIN)/python -c "import json; from mnemos.entrypoints.api.main import app; print(json.dumps(app.openapi()))" > ../frontend/openapi.local.json
	cd frontend && node scripts/generate-api.mjs openapi.local.json

web-build: ## Lint, typecheck and production build — the frontend half of CI
	cd frontend && npm run lint && npx tsc --noEmit && npm run build

# --------------------------------------------------------------- Postgres bench
# Self-contained: starts pgvector Postgres with testcontainers, applies the real
# migrations, seeds the frozen corpus, then uses the current retrieval, memory,
# and compiler paths. The JSON records this exact reproduction command.

bench: ## Benchmark with the zero-download embedder
	cd backend && $(SUBBIN)/python -m mnemos.features.context.benchmark \
	  --budgets 800,1500,3000 --json ../bench_results/hashing.json

ask: ## Compile one question. Usage: make ask Q="your question"
	cd backend && $(SUBBIN)/python -m mnemos._v1.cli ask "$(Q)" --explain

clean: ## Remove caches and local data
	rm -rf .pytest_cache .ruff_cache .mypy_cache .data
	rm -rf frontend/.next frontend/tsconfig.tsbuildinfo
	find . -name __pycache__ -type d -prune -exec rm -rf {} +
