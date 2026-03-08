import { Todo } from "./types.js";

let todos: Map<string, Todo> = new Map();
let nextId = 1;

export function getAllTodos(): Todo[] {
  return Array.from(todos.values());
}

export function getTodoById(id: string): Todo | undefined {
  return todos.get(id);
}

export function createTodo(title: string): Todo {
  const todo: Todo = {
    id: String(nextId++),
    title,
    completed: false,
    created_at: new Date().toISOString(),
  };
  todos.set(todo.id, todo);
  return todo;
}

export function updateTodo(
  id: string,
  updates: { title?: string; completed?: boolean }
): Todo | undefined {
  const todo = todos.get(id);
  if (!todo) return undefined;

  if (updates.title !== undefined) todo.title = updates.title;
  if (updates.completed !== undefined) todo.completed = updates.completed;

  todos.set(id, todo);
  return todo;
}

export function deleteTodo(id: string): boolean {
  return todos.delete(id);
}

export function resetStore(): void {
  todos = new Map();
  nextId = 1;
}
