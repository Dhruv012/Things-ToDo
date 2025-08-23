"use client"
import React, { useState, useEffect } from 'react';
import DependencyGraph from './components/DependencyGraph';
import EditTodoModal from "./components/EditTodoModal";
import StatusBadge from './components/StatusBadge';
import IconContainer from './components/IconContainer';
import FormInput from './components/FormInput';
import ActionButton from './components/ActionButton';
import Icon from './components/Icon';
import { Todo, TodoData, Status } from './lib/types';
import { API_BASE_URL } from './lib/constants';
import { formatDate } from './lib/utils';

function TodoImage({ imageUrl, title }: { imageUrl?: string; title: string }) {
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);

  const handleImageLoad = () => setImageLoading(false);
  const handleImageError = () => {
    setImageLoading(false);
    setImageError(true);
  };

  return (
    <div className="w-full h-32 relative mb-3">
      {imageUrl && !imageError ? (
        <>
          {imageLoading && (
            <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 rounded-lg animate-pulse flex items-center justify-center">
              <div className="w-8 h-8 bg-gray-400 rounded animate-pulse" />
            </div>
          )}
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
        <div className="w-full h-full bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg flex items-center justify-center">
          <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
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
    } finally {
      setIsLoading(false);
    }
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
    const res = await fetch(`${API_BASE_URL}/todos/${id}`, { method: 'DELETE' });
    if (res.ok) fetchTodos();
  };

  const handleUpdateStatus = async (id: number, status: Status) => {
    const res = await fetch(`${API_BASE_URL}/todos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) fetchTodos();
  };

  const handleEditTodo = (todo: Todo) => {
    setEditingTodo(todo);
  };

  const formatEarliestStart = (earliestStartDate: string) => {
    const now = new Date();
    const startDate = new Date(earliestStartDate);
    const diffDays = Math.ceil((startDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 0) {
      return 'Can start now';
    } else if (diffDays === 1) {
      return 'Can start tomorrow';
    } else if (diffDays <= 7) {
      return `Can start in ${diffDays} days`;
    } else {
      return formatDate(earliestStartDate);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-purple-50">
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <IconContainer>
                <Icon type="chevron-right" className="text-white" size="lg" />
              </IconContainer>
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

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="max-w-4xl mx-auto mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <IconContainer>
                <Icon type="plus" className="text-white" size="lg" />
              </IconContainer>
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Add New Task</h2>
                <p className="text-gray-600 text-sm">Create tasks with smart dependencies and visual previews</p>
              </div>
            </div>
            
            <div className="flex gap-4 mb-4">
              <input
                type="text"
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-colors text-gray-900 placeholder-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder={isCreatingTodo ? "Creating task and finding image..." : "What needs to be done?"}
                value={newTodo}
                onChange={(e) => setNewTodo(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !isCreatingTodo && handleAddTodo()}
                disabled={isCreatingTodo}
              />
              <ActionButton
                onClick={handleAddTodo}
                disabled={!newTodo.trim()}
                loading={isCreatingTodo}
                loadingText="Adding..."
              >
                Add Task
              </ActionButton>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <Icon type="calendar" className="text-gray-400" />
                <input
                  type="datetime-local"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-colors text-gray-700 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  disabled={isCreatingTodo}
                />
              </div>

              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <input
                  type="number"
                  min="1"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-colors text-gray-700 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  placeholder="Hours to complete"
                  value={newDuration}
                  onChange={(e) => setNewDuration(e.target.value)}
                  disabled={isCreatingTodo}
                />
              </div>
            </div>

            {todos.filter(t => t.status !== 'completed').length > 0 && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Dependencies (optional)
                </label>
                <div className="max-h-32 overflow-y-auto border border-gray-200 rounded-lg p-2 space-y-1 bg-gray-50">
                  {todos.filter(t => t.status !== 'completed').map((todo) => (
                    <label key={todo.id} className="flex items-center space-x-2 p-1 hover:bg-white rounded cursor-pointer">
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
                      <span className="text-sm text-gray-700 flex-1 min-w-0 truncate">{todo.title}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded mb-4"></div>
                <div className="h-32 bg-gray-200 rounded mb-4"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : todos.length === 0 ? (
          <div className="text-center py-16">
            <div className="max-w-md mx-auto">
              <div className="w-24 h-24 bg-gradient-to-br from-violet-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-12 h-12 text-violet-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Ready to get organized?</h3>
              <p className="text-gray-600 mb-6">Create your first task above.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {todos.map((todo) => (
              <div
                key={todo.id}
                className={`group bg-white rounded-xl shadow-sm border transition-all duration-200 hover:shadow-md hover:border-violet-200 p-6 ${
                  todo.isOverdue ? 'border-red-200 bg-red-50' : 'border-gray-200'
                } ${
                  todo.isOnCriticalPath ? 'ring-2 ring-amber-200 ring-opacity-50' : ''
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 line-clamp-2 mb-2">
                      {todo.title}
                    </h3>
                    
                    <div className="flex items-center gap-2 mb-3">
                      <StatusBadge status={todo.status} />
                      
                      {todo.isOnCriticalPath && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                          <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                          Critical Path
                        </span>
                      )}
                    </div>
                  </div>
                  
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

                <TodoImage imageUrl={todo.imageUrl} title={todo.title} />

                <div className="space-y-3">
                  {todo.dueDate && (
                    <div className={`flex items-center gap-2 text-sm ${
                      todo.isOverdue ? 'text-red-600' : 'text-gray-600'
                    }`}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="font-medium">
                        {todo.isOverdue ? 'Overdue: ' : 'Due: '}
                      </span>
                      <span>{formatDate(todo.dueDate)}</span>
                    </div>
                  )}

                  {todo.estimatedDuration && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>{todo.estimatedDuration} hours</span>
                    </div>
                  )}

                  {todo.earliestStartDate && (
                    <div className="flex items-center gap-2 text-sm">
                      <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="font-medium text-green-700">
                        {formatEarliestStart(todo.earliestStartDate)}
                      </span>
                    </div>
                  )}

                  {(todo.dependencies.length > 0 || todo.dependents.length > 0) && (
                    <div className="flex flex-wrap gap-2 text-xs">
                      {todo.dependencies.length > 0 && (
                        <div className="flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded-md">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                          </svg>
                          <span>{todo.dependencies.length} dependencies</span>
                        </div>
                      )}
                      {todo.dependents.length > 0 && (
                        <div className="flex items-center gap-1 px-2 py-1 bg-purple-50 text-purple-700 rounded-md">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
                          </svg>
                          <span>{todo.dependents.length} dependents</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <select
                      value={todo.status}
                      onChange={(e) => handleUpdateStatus(todo.id, e.target.value as Status)}
                      className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-colors bg-white"
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showGraph && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl h-5/6 m-4 flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Task Dependency Graph</h2>
              <button
                onClick={() => setShowGraph(false)}
                className="p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-lg hover:bg-gray-100"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <DependencyGraph onClose={() => setShowGraph(false)} />
            </div>
          </div>
        </div>
      )}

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
