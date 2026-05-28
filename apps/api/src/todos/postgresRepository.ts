import type { Pool } from "pg";
import type { Todo, TodoFilter, TodoUpdate } from "@amplify-federal/shared";
import type { TodoRepository } from "./service.js";

function rowToTodo(row: Record<string, unknown>): Todo {
  return {
    id: Number(row.id),
    title: String(row.title),
    completed: Boolean(row.completed),
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}

function filterClause(filter: TodoFilter) {
  if (filter === "active") {
    return "WHERE completed = FALSE";
  }

  if (filter === "completed") {
    return "WHERE completed = TRUE";
  }

  return "";
}

export async function initializeTodoSchema(pool: Pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS todos (
      id BIGSERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

export function createPostgresTodoRepository(pool: Pool): TodoRepository {
  return {
    async listTodos(filter) {
      const result = await pool.query(`SELECT * FROM todos ${filterClause(filter)} ORDER BY id DESC`);
      return result.rows.map(rowToTodo);
    },
    async getTodo(id) {
      const result = await pool.query("SELECT * FROM todos WHERE id = $1", [id]);
      const row = result.rows[0];
      return row ? rowToTodo(row) : null;
    },
    async createTodo(title) {
      const result = await pool.query(
        `INSERT INTO todos (title, completed)
         VALUES ($1, FALSE)
         RETURNING *`,
        [title],
      );

      return rowToTodo(result.rows[0]);
    },
    async updateTodo(id, patch) {
      const setClauses: string[] = [];
      const values: Array<string | boolean | number> = [];

      if (patch.title !== undefined) {
        values.push(patch.title);
        setClauses.push(`title = $${values.length}`);
      }

      if (patch.completed !== undefined) {
        values.push(patch.completed);
        setClauses.push(`completed = $${values.length}`);
      }

      values.push(id);
      setClauses.push(`updated_at = NOW()`);

      const query = `
        UPDATE todos
        SET ${setClauses.join(", ")}
        WHERE id = $${values.length}
        RETURNING *
      `;

      const result = await pool.query(query, values);
      const row = result.rows[0];
      return row ? rowToTodo(row) : null;
    },
    async deleteTodo(id) {
      const result = await pool.query("DELETE FROM todos WHERE id = $1 RETURNING id", [id]);
      return (result.rowCount ?? 0) > 0;
    },
    async clearCompleted() {
      const result = await pool.query("DELETE FROM todos WHERE completed = TRUE");
      return result.rowCount ?? 0;
    },
  };
}
