"use client";

import { useState } from "react";
import { useCreateTodo } from "@/hooks/todo/use-create-todo";
import { useGetTodos } from "@/hooks/todo/use-get-todos";

export default function Home() {
  const [title, setTitle] = useState("");
  const { data: todos, isPending, isError } = useGetTodos();
  const createTodo = useCreateTodo();

  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col gap-8 py-32 px-16 bg-white dark:bg-black">
        <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Todos
        </h1>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            createTodo.mutate(
              { title: title.trim() },
              { onSuccess: () => setTitle("") },
            );
          }}
        >
          <input
            className="flex-1 rounded-md border border-black/[.12] px-3 py-2 dark:border-white/[.16] dark:bg-zinc-900"
            placeholder="What needs doing?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <button
            type="submit"
            disabled={createTodo.isPending}
            className="rounded-md bg-foreground px-4 py-2 text-background disabled:opacity-50"
          >
            {createTodo.isPending ? "Adding…" : "Add"}
          </button>
        </form>

        {isPending && <p className="text-zinc-500">Loading todos…</p>}
        {isError && <p className="text-red-500">Failed to load todos.</p>}

        <ul className="flex flex-col gap-2">
          {todos?.map((todo) => (
            <li
              key={todo.id}
              className="flex items-center gap-2 text-lg text-zinc-800 dark:text-zinc-200"
            >
              <span>{todo.completed ? "✅" : "⬜️"}</span>
              {todo.title}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
