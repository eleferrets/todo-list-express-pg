import express from "express";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { createTodoService, type TodoRepository, ValidationError } from "./todos/service.js";

function parseId(rawId: string | string[] | undefined) {
  const normalizedId = Array.isArray(rawId) ? rawId[0] : rawId;

  if (typeof normalizedId !== "string") {
    throw new ValidationError("Todo id must be a positive integer");
  }

  const id = Number(normalizedId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError("Todo id must be a positive integer");
  }

  return id;
}

export function createApp(repository: TodoRepository) {
  const app = express();
  const service = createTodoService(repository);

  app.use(express.json());

  app.get("/api/health", (_request: Request, response: Response) => {
    response.json({ ok: true });
  });

  app.get("/api/todos", async (request: Request, response: Response, next: NextFunction) => {
    try {
      const todos = await service.listTodos(request.query.filter);
      response.json({ todos });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/todos", async (request: Request, response: Response, next: NextFunction) => {
    try {
      const todo = await service.createTodo(request.body);
      response.status(201).json({ todo });
    } catch (error) {
      next(error);
    }
  });

  app.patch("/api/todos/:id", async (request: Request, response: Response, next: NextFunction) => {
    try {
      const id = parseId(request.params.id);
      const todo = await service.updateTodo(id, request.body);

      if (!todo) {
        response.status(404).json({ error: "Todo not found" });
        return;
      }

      response.json({ todo });
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/todos/:id", async (request: Request, response: Response, next: NextFunction) => {
    try {
      const id = parseId(request.params.id);
      const deleted = await service.deleteTodo(id);

      if (!deleted) {
        response.status(404).json({ error: "Todo not found" });
        return;
      }

      response.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/todos/completed", async (_request: Request, response: Response, next: NextFunction) => {
    try {
      await service.clearCompleted();
      response.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
    if (error instanceof SyntaxError && "body" in error) {
      response.status(400).json({ error: "Malformed JSON body" });
      return;
    }

    if (error instanceof ValidationError) {
      response.status(400).json({ error: error.message });
      return;
    }

    if (error instanceof ZodError) {
      const firstIssue = error.issues[0];
      response.status(400).json({
        error: firstIssue?.message ?? "Invalid request",
      });
      return;
    }

    response.status(500).json({ error: "Unexpected server error" });
  });

  return app;
}
