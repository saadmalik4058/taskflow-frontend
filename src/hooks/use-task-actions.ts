"use client";

import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { tasksApi } from "@/lib/api";
import { ALL_TASKS_ROOT } from "@/lib/query-keys";
import { useToast } from "@/hooks/use-toast";
import { STATUS_META } from "@/lib/task-ui";
import type { Task, TaskStatus } from "@/types/api";

function messageOf(err: unknown, fallback: string): string {
  const apiError = err as { data?: { message?: string } };
  return apiError?.data?.message || fallback;
}

/** Status changes and deletes with consistent toasts and cache refresh. */
export function useTaskActions() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = useCallback(() => queryClient.invalidateQueries({ queryKey: ALL_TASKS_ROOT }), [queryClient]);

  const setStatus = useCallback(
    async (task: Task, status: TaskStatus) => {
      if (task.status === status) return;
      setBusyId(task._id);
      try {
        await tasksApi.update(task._id, { status });
        toast({ variant: "success", title: "Status updated", description: `"${task.title}" is now ${STATUS_META[status].label}.` });
        await refresh();
      } catch (err) {
        toast({ variant: "destructive", title: "Could not update status", description: messageOf(err, "Please try again.") });
      } finally {
        setBusyId(null);
      }
    },
    [refresh, toast]
  );

  const remove = useCallback(
    async (task: Task): Promise<boolean> => {
      setBusyId(task._id);
      try {
        await tasksApi.delete(task._id);
        toast({ variant: "success", title: "Task deleted", description: `"${task.title}" was removed.` });
        await refresh();
        return true;
      } catch (err) {
        toast({ variant: "destructive", title: "Could not delete task", description: messageOf(err, "Please try again.") });
        return false;
      } finally {
        setBusyId(null);
      }
    },
    [refresh, toast]
  );

  return { setStatus, remove, busyId };
}
