export interface Todo {
  id: string;
  title: string;
  completed: boolean;
  created_at: string;
}

export interface CreateTodoBody {
  title?: unknown;
}

export interface UpdateTodoBody {
  title?: unknown;
  completed?: unknown;
}
