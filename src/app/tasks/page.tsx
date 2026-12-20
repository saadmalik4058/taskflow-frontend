// app/tasks/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ListChecks, Search, LayoutPanelLeft, List } from "lucide-react";
import { tasksApi, type ListTasksQuery, type TaskScope } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useProjects } from "@/hooks/use-projects";
import { useToday } from "@/hooks/use-today";
import { usePreference } from "@/hooks/use-preference";
import { useTaskActions } from "@/hooks/use-task-actions";
import { useUserDirectory } from "@/hooks/use-user-directory";
import { ALL_TASKS_ROOT } from "@/lib/query-keys";
import { dateKey, dueLabel, isOverdueKey } from "@/lib/dates";
import { getProjectColor } from "@/lib/project-colors";
import { STATUS_META, STATUS_ORDER } from "@/lib/task-ui";
import { PageHeader } from "@/components/layout/page-header";
import { CreateTaskButton } from "@/components/ui/create-task-button";
import { Segmented } from "@/components/ui/segmented";
import { NativeSelect } from "@/components/ui/native-select";
import { ActionMenu } from "@/components/ui/action-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Pagination } from "@/components/ui/pagination";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { PriorityBadge, StatusBadge } from "@/components/tasks/task-badges";
import { TaskBoardCard, buildTaskMenu } from "@/components/tasks/task-board-card";
import { useTaskDialog } from "@/components/tasks/task-dialog-provider";
import { cn } from "@/lib/utils";
import type { Task, TaskStatus } from "@/types/api";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 8;
type View = "board" | "list";

interface Filters {
  search: string;
  status: "" | TaskStatus;
  priority: "" | "low" | "medium" | "high";
  sortBy: NonNullable<ListTasksQuery["sortBy"]>;
  order: "asc" | "desc";
}

const DEFAULT_FILTERS: Filters = { search: "", status: "", priority: "", sortBy: "dueDate", order: "asc" };

export default function TasksPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const today = useToday();
  const { resolve } = useUserDirectory();
  const { openEdit } = useTaskDialog();
  const { setStatus, remove, busyId } = useTaskActions();
  const { data: projectData } = useProjects();

  const [view, setView] = usePreference<View>("tasks-view", "board", ["board", "list"]);
  const [scope, setScope] = useState<TaskScope>("created");
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [searchText, setSearchText] = useState("");
  const [page, setPage] = useState(1);
  const [mobileStatus, setMobileStatus] = useState<TaskStatus>("pending");
  const [toDelete, setToDelete] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  // Debounce the search box so we do not query on every keystroke.
  useEffect(() => {
    const id = window.setTimeout(() => {
      setFilters((f) => (f.search === searchText.trim() ? f : { ...f, search: searchText.trim() }));
      setPage(1);
    }, 350);
    return () => window.clearTimeout(id);
  }, [searchText]);

  const query: ListTasksQuery = {
    scope,
    page: view === "list" ? page : 1,
    limit: view === "list" ? PAGE_SIZE : 100,
    sortBy: filters.sortBy,
    order: filters.order,
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.priority ? { priority: filters.priority } : {}),
  };

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: [...ALL_TASKS_ROOT, "page", query],
    enabled: Boolean(user),
    retry: false,
    placeholderData: (previous) => previous,
    queryFn: () => tasksApi.list(query),
  });

  const tasks = useMemo(() => data?.tasks ?? [], [data]);
  const projectName = (id: string) => projectData?.projects.find((p) => p._id === id)?.name ?? "Project";
  const filtersActive = Boolean(filters.search || filters.status || filters.priority || filters.sortBy !== "dueDate" || filters.order !== "asc");

  const grouped = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = { pending: [], "in-progress": [], completed: [] };
    tasks.forEach((t) => map[t.status].push(t));
    return map;
  }, [tasks]);

  if (authLoading || !user) {
    return <Skeleton variant="rectangular" className="h-64" />;
  }

  const permissions = (task: Task) => {
    const creator = task.createdBy === user.id || user.role === "admin";
    const assignee = task.assignedTo === user.id;
    return { canEdit: creator, canChangeStatus: creator || assignee, canDelete: creator };
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchText("");
    setPage(1);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    const ok = await remove(toDelete);
    setDeleting(false);
    if (ok) setToDelete(null);
  };

  const errorMessage = error ? ((error as { data?: { message?: string } }).data?.message ?? "Failed to load tasks") : "";

  const emptyState = (
    <div className="rounded-2xl border border-line bg-surface px-6 py-16 text-center">
      <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <ListChecks className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="text-lg font-extrabold">{filtersActive ? "No tasks match your filters" : "No tasks yet"}</h2>
      <p className="mx-auto mt-1.5 max-w-sm text-sm text-ink-muted">
        {filtersActive
          ? "Try a different search or clear the filters."
          : scope === "created"
            ? "Create your first task to start organising your work."
            : "Nothing has been assigned to you yet."}
      </p>
      <div className="mt-5 flex justify-center gap-2">
        {filtersActive ? (
          <Button variant="outline" onClick={resetFilters}>
            Clear filters
          </Button>
        ) : scope === "created" ? (
          <CreateTaskButton label="Create your first task" />
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Tasks"
        description={scope === "created" ? "Tasks you created, grouped by where they stand." : "Tasks other people assigned to you."}
        actions={<CreateTaskButton />}
      />

      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-line bg-surface p-3">
        <Segmented
          kind="tab"
          label="Task scope"
          value={scope}
          onChange={(next) => {
            setScope(next);
            setPage(1);
          }}
          options={[
            { value: "created", label: "Created by me" },
            { value: "assigned", label: "Assigned to me" },
          ]}
        />

        <label className="relative block min-w-[200px] flex-1">
          <span className="sr-only">Search tasks</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search tasks"
            className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-3 text-sm text-ink placeholder:text-ink-muted hover:border-brand focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </label>

        <NativeSelect label="Status" value={filters.status} onChange={(e) => { setFilters((f) => ({ ...f, status: e.target.value as Filters["status"] })); setPage(1); }}>
          <option value="">All</option>
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>{STATUS_META[s].label}</option>
          ))}
        </NativeSelect>
        <NativeSelect label="Priority" value={filters.priority} onChange={(e) => { setFilters((f) => ({ ...f, priority: e.target.value as Filters["priority"] })); setPage(1); }}>
          <option value="">All</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </NativeSelect>
        <NativeSelect
          label="Sort"
          value={`${filters.sortBy}:${filters.order}`}
          onChange={(e) => {
            const [sortBy, order] = e.target.value.split(":") as [Filters["sortBy"], Filters["order"]];
            setFilters((f) => ({ ...f, sortBy, order }));
            setPage(1);
          }}
        >
          <option value="dueDate:asc">Due date (soonest)</option>
          <option value="dueDate:desc">Due date (latest)</option>
          <option value="priority:desc">Priority</option>
          <option value="createdAt:desc">Newest</option>
          <option value="title:asc">Title A–Z</option>
        </NativeSelect>

        {filtersActive ? (
          <button type="button" onClick={resetFilters} className="min-h-11 rounded-lg px-2.5 text-[13px] font-bold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
            Reset
          </button>
        ) : null}

        <Segmented
          kind="tab"
          label="View"
          className="sm:ml-auto"
          value={view}
          onChange={(next) => {
            setView(next);
            setPage(1);
          }}
          options={[
            { value: "board", label: <><LayoutPanelLeft className="h-[15px] w-[15px]" aria-hidden="true" />Board</> },
            { value: "list", label: <><List className="h-[15px] w-[15px]" aria-hidden="true" />List</> },
          ]}
        />
      </div>

      {errorMessage ? (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-[#F4C7C3] bg-[#FEE4E2] p-3 text-sm font-semibold text-[#B42318]">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">{errorMessage}</span>
          <button type="button" onClick={() => refetch()} className="min-h-9 rounded-lg px-3 underline">
            Retry
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-3" aria-busy="true" aria-label="Loading tasks">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rectangular" className="h-72" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        emptyState
      ) : view === "board" ? (
        <div className={cn("space-y-4", isFetching && "opacity-80 transition-opacity")}>
          <Segmented
            kind="tab"
            fill
            label="Status"
            className="md:hidden"
            value={mobileStatus}
            onChange={setMobileStatus}
            options={STATUS_ORDER.map((s) => ({ value: s, label: `${STATUS_META[s].label} ${grouped[s].length}` }))}
          />
          <div className="grid items-start gap-4 md:grid-cols-3">
            {STATUS_ORDER.map((status) => (
              <section
                key={status}
                aria-labelledby={`col-${status}`}
                className={cn("flex-col gap-2.5 rounded-[18px] bg-[#EEEEF6] p-3", status === mobileStatus ? "flex" : "hidden md:flex")}
              >
                <div className="flex items-center gap-2 px-1.5 py-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_META[status].dot }} aria-hidden="true" />
                  <h2 id={`col-${status}`} className="text-[15px] font-extrabold">{STATUS_META[status].label}</h2>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-bold text-[#4A4866]">{grouped[status].length}</span>
                </div>
                {grouped[status].length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#C9C9DC] px-3 py-8 text-center text-[13px] text-ink-muted">No tasks here</p>
                ) : (
                  grouped[status].map((task) => (
                    <TaskBoardCard
                      key={task._id}
                      task={task}
                      today={today}
                      busy={busyId === task._id}
                      projectName={projectName(task.project)}
                      ownerName={resolve(task.assignedTo)?.username}
                      {...permissions(task)}
                      onEdit={openEdit}
                      onStatus={setStatus}
                      onDelete={setToDelete}
                    />
                  ))
                )}
              </section>
            ))}
          </div>
          {data && data.totalTasks > tasks.length ? (
            <p className="text-center text-xs text-ink-muted">Showing the first {tasks.length} of {data.totalTasks} tasks. Use filters to narrow the board.</p>
          ) : null}
        </div>
      ) : (
        <section className={cn("overflow-hidden rounded-2xl border border-line bg-surface", isFetching && "opacity-80 transition-opacity")} aria-label="Task list">
          <div className="overflow-x-auto">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-[minmax(0,3fr)_130px_100px_130px_70px_44px] gap-3 bg-[#FAFAFD] px-5 py-3 text-xs font-bold uppercase tracking-[0.06em] text-ink-muted">
                <span>Task</span>
                <span>Status</span>
                <span>Priority</span>
                <span>Due</span>
                <span>Owner</span>
                <span />
              </div>
              {tasks.map((task) => {
                const perms = permissions(task);
                const due = dateKey(task.dueDate);
                const done = task.status === "completed";
                const overdue = today ? isOverdueKey(due, today, done) : false;
                return (
                  <div key={task._id} className={cn("grid grid-cols-[minmax(0,3fr)_130px_100px_130px_70px_44px] items-center gap-3 border-t border-[#EEEEF6] px-5 py-3", busyId === task._id && "opacity-60")}>
                    <div className="flex min-w-0 items-center gap-3.5">
                      <button
                        type="button"
                        disabled={!perms.canChangeStatus}
                        onClick={() => setStatus(task, done ? "pending" : "completed")}
                        aria-label={done ? `Reopen ${task.title}` : `Mark ${task.title} completed`}
                        className="-m-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-default"
                      >
                        <span className={cn("block h-5 w-5 rounded-full border-2", done ? "border-[#12B76A] bg-[#12B76A]" : "border-[#C9C9DC]")} />
                      </button>
                      <div className="ml-3 min-w-0">
                        {perms.canEdit ? (
                          <button type="button" onClick={() => openEdit(task)} className="block max-w-full truncate rounded text-left text-sm font-semibold hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                            {task.title}
                          </button>
                        ) : (
                          <p className="truncate text-sm font-semibold">{task.title}</p>
                        )}
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-muted">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: getProjectColor(task.project) }} aria-hidden="true" />
                          <span className="truncate">{projectName(task.project)}</span>
                        </p>
                      </div>
                    </div>
                    <span><StatusBadge status={task.status} /></span>
                    <span><PriorityBadge priority={task.priority} /></span>
                    <span className={cn("text-[13px]", overdue ? "font-bold text-[#B42318]" : "text-ink")}>
                      {due && today ? dueLabel(due, today, done) : due ? due : "—"}
                    </span>
                    <Avatar name={resolve(task.assignedTo)?.username} seed={task.assignedTo ?? undefined} size={30} title={task.assignedTo ? (resolve(task.assignedTo)?.username ?? "Assigned to a teammate") : "Unassigned"} />
                    <ActionMenu
                      label={`Actions for ${task.title}`}
                      items={buildTaskMenu({ task, ...perms, onEdit: openEdit, onStatus: setStatus, onDelete: setToDelete })}
                    />
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-[#FAFAFD] px-5 py-3">
            <span className="text-[13px] text-ink-muted">
              {data
                ? `Showing ${(data.currentPage - 1) * data.pageSize + 1}–${(data.currentPage - 1) * data.pageSize + tasks.length} of ${data.totalTasks} tasks`
                : ""}
            </span>
            {data && data.totalPages > 1 ? (
              <Pagination currentPage={data.currentPage} totalPages={data.totalPages} onPageChange={setPage} />
            ) : null}
          </div>
        </section>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this task?"
        description={toDelete ? `"${toDelete.title}" will be permanently removed. This cannot be undone.` : ""}
        confirmLabel="Delete task"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
