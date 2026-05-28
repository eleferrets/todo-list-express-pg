import { todoFilterSchema, type Todo, type TodoFilter, type TodoUpdate } from "@amplify-federal/shared";

type JsonResponse<T> = {
  todo?: T;
  todos?: T[];
  error?: string;
};

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => null)) as JsonResponse<T> | null;
    throw new Error(errorBody?.error ?? "Request failed");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function fetchTodos(filter: TodoFilter): Promise<Todo[]> {
  const parsedFilter = todoFilterSchema.parse(filter);
  const query = parsedFilter === "all" ? "" : `?filter=${parsedFilter}`;
  const data = await requestJson<{ todos: Todo[] }>(`/todos${query}`);
  return data.todos;
}

export async function createTodo(title: string): Promise<Todo> {
  const data = await requestJson<{ todo: Todo }>("/todos", {
    method: "POST",
    body: JSON.stringify({ title }),
  });

  return data.todo;
}

export async function updateTodo(id: number, patch: TodoUpdate): Promise<Todo> {
  const data = await requestJson<{ todo: Todo }>(`/todos/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });

  return data.todo;
}

export async function deleteTodo(id: number): Promise<void> {
  await requestJson<void>(`/todos/${id}`, {
    method: "DELETE",
  });
}

export async function clearCompleted(): Promise<void> {
  await requestJson<void>("/todos/completed", {
    method: "DELETE",
  });
}
