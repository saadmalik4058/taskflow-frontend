// lib/task-ui.ts — shared presentation tokens for task status and priority.
import type { TaskPriority, TaskStatus } from "@/types/api";

export const STATUS_ORDER: TaskStatus[] = ["pending", "in-progress", "completed"];
export const PRIORITY_ORDER: TaskPriority[] = ["low", "medium", "high"];

export const STATUS_META: Record<TaskStatus, { label: string; badge: string; dot: string }> = {
  pending: { label: "To do", badge: "bg-[#F2F4F7] text-[#475467]", dot: "#98A2B3" },
  "in-progress": { label: "In progress", badge: "bg-[#E0E7FF] text-[#3730A3]", dot: "#4F46E5" },
  completed: { label: "Completed", badge: "bg-[#D1FADF] text-[#05603A]", dot: "#12B76A" },
};

export const PRIORITY_META: Record<TaskPriority, { label: string; badge: string; dot: string }> = {
  low: { label: "Low", badge: "bg-[#F2F4F7] text-[#475467]", dot: "#667085" },
  medium: { label: "Medium", badge: "bg-[#FEF0C7] text-[#93370D]", dot: "#B45309" },
  high: { label: "High", badge: "bg-[#FEE4E2] text-[#B42318]", dot: "#B42318" },
};

/** Calendar chip colours: status tint, with overdue override. */
export function chipClasses(status: TaskStatus, overdue: boolean): string {
  if (overdue) return "bg-[#FEE4E2] text-[#B42318]";
  return STATUS_META[status].badge;
}
