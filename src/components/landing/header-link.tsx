"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";

export function HeaderLink() {
  const { user } = useAuth();

  return (
    <Link
      href={user ? "/overview" : "/login"}
      className="flex min-h-11 items-center rounded-xl px-4 text-sm font-bold text-brand hover:bg-brand-soft"
    >
      {user ? "Open dashboard" : "Sign in"}
    </Link>
  );
}
