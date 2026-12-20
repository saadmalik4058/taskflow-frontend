// components/tasks/task-dialog-provider.tsx — one create/edit dialog shared by every screen
"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TaskForm } from "@/components/tasks/task-form";
import { ALL_TASKS_ROOT } from "@/lib/query-keys";
import type { Task } from "@/types/api";

interface TaskDialogContextValue {
  openCreate: (options?: { projectId?: string }) => void;
  openEdit: (task: Task) => void;
}

const TaskDialogContext = createContext<TaskDialogContextValue | null>(null);

export function useTaskDialog(): TaskDialogContextValue {
  const ctx = useContext(TaskDialogContext);
  if (!ctx) throw new Error("useTaskDialog must be used within TaskDialogProvider");
  return ctx;
}

export function TaskDialogProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [task, setTask] = useState<Task | null>(null);
  const [projectId, setProjectId] = useState<string | undefined>();
  const [formKey, setFormKey] = useState(0);

  const openCreate = useCallback((options?: { projectId?: string }) => {
    setTask(null);
    setProjectId(options?.projectId);
    setFormKey((k) => k + 1);
    setOpen(true);
  }, []);

  const openEdit = useCallback((next: Task) => {
    setTask(next);
    setProjectId(undefined);
    setFormKey((k) => k + 1);
    setOpen(true);
  }, []);

  const value = useMemo(() => ({ openCreate, openEdit }), [openCreate, openEdit]);

  return (
    <TaskDialogContext.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92vh] max-w-[640px] overflow-y-auto p-5 sm:p-7">
          <DialogHeader className="pr-10 text-left">
            <DialogTitle>{task ? "Edit task" : "Create task"}</DialogTitle>
            <DialogDescription>
              {task ? "Update the details of this task." : "Add a task to a project and optionally hand it to a teammate."}
            </DialogDescription>
          </DialogHeader>
          <TaskForm
            key={formKey}
            initialData={task}
            defaultProjectId={projectId}
            onClose={() => setOpen(false)}
            onSuccess={() => {
              setOpen(false);
              queryClient.invalidateQueries({ queryKey: ALL_TASKS_ROOT });
            }}
          />
        </DialogContent>
      </Dialog>
    </TaskDialogContext.Provider>
  );
}
