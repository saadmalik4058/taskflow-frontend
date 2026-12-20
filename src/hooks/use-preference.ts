"use client";

import { useCallback, useEffect, useState } from "react";

/** A small preference stored in localStorage (device-only). */
export function usePreference<T extends string>(key: string, fallback: T, allowed: readonly T[]) {
  const [value, setValue] = useState<T>(fallback);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(`taskflow:${key}`);
      if (stored && (allowed as readonly string[]).includes(stored)) setValue(stored as T);
    } catch {
      // storage unavailable — keep the fallback
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (next: T) => {
      setValue(next);
      try {
        window.localStorage.setItem(`taskflow:${key}`, next);
      } catch {
        // ignore
      }
    },
    [key]
  );

  return [value, update] as const;
}
