// app/page.tsx — public landing page
import { CalendarDays, CheckSquare, FolderKanban, ListChecks, Search, ShieldCheck, Users } from "lucide-react";
import { DemoButton } from "@/components/auth/demo-button";
import { HeaderLink } from "@/components/landing/header-link";

const FEATURES = [
  { icon: FolderKanban, title: "Projects", text: "Group related work and see how much of each project is done." },
  { icon: ListChecks, title: "Board and list views", text: "Move tasks from pending to in progress to completed." },
  { icon: CalendarDays, title: "Calendar", text: "See every due date in a month view." },
  { icon: Search, title: "Find anything", text: "Search, filter and sort tasks, with pagination." },
  { icon: Users, title: "Assigned tasks", text: "An assignee can update status without changing the task itself." },
  { icon: ShieldCheck, title: "Secure sign in", text: "JWT authentication kept in an HTTP-only cookie." },
];

const TECHNOLOGIES = ["Next.js", "React", "TypeScript", "Tailwind CSS", "React Query", "Node.js", "Express", "MongoDB"];

const REPOSITORIES = [
  { label: "Frontend code", url: "https://github.com/saadmalik4058/taskflow-frontend" },
  { label: "Backend code", url: "https://github.com/saadmalik4058/Taskflow-backend" },
];

export default function LandingPage() {
  return (
    <div className="mx-auto min-h-screen max-w-[1100px] px-5 sm:px-8">
      <header className="flex h-20 items-center justify-between">
        <span className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-brand-foreground">
            <CheckSquare className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-[22px] font-extrabold tracking-tight">Taskflow</span>
        </span>
        <HeaderLink />
      </header>

      <main>
        <section className="py-16 text-center sm:py-24">
          <h1 className="mx-auto max-w-[720px] text-balance text-[40px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-[56px]">
            Plan projects. Track tasks. Keep your work moving.
          </h1>
          <p className="mx-auto mt-5 max-w-[560px] text-lg text-ink-muted">
            A full-stack task manager for individuals and small teams.
          </p>
          <div className="mt-8 flex flex-col items-center">
            <DemoButton />
            <p className="mt-3 text-sm text-ink-muted">No sign-up needed. Sample data resets for each new demo.</p>
          </div>
        </section>

        <section aria-label="Features" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-line bg-surface p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-base font-bold">{title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{text}</p>
            </div>
          ))}
        </section>

        <section className="py-16 text-center">
          <h2 className="text-2xl font-extrabold">Built with</h2>
          <ul className="mt-5 flex flex-wrap justify-center gap-2">
            {TECHNOLOGIES.map((name) => (
              <li key={name} className="rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-semibold">
                {name}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="flex flex-wrap justify-center gap-6 border-t border-line py-8 text-sm font-semibold">
        {REPOSITORIES.map(({ label, url }) => (
          <a key={url} href={url} target="_blank" rel="noreferrer" className="text-brand hover:underline">
            {label}
          </a>
        ))}
      </footer>
    </div>
  );
}
