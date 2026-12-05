# Contributing to JASTX Market

Thank you for considering contributing to **JASTX Market**!

## Development Setup

1. Fork the repository and clone your fork locally.
2. Backend setup (`backend/`):
   ```bash
   cd backend
   uv venv --python 3.11
   uv pip install -e ".[dev]"
   pytest -v
   ```
3. Frontend setup (`frontend/`):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Adding a New NautilusTrader Strategy

1. Create a new strategy module in `backend/src/jastx/strategies/`.
2. Subclass `nautilus_trader.trading.strategy.Strategy` and define a frozen `StrategyConfig`.
3. Register the strategy metadata and instantiation logic in `backend/src/jastx/engine/backtester.py`.
4. Add unit tests in `backend/tests/test_backtester.py`.

## Pull Request Guidelines

- Keep PRs focused and well-scoped.
- Ensure all `pytest` tests and `npm run build` pass before opening a PR.
- Follow clear, descriptive commit messages (e.g., `feat: add Bollinger Bands strategy`).
