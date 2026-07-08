import { useQuery } from "@tanstack/react-query";
import { getTodos } from "@/service/todo/get-todos";
import { todoKeys } from "@/service/todo/keys";

/**
 * Query hook consumed by the UI. Keep it thin: key + queryFn + query options.
 * All data-fetching logic lives in the service layer (`getTodos`).
 */
export function useGetTodos() {
  return useQuery({
    queryKey: todoKeys.lists(),
    queryFn: getTodos,
  });
}
