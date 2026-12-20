"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export interface DirectoryUser {
  id: string;
  username: string;
}

/**
 * Resolves user ids to names. The API only lists users for admins, so for everyone
 * else we know just the signed-in user; other ids resolve to null and render generically.
 */
export function useUserDirectory() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["users", "directory"],
    enabled: Boolean(user),
    retry: false,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    queryFn: () => authApi.getUsers(),
  });

  const users: DirectoryUser[] = [];
  if (user) users.push({ id: user.id, username: user.username });
  data?.users.forEach((u) => {
    if (!users.some((x) => x.id === u._id)) users.push({ id: u._id, username: u.username });
  });

  const resolve = useCallback(
    (id?: string | null): DirectoryUser | null => (id ? users.find((u) => u.id === id) ?? null : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user?.id, data]
  );

  return { users, resolve, currentUserId: user?.id ?? null };
}
