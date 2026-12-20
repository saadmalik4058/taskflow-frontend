// app/projects/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, FolderKanban, Plus, Search } from "lucide-react";
import { useAllTasks } from "@/hooks/use-all-tasks";
import { useProjects } from "@/hooks/use-projects";
import { useAuth } from "@/lib/auth";
import { useDeleteProjectMutation } from "@/hooks/use-delete-project-mutation";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/api/errors";
import { getProjectColor } from "@/lib/project-colors";
import { PageHeader } from "@/components/layout/page-header";
import { ProjectDialog } from "@/components/projects/project-dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActionMenu } from "@/components/ui/action-menu";
import { ProgressBar } from "@/components/ui/progress";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Project } from "@/types/api";

export default function ProjectsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const { tasks } = useAllTasks();
  const { data, isLoading, error, refetch } = useProjects();
  const del = useDeleteProjectMutation();

  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [toDelete, setToDelete] = useState<Project | null>(null);

  const projects = useMemo(() => data?.projects ?? [], [data]);

  // "?new=1" (from the sidebar +) opens the create dialog once.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("new") === "1") {
      setEditing(null);
      setDialogOpen(true);
      router.replace("/projects");
    }
  }, [router]);

  const stats = useMemo(() => {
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

  const visible = projects.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()));
  const canManage = (p: Project) => Boolean(user && (p.createdBy === user.id || user.role === "admin"));

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await del.mutateAsync(toDelete._id);
      toast({ variant: "success", title: "Project deleted", description: `"${toDelete.name}" was removed.` });
      setToDelete(null);
    } catch (err) {
      toast({ variant: "destructive", title: "Could not delete project", description: getErrorMessage(err, "Please try again.") });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description={isLoading ? "Loading your projects…" : `${projects.length} ${projects.length === 1 ? "project" : "projects"}, each with its own progress.`}
        actions={
          <Button type="button" onClick={openCreate} className="h-11 px-5">
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
            New project
          </Button>
        }
      />

      {projects.length > 0 ? (
        <label className="relative block max-w-[420px]">
          <span className="sr-only">Search projects</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects"
            className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-3 text-sm placeholder:text-ink-muted hover:border-brand focus:outline-none focus:ring-2 focus:ring-brand"
          />
        </label>
      ) : null}

      {error ? (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-[#F4C7C3] bg-[#FEE4E2] p-3 text-sm font-semibold text-[#B42318]">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">{getErrorMessage(error, "Failed to load projects")}</span>
          <button type="button" onClick={() => refetch()} className="min-h-9 rounded-lg px-3 underline">Retry</button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading projects">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rectangular" className="h-[280px]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((project) => {
            const s = stats.get(project._id) ?? { total: 0, done: 0 };
            const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
            const color = getProjectColor(project._id);
            return (
              <article key={project._id} className="flex flex-col overflow-hidden rounded-[18px] border border-line bg-surface">
                <Link
                  href={`/projects/${project._id}`}
                  className="flex h-24 items-end justify-between px-[18px] py-4 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
                  style={{ backgroundColor: color }}
                  aria-label={`Open ${project.name}`}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20">
                    <FolderKanban className="h-[22px] w-[22px]" aria-hidden="true" />
                  </span>
                  <span className="rounded-full bg-white/20 px-3 py-1 text-[13px] font-bold">
                    {s.total} {s.total === 1 ? "task" : "tasks"}
                  </span>
                </Link>
                <div className="flex flex-1 flex-col gap-3 px-5 pb-4 pt-[18px]">
                  <div>
                    <Link href={`/projects/${project._id}`} className="text-lg font-extrabold tracking-tight hover:text-brand">
                      {project.name}
                    </Link>
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-muted">{project.description || "No description yet."}</p>
                  </div>
                  <ProgressBar percent={pct} color={color} label={`${project.name} progress`} />
                  <div className="flex justify-between text-[13px] text-ink-muted">
                    <span>{s.done} of {s.total} tasks done</span>
                    <span className="font-bold text-ink">{pct}%</span>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-1.5">
                    <Avatar name={project.createdBy === user?.id ? user?.username : null} seed={project.createdBy} size={28} title={project.createdBy === user?.id ? "Created by you" : "Created by a teammate"} />
                    {canManage(project) ? (
                      <div className="-mb-2 -mr-2.5">
                        <ActionMenu
                          label={`Actions for ${project.name}`}
                          items={[
                            { label: "Edit project", onSelect: () => { setEditing(project); setDialogOpen(true); } },
                            { label: "Delete project", destructive: true, onSelect: () => setToDelete(project) },
                          ]}
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}

          {search.trim() === "" ? (
            <button
              type="button"
              onClick={openCreate}
              className="flex min-h-[260px] flex-col items-center justify-center gap-2.5 rounded-[18px] border-2 border-dashed border-[#C9C9DC] text-[15px] font-bold text-[#4A4866] transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-brand-soft text-brand">
                <Plus className="h-[22px] w-[22px]" aria-hidden="true" />
              </span>
              {projects.length === 0 ? "Create your first project" : "Create a new project"}
            </button>
          ) : visible.length === 0 ? (
            <p className="col-span-full py-10 text-center text-sm text-ink-muted">No projects match &ldquo;{search}&rdquo;.</p>
          ) : null}
        </div>
      )}

      <ProjectDialog open={dialogOpen} project={editing} onOpenChange={setDialogOpen} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this project?"
        description={toDelete ? `"${toDelete.name}" will be permanently removed. Check that you no longer need its tasks.` : ""}
        confirmLabel="Delete project"
        loading={del.isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
