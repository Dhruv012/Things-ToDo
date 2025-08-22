# Todo App

A full-stack todo application built for the Soma Capital technical assessment.

## Requirements

- Node.js 18+
- Python 3.8+
- [uv](https://github.com/astral-sh/uv) Python package manager

## Setup

```bash
# Install uv (macOS/Linux)
curl -LsSf https://astral.sh/uv/install.sh | sh

# Install dependencies
npm run setup

# Start both frontend and backend
npm run dev
```

The app runs at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000  
- API docs: http://localhost:8000/docs

## Architecture

**Backend**: FastAPI + SQLite + Prisma ORM
**Frontend**: Next.js + TypeScript + Tailwind CSS

```
backend/
├── app/models/     # Pydantic models
├── app/routers/    # API endpoints
├── prisma/         # Database schema & migrations
└── dev.py          # Development server

frontend/
├── app/page.tsx    # Main UI component
└── package.json
```

## Features

### Part 1: Due Dates ✓
- DateTime input with timezone handling
- Visual indicators for overdue items
- Real-time overdue status calculation

### Part 2: Image Generation (TODO)
- Pexels API integration for task visualization
- Loading states during image fetch

### Part 3: Task Dependencies (TODO)  
- Multi-task dependency support
- Circular dependency prevention
- Critical path visualization
- Dependency graph display

## API Endpoints

- `GET /api/todos` - List all todos
- `POST /api/todos` - Create new todo
- `DELETE /api/todos/{id}` - Delete todo

## Development

```bash
# Backend only
npm run dev:backend

# Frontend only  
npm run dev:frontend

# Database operations
cd backend && uv run prisma generate
cd backend && uv run prisma db push
```