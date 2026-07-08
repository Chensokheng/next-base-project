/**
 * Query key factory for the todo domain. Always reference keys through this
 * object so query and mutation (invalidation) sites stay in sync.
 */
export const todoKeys = {
  all: ["todos"] as const,
  lists: () => [...todoKeys.all, "list"] as const,
  detail: (id: string) => [...todoKeys.all, "detail", id] as const,
};
