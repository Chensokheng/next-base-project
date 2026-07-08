export interface Todo {
  id: string;
  title: string;
  completed: boolean;
}

// CreateTodoInput is inferred from the Zod schema — see ./schema.ts.
export type { CreateTodoInput } from "./schema";
