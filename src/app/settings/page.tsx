// app/settings/page.tsx
"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { usePreference } from "@/hooks/use-preference";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";

function ReadOnlyField({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-bold">{label}</label>
      <input
        id={id}
        value={value}
        readOnly
        className="h-[46px] w-full rounded-xl border border-line bg-[#FAFAFD] px-3.5 text-[15px] text-[#4A4866] focus:outline-none focus:ring-2 focus:ring-brand"
      />
    </div>
  );
}

function PreferenceRow({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-sm font-bold">{title}</p>
        <p className="mt-0.5 text-[13px] text-ink-muted">{hint}</p>
      </div>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const [view, setView] = usePreference<"board" | "list">("tasks-view", "board", ["board", "list"]);
  const [weekStart, setWeekStart] = usePreference<"sunday" | "monday">("week-start", "sunday", ["sunday", "monday"]);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
    router.refresh();
  };

  if (isLoading || !user) {
    return <Skeleton variant="rectangular" className="h-96 max-w-[860px]" aria-busy="true" />;
  }

  return (
    <div className="max-w-[860px] space-y-6">
      <PageHeader title="Settings" description="Your account and how Taskflow behaves on this device." />

      <section className="space-y-5 rounded-2xl border border-line bg-surface p-6" aria-labelledby="profile-heading">
        <div className="flex items-center gap-4">
          <Avatar name={user.username} seed={user.id} size={60} />
          <div>
            <h2 id="profile-heading" className="text-lg font-extrabold">Profile</h2>
            <p className="mt-1 text-[13px] text-ink-muted">Your account details come from the Taskflow API and cannot be edited here yet.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <ReadOnlyField id="username" label="Username" value={user.username} />
          <ReadOnlyField id="role" label="Role" value={user.role === "admin" ? "Admin" : "User"} />
        </div>
      </section>

      <section className="space-y-5 rounded-2xl border border-line bg-surface p-6" aria-labelledby="prefs-heading">
        <div>
          <h2 id="prefs-heading" className="text-lg font-extrabold">Preferences</h2>
          <p className="mt-1 text-[13px] text-ink-muted">Saved on this device only.</p>
        </div>
        <PreferenceRow title="Default tasks view" hint="What opens when you go to My Tasks.">
          <Segmented
            label="Default tasks view"
            value={view}
            onChange={setView}
            options={[
              { value: "board", label: "Board" },
              { value: "list", label: "List" },
            ]}
          />
        </PreferenceRow>
        <div className="h-px bg-[#EEEEF6]" />
        <PreferenceRow title="Week starts on" hint="Used by the calendar.">
          <Segmented
            label="Week starts on"
            value={weekStart}
            onChange={setWeekStart}
            options={[
              { value: "sunday", label: "Sunday" },
              { value: "monday", label: "Monday" },
            ]}
          />
        </PreferenceRow>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-6" aria-labelledby="session-heading">
        <div>
          <h2 id="session-heading" className="text-lg font-extrabold">Session</h2>
          <p className="mt-1 text-[13px] text-ink-muted">Sign out of Taskflow on this device.</p>
        </div>
        <Button variant="outline" className="border-[#F4C7C3] text-[#B42318] hover:bg-[#FEE4E2] hover:text-[#B42318]" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
          Log out
        </Button>
      </section>
    </div>
  );
}
