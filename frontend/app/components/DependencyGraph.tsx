"use client"
import React, { useCallback, useEffect, useState } from 'react';
import {
  ReactFlow,
  Node,
  Edge,
  addEdge,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Connection,
  ReactFlowProvider,
  Handle,
  Position,
  NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Todo, GraphData } from '../lib/types';
import { API_BASE_URL } from '../lib/constants';

// Custom Node Component
const TaskNode = ({ data }: { data: any }) => {
  const { todo } = data;
  
  return (
    <div className={`px-4 py-3 rounded-lg border-2 bg-white shadow-md min-w-[200px] ${
      todo.isOnCriticalPath 
        ? 'border-amber-400 bg-amber-50' 
        : todo.status === 'completed'
        ? 'border-green-400 bg-green-50'
        : todo.status === 'in_progress'
        ? 'border-blue-400 bg-blue-50'
        : 'border-gray-300'
    }`}>
      <Handle type="target" position={Position.Top} className="w-2 h-2" />
      
      <div className="space-y-2">
        {/* Title */}
        <div className="font-medium text-sm text-gray-900 leading-tight">
          {todo.title}
        </div>
        
        {/* Status and Duration */}
        <div className="flex items-center justify-between text-xs">
          <span className={`px-2 py-1 rounded-full font-medium ${
            todo.status === 'completed'
              ? 'bg-green-100 text-green-800'
              : todo.status === 'in_progress'
              ? 'bg-blue-100 text-blue-800'
              : 'bg-gray-100 text-gray-800'
          }`}>
            {todo.status === 'in_progress' ? 'In Progress' : todo.status.charAt(0).toUpperCase() + todo.status.slice(1)}
          </span>
          
          {todo.estimatedDuration && (
            <span className="text-gray-600">
              {todo.estimatedDuration}h
            </span>
          )}
        </div>
        
        {/* Critical Path Indicator */}
        {todo.isOnCriticalPath && (
          <div className="flex items-center gap-1 text-xs text-amber-700">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Critical Path
          </div>
        )}
        
        {/* Due Date */}
        {todo.dueDate && (
          <div className={`text-xs ${todo.isOverdue ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
            Due: {new Date(todo.dueDate).toLocaleDateString()}
          </div>
        )}
      </div>
      
      <Handle type="source" position={Position.Bottom} className="w-2 h-2" />
    </div>
  );
};

const nodeTypes: NodeTypes = {
  taskNode: TaskNode,
};

interface DependencyGraphProps {
  onClose: () => void;
}

const DependencyGraphContent: React.FC<DependencyGraphProps> = ({ onClose }) => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  // Fetch graph data
  useEffect(() => {
    const fetchGraphData = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/todos/graph`);
        if (!response.ok) throw new Error('Failed to fetch graph data');
        
        const graphData: GraphData = await response.json();
        
        // Convert todos to React Flow nodes
        const flowNodes: Node[] = [];
        const todoMap = new Map<number, Todo>();
        
        // Create a map for easier lookup
        graphData.nodes.forEach(todo => todoMap.set(todo.id, todo));
        
        // Position nodes using a simple layout algorithm
        const levels = new Map<number, number>();
        const positioned = new Set<number>();
        
        // Calculate levels (topological sort)
        const calculateLevel = (todoId: number, visited = new Set<number>()): number => {
          if (levels.has(todoId)) return levels.get(todoId)!;
          if (visited.has(todoId)) return 0; // Cycle detection
          
          visited.add(todoId);
          const todo = todoMap.get(todoId);
          if (!todo) return 0;
          
          let maxDepLevel = -1;
          for (const depId of todo.dependencies) {
            maxDepLevel = Math.max(maxDepLevel, calculateLevel(depId, visited));
          }
          
          const level = maxDepLevel + 1;
          levels.set(todoId, level);
          return level;
        };
        
        // Calculate all levels
        graphData.nodes.forEach(todo => calculateLevel(todo.id));
        
        // Group nodes by level
        const nodesByLevel = new Map<number, Todo[]>();
        graphData.nodes.forEach(todo => {
          const level = levels.get(todo.id) || 0;
          if (!nodesByLevel.has(level)) nodesByLevel.set(level, []);
          nodesByLevel.get(level)!.push(todo);
        });
        
        // Position nodes
        const levelHeight = 200;
        const nodeWidth = 250;
        
        nodesByLevel.forEach((todos, level) => {
          todos.forEach((todo, index) => {
            const x = (index - (todos.length - 1) / 2) * nodeWidth;
            const y = level * levelHeight;
            
            flowNodes.push({
              id: todo.id.toString(),
              type: 'taskNode',
              position: { x, y },
              data: { todo },
            });
          });
        });
        
        // Convert edges to React Flow edges
        const flowEdges: Edge[] = graphData.edges.map((edge, index) => ({
          id: `e${edge.from}-${edge.to}`,
          source: edge.from.toString(),
          target: edge.to.toString(),
          type: 'smoothstep',
          animated: graphData.criticalPath.includes(edge.from) && graphData.criticalPath.includes(edge.to),
          style: {
            stroke: graphData.criticalPath.includes(edge.from) && graphData.criticalPath.includes(edge.to)
              ? '#f59e0b' // amber for critical path
              : '#6b7280', // gray for normal edges
            strokeWidth: graphData.criticalPath.includes(edge.from) && graphData.criticalPath.includes(edge.to) ? 3 : 2,
          },
        }));
        
        setNodes(flowNodes as any);
        setEdges(flowEdges as any);
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load graph');
        setLoading(false);
      }
    };

    fetchGraphData();
  }, [setNodes, setEdges]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dependency graph...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-red-600">
          <p className="text-lg font-medium mb-2">Error loading graph</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-left"
        className="bg-gray-50"
      >
        <Background color="#e5e7eb" gap={20} />
        <Controls />
        <MiniMap 
          nodeColor={(node) => {
            const todo = (node.data as any)?.todo;
            if (todo?.isOnCriticalPath) return '#f59e0b';
            if (todo?.status === 'completed') return '#10b981';
            if (todo?.status === 'in_progress') return '#3b82f6';
            return '#6b7280';
          }}
          className="bg-white"
        />
      </ReactFlow>
    </div>
  );
};

const DependencyGraph: React.FC<DependencyGraphProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-[95vw] h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-violet-600 to-purple-700 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Task Dependency Graph</h2>
              <p className="text-sm text-gray-600">Visualize task relationships and critical path</p>
            </div>
          </div>
          
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {/* Legend */}
        <div className="px-4 py-2 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center gap-6 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-amber-200 border-2 border-amber-400 rounded"></div>
              <span className="text-gray-700">Critical Path</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-200 border-2 border-green-400 rounded"></div>
              <span className="text-gray-700">Completed</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-200 border-2 border-blue-400 rounded"></div>
              <span className="text-gray-700">In Progress</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gray-200 border-2 border-gray-300 rounded"></div>
              <span className="text-gray-700">Pending</span>
            </div>
          </div>
        </div>
        
        {/* Graph Content */}
        <div className="flex-1 relative">
          <ReactFlowProvider>
            <DependencyGraphContent onClose={onClose} />
          </ReactFlowProvider>
        </div>
      </div>
    </div>
  );
};

export default DependencyGraph;
