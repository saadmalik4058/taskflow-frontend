// app/calendar/page.tsx
"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAllTasks } from "@/hooks/use-all-tasks";
import { useAuth } from "@/lib/auth";
import { useToday } from "@/hooks/use-today";
import { usePreference } from "@/hooks/use-preference";
import { useProjects } from "@/hooks/use-projects";
import { addDays, dateKey, dateToKey, formatKey, keyToDate, isOverdueKey } from "@/lib/dates";
import { PRIORITY_META, chipClasses, STATUS_META } from "@/lib/task-ui";
import { getProjectColor } from "@/lib/project-colors";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { CreateTaskButton } from "@/components/ui/create-task-button";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { useTaskDialog } from "@/components/tasks/task-dialog-provider";
import type { Task } from "@/types/api";

type CalView = "month" | "week";
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_CHIPS = 3;

export default function CalendarPage() {
  const { user } = useAuth();
  const today = useToday();
  const { openEdit } = useTaskDialog();
  const { tasks, isLoading } = useAllTasks();
  const { data: projectData } = useProjects();
  const [weekStart] = usePreference<"sunday" | "monday">("week-start", "sunday", ["sunday", "monday"]);
  const [view, setView] = useState<CalView>("month");
  const [cursor, setCursor] = useState<string | null>(null);

  const anchor = cursor ?? today;
  const startIdx = weekStart === "monday" ? 1 : 0;

  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    tasks.forEach((t) => {
      const key = dateKey(t.dueDate);
      if (!key) return;
      map.set(key, [...(map.get(key) ?? []), t]);
    });
    return map;
  }, [tasks]);

  const undated = useMemo(() => tasks.filter((t) => !t.dueDate && t.status !== "completed"), [tasks]);

  if (!anchor || !today) {
    return <Skeleton variant="rectangular" className="h-[640px]" aria-busy="true" />;
  }

  const monthStart = `${anchor.slice(0, 7)}-01`;
  const weekdayIndex = (key: string) => (keyToDate(key).getUTCDay() - startIdx + 7) % 7;
  const gridStart = view === "month" ? addDays(monthStart, -weekdayIndex(monthStart)) : addDays(anchor, -weekdayIndex(anchor));
  const lastOfMonth = dateToKey(new Date(Date.UTC(keyToDate(monthStart).getUTCFullYear(), keyToDate(monthStart).getUTCMonth() + 1, 0)));
  const weeks = view === "month" ? Math.ceil((weekdayIndex(monthStart) + Number(lastOfMonth.slice(8))) / 7) : 1;
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i));
  const headers = Array.from({ length: 7 }, (_, i) => DAY_NAMES[(i + startIdx) % 7]);

  const title =
    view === "month"
      ? formatKey(monthStart, { month: "long", year: "numeric" })
      : `${formatKey(cells[0])} – ${formatKey(cells[6], { month: cells[0].slice(5, 7) === cells[6].slice(5, 7) ? undefined : "short", day: "numeric", year: "numeric" })}`;

  const shift = (dir: -1 | 1) => {
    if (view === "week") return setCursor(addDays(anchor, dir * 7));
    const d = keyToDate(monthStart);
    d.setUTCMonth(d.getUTCMonth() + dir);
    setCursor(dateToKey(d));
  };

  const projectName = (id: string) => projectData?.projects.find((p) => p._id === id)?.name ?? "Project";
  const canEdit = (t: Task) => Boolean(user && (t.createdBy === user.id || user.role === "admin"));

  const chip = (task: Task) => {
    const overdue = isOverdueKey(dateKey(task.dueDate), today, task.status === "completed");
    const label = `${task.title} — ${PRIORITY_META[task.priority].label} priority, ${STATUS_META[task.status].label}${overdue ? ", overdue" : ""}`;
    const inner = (
      <>
        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: PRIORITY_META[task.priority].dot }} aria-hidden="true" />
        <span className="truncate">{task.title}</span>
      </>
    );
    const cls = cn("flex h-6 w-full items-center gap-1.5 rounded-md px-[7px] text-left text-xs font-semibold", chipClasses(task.status, overdue));
    return canEdit(task) ? (
      <button key={task._id} type="button" title={label} aria-label={label} onClick={() => openEdit(task)} className={cn(cls, "hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand")}>
        {inner}
      </button>
    ) : (
      <div key={task._id} title={label} className={cls}>
        {inner}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description="Tasks by due date."
        actions={
          <>
            <div className="flex gap-1.5">
              <button type="button" aria-label={view === "month" ? "Previous month" : "Previous week"} onClick={() => shift(-1)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D0D0E4] bg-surface hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" aria-label={view === "month" ? "Next month" : "Next week"} onClick={() => shift(1)} className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D0D0E4] bg-surface hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => setCursor(null)} className="min-h-11 rounded-xl border border-[#D0D0E4] bg-surface px-4 text-sm font-bold hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                Today
              </button>
            </div>
            <Segmented
              kind="tab"
              label="Calendar view"
              value={view}
              onChange={setView}
              options={[
                { value: "month", label: "Month" },
                { value: "week", label: "Week" },
              ]}
            />
            <CreateTaskButton />
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#4A4866]">
        <span className="font-bold text-ink">Dot = priority</span>
        {(["high", "medium", "low"] as const).map((p) => (
          <span key={p} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PRIORITY_META[p].dot }} aria-hidden="true" />
            {PRIORITY_META[p].label}
          </span>
        ))}
        <span className="ml-3 font-bold text-ink">Tint = status</span>
        {(["pending", "in-progress", "completed"] as const).map((s) => (
          <span key={s} className={cn("rounded-md px-2 py-0.5 font-semibold", STATUS_META[s].badge)}>{STATUS_META[s].label}</span>
        ))}
        <span className="rounded-md bg-[#FEE4E2] px-2 py-0.5 font-semibold text-[#B42318]">Overdue</span>
      </div>

      {isLoading ? (
        <Skeleton variant="rectangular" className="h-[560px]" aria-busy="true" />
      ) : (
        <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
          <section className="min-w-0 flex-[4] overflow-hidden rounded-2xl border border-line bg-surface" aria-label={`Calendar for ${title}`}>
            <div className="overflow-x-auto">
              <div className="min-w-[700px]">
                <div className="grid grid-cols-7 border-b border-line bg-[#FAFAFD]">
                  {headers.map((d) => (
                    <div key={d} className="px-3 py-3 text-xs font-bold uppercase tracking-[0.06em] text-ink-muted">{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {cells.map((key) => {
                    const inMonth = view === "week" || key.slice(0, 7) === monthStart.slice(0, 7);
                    const isToday = key === today;
                    const list = byDay.get(key) ?? [];
                    const shown = view === "week" ? list : list.slice(0, MAX_CHIPS);
                    const hidden = list.length - shown.length;
                    return (
                      <div key={key} className={cn("flex flex-col gap-1 border-b border-r border-[#EEEEF6] p-2", view === "week" ? "min-h-[320px]" : "min-h-[122px]", inMonth ? "bg-surface" : "bg-[#FAFAFD]")}>
                        <span
                          className={cn(
                            "flex h-[26px] min-w-[26px] items-center justify-center self-start rounded-full px-1.5 text-[13px]",
                            isToday ? "bg-brand font-extrabold text-brand-foreground" : inMonth ? "font-semibold text-ink" : "font-semibold text-ink-muted"
                          )}
                          aria-label={formatKey(key, { weekday: "long", month: "long", day: "numeric" }) + (isToday ? " (today)" : "")}
                        >
                          {Number(key.slice(8))}
                        </span>
                        {shown.map(chip)}
                        {hidden > 0 ? (
                          <button type="button" onClick={() => { setView("week"); setCursor(key); }} className="self-start rounded px-1 text-xs font-bold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                            +{hidden} more
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          <aside className="flex min-w-0 flex-1 flex-col gap-3 rounded-2xl border border-line bg-surface p-5" aria-labelledby="undated-heading">
            <div className="flex items-center justify-between">
              <h2 id="undated-heading" className="text-base font-extrabold">No due date</h2>
              <span className="rounded-full bg-[#EEEEF6] px-2 py-0.5 text-xs font-bold text-[#4A4866]">{undated.length}</span>
            </div>
            <p className="text-[13px] leading-relaxed text-ink-muted">These open tasks will not appear on the grid until they have a date.</p>
            {undated.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#C9C9DC] px-3 py-6 text-center text-[13px] text-ink-muted">Every open task has a due date.</p>
            ) : (
              undated.slice(0, 8).map((task) => {
                const body = (
                  <>
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: getProjectColor(task.project) }} aria-hidden="true" />
                      <span className="truncate">{projectName(task.project)}</span>
                    </span>
                    <span className="text-sm font-bold">{task.title}</span>
                  </>
                );
                return canEdit(task) ? (
                  <button key={task._id} type="button" onClick={() => openEdit(task)} className="flex flex-col gap-1.5 rounded-xl border border-line px-3.5 py-3 text-left hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                    {body}
                  </button>
                ) : (
                  <div key={task._id} className="flex flex-col gap-1.5 rounded-xl border border-line px-3.5 py-3">{body}</div>
                );
              })
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
