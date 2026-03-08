import { Router, Request, Response, IRouter } from "express";
import {
  getAllTodos,
  getTodoById,
  createTodo,
  updateTodo,
  deleteTodo,
} from "./store.js";
import { CreateTodoBody, UpdateTodoBody } from "./types.js";

const router: IRouter = Router();

// POST /api/todos
router.post("/", (req: Request<{}, {}, CreateTodoBody>, res: Response) => {
  const { title } = req.body;
  if (!title || typeof title !== "string" || title.trim() === "") {
    res.status(400).json({ error: "title is required and must be a non-empty string" });
    return;
  }
  const todo = createTodo(title.trim());
  res.status(201).json(todo);
});

// GET /api/todos
router.get("/", (_req: Request, res: Response) => {
  res.json(getAllTodos());
});

// GET /api/todos/:id
router.get("/:id", (req: Request<{ id: string }>, res: Response) => {
  const todo = getTodoById(req.params.id);
  if (!todo) {
    res.status(404).json({ error: "Todo not found" });
    return;
  }
  res.json(todo);
});

// PATCH /api/todos/:id
router.patch(
  "/:id",
  (req: Request<{ id: string }, {}, UpdateTodoBody>, res: Response) => {
    const { title, completed } = req.body;

    if (title !== undefined && (typeof title !== "string" || title.trim() === "")) {
      res.status(400).json({ error: "title must be a non-empty string" });
      return;
    }
    if (completed !== undefined && typeof completed !== "boolean") {
      res.status(400).json({ error: "completed must be a boolean" });
      return;
    }

    const updates: { title?: string; completed?: boolean } = {};
    if (title !== undefined) updates.title = (title as string).trim();
    if (completed !== undefined) updates.completed = completed as boolean;

    const todo = updateTodo(req.params.id, updates);
    if (!todo) {
      res.status(404).json({ error: "Todo not found" });
      return;
    }
    res.json(todo);
  }
);

// DELETE /api/todos/:id
router.delete("/:id", (req: Request<{ id: string }>, res: Response) => {
  const deleted = deleteTodo(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: "Todo not found" });
    return;
  }
  res.status(204).send();
});

export default router;
