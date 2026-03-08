import express, { Express, Request, Response } from "express";
import { randomUUID } from "crypto";

// ---- Types ----

interface Todo {
  id: string;
  title: string;
  completed: boolean;
  created_at: string;
}

// ---- In-memory storage ----

const todos = new Map<string, Todo>();

// ---- App setup ----

const app: Express = express();
app.use(express.json());

// ---- Routes ----

// POST /api/todos — create a todo
app.post("/api/todos", (req: Request, res: Response): void => {
  const { title } = req.body as { title?: unknown };

  if (typeof title !== "string" || title.trim() === "") {
    res.status(400).json({ error: "title is required and must be a non-empty string" });
    return;
  }

  const todo: Todo = {
    id: randomUUID(),
    title: title.trim(),
    completed: false,
    created_at: new Date().toISOString(),
  };

  todos.set(todo.id, todo);
  res.status(201).json(todo);
});

// GET /api/todos — list all todos
app.get("/api/todos", (_req: Request, res: Response): void => {
  res.json(Array.from(todos.values()));
});

// GET /api/todos/:id — get a single todo
app.get("/api/todos/:id", (req: Request, res: Response): void => {
  const todo = todos.get(req.params.id);

  if (!todo) {
    res.status(404).json({ error: "Todo not found" });
    return;
  }

  res.json(todo);
});

// PATCH /api/todos/:id — update a todo
app.patch("/api/todos/:id", (req: Request, res: Response): void => {
  const todo = todos.get(req.params.id);

  if (!todo) {
    res.status(404).json({ error: "Todo not found" });
    return;
  }

  const body = req.body as { title?: unknown; completed?: unknown };

  if (body.title !== undefined) {
    if (typeof body.title !== "string" || body.title.trim() === "") {
      res.status(400).json({ error: "title must be a non-empty string" });
      return;
    }
    todo.title = body.title.trim();
  }

  if (body.completed !== undefined) {
    if (typeof body.completed !== "boolean") {
      res.status(400).json({ error: "completed must be a boolean" });
      return;
    }
    todo.completed = body.completed;
  }

  todos.set(todo.id, todo);
  res.json(todo);
});

// DELETE /api/todos/:id — delete a todo
app.delete("/api/todos/:id", (req: Request, res: Response): void => {
  if (!todos.has(req.params.id)) {
    res.status(404).json({ error: "Todo not found" });
    return;
  }

  todos.delete(req.params.id);
  res.status(204).send();
});

// ---- Export app for testing ----

export { app };

// ---- Start server when run directly ----

if (require.main === module) {
  const PORT = parseInt(process.env.PORT ?? "3000", 10);
  app.listen(PORT, () => {
    console.log(`Todo API server listening on port ${PORT}`);
  });
}
