"""Application constants."""

# Task status options
TASK_STATUS_PENDING = "pending"
TASK_STATUS_IN_PROGRESS = "in_progress"
TASK_STATUS_COMPLETED = "completed"

VALID_TASK_STATUSES = [
    TASK_STATUS_PENDING,
    TASK_STATUS_IN_PROGRESS,
    TASK_STATUS_COMPLETED
]

# API Configuration
DEFAULT_PAGE_SIZE = 50
MAX_ESTIMATED_DURATION = 168  
MAX_TITLE_LENGTH = 100

# Error Messages
ERROR_TITLE_REQUIRED = "Title is required"
ERROR_DURATION_POSITIVE = "Duration must be positive"
ERROR_CIRCULAR_DEPENDENCY = "Adding this dependency would create a circular dependency"
