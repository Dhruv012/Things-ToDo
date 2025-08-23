export interface Todo {
  id: number;
  title: string;
  dueDate?: string;
  imageUrl?: string;
  estimatedDuration?: number;
  status: 'pending' | 'in_progress' | 'completed';
  earliestStartDate?: string;
  createdAt: string;
  dependencies: number[];
  dependents: number[];
  isOnCriticalPath: boolean;
  isOverdue: boolean;
}

export interface TodoData {
  title: string;
  dueDate?: string;
  estimatedDuration?: number;
  dependencies: number[];
}

export interface TodoUpdateData {
  title?: string;
  dueDate?: string | null;
  estimatedDuration?: number | null;
  status?: 'pending' | 'in_progress' | 'completed';
  dependencies?: number[];
}

export type Status = 'pending' | 'in_progress' | 'completed';

export interface GraphData {
  nodes: Todo[];
  edges: Array<{from: number; to: number}>;
  criticalPath: number[];
}
