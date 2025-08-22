from typing import List
from ..models.todo import TodoResponse
from ..constants import TASK_STATUS_PENDING


def create_todo_response(todo, is_critical_path: bool = False) -> TodoResponse:
    """Convert a Prisma Todo object with dependencies to a TodoResponse."""
    dependencies = [dep.dependsOn for dep in (todo.dependencies or [])]
    dependents = [dep.taskId for dep in (todo.dependents or [])]
    
    return TodoResponse(
        id=todo.id,
        title=todo.title,
        dueDate=todo.dueDate,
        imageUrl=todo.imageUrl,
        estimatedDuration=todo.estimatedDuration,
        status=todo.status or TASK_STATUS_PENDING,
        earliestStartDate=todo.earliestStartDate,
        createdAt=todo.createdAt,
        dependencies=dependencies,
        dependents=dependents,
        isOnCriticalPath=is_critical_path
    )


def create_todo_responses(todos: List, critical_path_ids: List[int] = None) -> List[TodoResponse]:
    """Convert a list of Prisma Todo objects to TodoResponse objects."""
    critical_path_ids = critical_path_ids or []
    return [
        create_todo_response(todo, todo.id in critical_path_ids)
        for todo in todos
    ]
