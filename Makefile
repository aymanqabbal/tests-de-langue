# Shortcuts for the development stack. Run `make` to list them.
# A plain `docker compose up` runs the production images: the dev override
# (bind mounts, hot reload, dev dependencies) is added here.

COMPOSE = docker compose -f docker-compose.yml -f docker-compose.dev.yml
BACKEND = $(COMPOSE) exec backend
FRONTEND = $(COMPOSE) exec frontend
CONSOLE = $(BACKEND) php bin/console

# Throwaway stack for `concurrency` and `e2e`: the production images with their
# own data and ports (3100, 8100), so the dev stack keeps running. It is removed
# after the run, whatever the result.
E2E_PASSWORD = e2e-demo-password
E2E = BACKEND_PORT=8100 FRONTEND_PORT=3100 DEMO_ADMIN_PASSWORD=$(E2E_PASSWORD) DEMO_USER_PASSWORD=$(E2E_PASSWORD) \
	docker compose -p ets-e2e --profile e2e

.DEFAULT_GOAL := help
.PHONY: help up prod build down restart logs ps sh composer console npm mongo seed reset test test-back test-front coverage concurrency e2e lint format

help: ## List the available commands
	@grep -E '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

# --- Stack -------------------------------------------------------------------

up: ## Start the dev stack and wait until it is healthy
	$(COMPOSE) up -d --build --wait

prod: ## Start the production images instead (what `docker compose up` runs)
	docker compose up -d --build --wait

build: ## Rebuild the images
	$(COMPOSE) build

down: ## Stop the stack
	$(COMPOSE) down

restart: ## Restart the dev stack
	$(COMPOSE) down
	$(COMPOSE) up -d --build --wait

logs: ## Follow the logs (one service: make logs s=backend)
	$(COMPOSE) logs -f $(s)

ps: ## Show the containers status
	$(COMPOSE) ps

# --- Backend -----------------------------------------------------------------

sh: ## Open a shell in the backend container
	$(BACKEND) sh

composer: ## Run Composer in the backend (make composer c="require foo/bar")
	$(BACKEND) composer $(c)

console: ## Run a Symfony command (make console c="debug:router")
	$(CONSOLE) $(c)

# --- Frontend ----------------------------------------------------------------

npm: ## Run npm in the frontend (make npm c="install axios")
	$(FRONTEND) npm $(c)

# --- Database ----------------------------------------------------------------

mongo: ## Open a mongosh shell on the app database
	$(COMPOSE) exec mongo sh -c 'mongosh --quiet -u "$$MONGO_INITDB_ROOT_USERNAME" -p "$$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin ets'

seed: ## Add the demo data, if there are no accounts yet
	$(CONSOLE) app:demo:seed

reset: ## Delete all the data, then add the demo data again
	$(CONSOLE) app:demo:seed --force

# --- Tests -------------------------------------------------------------------

test: test-back test-front ## Run all the tests

test-back: ## Run the backend tests (make test-back c="--filter LoginTest")
	$(COMPOSE) exec -e APP_ENV=test backend php bin/phpunit $(c)

test-front: ## Run the frontend tests (make test-front c="--watch")
	$(FRONTEND) npm test -- $(c)

coverage: ## Run both test suites with code coverage (Jest fails below 80%)
	$(COMPOSE) exec -e APP_ENV=test backend php bin/phpunit --coverage-text --only-summary-for-coverage-text
	$(FRONTEND) npm run test:coverage

concurrency: ## Race bookings and cancellations on a throwaway production stack
	$(E2E) down -v 2>/dev/null; \
	$(E2E) up -d --build --wait mongo backend && $(E2E) run --rm --build concurrency; \
	status=$$?; $(E2E) down -v; exit $$status

e2e: ## Run the Playwright scenarios on a throwaway production stack
	$(E2E) down -v 2>/dev/null; \
	$(E2E) up -d --build --wait mongo backend frontend && $(E2E) run --rm playwright; \
	status=$$?; $(E2E) down -v; exit $$status

# --- Code quality ------------------------------------------------------------

lint: ## Check types and code style, without changing any file
	$(CONSOLE) cache:warmup --quiet
	$(BACKEND) vendor/bin/phpstan analyse --memory-limit=1G
	$(BACKEND) vendor/bin/php-cs-fixer check --show-progress=none
	$(FRONTEND) npm run lint
	$(FRONTEND) npm run typecheck
	$(FRONTEND) npm run format:check

format: ## Fix the code style (PHP-CS-Fixer and Prettier)
	$(BACKEND) vendor/bin/php-cs-fixer fix --show-progress=none
	$(FRONTEND) npm run format
