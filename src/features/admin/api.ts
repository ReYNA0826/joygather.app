import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const count = z.number().int().nonnegative();

export const adminOverviewSchema = z.object({
  totals: z.object({
    accounts: count,
    celebrations: count,
    guests: count,
    publishedInvitations: count,
    cards: count,
    santaGroups: count,
    elephantGames: count,
  }),
  accounts: z.array(z.object({
    id: z.string().uuid(),
    name: z.string().nullable(),
    createdAt: z.string(),
    roles: z.array(z.enum(["admin", "moderator"])),
  })),
  celebrations: z.array(z.object({
    id: z.string().uuid(),
    title: z.string(),
    startsAt: z.string(),
    createdAt: z.string(),
    ownerName: z.string().nullable(),
  })),
});

export type AdminOverview = z.infer<typeof adminOverviewSchema>;

export function parseAdminOverview(value: unknown): AdminOverview {
  const parsed = adminOverviewSchema.safeParse(value);
  if (!parsed.success) throw new Error("invalid_admin_overview");
  return parsed.data;
}

export const adminRoleQuery = (userId: string) => queryOptions({
  queryKey: ["admin", "role", userId],
  queryFn: async () => {
    const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
    if (error) throw new Error(error.message);
    return data.some((row) => row.role === "admin");
  },
});

export const adminOverviewQuery = (enabled: boolean) => queryOptions({
  queryKey: ["admin", "overview"],
  enabled,
  retry: false,
  staleTime: 30_000,
  queryFn: async () => {
    const { data, error } = await supabase.rpc("admin_overview");
    if (error) throw new Error(error.message);
    return parseAdminOverview(data);
  },
});
