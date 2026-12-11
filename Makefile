# Shortcuts for the Docker Compose stack. Run `make` to list them.

COMPOSE = docker compose
BACKEND = $(COMPOSE) exec backend
FRONTEND = $(COMPOSE) exec frontend
CONSOLE = $(BACKEND) php bin/console

.DEFAULT_GOAL := help
.PHONY: help up build down restart logs ps sh composer console npm mongo test test-back test-front

help: ## List the available commands
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-10s\033[0m %s\n", $$1, $$2}'

# --- Stack -------------------------------------------------------------------

up: ## Start the stack and wait until it is healthy
	$(COMPOSE) up -d --wait

build: ## Rebuild the images
	$(COMPOSE) build

down: ## Stop the stack
	$(COMPOSE) down

restart: ## Restart the stack
	$(COMPOSE) down
	$(COMPOSE) up -d --wait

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

# --- Tests -------------------------------------------------------------------

test: test-back test-front ## Run all the tests

test-back: ## Run the backend tests (make test-back c="--filter LoginTest")
	$(COMPOSE) exec -e APP_ENV=test backend php bin/phpunit $(c)

test-front: ## Run the frontend tests (make test-front c="--watch")
	$(FRONTEND) npm test -- $(c)
