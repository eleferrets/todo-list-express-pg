import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { clearCompleted, createTodo, deleteTodo, fetchTodos, updateTodo } from "./api.js";
import type { Todo, TodoFilter } from "@amplify-federal/shared";

const filterLabels: Record<TodoFilter, string> = {
  all: "All",
  active: "Active",
  completed: "Completed",
};

export function App() {
  const [visibleTodos, setVisibleTodos] = useState<Todo[]>([]);
  const [allTodos, setAllTodos] = useState<Todo[]>([]);
  const [filter, setFilter] = useState<TodoFilter>("all");
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const [nextVisibleTodos, nextAllTodos] = await Promise.all([fetchTodos(filter), fetchTodos("all")]);
        if (!cancelled) {
          setVisibleTodos(nextVisibleTodos);
          setAllTodos(nextAllTodos);
          setError(null);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load tasks");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [filter]);

  const remainingCount = allTodos.filter((todo) => !todo.completed).length;
  const completedCount = allTodos.length - remainingCount;

  async function refreshTodos() {
    const [nextVisibleTodos, nextAllTodos] = await Promise.all([fetchTodos(filter), fetchTodos("all")]);
    setVisibleTodos(nextVisibleTodos);
    setAllTodos(nextAllTodos);
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newTitle.trim();

    if (!title) {
      setError("Task title cannot be empty");
      return;
    }

    setSaving(true);
    try {
      await createTodo(title);
      setNewTitle("");
      setError(null);
      await refreshTodos();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Unable to add task");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(todo: Todo) {
    setSaving(true);
    try {
      await updateTodo(todo.id, { completed: !todo.completed });
      await refreshTodos();
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : "Unable to update task");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    setSaving(true);
    try {
      await deleteTodo(id);
      await refreshTodos();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete task");
    } finally {
      setSaving(false);
    }
  }

  async function handleClearCompleted() {
    setSaving(true);
    try {
      await clearCompleted();
      await refreshTodos();
    } catch (clearError) {
      setError(clearError instanceof Error ? clearError.message : "Unable to clear completed tasks");
    } finally {
      setSaving(false);
    }
  }

  function beginEdit(todo: Todo) {
    setEditingId(todo.id);
    setEditingTitle(todo.title);
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingTitle("");
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (editingId === null) {
      return;
    }

    const title = editingTitle.trim();

    if (!title) {
      setError("Task title cannot be empty");
      return;
    }

    setSaving(true);
    try {
      await updateTodo(editingId, { title });
      cancelEdit();
      await refreshTodos();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to edit task");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="app-shell">
      <section className="hero-card">
        <h1>Todo List</h1>
        <p className="subtitle">A full-stack React, Express, and Postgres task tracker.</p>

        <form className="composer" onSubmit={handleAdd}>
          <label className="sr-only" htmlFor="new-task">
            New task
          </label>
          <input
            id="new-task"
            name="new-task"
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            placeholder="Add a new task"
          />
          <button type="submit" disabled={saving || newTitle.trim() === ""}>
            Add task
          </button>
        </form>

        <div className="toolbar">
          <div className="filters" aria-label="Task filters">
            {(Object.keys(filterLabels) as TodoFilter[]).map((option) => (
              <button
                key={option}
                type="button"
                className={filter === option ? "filter-button is-active" : "filter-button"}
                onClick={() => setFilter(option)}
              >
                {filterLabels[option]}
              </button>
            ))}
          </div>

          <div className="summary">
            <span>{remainingCount} tasks remaining</span>
            <span>{completedCount} completed</span>
          </div>

          <button type="button" onClick={handleClearCompleted} disabled={completedCount === 0 || saving}>
            Clear completed
          </button>
        </div>

        {error ? (
          <p className="error-banner" role="alert">
            {error}
          </p>
        ) : null}

        {loading ? <p className="status">Loading tasks...</p> : null}

        {!loading && visibleTodos.length === 0 ? <p className="status">No tasks yet. Add one to get started.</p> : null}

        {!loading ? (
          <ul className="todo-list">
            {visibleTodos.map((todo) => {
              const isEditing = editingId === todo.id;

              return (
                <li key={todo.id} className={todo.completed ? "todo-item is-complete" : "todo-item"}>
                  <label className="todo-check">
                    <input
                      type="checkbox"
                      checked={todo.completed}
                      aria-label={`Mark ${todo.title} as ${todo.completed ? "incomplete" : "complete"}`}
                      onChange={() => void handleToggle(todo)}
                    />
                    {isEditing ? (
                      <form className="edit-form" onSubmit={saveEdit}>
                        <input
                          aria-label={`Edit ${todo.title}`}
                          value={editingTitle}
                          onChange={(event) => setEditingTitle(event.target.value)}
                          autoFocus
                        />
                        <div className="inline-actions">
                          <button type="submit">Save</button>
                          <button type="button" onClick={cancelEdit}>
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <span className="todo-title">{todo.title}</span>
                    )}
                  </label>

                  {!isEditing ? (
                    <div className="item-actions">
                      <button type="button" onClick={() => beginEdit(todo)}>
                        Edit
                      </button>
                      <button type="button" onClick={() => void handleDelete(todo.id)}>
                        Delete
                      </button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>
    </main>
  );
}
