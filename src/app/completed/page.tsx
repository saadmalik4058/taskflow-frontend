// app/completed/page.tsx
"use client";

import { useMemo } from "react";
import { CalendarCheck, Check, CheckCircle2 } from "lucide-react";
import { useAllTasks } from "@/hooks/use-all-tasks";
import { useProjects } from "@/hooks/use-projects";
import { useAuth } from "@/lib/auth";
import { useToday } from "@/hooks/use-today";
import { useTaskActions } from "@/hooks/use-task-actions";
import { useUserDirectory } from "@/hooks/use-user-directory";
import { addDays, dateKey, formatKey } from "@/lib/dates";
import { getProjectColor } from "@/lib/project-colors";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Task } from "@/types/api";

export default function CompletedPage() {
  const { user } = useAuth();
  const today = useToday();
  const { resolve } = useUserDirectory();
  const { tasks, isLoading } = useAllTasks();
  const { data: projectData } = useProjects();
  const { setStatus, busyId } = useTaskActions();

  const completed = useMemo(
    () => tasks.filter((t) => t.status === "completed").sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
    [tasks]
  );

  const groups = useMemo(() => {
    if (!today) return [];
    const cutoff = addDays(today, -6);
    const recent = completed.filter((t) => dateKey(t.updatedAt)! >= cutoff);
    const earlier = completed.filter((t) => dateKey(t.updatedAt)! < cutoff);
    return [
      { title: "This week", rows: recent },
      { title: "Earlier", rows: earlier },
    ].filter((g) => g.rows.length > 0);
  }, [completed, today]);

  const projectName = (id: string) => projectData?.projects.find((p) => p._id === id)?.name ?? "Project";
  const canReopen = (t: Task) => Boolean(user && (t.createdBy === user.id || t.assignedTo === user.id || user.role === "admin"));
  const recentCount = groups.find((g) => g.title === "This week")?.rows.length ?? 0;
  const loading = isLoading || !today;

  return (
    <div className="max-w-[1100px] space-y-6">
      <PageHeader title="Completed" description="Everything you have finished, newest first." />

      {loading ? (
        <Skeleton variant="rectangular" className="h-72" aria-busy="true" />
      ) : completed.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface px-6 py-16 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D1FADF] text-[#05603A]">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-extrabold">Nothing completed yet</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">Finished tasks will collect here so you can look back on what you got done.</p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface px-5 py-[18px]">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D1FADF] text-[#05603A]">
                <CheckCircle2 className="h-[22px] w-[22px]" aria-hidden="true" />
              </span>
              <div>
                <p className="text-3xl font-extrabold leading-none tracking-tight">{completed.length}</p>
                <p className="mt-1 text-[13px] text-ink-muted">Tasks completed</p>
              </div>
            </div>
            <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface px-5 py-[18px]">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <CalendarCheck className="h-[22px] w-[22px]" aria-hidden="true" />
              </span>
              <div>
                <p className="text-3xl font-extrabold leading-none tracking-tight">{recentCount}</p>
                <p className="mt-1 text-[13px] text-ink-muted">Finished this week</p>
              </div>
            </div>
          </div>

          {groups.map((group) => (
            <section key={group.title} className="overflow-hidden rounded-2xl border border-line bg-surface" aria-label={group.title}>
              <h2 className="px-5 pb-3 pt-4 text-[13px] font-bold uppercase tracking-[0.08em] text-ink-muted">{group.title}</h2>
              {group.rows.map((task) => {
                const assignee = resolve(task.assignedTo);
                return (
                  <div key={task._id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#EEEEF6] px-5 py-3", busyId === task._id && "opacity-60")}>
                    <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[#12B76A] text-white">
                      <Check className="h-3.5 w-3.5" strokeWidth={3.2} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 basis-[220px]">
                      <p className="truncate text-sm font-semibold text-[#4A4866]">{task.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: getProjectColor(task.project) }} aria-hidden="true" />
                        <span className="truncate">{projectName(task.project)}</span>
                      </p>
                    </div>
                    <span className="text-[13px] text-ink-muted">Completed {formatKey(dateKey(task.updatedAt)!, { month: "short", day: "numeric" })}</span>
                    <Avatar name={assignee?.username} seed={task.assignedTo ?? undefined} size={30} title={task.assignedTo ? (assignee?.username ?? "Assigned to a teammate") : "Unassigned"} />
                    {canReopen(task) ? (
                      <Button variant="outline" size="sm" className="h-11 px-3.5 text-[13px]" onClick={() => setStatus(task, "pending")} disabled={busyId === task._id}>
                        Reopen
                      </Button>
                    ) : null}
                  </div>
                );
              })}
            </section>
          ))}
        </>
      )}
    </div>
  );
}
