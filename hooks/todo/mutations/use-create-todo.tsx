import { useMutation, useQueryClient } from "@tanstack/react-query";
import { todoKeys } from "@/service/todo/model/keys";
import { createTodo } from "@/service/todo/mutations/create-todo";

/**
 * Mutation hook consumed by the UI. The mutationFn lives in the service layer
 * (`createTodo`); the hook owns cache side effects like invalidation.
 */
export function useCreateTodo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTodo,
    // Shown by the global error handler if the mutation fails. Omit to fall
    // back to the normalized error message.
    meta: { errorMessage: "Couldn't create the todo. Please try again." },
    onSuccess: () => {
      // Refetch the todo list so the new item shows up.
      queryClient.invalidateQueries({ queryKey: todoKeys.lists() });
    },
  });
}
