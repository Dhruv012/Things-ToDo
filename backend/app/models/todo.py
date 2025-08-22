from pydantic import BaseModel, computed_field, field_validator
from datetime import datetime, timezone
from typing import Optional


class TodoCreate(BaseModel):
    title: str
    dueDate: Optional[datetime] = None
    
    @field_validator('title')
    @classmethod
    def validate_title(cls, v: str) -> str:
        if not v.strip():
            raise ValueError('Title is required')
        return v.strip()


class TodoResponse(BaseModel):
    id: int
    title: str
    dueDate: Optional[datetime] = None
    imageUrl: Optional[str] = None
    createdAt: datetime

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