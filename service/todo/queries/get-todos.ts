import { delay, mockDb } from "../mock-db";
import type { Todo } from "../model/types";

/**
 * queryFn: fetches the list of todos. Replace the mock body with a real
 * request, e.g. `return fetch("/api/todos").then((r) => r.json())`.
 */
export async function getTodos(): Promise<Todo[]> {
  await delay();
  return mockDb.list();
}
