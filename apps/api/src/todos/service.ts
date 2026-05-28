import {
  todoFilterSchema,
  todoInputSchema,
  todoUpdateSchema,
  type Todo,
  type TodoFilter,
  type TodoInput,
  type TodoUpdate,
} from "@amplify-federal/shared";
import { ZodError } from "zod";

export interface TodoRepository {
  listTodos(filter: TodoFilter): Promise<Todo[]>;
  getTodo(id: number): Promise<Todo | null>;
  createTodo(title: string): Promise<Todo>;
  updateTodo(id: number, patch: TodoUpdate): Promise<Todo | null>;
  deleteTodo(id: number): Promise<boolean>;
  clearCompleted(): Promise<number>;
}

export class ValidationError extends Error {}

export class NotFoundError extends Error {}

export function createTodoService(repository: TodoRepository) {
  return {
    async listTodos(filter: unknown) {
      try {
        const parsedFilter = todoFilterSchema.parse(filter ?? "all");
        return repository.listTodos(parsedFilter);
      } catch (error) {
        if (error instanceof ZodError) {
          throw new ValidationError(error.issues[0]?.message ?? "Invalid filter");
        }

        throw error;
      }
    },
    async createTodo(input: unknown) {
      try {
        const parsedInput: TodoInput = todoInputSchema.parse(input);
        return repository.createTodo(parsedInput.title);
      } catch (error) {
        if (error instanceof ZodError) {
          throw new ValidationError(error.issues[0]?.message ?? "Invalid todo");
        }

        throw error;
      }
    },
    async updateTodo(id: number, input: unknown) {
      try {
        const parsedUpdate: TodoUpdate = todoUpdateSchema.parse(input);
        return repository.updateTodo(id, parsedUpdate);
      } catch (error) {
        if (error instanceof ZodError) {
          throw new ValidationError(error.issues[0]?.message ?? "Invalid todo update");
        }

        throw error;
      }
    },
    async deleteTodo(id: number) {
      return repository.deleteTodo(id);
    },
    async clearCompleted() {
      return repository.clearCompleted();
    },
    async getTodo(id: number) {
      return repository.getTodo(id);
    },
  };
}
