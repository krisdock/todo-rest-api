import express, { Express } from "express";
import todosRouter from "./routes.js";

const app: Express = express();

app.use(express.json());
app.use("/api/todos", todosRouter);

export default app;
