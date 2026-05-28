import type { Todo, TodoFilter, TodoUpdate } from "@amplify-federal/shared";
import type { TodoRepository } from "./service.js";

function createTimestamp() {
  return new Date().toISOString();
}

export function createMemoryTodoRepository(initialTodos: Todo[] = []): TodoRepository {
  let nextId = initialTodos.reduce((maxId, todo) => Math.max(maxId, todo.id), 0) + 1;
  const todos: Todo[] = initialTodos.map((todo) => ({ ...todo }));

  return {
    async listTodos(filter: TodoFilter) {
      const filtered = todos.filter((todo) => {
        if (filter === "active") {
          return !todo.completed;
        }

        if (filter === "completed") {
          return todo.completed;
        }

        return true;
      });

      return filtered.slice().sort((left: Todo, right: Todo) => right.id - left.id);
    },
    async getTodo(id: number) {
      return todos.find((todo) => todo.id === id) ?? null;
    },
    async createTodo(title: string) {
      const now = createTimestamp();
      const todo: Todo = {
        id: nextId++,
        title,
        completed: false,
        createdAt: now,
        updatedAt: now,
      };

      todos.unshift(todo);
      return todo;
    },
    async updateTodo(id: number, patch: TodoUpdate) {
      const todo = todos.find((entry) => entry.id === id);

      if (!todo) {
        return null;
      }

      if (patch.title !== undefined) {
        todo.title = patch.title;
      }

      if (patch.completed !== undefined) {
        todo.completed = patch.completed;
      }

      todo.updatedAt = createTimestamp();
      return todo;
    },
    async deleteTodo(id: number) {
      const index = todos.findIndex((todo) => todo.id === id);

      if (index === -1) {
        return false;
      }

      todos.splice(index, 1);
      return true;
    },
    async clearCompleted() {
      const before = todos.length;

      for (let index = todos.length - 1; index >= 0; index -= 1) {
        if (todos[index]?.completed) {
          todos.splice(index, 1);
        }
      }

      return before - todos.length;
    },
  };
}
