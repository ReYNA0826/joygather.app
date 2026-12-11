import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface MyInvitation {
  guest_id: string; guest_name: string; title: string; starts_at: string; timezone: string;
  location_kind: string; location_text: string | null; dress_code: string | null;
  status: "pending" | "yes" | "no" | "maybe";
}

export const myInvitationsQuery = () => queryOptions({
  queryKey: ["my-invitations"],
  queryFn: async (): Promise<MyInvitation[]> => {
    const { data, error } = await supabase.rpc("my_invitations");
    if (error) throw error;
    return (data as unknown as MyInvitation[]) ?? [];
  },
});

export const claimStateQuery = (token: string) => queryOptions({
  queryKey: ["invitation-claim", token],
  queryFn: async (): Promise<"signed_out" | "none" | "free" | "mine" | "taken"> => {
    const { data: s } = await supabase.auth.getSession();
    if (!s.session || s.session.user.is_anonymous) return "signed_out";
    const { data, error } = await supabase.rpc("invitation_claim_state", { _token: token });
    if (error) throw error;
    return (data as "none" | "free" | "mine" | "taken") ?? "none";
  },
});
