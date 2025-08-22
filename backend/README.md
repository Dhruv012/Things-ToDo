# Todo API Backend

FastAPI backend for the Todo application.

## Development Setup

### Prerequisites
- Python 3.8+
- [uv](https://github.com/astral-sh/uv) (fast Python package installer)

### Install uv
```bash
# macOS/Linux
curl -LsSf https://astral.sh/uv/install.sh | sh

# Windows
powershell -c "irm https://astral.sh/uv/install.ps1 | iex"

# Or with pip
pip install uv
```

### Quick Start

1. **Install dependencies:**
   ```bash
   uv sync
   ```

2. **Generate Prisma client:**
   ```bash
   uv run prisma generate
   ```

3. **Run database migrations (if needed):**
   ```bash
   uv run prisma db push
   ```

4. **Start development server:**
   ```bash
   uv run dev.py
   ```

The API will be available at:
- **API**: http://localhost:8000
- **Interactive Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI app setup
│   ├── database.py          # Database connection
│   ├── models/
│   │   └── todo.py          # Pydantic models
│   ├── routers/
│   │   └── todos.py         # API routes
│   └── services/            # Business logic
├── prisma/
│   ├── schema.prisma        # Database schema
│   └── migrations/          # Database migrations
├── pyproject.toml           # Project dependencies
├── requirements.txt         # Alternative pip format
└── dev.py                   # Development server
```

## API Endpoints

- `GET /api/todos` - Get all todos
- `POST /api/todos` - Create a new todo
- `DELETE /api/todos/{id}` - Delete a todo

## Development Commands

```bash
# Install dependencies
uv sync

# Add a new dependency
uv add <package-name>

# Add a development dependency
uv add --dev <package-name>

# Run the development server
uv run dev.py

# Run with different settings
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Generate Prisma client
uv run prisma generate

# Run database migrations
uv run prisma db push

# Reset database
uv run prisma db reset
```
