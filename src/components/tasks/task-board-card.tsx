// components/tasks/task-board-card.tsx
"use client";

import { Calendar } from "lucide-react";
import type { Task, TaskStatus } from "@/types/api";
import { PriorityBadge } from "@/components/tasks/task-badges";
import { Avatar } from "@/components/ui/avatar";
import { ActionMenu, type ActionMenuItem } from "@/components/ui/action-menu";
import { getProjectColor } from "@/lib/project-colors";
import { dateKey, dueLabel, isOverdueKey } from "@/lib/dates";
import { STATUS_META, STATUS_ORDER } from "@/lib/task-ui";
import { cn } from "@/lib/utils";

export interface TaskPermissions {
  canEdit: boolean;
  canChangeStatus: boolean;
  canDelete: boolean;
}

interface TaskActionsProps extends TaskPermissions {
  task: Task;
  onEdit: (task: Task) => void;
  onStatus: (task: Task, status: TaskStatus) => void;
  onDelete: (task: Task) => void;
}

export function buildTaskMenu({ task, canEdit, canChangeStatus, canDelete, onEdit, onStatus, onDelete }: TaskActionsProps): ActionMenuItem[] {
  return [
    { label: "Edit task", onSelect: () => onEdit(task), hidden: !canEdit },
    ...STATUS_ORDER.filter((s) => s !== task.status).map((s) => ({
      label: `Move to ${STATUS_META[s].label}`,
      onSelect: () => onStatus(task, s),
      hidden: !canChangeStatus,
    })),
    { label: "Delete task", onSelect: () => onDelete(task), destructive: true, hidden: !canDelete },
  ];
}

interface TaskBoardCardProps extends TaskActionsProps {
  projectName: string;
  ownerName?: string | null;
  today: string | null;
  busy?: boolean;
}

export function TaskBoardCard(props: TaskBoardCardProps) {
  const { task, projectName, ownerName, today, busy, canEdit, onEdit } = props;
  const due = dateKey(task.dueDate);
  const overdue = today ? isOverdueKey(due, today, task.status === "completed") : false;

  return (
    <article className={cn("flex flex-col gap-2.5 rounded-[14px] border border-line bg-surface px-4 py-3.5 transition-colors hover:border-[#C9C9DC]", busy && "opacity-60")}>
      <div className="flex items-start justify-between gap-2">
        <p className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-ink-muted">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: getProjectColor(task.project) }} aria-hidden="true" />
          <span className="truncate">{projectName}</span>
        </p>
        <div className="-mr-2 -mt-2.5">
          <ActionMenu label={`Actions for ${task.title}`} items={buildTaskMenu(props)} />
        </div>
      </div>

      {canEdit ? (
        <button type="button" onClick={() => onEdit(task)} className="-mx-1 rounded-md px-1 text-left text-[15px] font-bold leading-snug hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          {task.title}
        </button>
      ) : (
        <h3 className="text-[15px] font-bold leading-snug">{task.title}</h3>
      )}

      {task.description ? <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-muted">{task.description}</p> : null}

      <div className="flex items-center gap-2 pt-1">
        <PriorityBadge priority={task.priority} />
        {due ? (
          <span className={cn("inline-flex items-center gap-1 text-xs font-semibold", overdue ? "text-[#B42318]" : "text-[#4A4866]")}>
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            {today ? dueLabel(due, today, task.status === "completed") : due}
          </span>
        ) : null}
        <span className="ml-auto">
          <Avatar name={ownerName} seed={task.assignedTo ?? undefined} size={28} title={task.assignedTo ? (ownerName ?? "Assigned to a teammate") : "Unassigned"} />
        </span>
      </div>
    </article>
  );
}
