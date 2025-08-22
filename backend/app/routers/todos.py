from fastapi import APIRouter, HTTPException, Depends
from typing import List
from ..models.todo import (
    TodoCreate, TodoResponse, TodoUpdate, DependencyCreate,
    CriticalPathResponse, DependencyGraphResponse
)
from ..database import get_prisma
from ..services.pexels import pexels_service
from ..services.dependency import DependencyService
from ..utils.todo import create_todo_response, create_todo_responses
from prisma import Prisma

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
        dependency_service = DependencyService(prisma)
        for dep_id in todo.dependencies:
            try:
                await dependency_service.add_dependency(created_todo.id, dep_id)
            except ValueError as e:
                # If dependency creation fails, we could either:
                # 1. Delete the todo and fail
                # 2. Continue without that dependency
                # Let's continue and warn about invalid dependencies
                print(f"Warning: Could not add dependency {dep_id} to task {created_todo.id}: {e}")
        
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
        
        # Update the todo
        if update_data:
            await prisma.todo.update(
                where={"id": todo_id},
                data=update_data
            )
        
        # Handle dependency updates
        if todo_update.dependencies is not None:
            dependency_service = DependencyService(prisma)
            
            # Remove all existing dependencies
            await prisma.taskdependency.delete_many(
                where={"taskId": todo_id}
            )
            
            # Add new dependencies
            for dep_id in todo_update.dependencies:
                try:
                    await dependency_service.add_dependency(todo_id, dep_id)
                except ValueError as e:
                    print(f"Warning: Could not add dependency {dep_id} to task {todo_id}: {e}")
        
        # Return updated todo
        updated_todo = await prisma.todo.find_unique(
            where={"id": todo_id},
            include={
                "dependencies": True,
                "dependents": True
            }
        )
        
        if not updated_todo:
            raise HTTPException(status_code=500, detail="Error retrieving updated todo")
        
        return create_todo_response(updated_todo)
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error updating todo: {str(e)}")


@router.delete("/todos/{todo_id}")
async def delete_todo(todo_id: int, prisma: Prisma = Depends(get_prisma)):
    """Delete a todo and all its dependencies"""
    try:
        # Delete the todo (dependencies will be cascade deleted)
        await prisma.todo.delete(where={'id': todo_id})
        return {"message": "Todo deleted"}
    except Exception:
        raise HTTPException(status_code=404, detail="Todo not found")


@router.post("/todos/{todo_id}/dependencies", response_model=dict)
async def add_dependency(todo_id: int, dependency: DependencyCreate, prisma: Prisma = Depends(get_prisma)):
    """Add a dependency to a todo"""
    try:
        dependency_service = DependencyService(prisma)
        success = await dependency_service.add_dependency(todo_id, dependency.dependsOn)
        
        if success:
            return {"message": "Dependency added successfully"}
        else:
            return {"message": "Dependency already exists"}
            
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error adding dependency: {str(e)}")


@router.delete("/todos/{todo_id}/dependencies/{depends_on}")
async def remove_dependency(todo_id: int, depends_on: int, prisma: Prisma = Depends(get_prisma)):
    """Remove a dependency from a todo"""
    try:
        dependency_service = DependencyService(prisma)
        success = await dependency_service.remove_dependency(todo_id, depends_on)
        
        if success:
            return {"message": "Dependency removed successfully"}
        else:
            raise HTTPException(status_code=404, detail="Dependency not found")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error removing dependency: {str(e)}")


@router.get("/todos/graph", response_model=DependencyGraphResponse)
async def get_dependency_graph(prisma: Prisma = Depends(get_prisma)):
    """Get the complete dependency graph"""
    try:
        dependency_service = DependencyService(prisma)
        return await dependency_service.get_dependency_graph()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching dependency graph: {str(e)}")


@router.get("/todos/critical-path", response_model=CriticalPathResponse)
async def get_critical_path(prisma: Prisma = Depends(get_prisma)):
    """Get the critical path analysis"""
    try:
        dependency_service = DependencyService(prisma)
        return await dependency_service.get_critical_path()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error calculating critical path: {str(e)}")
