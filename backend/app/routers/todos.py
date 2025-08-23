from fastapi import APIRouter, HTTPException, Depends
from typing import List
import logging
from ..models.todo import (
    TodoCreate, TodoResponse, TodoUpdate, DependencyCreate,
    CriticalPathResponse, DependencyGraphResponse
)
from ..database import get_prisma
from ..services.pexels import pexels_service
from ..services.dependency import DependencyService
from ..utils.todo import create_todo_response, create_todo_responses
from prisma import Prisma

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/todos", response_model=List[TodoResponse])
async def get_todos(prisma: Prisma = Depends(get_prisma)):
    """Get all todos with their dependency information"""
    try:
        todos = await prisma.todo.find_many(
            include={
                "dependencies": True,
                "dependents": True
            },
            order={'createdAt': 'desc'}
        )
        
        return create_todo_responses(todos)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching todos: {str(e)}")


@router.post("/todos", response_model=TodoResponse)
async def create_todo(todo: TodoCreate, prisma: Prisma = Depends(get_prisma)):
    """Create a new todo with dependencies"""
    try:
        # Fetch image from Pexels based on title
        image_url = await pexels_service.search_image(todo.title)
        
        # Prepare todo data
        todo_data = todo.model_dump(exclude={'dependencies'})
        todo_data['imageUrl'] = image_url
        
        # Create the todo first
        created_todo = await prisma.todo.create(data=todo_data)
        
        # Add dependencies if any
        if todo.dependencies:
            dependency_service = DependencyService(prisma)
            for dep_id in todo.dependencies:
                try:
                    await dependency_service.add_dependency(created_todo.id, dep_id)
                except ValueError as e:
                    logger.warning(f"Could not add dependency {dep_id} to task {created_todo.id}: {e}")
            await dependency_service._calculate_earliest_start_dates()
        
        # Fetch the created todo with its dependencies
        updated_todo = await prisma.todo.find_unique(
            where={"id": created_todo.id},
            include={
                "dependencies": True,
                "dependents": True
            }
        )
        
        if not updated_todo:
            raise HTTPException(status_code=500, detail="Error retrieving created todo")
        
        return create_todo_response(updated_todo)
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error creating todo: {str(e)}")


@router.put("/todos/{todo_id}", response_model=TodoResponse)
async def update_todo(todo_id: int, todo_update: TodoUpdate, prisma: Prisma = Depends(get_prisma)):
    """Update a todo and its dependencies"""
    try:
        # Check if todo exists
        existing_todo = await prisma.todo.find_unique(where={"id": todo_id})
        if not existing_todo:
            raise HTTPException(status_code=404, detail="Todo not found")
        
        # Prepare update data
        update_data = todo_update.model_dump(exclude_unset=True, exclude={'dependencies'})
        
        # Initialize dependency service if we need it
        dependency_service = None
        if 'status' in update_data or todo_update.dependencies is not None:
            dependency_service = DependencyService(prisma)
        
        # Update the todo
        if update_data:
            await prisma.todo.update(
                where={"id": todo_id},
                data=update_data
            )
            
            # If status changed, recalculate earliest start dates for all tasks
            if 'status' in update_data and dependency_service:
                await dependency_service._calculate_earliest_start_dates()
        
        # Handle dependency updates
        if todo_update.dependencies is not None and dependency_service:
            # Remove all existing dependencies
            await prisma.taskdependency.delete_many(where={"taskId": todo_id})
            
            # Add new dependencies
            for dep_id in todo_update.dependencies:
                try:
                    await dependency_service.add_dependency(todo_id, dep_id)
                except ValueError as e:
                    logger.warning(f"Could not add dependency {dep_id} to task {todo_id}: {e}")
            
            await dependency_service._calculate_earliest_start_dates()
        
        # Return updated todo
        updated_todo = await prisma.todo.find_unique(
            where={"id": todo_id},
            include={"dependencies": True, "dependents": True}
        )
        
        return create_todo_response(updated_todo)
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/todos/{todo_id}")
async def delete_todo(todo_id: int, prisma: Prisma = Depends(get_prisma)):
    """Delete a todo and all its dependencies"""
    # Prisma will throw if todo doesn't exist, which FastAPI converts to 500
    # We want 404, so check existence first
    existing = await prisma.todo.find_unique(where={"id": todo_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Todo not found")
    
    await prisma.todo.delete(where={'id': todo_id})
    return {"message": "Todo deleted"}


@router.post("/todos/{todo_id}/dependencies", response_model=dict)
async def add_dependency(todo_id: int, dependency: DependencyCreate, prisma: Prisma = Depends(get_prisma)):
    """Add a dependency to a todo"""
    dependency_service = DependencyService(prisma)
    
    try:
        success = await dependency_service.add_dependency(todo_id, dependency.dependsOn)
        return {"message": "Dependency added successfully" if success else "Dependency already exists"}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/todos/{todo_id}/dependencies/{depends_on}")
async def remove_dependency(todo_id: int, depends_on: int, prisma: Prisma = Depends(get_prisma)):
    """Remove a dependency from a todo"""
    dependency_service = DependencyService(prisma)
    success = await dependency_service.remove_dependency(todo_id, depends_on)
    
    if not success:
        raise HTTPException(status_code=404, detail="Dependency not found")
    
    return {"message": "Dependency removed successfully"}


@router.get("/todos/graph", response_model=DependencyGraphResponse)
async def get_dependency_graph(prisma: Prisma = Depends(get_prisma)):
    """Get the complete dependency graph"""
    dependency_service = DependencyService(prisma)
    return await dependency_service.get_dependency_graph()


@router.get("/todos/critical-path", response_model=CriticalPathResponse)
async def get_critical_path(prisma: Prisma = Depends(get_prisma)):
    """Get the critical path analysis"""
    dependency_service = DependencyService(prisma)
    return await dependency_service.get_critical_path()
