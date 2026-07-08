import { delay, mockDb } from "../mock-db";
import type { CreateTodoInput, Todo } from "../model/types";

/**
 * mutationFn: creates a todo. Replace the mock body with a real request, e.g.
 * `return fetch("/api/todos", { method: "POST", body: JSON.stringify(input) })`.
 */
export async function createTodo(input: CreateTodoInput): Promise<Todo> {
  await delay();
  return mockDb.create(input.title);
}
