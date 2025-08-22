"use client"
import { useState, useEffect } from 'react';

interface Todo {
  id: number;
  title: string;
  dueDate?: string;
  imageUrl?: string;
  createdAt: string;
  isOverdue: boolean;
}

interface TodoData {
  title: string;
  dueDate?: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
};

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
    <div className="flex-shrink-0 w-20 h-20 relative">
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
        <div className="w-full h-full bg-gray-100 rounded-lg flex items-center justify-center">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreatingTodo, setIsCreatingTodo] = useState(false);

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
    
    const todoData: TodoData = { title: newTodo.trim() };
    if (newDueDate) {
      todoData.dueDate = new Date(newDueDate).toISOString();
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-purple-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-violet-600 to-purple-700 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Todo App</h1>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Add Todo Card */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Add New Task</h2>
          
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
            
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <input
                type="datetime-local"
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-colors text-gray-700 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                disabled={isCreatingTodo}
              />
              <span className="text-sm text-gray-500">
                {isCreatingTodo ? 'Creating task with image...' : 'Optional due date'}
              </span>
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
          <div className="space-y-3">
            {/* Creating Todo Loading Card */}
            {isCreatingTodo && (
              <div className="bg-white rounded-xl border border-gray-200 p-6 opacity-75">
                <div className="flex items-start gap-4">
                  {/* Loading Image Skeleton */}
                  <div className="flex-shrink-0 w-20 h-20">
                    <div className="w-full h-full bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 rounded-lg animate-pulse flex items-center justify-center">
                      <div className="w-8 h-8 bg-gray-400 rounded animate-pulse"></div>
                    </div>
                  </div>
                  
                  {/* Content Section */}
                  <div className="flex-1 min-w-0">
                    <div className="h-6 bg-gray-200 rounded mb-2 animate-pulse max-w-xs"></div>
                    <div className="text-sm text-gray-500 flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-violet-600"></div>
                      Finding perfect image...
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {todos.length === 0 && !isCreatingTodo ? (
              <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No tasks yet</h3>
                <p className="text-gray-500">Add your first task above to get started!</p>
              </div>
            ) : todos.length > 0 ? (
              todos.map((todo: Todo) => (
                <div
                  key={todo.id}
                  className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition-shadow duration-200"
                >
                  <div className="flex items-start gap-4">
                    {/* Image Section with Loading */}
                    <TodoImage imageUrl={todo.imageUrl} title={todo.title} />
                    
                    {/* Content Section */}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-medium text-gray-900 mb-2">
                        {todo.title}
                      </h3>
                      
                      {todo.dueDate && (
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span className={`text-sm font-medium ${
                            todo.isOverdue 
                              ? 'text-red-600' 
                              : 'text-gray-600'
                          }`}>
                            Due {formatDate(todo.dueDate)}
                          </span>
                          
                          {todo.isOverdue && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              Overdue
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    
                    {/* Delete Button */}
                    <button
                      onClick={() => handleDeleteTodo(todo.id)}
                      className="ml-4 p-2 text-gray-400 hover:text-red-600 transition-colors duration-200 rounded-lg hover:bg-red-50"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}