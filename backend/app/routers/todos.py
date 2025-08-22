from fastapi import APIRouter, HTTPException, Depends
from typing import List
from ..models.todo import TodoCreate, TodoResponse
from ..database import get_prisma
from ..services.pexels import pexels_service
from prisma import Prisma

router = APIRouter()


@router.get("/todos", response_model=List[TodoResponse])
async def get_todos(prisma: Prisma = Depends(get_prisma)):
    try:
        todos = await prisma.todo.find_many(order={'createdAt': 'desc'})
        return [TodoResponse.model_validate(todo) for todo in todos]
    except Exception:
        raise HTTPException(status_code=500, detail="Error fetching todos")


@router.post("/todos", response_model=TodoResponse)
async def create_todo(todo: TodoCreate, prisma: Prisma = Depends(get_prisma)):
    try:
        # Fetch image from Pexels based on title
        image_url = await pexels_service.search_image(todo.title)
        
        # Create todo data with image URL
        todo_data = todo.model_dump()
        todo_data['imageUrl'] = image_url
        
        created_todo = await prisma.todo.create(data=todo_data)
        return TodoResponse.model_validate(created_todo)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception:
        raise HTTPException(status_code=500, detail="Error creating todo")


@router.delete("/todos/{todo_id}")
async def delete_todo(todo_id: int, prisma: Prisma = Depends(get_prisma)):
    try:
        await prisma.todo.delete(where={'id': todo_id})
        return {"message": "Todo deleted"}
    except Exception:
        raise HTTPException(status_code=404, detail="Todo not found")