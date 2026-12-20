// components/auth/auth-shell.tsx — split layout used by sign in and register
import Link from "next/link";
import type { ReactNode } from "react";
import { Check, CheckSquare } from "lucide-react";

interface AuthShellProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  variant?: "login" | "register";
}

const FEATURE_POINTS = [
  { title: "Projects with clear progress", text: "See how many tasks are done in every project at a glance." },
  { title: "Tasks you can hand over", text: "Assign work to teammates and track it on a shared board." },
  { title: "Due dates in one calendar", text: "Never lose a deadline with a month view of everything due." },
];

function BrandPanel({ variant }: { variant: "login" | "register" }) {
  return (
    <section className="hidden flex-1 basis-[520px] flex-col justify-between gap-10 bg-[#4C1D95] p-12 text-white lg:flex xl:p-16">
      <Link href="/" className="flex w-fit items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand">
          <CheckSquare className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="text-[22px] font-extrabold tracking-tight">Taskflow</span>
      </Link>

      <div className="max-w-[520px] space-y-8">
        <h2 className="text-[40px] font-extrabold leading-[1.1] tracking-[-0.03em] xl:text-[44px]">
          {variant === "login" ? "Plan projects. Track tasks. Keep your work moving." : "Set up your workspace in a minute."}
        </h2>
        <ul className="space-y-4">
          {FEATURE_POINTS.map((point) => (
            <li key={point.title} className="flex items-start gap-3.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-brand">
                <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
              </span>
              <div>
                <p className="text-base font-bold">{point.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-[#E4DAF6]">{point.text}</p>
              </div>
            </li>
          ))}
        </ul>

      </div>

      <p className="text-sm text-[#E4DAF6]">One place for your projects, tasks and due dates.</p>
    </section>
  );
}

export function AuthShell({ title, description, children, footer, variant = "login" }: AuthShellProps) {
  return (
    <div className="flex min-h-screen bg-canvas">
      <BrandPanel variant={variant} />

      <main className="flex flex-1 basis-[480px] items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[400px]">
          <Link href="/" className="mb-8 flex w-fit items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-brand-foreground">
              <CheckSquare className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-[22px] font-extrabold tracking-tight text-ink">Taskflow</span>
          </Link>

          <div className="mb-6">
            <h1 className="text-[30px] font-extrabold tracking-tight text-ink">{title}</h1>
            <p className="mt-2 text-[15px] text-ink-muted">{description}</p>
          </div>

          {children}

          {footer ? <div className="mt-6 text-center">{footer}</div> : null}
        </div>
      </main>
    </div>
  );
}
