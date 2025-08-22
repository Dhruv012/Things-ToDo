"use client"
import { useState, useEffect } from 'react';

interface Todo {
  id: number;
  title: string;
  dueDate?: string;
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

export default function Home() {
  const [newTodo, setNewTodo] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(false);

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
    if (!newTodo.trim()) return;
    
    const todoData: TodoData = { title: newTodo.trim() };
    if (newDueDate) {
      todoData.dueDate = new Date(newDueDate).toISOString();
    }
    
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
    <div className="min-h-screen bg-gradient-to-b from-orange-500 to-red-500 flex flex-col items-center p-4">
      <div className="w-full max-w-md">
        <h1 className="text-4xl font-bold text-center text-white mb-8">Things To Do App</h1>
        <div className="mb-6">
          <div className="flex mb-2">
            <input
              type="text"
              className="flex-grow p-3 rounded-l-lg focus:outline-none text-gray-700"
              placeholder="Add a new todo"
              value={newTodo}
              onChange={(e) => setNewTodo(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddTodo()}
            />
            <button
              onClick={handleAddTodo}
              className="bg-white text-indigo-600 p-3 rounded-r-lg hover:bg-gray-100 transition duration-300 font-semibold"
            >
              Add
            </button>
          </div>
          <div className="flex">
            <input
              type="datetime-local"
              className="w-full p-2 rounded-lg focus:outline-none text-gray-700 text-sm"
              placeholder="Due date & time (optional)"
              value={newDueDate}
              onChange={(e) => setNewDueDate(e.target.value)}
            />
          </div>
        </div>
        {isLoading ? (
          <div className="text-center text-white">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
            <p className="mt-2">Loading todos...</p>
          </div>
        ) : (
          <ul>
            {todos.length === 0 ? (
              <li className="text-center text-white bg-white bg-opacity-20 p-4 rounded-lg">
                No todos yet. Add one above!
              </li>
            ) : (
              todos.map((todo: Todo) => (
                <li
                  key={todo.id}
                  className="bg-white bg-opacity-90 p-4 mb-4 rounded-lg shadow-lg"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-grow">
                      <div className="text-gray-800 font-medium mb-1">
                        {todo.title}
                      </div>
                      {todo.dueDate && (
                        <div className={`text-sm ${
                          todo.isOverdue 
                            ? 'text-red-600 font-semibold' 
                            : 'text-gray-600'
                        }`}>
                          Due: {formatDate(todo.dueDate)}
                          {todo.isOverdue && (
                            <span className="ml-2 bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs">
                              Overdue
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteTodo(todo.id)}
                      className="text-red-500 hover:text-red-700 transition duration-300 ml-4"
                    >
                      <svg
                        className="w-6 h-6"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
    </div>
  );
}