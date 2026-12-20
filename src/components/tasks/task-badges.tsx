// components/tasks/task-badges.tsx
import type { TaskPriority, TaskStatus } from "@/types/api";
import { PRIORITY_META, STATUS_META } from "@/lib/task-ui";
import { cn } from "@/lib/utils";

const base = "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-semibold";

export function StatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
  const meta = STATUS_META[status];
  return <span className={cn(base, meta.badge, className)}>{meta.label}</span>;
}

export function PriorityBadge({ priority, className }: { priority: TaskPriority; className?: string }) {
  const meta = PRIORITY_META[priority];
  return <span className={cn(base, meta.badge, className)}>{meta.label}</span>;
}
