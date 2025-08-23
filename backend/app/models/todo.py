from pydantic import BaseModel, computed_field, field_validator
from datetime import datetime, timezone
from typing import Optional, List
from ..constants import (
    VALID_TASK_STATUSES, TASK_STATUS_PENDING, MAX_TITLE_LENGTH, 
    MAX_ESTIMATED_DURATION, ERROR_TITLE_REQUIRED, ERROR_DURATION_POSITIVE
)


class TodoCreate(BaseModel):
    title: str
    dueDate: Optional[datetime] = None
    estimatedDuration: Optional[int] = None  # hours
    dependencies: List[int] = []  # List of task IDs this depends on
    
    @field_validator('title')
    @classmethod
    def validate_title(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError(ERROR_TITLE_REQUIRED)
        if len(v.strip()) > MAX_TITLE_LENGTH:
            raise ValueError(f"Title must be {MAX_TITLE_LENGTH} characters or less")
        return v.strip()
    
    @field_validator('estimatedDuration')
    @classmethod
    def validate_duration(cls, v: Optional[int]) -> Optional[int]:
        if v is not None:
            if v <= 0:
                raise ValueError(ERROR_DURATION_POSITIVE)
            if v > MAX_ESTIMATED_DURATION:
                raise ValueError(f"Duration cannot exceed {MAX_ESTIMATED_DURATION} hours")
        return v


class TodoUpdate(BaseModel):
    title: Optional[str] = None
    dueDate: Optional[datetime] = None
    estimatedDuration: Optional[int] = None
    status: Optional[str] = None
    dependencies: Optional[List[int]] = None
    
    @field_validator('status')
    @classmethod
    def validate_status(cls, v: Optional[str]) -> Optional[str]:
        if v and v not in VALID_TASK_STATUSES:
            raise ValueError(f'Status must be one of: {", ".join(VALID_TASK_STATUSES)}')
        return v


class TodoResponse(BaseModel):
    id: int
    title: str
    dueDate: Optional[datetime] = None
    imageUrl: Optional[str] = None
    estimatedDuration: Optional[int] = None
    status: str = TASK_STATUS_PENDING
    earliestStartDate: Optional[datetime] = None
    createdAt: datetime
    
    # Dependency information
    dependencies: List[int] = []  # Task IDs this depends on
    dependents: List[int] = []    # Task IDs that depend on this
    isOnCriticalPath: bool = False

    @computed_field
    @property
    def isOverdue(self) -> bool:
        if not self.dueDate:
            return False
        
        now = datetime.now(timezone.utc)
        due_date = self.dueDate
        
        if due_date.tzinfo is None:
            due_date = due_date.replace(tzinfo=timezone.utc)
        
        return now > due_date

    class Config:
        from_attributes = True


class DependencyCreate(BaseModel):
    dependsOn: int
    
    @field_validator('dependsOn')
    @classmethod
    def validate_depends_on(cls, v: int) -> int:
        if v <= 0:
            raise ValueError('dependsOn must be a valid task ID')
        return v


class CriticalPathResponse(BaseModel):
    criticalPath: List[int]  # Task IDs in critical path order
    totalDuration: int       # Total hours for critical path
    tasks: List[TodoResponse]


class DependencyGraphResponse(BaseModel):
    nodes: List[TodoResponse]
    edges: List[dict]  # [{"from": task_id, "to": task_id}]
    criticalPath: List[int]
