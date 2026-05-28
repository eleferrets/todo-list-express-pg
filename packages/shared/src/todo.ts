import { z } from "zod";

export const todoFilterSchema = z.enum(["all", "active", "completed"]);

export const todoInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Task title cannot be empty")
    .max(200, "Task title is too long"),
});

export const todoUpdateSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Task title cannot be empty")
      .max(200, "Task title is too long")
      .optional(),
    completed: z.boolean().optional(),
  })
  .refine((value) => value.title !== undefined || value.completed !== undefined, {
    message: "Provide a title or completed state",
  });

export const todoSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  completed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Todo = z.infer<typeof todoSchema>;
export type TodoFilter = z.infer<typeof todoFilterSchema>;
export type TodoInput = z.infer<typeof todoInputSchema>;
export type TodoUpdate = z.infer<typeof todoUpdateSchema>;
