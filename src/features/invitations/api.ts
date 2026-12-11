import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { refreshBilling } from "@/lib/billing.functions";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { normalizeDesign, type InvitationDesign } from "./design";

export const invitationDesignQuery = (celebrationId: string) =>
  queryOptions({
    queryKey: ["celebration", celebrationId, "design"],
    queryFn: async () => {
      const { data, error } = await supabase.from("celebration_invitations").select("*").eq("celebration_id", celebrationId).maybeSingle();
      if (error) throw new Error(error.message);
      return {
        draft: data ? normalizeDesign(data.draft) : null,
        published: data?.published ? normalizeDesign(data.published) : null,
        publishedAt: data?.published_at ?? null,
      };
    },
  });

export function useSaveDraft(celebrationId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (draft: InvitationDesign) => {
      const { error } = await supabase.from("celebration_invitations")
        .upsert({ celebration_id: celebrationId, draft: draft as unknown as { [k: string]: Json } }, { onConflict: "celebration_id" });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["celebration", celebrationId, "design"] }),
  });
}

export function usePublishDesign(celebrationId: string) {
  const qc = useQueryClient();
  const refresh = useServerFn(refreshBilling);
  return useMutation({
    mutationFn: async (design: InvitationDesign) => {
      await refresh({ data: {} });
      const { error } = await supabase.from("celebration_invitations").upsert(
        { celebration_id: celebrationId, draft: design as unknown as { [k: string]: Json }, published: design as unknown as { [k: string]: Json }, published_at: new Date().toISOString() },
        { onConflict: "celebration_id" },
      );
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["celebration", celebrationId, "design"] }),
  });
}
