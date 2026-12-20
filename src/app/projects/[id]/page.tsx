// app/projects/[id]/page.tsx
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ChevronRight, FolderKanban, Plus } from "lucide-react";
import { projectsApi } from "@/lib/api";
import { useAllTasks } from "@/hooks/use-all-tasks";
import { useAuth } from "@/lib/auth";
import { useToday } from "@/hooks/use-today";
import { useTaskActions } from "@/hooks/use-task-actions";
import { useUserDirectory } from "@/hooks/use-user-directory";
import { useDeleteProjectMutation } from "@/hooks/use-delete-project-mutation";
import { useToast } from "@/hooks/use-toast";
import { PROJECT_LIST } from "@/lib/query-keys";
import { getErrorMessage } from "@/lib/api/errors";
import { getProjectColor } from "@/lib/project-colors";
import { dateKey, dueLabel, formatKey, isOverdueKey } from "@/lib/dates";
import { cn, formatDate } from "@/lib/utils";
import { ProjectDialog } from "@/components/projects/project-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ProgressBar } from "@/components/ui/progress";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PriorityBadge, StatusBadge } from "@/components/tasks/task-badges";
import { useTaskDialog } from "@/components/tasks/task-dialog-provider";
import { ActionMenu } from "@/components/ui/action-menu";
import { buildTaskMenu } from "@/components/tasks/task-board-card";
import type { Task } from "@/types/api";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const today = useToday();
  const { resolve } = useUserDirectory();
  const { openCreate, openEdit } = useTaskDialog();
  const { setStatus, remove, busyId } = useTaskActions();
  const { tasks: allTasks, isLoading: tasksLoading } = useAllTasks();
  const del = useDeleteProjectMutation();

  const [editOpen, setEditOpen] = useState(false);
  const [confirmProject, setConfirmProject] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [...PROJECT_LIST, "detail", id],
    enabled: Boolean(id),
    retry: false,
    queryFn: () => projectsApi.get(id),
  });
  const project = data?.project;

  const tasks = useMemo(
    () =>
      allTasks
        .filter((t) => t.project === id)
        .sort((a, b) => {
          const order = { "in-progress": 0, pending: 1, completed: 2 } as const;
          if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
          return (dateKey(a.dueDate) ?? "9999") < (dateKey(b.dueDate) ?? "9999") ? -1 : 1;
        }),
    [allTasks, id]
  );

  if (isLoading || tasksLoading) {
    return <Skeleton variant="rectangular" className="h-96" aria-busy="true" />;
  }

  if (error || !project) {
    return (
      <div role="alert" className="mx-auto max-w-md rounded-2xl border border-line bg-surface p-8 text-center">
        <AlertCircle className="mx-auto mb-3 h-8 w-8 text-[#B42318]" aria-hidden="true" />
        <h1 className="text-lg font-extrabold">Project not found</h1>
        <p className="mt-1.5 text-sm text-ink-muted">{error ? getErrorMessage(error, "We could not load this project.") : "It may have been deleted."}</p>
        <div className="mt-5 flex justify-center gap-2">
          <Button variant="outline" onClick={() => refetch()}>Try again</Button>
          <Button asChild><Link href="/projects">Back to projects</Link></Button>
        </div>
      </div>
    );
  }

  const color = getProjectColor(project._id);
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "completed").length;
  const inProgress = tasks.filter((t) => t.status === "in-progress").length;
  const todo = tasks.filter((t) => t.status === "pending").length;
  const overdue = today ? tasks.filter((t) => isOverdueKey(dateKey(t.dueDate), today, t.status === "completed")).length : 0;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const canManage = Boolean(user && (project.createdBy === user.id || user.role === "admin"));
  const creator = resolve(project.createdBy);

  const permissions = (task: Task) => {
    const creatorOfTask = Boolean(user && (task.createdBy === user.id || user.role === "admin"));
    return { canEdit: creatorOfTask, canChangeStatus: creatorOfTask || task.assignedTo === user?.id, canDelete: creatorOfTask };
  };

  const deleteProject = async () => {
    try {
      await del.mutateAsync(project._id);
      toast({ variant: "success", title: "Project deleted", description: `"${project.name}" was removed.` });
      router.push("/projects");
    } catch (err) {
      toast({ variant: "destructive", title: "Could not delete project", description: getErrorMessage(err, "Please try again.") });
      setConfirmProject(false);
    }
  };

  const deleteTask = async () => {
    if (!taskToDelete) return;
    if (await remove(taskToDelete)) setTaskToDelete(null);
  };

  const statCards = [
    { label: "To do", value: todo, tone: "text-ink", border: "border-line" },
    { label: "In progress", value: inProgress, tone: "text-[#3730A3]", border: "border-line" },
    { label: "Completed", value: done, tone: "text-[#05603A]", border: "border-line" },
    { label: "Overdue", value: overdue, tone: overdue ? "text-[#B42318]" : "text-ink", border: overdue ? "border-[#F4C7C3]" : "border-line" },
  ];

  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] font-semibold text-ink-muted">
        <Link href="/projects" className="text-brand-strong hover:underline">Projects</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="truncate text-ink" aria-current="page">{project.name}</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white" style={{ backgroundColor: color }}>
            <FolderKanban className="h-[26px] w-[26px]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-[26px] font-extrabold leading-tight tracking-tight sm:text-[30px]">{project.name}</h1>
            <p className="mt-1 text-sm text-ink-muted">{project.description || "No description yet."}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {canManage ? (
            <>
              <Button variant="outline" onClick={() => setEditOpen(true)}>Edit</Button>
              <Button variant="outline" className="border-[#F4C7C3] text-[#B42318] hover:bg-[#FEE4E2] hover:text-[#B42318]" onClick={() => setConfirmProject(true)}>
                Delete
              </Button>
            </>
          ) : null}
          <Button onClick={() => openCreate({ projectId: project._id })} className="px-5">
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            Add task
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((s) => (
          <div key={s.label} className={cn("flex flex-col gap-1.5 rounded-2xl border bg-surface px-[18px] py-4", s.border)}>
            <span className="text-[13px] font-semibold text-ink-muted">{s.label}</span>
            <span className={cn("text-3xl font-extrabold leading-tight tracking-tight", s.tone)}>{s.value}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
        <section className="min-w-0 flex-[3] overflow-hidden rounded-2xl border border-line bg-surface" aria-labelledby="tasks-heading">
          <div className="flex items-center justify-between px-5 pb-3 pt-[18px]">
            <h2 id="tasks-heading" className="text-lg font-extrabold tracking-tight">Tasks</h2>
            <span className="text-[13px] text-ink-muted">{total} {total === 1 ? "task" : "tasks"}</span>
          </div>
          {tasks.length === 0 ? (
            <div className="border-t border-[#EEEEF6] px-6 py-14 text-center">
              <p className="font-bold">No tasks in this project yet</p>
              <p className="mt-1 text-sm text-ink-muted">Add the first one to start tracking progress.</p>
              <Button className="mt-4" onClick={() => openCreate({ projectId: project._id })}>Add task</Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[560px]">
                {tasks.map((task) => {
                  const perms = permissions(task);
                  const due = dateKey(task.dueDate);
                  const isDone = task.status === "completed";
                  const late = today ? isOverdueKey(due, today, isDone) : false;
                  const assignee = resolve(task.assignedTo);
                  return (
                    <div key={task._id} className={cn("grid grid-cols-[minmax(0,3fr)_120px_96px_44px_44px] items-center gap-3 border-t border-[#EEEEF6] px-5 py-3", busyId === task._id && "opacity-60")}>
                      <div className="flex min-w-0 items-center gap-3.5">
                        <button
                          type="button"
                          disabled={!perms.canChangeStatus}
                          onClick={() => setStatus(task, isDone ? "pending" : "completed")}
                          aria-label={isDone ? `Reopen ${task.title}` : `Mark ${task.title} completed`}
                          className="-m-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-default"
                        >
                          <span className={cn("block h-5 w-5 rounded-full border-2", isDone ? "border-[#12B76A] bg-[#12B76A]" : "border-[#C9C9DC]")} />
                        </button>
                        <div className="ml-3 min-w-0">
                          {perms.canEdit ? (
                            <button type="button" onClick={() => openEdit(task)} className="block max-w-full truncate rounded text-left text-sm font-semibold hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                              {task.title}
                            </button>
                          ) : (
                            <p className="truncate text-sm font-semibold">{task.title}</p>
                          )}
                          <p className={cn("mt-0.5 text-xs", late ? "font-bold text-[#B42318]" : "text-ink-muted")}>
                            {due ? (today ? dueLabel(due, today, isDone) : formatKey(due)) : "No due date"}
                          </p>
                        </div>
                      </div>
                      <span><StatusBadge status={task.status} /></span>
                      <span><PriorityBadge priority={task.priority} /></span>
                      <Avatar name={assignee?.username} seed={task.assignedTo ?? undefined} size={30} title={task.assignedTo ? (assignee?.username ?? "Assigned to a teammate") : "Unassigned"} />
                      <ActionMenu label={`Actions for ${task.title}`} items={buildTaskMenu({ task, ...perms, onEdit: openEdit, onStatus: setStatus, onDelete: setTaskToDelete })} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <aside className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="space-y-3.5 rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-base font-extrabold">Progress</h2>
            <ProgressBar percent={pct} color={color} label={`${project.name} progress`} className="h-2.5" />
            <div className="flex justify-between text-[13px] text-ink-muted">
              <span>{done} of {total} tasks done</span>
              <span className="font-bold text-ink">{pct}%</span>
            </div>
          </div>
          <div className="space-y-4 rounded-2xl border border-line bg-surface p-5">
            <h2 className="text-base font-extrabold">Details</h2>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-ink-muted">Created by</span>
              <span className="flex items-center gap-2 font-semibold">
                <Avatar name={creator?.username} seed={project.createdBy} size={26} />
                {creator?.username ?? "A teammate"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-ink-muted">Created</span>
              <span className="font-semibold">{formatDate(project.createdAt)}</span>
            </div>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-ink-muted">Last updated</span>
              <span className="font-semibold">{formatDate(project.updatedAt)}</span>
            </div>
          </div>
        </aside>
      </div>

      <ProjectDialog open={editOpen} project={project} onOpenChange={setEditOpen} />
      <ConfirmDialog
        open={confirmProject}
        title="Delete this project?"
        description={`"${project.name}" will be permanently removed. Check that you no longer need its tasks.`}
        confirmLabel="Delete project"
        loading={del.isPending}
        onConfirm={deleteProject}
        onCancel={() => setConfirmProject(false)}
      />
      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Delete this task?"
        description={taskToDelete ? `"${taskToDelete.title}" will be permanently removed.` : ""}
        confirmLabel="Delete task"
        onConfirm={deleteTask}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
}
