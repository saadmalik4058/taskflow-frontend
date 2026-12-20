// components/ui/create-task-button.tsx
"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTaskDialog } from "@/components/tasks/task-dialog-provider";

export function CreateTaskButton({ projectId, label = "Create task" }: { projectId?: string; label?: string }) {
  const { openCreate } = useTaskDialog();
  return (
    <Button type="button" onClick={() => openCreate({ projectId })} className="h-11 px-5">
      <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
      {label}
    </Button>
  );
}
