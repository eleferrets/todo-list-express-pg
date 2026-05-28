import { describe, expect, it } from "vitest";
import { todoFilterSchema, todoInputSchema, todoUpdateSchema } from "./todo.js";

describe("todo schemas", () => {
  it("accepts known filters", () => {
    expect(todoFilterSchema.parse("active")).toBe("active");
  });

  it("rejects empty titles", () => {
    expect(() => todoInputSchema.parse({ title: "   " })).toThrow(/empty/i);
  });

  it("requires update fields", () => {
    expect(() => todoUpdateSchema.parse({})).toThrow(/Provide a title or completed state/);
  });
});
