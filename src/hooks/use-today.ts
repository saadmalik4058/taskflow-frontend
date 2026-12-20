"use client";

import { useEffect, useState } from "react";
import { todayKey } from "@/lib/dates";

/** Local "today" as YYYY-MM-DD. Null until mounted so server and client markup match. */
export function useToday(): string | null {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    setToday(todayKey());
  }, []);
  return today;
}
