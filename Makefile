.PHONY: check-env install test build dev-backend dev-frontend docker-up docker-down seed

check-env:
	node scripts/check-env.mjs

install:
	cd backend && uv venv --python 3.11 && uv pip install -e ".[dev]"
	cd frontend && npm install

test:
	cd backend && .venv/bin/pytest -v

build:
	cd frontend && npm run build

dev-backend:
	cd backend && uvicorn jastx.api.app:app --reload --port 8000

dev-frontend:
	cd frontend && npm run dev

seed:
	cd backend && python ../scripts/seed-arcticdb.py

docker-up:
	docker compose up --build -d

docker-down:
	docker compose down
