import { describe, expect, it } from "vitest";
import { createMemoryTodoRepository } from "./memoryRepository.js";
import { createTodoService } from "./service.js";

describe("todo service", () => {
  it("creates, updates, and clears todos", async () => {
    const repository = createMemoryTodoRepository();
    const service = createTodoService(repository);

    const created = await service.createTodo({ title: "Write tests" });
    expect(created.title).toBe("Write tests");
    expect(created.completed).toBe(false);

    const updated = await service.updateTodo(created.id, { completed: true });
    expect(updated?.completed).toBe(true);

    const cleared = await service.clearCompleted();
    expect(cleared).toBe(1);

    const todos = await service.listTodos("all");
    expect(todos).toHaveLength(0);
  });

  it("rejects empty titles", async () => {
    const repository = createMemoryTodoRepository();
    const service = createTodoService(repository);

    await expect(service.createTodo({ title: "   " })).rejects.toThrow(/empty/i);
  });
});
