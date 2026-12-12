import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { publicUrl } from "@/lib/site";

/** One shareable link per celebration; whoever opens it writes their name and replies. */
export interface GroupLink { token: string; active: boolean; max_plus_ones: number; max_guests: number | null; used: number }

export const groupLinkUrl = (token: string) => publicUrl(`/g/${token}`);

export const groupLinkQuery = (celebrationId: string) =>
  queryOptions({
    queryKey: ["celebration", celebrationId, "group-link"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("gl_status", { _celebration_id: celebrationId });
      if (error) throw new Error(error.message);
      return (data as unknown as GroupLink | null) ?? null;
    },
  });

function useGroupLinkWrite<A>(celebrationId: string, fn: (a: A) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["celebration", celebrationId, "group-link"] }),
  });
}

/** Creates the link, or replaces its code (the old link stops working). */
export const useCreateGroupLink = (celebrationId: string) =>
  useGroupLinkWrite<void>(celebrationId, async () => {
    const { data, error } = await supabase.rpc("gl_create", { _celebration_id: celebrationId });
    if (error) throw new Error(error.message);
    return data;
  });

/** maxGuests 0 = no cap. */
export const useUpdateGroupLink = (celebrationId: string) =>
  useGroupLinkWrite(celebrationId, async (v: { active: boolean; maxPlusOnes: number; maxGuests: number }) => {
    const { error } = await supabase.rpc("gl_update", {
      _celebration_id: celebrationId, _active: v.active, _max_plus_ones: v.maxPlusOnes, _max_guests: v.maxGuests,
    });
    if (error) throw new Error(error.message);
  });
