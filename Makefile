# Makefile for banking application DevOps tasks

.PHONY: all help dev build start test lint prisma-up prisma-down prisma-studio

all: help ## Display this help message
	@true

help: ## Display this help message
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

dev: ## Start development environment with docker-compose
	docker-compose up -d
	@echo "Development environment running"
	@echo "Backend: http://localhost:3000"
	@echo "Database: PostgreSQL on port 5432"

build: ## Build docker images
	docker-compose build

start: ## Start application in production mode
	docker-compose up -d
	@echo "Production environment running"

test: ## Run unit tests
	npm run test

lint: ## Run linter
	npm run lint

prisma-up: ## Run prisma migrations up
	npx prisma migrate deploy

prisma-down: ## Rollback last prisma migration
	npx prisma migrate reset --force

prisma-studio: ## Open Prisma Studio
	npx prisma studio

lint-fix: ## Auto-fix linting issues
	npm run lint:fix

docker-logs: ## Show docker logs
	docker-compose logs -f

docker-down: ## Stop docker containers
	docker-compose down