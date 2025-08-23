from typing import Dict, List, Set, Optional, Tuple
from datetime import datetime, timezone
import logging
from ..models.todo import TodoResponse, CriticalPathResponse, DependencyGraphResponse
from ..constants import ERROR_CIRCULAR_DEPENDENCY
from ..utils.todo import create_todo_response, create_todo_responses
from prisma import Prisma

logger = logging.getLogger(__name__)


class DependencyService:
    def __init__(self, prisma: Prisma):
        self.prisma = prisma
    
    async def add_dependency(self, task_id: int, depends_on: int) -> bool:
        """Add a dependency and check for cycles"""
        if task_id == depends_on:
            raise ValueError("Task cannot depend on itself")
        
        # Check if dependency would create a cycle
        if await self._would_create_cycle(task_id, depends_on):
            raise ValueError(ERROR_CIRCULAR_DEPENDENCY)
        
        # Check if dependency already exists
        existing = await self.prisma.taskdependency.find_first(
            where={"taskId": task_id, "dependsOn": depends_on}
        )
        if existing:
            return False  # Already exists
        
        # Create the dependency
        await self.prisma.taskdependency.create(
            data={"taskId": task_id, "dependsOn": depends_on}
        )
        
        # Recalculate earliest start dates
        await self._calculate_earliest_start_dates()
        
        return True
    
    async def remove_dependency(self, task_id: int, depends_on: int) -> bool:
        """Remove a dependency"""
        result = await self.prisma.taskdependency.delete_many(
            where={"taskId": task_id, "dependsOn": depends_on}
        )
        
        if result > 0:
            await self._calculate_earliest_start_dates()
            return True
        return False
    
    async def get_dependency_graph(self) -> DependencyGraphResponse:
        """Get the complete dependency graph"""
        # Get all todos with their dependencies
        todos = await self.prisma.todo.find_many(
            include={
                "dependencies": True,
                "dependents": True
            }
        )
        
        # Calculate critical path first
        critical_path = await self.get_critical_path()
        
        # Build nodes with critical path marking
        nodes = create_todo_responses(todos, critical_path.criticalPath)
        
        # Build edges
        edges = []
        for todo in todos:
            for dep in (todo.dependencies or []):
                edges.append({"from": dep.dependsOn, "to": todo.id})
        
        return DependencyGraphResponse(
            nodes=nodes,
            edges=edges,
            criticalPath=critical_path.criticalPath
        )
    
    async def get_critical_path(self) -> CriticalPathResponse:
        """Calculate the critical path using longest path algorithm"""
        graph = await self._build_dependency_graph()
        
        if not graph:
            return CriticalPathResponse(
                criticalPath=[],
                totalDuration=0,
                tasks=[]
            )
        
        # Find tasks with no dependencies (start nodes)
        start_nodes = [task_id for task_id, data in graph.items() 
                      if not data['dependencies']]
        
        if not start_nodes:
            # All tasks have dependencies - might be a cycle
            return CriticalPathResponse(
                criticalPath=[],
                totalDuration=0,
                tasks=[]
            )
        
        # Calculate longest path from each start node
        longest_path = []
        max_duration = 0
        
        for start_node in start_nodes:
            path, duration = self._find_longest_path(graph, start_node, set())
            if duration > max_duration:
                max_duration = duration
                longest_path = path
        
        # Get task details for the critical path
        task_responses = []
        if longest_path:
            tasks = await self.prisma.todo.find_many(
                where={"id": {"in": longest_path}},
                include={
                    "dependencies": True,
                    "dependents": True
                }
            )
            task_responses = create_todo_responses(tasks, longest_path)
        
        return CriticalPathResponse(
            criticalPath=longest_path,
            totalDuration=max_duration,
            tasks=task_responses
        )
    
    async def _would_create_cycle(self, task_id: int, depends_on: int) -> bool:
        """Check if adding a dependency would create a cycle"""
        # Build current graph
        graph = await self._build_dependency_graph()
        
        # Add the potential new edge
        if task_id not in graph:
            graph[task_id] = {'dependencies': set(), 'duration': 1}
        graph[task_id]['dependencies'].add(depends_on)
        
        # Check for cycles using DFS
        visited = set()
        rec_stack = set()
        
        def has_cycle(node):
            if node in rec_stack:
                return True
            if node in visited:
                return False
            
            visited.add(node)
            rec_stack.add(node)
            
            if node in graph:
                for dependency in graph[node]['dependencies']:
                    if has_cycle(dependency):
                        return True
            
            rec_stack.remove(node)
            return False
        
        for node in graph:
            if node not in visited:
                if has_cycle(node):
                    return True
        
        return False
    
    async def _build_dependency_graph(self) -> Dict:
        """Build a graph representation of task dependencies"""
        todos = await self.prisma.todo.find_many(
            include={"dependencies": True}
        )
        
        graph = {}
        for todo in todos:
            dependencies = {dep.dependsOn for dep in (todo.dependencies or [])}
            graph[todo.id] = {
                'dependencies': dependencies,
                'duration': todo.estimatedDuration or 1
            }
        
        return graph
    
    def _find_longest_path(self, graph: Dict, node: int, visited: Set) -> Tuple[List[int], int]:
        """Find the longest path from a given node"""
        if node in visited:
            return [], 0
        
        visited.add(node)
        
        max_path = [node]
        max_duration = graph.get(node, {}).get('duration', 1)
        
        # Try all dependent tasks
        for task_id, data in graph.items():
            if node in data['dependencies']:
                sub_path, sub_duration = self._find_longest_path(graph, task_id, visited.copy())
                total_duration = max_duration + sub_duration
                
                if total_duration > (max_duration + sum(graph.get(t, {}).get('duration', 1) for t in max_path[1:])):
                    max_path = [node] + sub_path
        
        visited.remove(node)
        return max_path, sum(graph.get(t, {}).get('duration', 1) for t in max_path)
    


    async def _calculate_earliest_start_dates(self):
        """Calculate earliest start dates: dependent tasks start exactly when dependencies are due"""
        todos = await self.prisma.todo.find_many(
            include={
                "dependencies": True,
                "dependents": True
            }
        )
        
        if not todos:
            return
        
        task_map = {todo.id: todo for todo in todos}
        calculated_dates = {}
        
        # Default start time is now (timezone-aware UTC)
        now = datetime.now(timezone.utc)
        
        def calculate_task_start(task_id: int) -> datetime:
            if task_id in calculated_dates:
                return calculated_dates[task_id]
            
            task = task_map.get(task_id)
            if not task:
                return now
            
            dependencies = [dep.dependsOn for dep in (task.dependencies or [])]
            
            if not dependencies:
                # No dependencies - can start now
                task_start = now
            else:
                # Start when the latest dependency is due
                latest_due = now
                
                for dep_id in dependencies:
                    dep_task = task_map.get(dep_id)
                    if dep_task and dep_task.dueDate:
                        # Start exactly when dependency is due
                        if dep_task.dueDate > latest_due:
                            latest_due = dep_task.dueDate
                    else:
                        # No due date - use recursive calculation
                        dep_start = calculate_task_start(dep_id)
                        if dep_start > latest_due:
                            latest_due = dep_start
                
                task_start = latest_due
            
            calculated_dates[task_id] = task_start
            return task_start
        
        # Calculate start dates for all tasks
        for todo in todos:
            calculate_task_start(todo.id)
        
        # Update database
        for task_id, earliest_date in calculated_dates.items():
            await self.prisma.todo.update(
                where={"id": task_id},
                data={"earliestStartDate": earliest_date}
            )


# Service instance will be created per request in the router
