export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export const STATUS_COLORS = {
  pending: 'bg-gray-100 text-gray-800',
  in_progress: 'bg-blue-100 text-blue-800', 
  completed: 'bg-green-100 text-green-800'
} as const;

export const FORM_INPUT_CLASSES = 'px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-violet-500 outline-none transition-colors';

export const ICON_CONTAINER_CLASSES = 'w-10 h-10 bg-gradient-to-br from-violet-600 to-purple-700 rounded-lg flex items-center justify-center';

export const BUTTON_CLASSES = {
  primary: 'px-6 py-3 bg-gradient-to-r from-violet-600 to-purple-600 text-white font-medium rounded-lg hover:from-violet-700 hover:to-purple-700 transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed',
  secondary: 'px-6 py-3 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors',
  danger: 'p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors'
} as const;

export const MAX_TITLE_LENGTH = 100;
