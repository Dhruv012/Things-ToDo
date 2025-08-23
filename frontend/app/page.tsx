"use client"
import { useState, useEffect } from 'react';
import DependencyGraph from './components/DependencyGraph';
import EditTodoModal from "./components/EditTodoModal";
import { Todo, TodoData } from './lib/types';
import { API_BASE_URL } from './lib/constants';
import { formatDate } from './lib/utils';

// Image component with loading state
function TodoImage({ imageUrl, title }: { imageUrl?: string; title: string }) {
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  const handleImageLoad = () => {
    setImageLoading(false);
  };

  const handleImageError = () => {
    setImageLoading(false);
    setImageError(true);
  };

  return (
    <div className="w-full h-32 relative mb-3">
      {imageUrl && !imageError ? (
        <>
          {/* Loading Skeleton */}
          {imageLoading && (
            <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 rounded-lg animate-pulse flex items-center justify-center">
              <div className="w-8 h-8 bg-gray-400 rounded animate-pulse" />
            </div>
          )}
          {/* Actual Image */}
          <img
            src={imageUrl}
            alt={title}
            className={`w-full h-full object-cover rounded-lg transition-opacity duration-300 ${
              imageLoading ? 'opacity-0' : 'opacity-100'
            }`}
            onLoad={handleImageLoad}
            onError={handleImageError}
          />
        </>
      ) : (
        /* Fallback Icon */
        <div className="w-full h-full bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg flex items-center justify-center">
          <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const [newTodo, setNewTodo] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newDuration, setNewDuration] = useState('');
  const [selectedDependencies, setSelectedDependencies] = useState<number[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreatingTodo, setIsCreatingTodo] = useState(false);
  const [showGraph, setShowGraph] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);

  useEffect(() => {
    fetchTodos();
  }, []);

  const fetchTodos = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/todos`);
      if (res.ok) {
        const data = await res.json();
        setTodos(data);
      }
    } catch (error) {
      console.error('Error fetching todos:', error);
    }
    setIsLoading(false);
  };

  const handleAddTodo = async () => {
    if (!newTodo.trim() || isCreatingTodo) return;
    
    const todoData: TodoData = { 
      title: newTodo.trim(),
      dependencies: selectedDependencies
    };
    
    if (newDueDate) {
      todoData.dueDate = new Date(newDueDate).toISOString();
    }
    
    if (newDuration && parseInt(newDuration) > 0) {
      todoData.estimatedDuration = parseInt(newDuration);
    }
    
    setIsCreatingTodo(true);
    try {
      const res = await fetch(`${API_BASE_URL}/todos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(todoData),
      });
      
      if (res.ok) {
        setNewTodo('');
        setNewDueDate('');
        setNewDuration('');
        setSelectedDependencies([]);
        fetchTodos();
      }
    } catch (error) {
      console.error('Error adding todo:', error);
    } finally {
      setIsCreatingTodo(false);
    }
  };

  const handleDeleteTodo = async (id: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/todos/${id}`, { method: 'DELETE' });
      if (res.ok) fetchTodos();
    } catch (error) {
      console.error('Error deleting todo:', error);
    }
  };

  const handleUpdateStatus = async (id: number, status: 'pending' | 'in_progress' | 'completed') => {
    try {
      const res = await fetch(`${API_BASE_URL}/todos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) fetchTodos();
    } catch (error) {
      console.error('Error updating todo status:', error);
    }
  };

  const handleEditTodo = (todo: Todo) => {
    setEditingTodo(todo);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-purple-50">
      {/* Enhanced Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-violet-600 to-purple-700 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">My Tasks</h1>
                <p className="text-gray-600">
                  {todos.length > 0 
                    ? `${todos.length} tasks • ${todos.filter(t => t.status === 'completed').length} completed`
                    : 'Start organizing your work with smart task management'
                  }
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {todos.length > 0 && (
                <button
                  onClick={() => setShowGraph(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Dependency Graph
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Enhanced Add Task Section */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-violet-600 to-purple-700 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Add New Task</h2>
                <p className="text-sm text-gray-600">Create a new task with dependencies and timeline</p>
              </div>
            </div>
          
          <div className="space-y-4">
            <div className="flex gap-3">
              <input
                type="text"
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-colors text-gray-900 placeholder-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder={isCreatingTodo ? "Creating task and finding image..." : "What needs to be done?"}
                value={newTodo}
                onChange={(e) => setNewTodo(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !isCreatingTodo && handleAddTodo()}
                disabled={isCreatingTodo}
              />
              <button
                onClick={handleAddTodo}
                disabled={isCreatingTodo || !newTodo.trim()}
                className="px-6 py-3 bg-gradient-to-r from-violet-600 to-purple-600 text-white font-medium rounded-lg hover:from-violet-700 hover:to-purple-700 transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:from-violet-600 disabled:hover:to-purple-600 min-w-[120px] flex items-center justify-center"
              >
                {isCreatingTodo ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Creating...
                  </>
                ) : (
                  'Add Task'
                )}
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Due Date */}
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <input
                  type="datetime-local"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-colors text-gray-700 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  disabled={isCreatingTodo}
                  placeholder="Due date"
                />
              </div>

              {/* Estimated Duration */}
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <input
                  type="number"
                  min="1"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-colors text-gray-700 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  value={newDuration}
                  onChange={(e) => setNewDuration(e.target.value)}
                  disabled={isCreatingTodo}
                  placeholder="Hours to complete"
                />
              </div>
            </div>

            {/* Dependencies */}
            {todos.length > 0 && (
              <div className="space-y-2">
                <label className="flex items-center gap-3 text-sm font-medium text-gray-700">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Dependencies (tasks that must be completed first)
                </label>
                <div className="max-h-32 overflow-y-auto border border-gray-200 rounded-lg p-2 space-y-1">
                  {todos.filter(todo => todo.status !== 'completed').map((todo) => (
                    <label key={todo.id} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedDependencies.includes(todo.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedDependencies([...selectedDependencies, todo.id]);
                          } else {
                            setSelectedDependencies(selectedDependencies.filter(id => id !== todo.id));
                          }
                        }}
                        disabled={isCreatingTodo}
                        className="rounded border-gray-300 text-violet-600 focus:ring-violet-500"
                      />
                      <span className="text-sm text-gray-700 flex-1">{todo.title}</span>
                      {todo.estimatedDuration && (
                        <span className="text-xs text-gray-500">{todo.estimatedDuration}h</span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
          </div>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600"></div>
            <p className="mt-3 text-gray-600">Loading tasks...</p>
          </div>
        ) : (
          /* Todo List */
          <div>
            {/* Creating Todo Loading Card */}
            {isCreatingTodo && (
              <div className="max-w-md mx-auto mb-6">
                <div className="bg-white rounded-xl border border-gray-200 p-6 opacity-75 shadow-sm">
                  <div className="space-y-4">
                    {/* Loading Image */}
                    <div className="w-full h-32">
                      <div className="w-full h-full bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 rounded-lg animate-pulse flex items-center justify-center">
                        <div className="w-8 h-8 bg-gray-400 rounded animate-pulse" />
                      </div>
                    </div>
                    
                    {/* Loading Content */}
                    <div className="space-y-3">
                      <div className="h-6 bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 rounded animate-pulse"></div>
                      <div className="flex items-center justify-between">
                        <div className="h-4 bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 rounded animate-pulse w-20"></div>
                        <div className="h-4 bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 rounded animate-pulse w-16"></div>
                      </div>
                      <div className="text-sm text-gray-500 flex items-center gap-2 justify-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-violet-600"></div>
                        Finding perfect image...
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {todos.length === 0 && !isCreatingTodo ? (
              <div className="max-w-md mx-auto text-center py-16">
                <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-violet-100 to-purple-100 rounded-full flex items-center justify-center">
                  <svg className="w-12 h-12 text-violet-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Ready to get organized?</h3>
                <p className="text-gray-600 mb-6">Create your first task above and start building your productivity workflow with dependencies and timelines.</p>
                <div className="flex items-center justify-center gap-6 text-sm text-gray-500">
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Smart dependencies
                  </div>
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    Critical path analysis
                  </div>
                  <div className="flex items-center gap-2">
                    <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Visual previews
                  </div>
                </div>
              </div>
            ) : todos.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {todos.map((todo: Todo) => (
                  <div key={todo.id} className="group bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-100 overflow-hidden">
                    {/* Task Header */}
                    <div className="p-6 pb-4">
                      <div className="flex items-start justify-between mb-3">
                        <h3 className="font-semibold text-lg text-gray-900 group-hover:text-violet-600 transition-colors line-clamp-2">
                          {todo.title}
                        </h3>
                        
                        {/* Quick Actions */}
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleEditTodo(todo)}
                            className="p-2 text-gray-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition-colors"
                            title="Edit task"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDeleteTodo(todo.id)}
                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete task"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>
                      
                      {/* Task Image */}
                      <TodoImage imageUrl={todo.imageUrl} title={todo.title} />
                    </div>
                    
                    {/* Task Details */}
                    <div className="px-6 pb-4 space-y-3">
                      {/* Status & Priority Row */}
                      <div className="flex items-center justify-between">
                        <select
                          value={todo.status}
                          onChange={(e) => handleUpdateStatus(todo.id, e.target.value as any)}
                          className={`text-xs px-3 py-1.5 rounded-full border-0 font-medium focus:ring-2 focus:ring-violet-500 outline-none cursor-pointer ${
                            todo.status === 'completed' 
                              ? 'bg-green-100 text-green-700' 
                              : todo.status === 'in_progress'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>
                        
                        {todo.isOnCriticalPath && (
                          <span className="flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-100 px-2 py-1 rounded-full">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                            Critical
                          </span>
                        )}
                      </div>
                      
                      {/* Metadata Grid */}
                      <div className="grid grid-cols-2 gap-3 text-xs text-gray-600">
                        {todo.dueDate && (
                          <div className="flex items-center gap-1">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span className={todo.isOverdue ? 'text-red-600 font-medium' : ''}>
                              {formatDate(todo.dueDate)}
                            </span>
                          </div>
                        )}
                        
                        {todo.estimatedDuration && (
                          <div className="flex items-center gap-1">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>{todo.estimatedDuration}h</span>
                          </div>
                        )}
                      </div>
                      
                      {/* Dependencies */}
                      {(todo.dependencies.length > 0 || todo.dependents.length > 0) && (
                        <div className="pt-2 border-t border-gray-100">
                          <div className="flex items-center gap-4 text-xs text-gray-500">
                            {todo.dependencies.length > 0 && (
                              <span>⬆️ {todo.dependencies.length} dependencies</span>
                            )}
                            {todo.dependents.length > 0 && (
                              <span>⬇️ {todo.dependents.length} dependents</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
      
      {/* Dependency Graph Modal */}
      {showGraph && (
        <DependencyGraph onClose={() => setShowGraph(false)} />
      )}
      
      {/* Edit Modal */}
      {editingTodo && (
        <EditTodoModal
          todo={editingTodo}
          todos={todos}
          onClose={() => setEditingTodo(null)}
          onUpdate={fetchTodos}
        />
      )}
    </div>
  );
}