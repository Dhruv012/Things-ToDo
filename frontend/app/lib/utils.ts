import { API_BASE_URL, STATUS_COLORS } from './constants';
import { Status } from './types';

export const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short'
  });
};

export const makeApiRequest = async (url: string, options?: RequestInit) => {
  try {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response;
  } catch (error) {
    console.error(`API request failed: ${url}`, error);
    throw error;
  }
};

export const getStatusDisplayName = (status: Status) => {
  return status === 'in_progress' ? 'In Progress' : 
         status.charAt(0).toUpperCase() + status.slice(1);
};

export const getStatusStyles = (status: Status) => {
  return STATUS_COLORS[status];
};

export const validateTodoForm = (title: string, duration?: string) => {
  const errors: string[] = [];
  
  if (!title.trim()) {
    errors.push('Title is required');
  }
  
  if (duration && (isNaN(parseInt(duration)) || parseInt(duration) <= 0)) {
    errors.push('Duration must be a positive number');
  }
  
  return errors;
};
