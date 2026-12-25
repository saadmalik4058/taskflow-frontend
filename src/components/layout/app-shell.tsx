// components/layout/app-shell.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Plus,
  Settings,
  X,
} from "lucide-react";
import type { Project } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useProjects } from "@/hooks/use-projects";
import { getProjectColor } from "@/lib/project-colors";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { TaskDialogProvider, useTaskDialog } from "@/components/tasks/task-dialog-provider";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/tasks", label: "My Tasks", icon: ListChecks },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/completed", label: "Completed", icon: CheckCircle2 },
  { href: "/settings", label: "Settings", icon: Settings },
];

interface SidebarContentProps {
  projects: Project[];
  projectsLoading: boolean;
  onNavigate?: () => void;
}

function SidebarContent({ projects, projectsLoading, onNavigate }: SidebarContentProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    onNavigate?.();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[76px] shrink-0 items-center px-6">
        <Link
          href="/overview"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-brand text-brand-foreground">
            <CheckSquare className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span className="text-xl font-extrabold tracking-tight text-ink">Taskflow</span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3.5 pb-4" aria-label="Main navigation">
        <div className="space-y-[3px]">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-sm transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  active
                    ? "bg-brand-soft font-bold text-brand"
                    : "font-semibold text-[#4A4866] hover:bg-canvas hover:text-ink"
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="mt-7 flex items-center justify-between px-3 pb-1.5">
          <p className="text-xs font-bold uppercase tracking-[0.1em] text-ink-muted">Projects</p>
          <Link
            href="/projects?new=1"
            onClick={onNavigate}
            aria-label="New project"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="space-y-0.5">
          {projectsLoading ? (
            <div className="space-y-2 px-3 py-1">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-5 animate-pulse rounded-md bg-canvas" />
              ))}
            </div>
          ) : projects.length === 0 ? (
            <p className="px-3 py-2 text-xs text-ink-muted">No projects yet</p>
          ) : (
            projects.map((project) => {
              const active = pathname === `/projects/${project._id}`;
              return (
                <Link
                  key={project._id}
                  href={`/projects/${project._id}`}
                  onClick={onNavigate}
                  title={project.name}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-10 items-center gap-3 rounded-[10px] px-3 text-sm transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                    active ? "bg-canvas font-bold text-ink" : "font-medium text-[#4A4866] hover:bg-canvas hover:text-ink"
                  )}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: getProjectColor(project._id) }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{project.name}</span>
                </Link>
              );
            })
          )}
        </div>
      </nav>

      <div className="shrink-0 border-t border-line p-3.5">
        {user ? (
          <div className="flex items-center gap-3">
            <Avatar name={user.username} seed={user.id} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink">{user.username}</p>
              <p className="truncate text-xs capitalize text-ink-muted">{user.role}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-ink-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            onClick={onNavigate}
            className="flex min-h-11 items-center justify-center rounded-[10px] bg-brand px-3 text-sm font-bold text-brand-foreground transition-colors hover:bg-brand-strong"
          >
            Sign in
          </Link>
        )}
      </div>
    </div>
  );
}

function MobileCreateButton() {
  const { openCreate } = useTaskDialog();
  return (
    <button
      type="button"
      onClick={() => openCreate()}
      aria-label="Create task"
      className="fixed bottom-5 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-[18px] bg-brand text-brand-foreground shadow-[0_10px_24px_rgba(91,33,182,0.4)] transition-colors hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 lg:hidden"
    >
      <Plus className="h-6 w-6" aria-hidden="true" />
    </button>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Public pages render without the sidebar.
  const isPublicPage = pathname === "/" || pathname === "/login" || pathname === "/register";
  const { data: projectsData, isLoading: projectsQueryLoading } = useProjects({ enabled: !isPublicPage && Boolean(user) });
  const projects = projectsData?.projects ?? [];
  const projectsLoading = Boolean(user) && projectsQueryLoading;

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  if (isPublicPage) {
    return <>{children}</>;
  }

  return (
    <TaskDialogProvider>
      <div className="min-h-screen bg-canvas text-ink">
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-line bg-surface lg:block">
          <SidebarContent projects={projects} projectsLoading={projectsLoading} />
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-[#14122B]/50"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation overlay"
            />
            <aside
              id="mobile-navigation"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation"
              className="absolute inset-y-0 left-0 w-[300px] max-w-[85vw] bg-surface shadow-[var(--shadow-xl)]"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute right-2 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
              <SidebarContent
                projects={projects}
                projectsLoading={projectsLoading}
                onNavigate={() => setMobileOpen(false)}
              />
            </aside>
          </div>
        ) : null}

        <div className="lg:pl-[248px]">
          <div className="sticky top-0 z-30 flex h-16 items-center gap-1 border-b border-line bg-white/95 px-2 backdrop-blur lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#4A4866] hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              aria-label="Open navigation"
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
            >
              <Menu className="h-[22px] w-[22px]" aria-hidden="true" />
            </button>
            <Link
              href="/overview"
              className="flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-brand text-brand-foreground">
                <CheckSquare className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-lg font-extrabold tracking-tight text-ink">Taskflow</span>
            </Link>
            {user ? <Avatar name={user.username} seed={user.id} size={36} className="ml-auto mr-2" /> : null}
          </div>

          <main className="mx-auto w-full max-w-[1440px] px-5 py-6 pb-24 sm:px-8 sm:py-8 lg:pb-10">
            {children}
          </main>
        </div>

        {user ? <MobileCreateButton /> : null}
      </div>
    </TaskDialogProvider>
  );
}
