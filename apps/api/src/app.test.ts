import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { createMemoryTodoRepository } from "./todos/memoryRepository.js";

describe("api app", () => {
  it("supports the todo lifecycle", async () => {
    const app = createApp(createMemoryTodoRepository());

    const createResponse = await request(app).post("/api/todos").send({ title: "Ship the task" });
    expect(createResponse.status).toBe(201);
    expect(createResponse.body.todo.title).toBe("Ship the task");

    const listResponse = await request(app).get("/api/todos");
    expect(listResponse.body.todos).toHaveLength(1);

    const id = listResponse.body.todos[0].id as number;

    const updateResponse = await request(app).patch(`/api/todos/${id}`).send({ completed: true });
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.todo.completed).toBe(true);

    const deleteResponse = await request(app).delete(`/api/todos/${id}`);
    expect(deleteResponse.status).toBe(204);
  });

  it("rejects empty todo titles", async () => {
    const app = createApp(createMemoryTodoRepository());

    const response = await request(app).post("/api/todos").send({ title: "" });
    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/empty/i);
  });

  it("rejects malformed json bodies with a bad request", async () => {
    const app = createApp(createMemoryTodoRepository());

    const response = await request(app)
      .post("/api/todos")
      .set("Content-Type", "application/json")
      .send('{"title":');

    expect(response.status).toBe(400);
    expect(response.body.error).toMatch(/json|parse|unexpected/i);
  });
});
