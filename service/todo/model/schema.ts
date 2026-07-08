import { z } from "zod";

/**
 * Zod schema = the single source of truth for a todo form's input. It validates
 * at runtime (via react-hook-form's zodResolver) AND the input type is inferred
 * from it, so the form, the hook, and the mutationFn all stay in sync.
 */
export const createTodoSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(100, "Keep it under 100 characters"),
});

export type CreateTodoInput = z.infer<typeof createTodoSchema>;
