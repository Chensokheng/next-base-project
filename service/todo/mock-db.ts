import type { Todo } from "./model/types";

/**
 * In-memory mock store standing in for a real backend. Swap the functions in
 * the sibling `get-todos.ts` / `create-todo.ts` files for real `fetch` calls
 * when the API is ready — the hooks and UI won't need to change.
 */
const db: Todo[] = [
  { id: "1", title: "Learn TanStack Query", completed: true },
  { id: "2", title: "Wire up the service layer", completed: false },
];

/** Simulate network latency so loading states are visible in the UI. */
export function delay(ms = 600) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export const mockDb = {
  list(): Todo[] {
    return db.map((t) => ({ ...t }));
  },
  create(title: string): Todo {
    const todo: Todo = {
      id: String(db.length + 1),
      title,
      completed: false,
    };
    db.push(todo);
    return { ...todo };
  },
};
