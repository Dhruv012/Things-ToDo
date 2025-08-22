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

export interface GraphData {
  nodes: Todo[];
  edges: Array<{from: number; to: number}>;
  criticalPath: number[];
}
