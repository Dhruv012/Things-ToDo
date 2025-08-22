from typing import Dict, List, Set, Optional, Tuple
from datetime import datetime, timedelta
import logging
from ..models.todo import TodoResponse, CriticalPathResponse, DependencyGraphResponse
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
            raise ValueError("Adding this dependency would create a circular dependency")
        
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
        """Calculate and update earliest start dates for all tasks"""
        graph = await self._build_dependency_graph()
        
        # Topological sort to process tasks in dependency order
        in_degree = {task_id: len(data['dependencies']) for task_id, data in graph.items()}
        queue = [task_id for task_id, degree in in_degree.items() if degree == 0]
        earliest_dates = {}
        
        # Set start date for tasks with no dependencies
        base_date = datetime.now()
        for task_id in queue:
            earliest_dates[task_id] = base_date
        
        # Process tasks in topological order
        while queue:
            current = queue.pop(0)
            
            # Find all tasks that depend on current task
            for task_id, data in graph.items():
                if current in data['dependencies']:
                    # Calculate earliest start date
                    latest_dependency_end = base_date
                    for dep_id in data['dependencies']:
                        if dep_id in earliest_dates:
                            dep_duration = graph.get(dep_id, {}).get('duration', 1)
                            dep_end = earliest_dates[dep_id] + timedelta(hours=dep_duration)
                            if dep_end > latest_dependency_end:
                                latest_dependency_end = dep_end
                    
                    earliest_dates[task_id] = latest_dependency_end
                    
                    # Update in-degree and add to queue if ready
                    in_degree[task_id] -= 1
                    if in_degree[task_id] == 0 and task_id not in queue:
                        queue.append(task_id)
        
        # Update database with calculated dates
        for task_id, earliest_date in earliest_dates.items():
            await self.prisma.todo.update(
                where={"id": task_id},
                data={"earliestStartDate": earliest_date}
            )


# Service instance will be created per request in the router
