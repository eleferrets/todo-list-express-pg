import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.js";

type TodoRecord = {
  id: number;
  title: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
};

function createJsonResponse(body: unknown, init?: ResponseInit) {
  return new Response(JSON.stringify(body), {
    status: init?.status ?? 200,
    headers: { "Content-Type": "application/json" },
  });
}

function createApiMock(initialTodos: TodoRecord[] = []) {
  const todos = [...initialTodos];
  let nextId = todos.reduce((maxId, todo) => Math.max(maxId, todo.id), 0) + 1;

  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "http://localhost");
    const method = init?.method ?? "GET";

    if (url.pathname === "/api/todos" && method === "GET") {
      const filter = url.searchParams.get("filter") ?? "all";
      const filtered = todos.filter((todo) => {
        if (filter === "active") {
          return !todo.completed;
        }

        if (filter === "completed") {
          return todo.completed;
        }

        return true;
      });

      return createJsonResponse({ todos: filtered });
    }

    if (url.pathname === "/api/todos" && method === "POST") {
      const body = JSON.parse(String(init?.body ?? "{}")) as { title?: string };
      const now = new Date().toISOString();
      const todo = {
        id: nextId++,
        title: body.title ?? "",
        completed: false,
        createdAt: now,
        updatedAt: now,
      };

      todos.unshift(todo);
      return createJsonResponse({ todo }, { status: 201 });
    }

    const todoMatch = url.pathname.match(/^\/api\/todos\/(\d+)$/);

    if (todoMatch && method === "PATCH") {
      const todoId = Number(todoMatch[1]);
      const body = JSON.parse(String(init?.body ?? "{}")) as { title?: string; completed?: boolean };
      const todo = todos.find((entry) => entry.id === todoId);

      if (!todo) {
        return createJsonResponse({ error: "Todo not found" }, { status: 404 });
      }

      if (body.title !== undefined) {
        todo.title = body.title;
      }

      if (body.completed !== undefined) {
        todo.completed = body.completed;
      }

      todo.updatedAt = new Date().toISOString();
      return createJsonResponse({ todo });
    }

    if (todoMatch && method === "DELETE") {
      const todoId = Number(todoMatch[1]);
      const index = todos.findIndex((entry) => entry.id === todoId);

      if (index >= 0) {
        todos.splice(index, 1);
      }

      return new Response(null, { status: index >= 0 ? 204 : 404 });
    }

    if (url.pathname === "/api/todos/completed" && method === "DELETE") {
      for (let index = todos.length - 1; index >= 0; index -= 1) {
        if (todos[index]?.completed) {
          todos.splice(index, 1);
        }
      }

      return new Response(null, { status: 204 });
    }

    return createJsonResponse({ error: `Unhandled ${method} ${url.pathname}` }, { status: 500 });
  });
}

beforeEach(() => {
  vi.restoreAllMocks();
});

describe("App", () => {
  it("loads, adds, and rejects empty tasks", async () => {
    const fetchMock = createApiMock([
      {
        id: 1,
        title: "Start here",
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText("Start here")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Add task" })).toBeDisabled();

    await user.type(screen.getByPlaceholderText("Add a new task"), "Write docs");
    await user.click(screen.getByRole("button", { name: "Add task" }));

    expect(await screen.findByText("Write docs")).toBeInTheDocument();
    expect(screen.getByText(/2 tasks remaining/i)).toBeInTheDocument();
  });

  it("toggles, filters, edits, and clears completed tasks", async () => {
    const fetchMock = createApiMock([
      {
        id: 1,
        title: "Ship feature",
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 2,
        title: "Review notes",
        completed: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText("Ship feature")).toBeInTheDocument();
    expect(screen.getByText("Review notes")).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "Mark Ship feature as complete" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());

    await user.click(screen.getByRole("button", { name: "All" }));
    expect(await screen.findByText("Ship feature")).toBeInTheDocument();

    const editButtons = screen.getAllByRole("button", { name: "Edit" });
    const editButton = editButtons[0];

    if (!editButton) {
      throw new Error("Expected an edit button to be present");
    }

    await user.click(editButton);
    const editInput = await screen.findByLabelText("Edit Ship feature");
    await user.clear(editInput);
    await user.type(editInput, "Ship it");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Ship it")).toBeInTheDocument();
  });

  it("shows global counts and clears completed tasks while filtered", async () => {
    const fetchMock = createApiMock([
      {
        id: 1,
        title: "Ship feature",
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 2,
        title: "Review notes",
        completed: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);

    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText("Ship feature")).toBeInTheDocument();
    expect(screen.getByText("Review notes")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Active" }));

    expect(await screen.findByText("Ship feature")).toBeInTheDocument();
    expect(screen.queryByText("Review notes")).not.toBeInTheDocument();
    expect(screen.getByText(/1 tasks remaining/i)).toBeInTheDocument();
    expect(screen.getByText(/1 completed/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear completed" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Clear completed" }));

    expect(await screen.findByText("Ship feature")).toBeInTheDocument();
    expect(screen.queryByText("Review notes")).not.toBeInTheDocument();
    expect(screen.getByText(/1 tasks remaining/i)).toBeInTheDocument();
    expect(screen.getByText(/0 completed/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear completed" })).toBeDisabled();
  });
});
