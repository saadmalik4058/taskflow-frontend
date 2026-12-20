// app/overview/page.tsx
"use client";

import { useMemo } from "react";
import Link from "next/link";
import { AlertTriangle, CircleDashed, Clock3 } from "lucide-react";
import { useAllTasks } from "@/hooks/use-all-tasks";
import { useProjects } from "@/hooks/use-projects";
import { useToday } from "@/hooks/use-today";
import { useAuth } from "@/lib/auth";
import { useUserDirectory } from "@/hooks/use-user-directory";
import { addDays, dateKey, formatKey, keyToDate } from "@/lib/dates";
import { getProjectColor } from "@/lib/project-colors";
import { PageHeader } from "@/components/layout/page-header";
import { CreateTaskButton } from "@/components/ui/create-task-button";
import { PriorityBadge, StatusBadge } from "@/components/tasks/task-badges";
import { ProgressBar, ProgressRing } from "@/components/ui/progress";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { useTaskDialog } from "@/components/tasks/task-dialog-provider";
import type { Task } from "@/types/api";

function StatCard({
  label,
  value,
  hint,
  icon,
  tone,
  alert,
}: {
  label: string;
  value: number;
  hint: string;
  icon: React.ReactNode;
  tone: string;
  alert?: boolean;
}) {
  return (
    <div className={`flex flex-col gap-2.5 rounded-2xl border bg-surface p-5 ${alert && value > 0 ? "border-[#F4C7C3]" : "border-line"}`}>
      <div className="flex items-center gap-2.5">
        <span className={`flex h-8 w-8 items-center justify-center rounded-[10px] ${tone}`}>{icon}</span>
        <span className="text-[13px] font-semibold text-ink-muted">{label}</span>
      </div>
      <p className={`text-4xl font-extrabold leading-none tracking-tight ${alert && value > 0 ? "text-[#B42318]" : "text-ink"}`}>{value}</p>
      <p className="text-[13px] text-ink-muted">{hint}</p>
    </div>
  );
}

export default function OverviewPage() {
  const { user } = useAuth();
  const today = useToday();
  const { resolve } = useUserDirectory();
  const { openEdit } = useTaskDialog();
  const { tasks, isLoading: tasksLoading, note } = useAllTasks();
  const { data: projectData, isLoading: projectsLoading } = useProjects();
  const projects = useMemo(() => projectData?.projects ?? [], [projectData]);

  const stats = useMemo(() => {
    if (!today) return null;
    const completed = tasks.filter((t) => t.status === "completed");
    const open = tasks.filter((t) => t.status !== "completed");
    const overdue = open.filter((t) => {
      const due = dateKey(t.dueDate);
      return due !== null && due < today;
    });
    const inProgress = open.filter((t) => t.status === "in-progress");
    const todo = open.filter((t) => t.status === "pending");
    const dueToday = open.filter((t) => dateKey(t.dueDate) === today);
    const weekEnd = addDays(today, 7);
    const upcoming = open
      .filter((t) => {
        const due = dateKey(t.dueDate);
        return due !== null && due >= today && due <= weekEnd;
      })
      .sort((a, b) => (dateKey(a.dueDate)! < dateKey(b.dueDate)! ? -1 : 1))
      .slice(0, 6);
    return { total: tasks.length, completed: completed.length, overdue: overdue.length, inProgress: inProgress.length, todo: todo.length, dueToday, upcoming };
  }, [tasks, today]);

  const projectStats = useMemo(() => {
    const map = new Map<string, { total: number; done: number }>();
    projects.forEach((p) => map.set(p._id, { total: 0, done: 0 }));
    tasks.forEach((t) => {
      const entry = map.get(t.project);
      if (!entry) return;
      entry.total += 1;
      if (t.status === "completed") entry.done += 1;
    });
    return map;
  }, [projects, tasks]);

  const projectName = (id: string) => projects.find((p) => p._id === id)?.name ?? "Project";
  const loading = tasksLoading || projectsLoading || !stats;
  const eyebrow = today ? formatKey(today, { weekday: "long", month: "long", day: "numeric" }) : undefined;
  const percent = stats && stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

  const summary =
    stats && !loading
      ? `You have ${stats.dueToday.length} ${stats.dueToday.length === 1 ? "task" : "tasks"} due today and ${stats.overdue} overdue.`
      : "Here is where your work stands.";

  const sortedProjects = [...projects].sort(
    (a, b) => (projectStats.get(b._id)?.total ?? 0) - (projectStats.get(a._id)?.total ?? 0)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title={`Welcome back${user ? `, ${user.username}` : ""}`}
        description={summary}
        actions={<CreateTaskButton />}
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-label="Loading overview">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rectangular" className="h-[132px]" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="flex items-center gap-[18px] rounded-2xl border border-line bg-surface p-5">
              <ProgressRing percent={percent} label={`${percent} percent of tasks completed`} />
              <div>
                <p className="text-[13px] font-semibold text-ink-muted">Completion</p>
                <p className="mt-1 text-[15px] font-bold">
                  {stats.completed} of {stats.total} tasks
                </p>
                <p className="text-[13px] text-ink-muted">marked completed</p>
              </div>
            </div>
            <StatCard label="To do" value={stats.todo} hint="Waiting to be started" tone="bg-[#F2F4F7] text-[#475467]" icon={<CircleDashed className="h-4 w-4" aria-hidden="true" />} />
            <StatCard label="In progress" value={stats.inProgress} hint="Currently being worked on" tone="bg-[#E0E7FF] text-[#3730A3]" icon={<Clock3 className="h-4 w-4" aria-hidden="true" />} />
            <StatCard label="Overdue" value={stats.overdue} hint="Past their due date" tone="bg-[#FEE4E2] text-[#B42318]" icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />} alert />
          </div>
          {note ? <p className="-mt-2 text-xs text-ink-muted">{note}</p> : null}

          <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
            <section className="min-w-0 flex-[2] space-y-3.5" aria-labelledby="projects-heading">
              <div className="flex items-center justify-between">
                <h2 id="projects-heading" className="text-lg font-extrabold tracking-tight">Project progress</h2>
                <Link href="/projects" className="inline-flex min-h-11 items-center text-[13px] font-bold text-brand hover:underline">
                  View all projects
                </Link>
              </div>
              {sortedProjects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#C9C9DC] p-8 text-center">
                  <p className="font-bold">No projects yet</p>
                  <p className="mt-1 text-sm text-ink-muted">Create your first project to start tracking progress.</p>
                  <Link href="/projects?new=1" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-brand px-5 text-sm font-bold text-brand-foreground hover:bg-brand-strong">
                    New project
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {sortedProjects.slice(0, 6).map((project) => {
                    const s = projectStats.get(project._id) ?? { total: 0, done: 0 };
                    const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
                    const color = getProjectColor(project._id);
                    return (
                      <Link
                        key={project._id}
                        href={`/projects/${project._id}`}
                        className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                      >
                        <span className="block h-1.5" style={{ backgroundColor: color }} aria-hidden="true" />
                        <span className="flex flex-col gap-3 px-[18px] pb-[18px] pt-4">
                          <span className="truncate text-[15px] font-bold">{project.name}</span>
                          <ProgressBar percent={pct} color={color} label={`${project.name} progress`} />
                          <span className="flex justify-between text-[13px] text-ink-muted">
                            <span>
                              {s.done} of {s.total} done
                            </span>
                            <span className="font-bold text-ink">{pct}%</span>
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="min-w-0 flex-1 rounded-2xl border border-line bg-surface p-5" aria-labelledby="today-heading">
              <div className="mb-2 flex items-center justify-between">
                <h2 id="today-heading" className="text-lg font-extrabold tracking-tight">Today</h2>
                <span className="rounded-full bg-brand-soft px-2.5 py-[3px] text-xs font-bold text-brand">{stats.dueToday.length} due</span>
              </div>
              {stats.dueToday.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-muted">Nothing due today. Enjoy the breathing room.</p>
              ) : (
                <ul>
                  {stats.dueToday.slice(0, 5).map((task: Task) => (
                    <li key={task._id} className="border-t border-[#EEEEF6]">
                      <button
                        type="button"
                        onClick={() => user && task.createdBy === user.id && openEdit(task)}
                        className="flex min-h-14 w-full items-center gap-3 py-3 text-left"
                      >
                        <span className="h-5 w-5 shrink-0 rounded-full border-2 border-[#C9C9DC]" aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{task.title}</span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: getProjectColor(task.project) }} aria-hidden="true" />
                            <span className="truncate">{projectName(task.project)}</span>
                          </span>
                        </span>
                        <PriorityBadge priority={task.priority} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="rounded-2xl border border-line bg-surface pb-2 pt-5" aria-labelledby="upcoming-heading">
            <div className="flex items-center justify-between px-5 pb-3">
              <h2 id="upcoming-heading" className="text-lg font-extrabold tracking-tight">Coming up this week</h2>
              <Link href="/tasks" className="inline-flex min-h-11 items-center text-[13px] font-bold text-brand hover:underline">
                Open all tasks
              </Link>
            </div>
            {stats.upcoming.length === 0 ? (
              <p className="border-t border-[#EEEEF6] px-5 py-8 text-center text-sm text-ink-muted">No tasks due in the next 7 days.</p>
            ) : (
              <div className="overflow-x-auto">
                <div className="min-w-[640px]">
                  <div className="grid grid-cols-[minmax(0,3fr)_120px_100px_70px_120px] gap-3 border-t border-[#EEEEF6] px-5 py-2 text-xs font-bold uppercase tracking-[0.06em] text-ink-muted">
                    <span>Task</span>
                    <span>Due</span>
                    <span>Priority</span>
                    <span>Owner</span>
                    <span>Status</span>
                  </div>
                  {stats.upcoming.map((task) => {
                    const due = dateKey(task.dueDate)!;
                    const owner = resolve(task.assignedTo ?? task.createdBy);
                    return (
                      <div key={task._id} className="grid grid-cols-[minmax(0,3fr)_120px_100px_70px_120px] items-center gap-3 border-t border-[#EEEEF6] px-5 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{task.title}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: getProjectColor(task.project) }} aria-hidden="true" />
                            <span className="truncate">{projectName(task.project)}</span>
                          </p>
                        </div>
                        <span className="text-[13px]">
                          {due === today ? "Today" : keyToDate(due).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}
                        </span>
                        <span><PriorityBadge priority={task.priority} /></span>
                        <Avatar name={owner?.username} seed={task.assignedTo ?? task.createdBy} size={30} title={owner ? owner.username : "Another teammate"} />
                        <span><StatusBadge status={task.status} /></span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
