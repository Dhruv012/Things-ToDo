from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from .routers import todos
from .database import get_prisma, disconnect_prisma

# Load environment variables
load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await get_prisma()
    yield
    await disconnect_prisma()


app = FastAPI(
    title="Todo API",
    description="A simple Todo API built with FastAPI",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000", 
        "http://localhost:3001", 
        "http://localhost:3002", 
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001", 
        "http://127.0.0.1:3002"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(todos.router, prefix="/api", tags=["todos"])


@app.get("/")
async def root():
    return {"message": "Todo API is running successfully!"}