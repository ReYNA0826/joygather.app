import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { BookmarkCheck, BookmarkPlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { claimStateQuery } from "./api";

/** On a guest's personal invitation page: lets a signed-in guest keep it in "Mis invitaciones". */
export function SaveInvitation({ token }: { token: string }) {
  const { t } = useTranslation("myInvitations");
  const qc = useQueryClient();
  const q = useQuery(claimStateQuery(token));
  const save = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("claim_invitation", { _token: token });
      if (error) throw error;
      if (data !== "ok") throw new Error(String(data));
    },
    onSettled: () => { qc.invalidateQueries({ queryKey: ["invitation-claim", token] }); qc.invalidateQueries({ queryKey: ["my-invitations"] }); },
  });
  const state = q.data;
  if (!state || state === "none" || state === "taken") return null;
  return (
    <section aria-live="polite" className="rounded-2xl border border-border bg-card/40 p-5 text-sm">
      {state === "signed_out" && <>
        <p className="text-ivory">{t("save.signedOut")}</p>
        <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/auth/login">{t("save.login")}</Link></Button>
      </>}
      {state === "free" && <>
        <p className="text-ivory">{t("save.free")}</p>
        <Button variant="outline" size="sm" className="mt-3" disabled={save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <BookmarkPlus aria-hidden />} {t("save.button")}
        </Button>
        {save.isError && <p role="alert" className="mt-2 text-destructive-foreground">{t("save.error")}</p>}
      </>}
      {state === "mine" && <p className="flex flex-wrap items-center gap-2 text-ivory">
        <BookmarkCheck className="size-4 text-champagne" aria-hidden /> {t("save.saved")}
        <Link to="/app/invitations" className="text-champagne underline underline-offset-4">{t("save.open")}</Link>
      </p>}
    </section>
  );
}
