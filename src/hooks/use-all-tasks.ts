"use client";

import { useQuery } from "@tanstack/react-query";
import { tasksApi, type TasksResponse } from "@/lib/api";
import { useMemo } from "react";
import { PROJECT_LIST } from "@/lib/query-keys";

type AllTasksResult = {
  tasks: import("@/types/api").Task[];
  isLoading: boolean;
  error?: string;
  note?: string;
};

export function useAllTasks(): AllTasksResult {
  // ---- fetch created tasks (limit 100, page 1) -------------------------------------------------
  const { data: createdResponse, isLoading: createdLoading } = useQuery<TasksResponse>({
    queryKey: [...PROJECT_LIST, "tasks", "created"],
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async () => await tasksApi.list({ scope: "created", limit: 100, page: 1 }),
  });

  // ---- fetch assigned tasks (limit 100, page 1) ------------------------------------------------
  const { data: assignedResponse, isLoading: assignedLoading } = useQuery<TasksResponse>({
    queryKey: [...PROJECT_LIST, "tasks", "assigned"],
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    queryFn: async () => await tasksApi.list({ scope: "assigned", limit: 100, page: 1 }),
  });

  // ---- merge created + assigned, deduplicate by _id -----------------------
  const merged = useMemo(
    () => {
      const created = createdResponse?.tasks ?? [];
      const assigned = assignedResponse?.tasks ?? [];
      const seen = new Set<string>();
      const result: import("@/types/api").Task[] = [];
      created.forEach((t) => {
        if (!seen.has(t._id)) {
          seen.add(t._id);
          result.push(t);
        }
      });
      assigned.forEach((t) => {
        if (!seen.has(t._id)) {
          seen.add(t._id);
          result.push(t);
        }
      });
      return result;
    },
    [createdResponse, assignedResponse]
  );

  // note about potentially incomplete data (we fetch only the first page per scope)
  const note = "Showing first page per scope – totals may be incomplete.";

  return {
    tasks: merged,
    isLoading: createdLoading || assignedLoading,
    error: undefined,
    note,
  };
}