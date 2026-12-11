import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Mail, MapPin, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Countdown } from "@/design-system/components/Countdown";
import { formatInZone } from "@/lib/datetime";
import { myInvitationsQuery, type MyInvitation } from "./api";

const CHOICES = ["yes", "maybe", "no"] as const;

export function MyInvitationsPage() {
  const { t } = useTranslation("myInvitations");
  const { data } = useSuspenseQuery(myInvitationsQuery());
  const now = Date.now();
  const upcoming = data.filter((i) => new Date(i.starts_at).getTime() >= now);
  const past = data.filter((i) => new Date(i.starts_at).getTime() < now).reverse();
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="text-3xl text-ivory sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
      </header>
      {data.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-border p-6 text-center">
          <Mail className="mx-auto size-8 text-champagne" aria-hidden />
          <h2 className="mt-3 text-xl text-ivory">{t("emptyTitle")}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{t("emptyBody")}</p>
        </section>
      ) : <>
        {upcoming.length > 0 && <section className="space-y-4">{upcoming.map((i) => <Item key={i.guest_id} inv={i} />)}</section>}
        {past.length > 0 && <section className="space-y-4" aria-labelledby="past-title">
          <h2 id="past-title" className="text-xl text-ivory">{t("past")}</h2>
          {past.map((i) => <Item key={i.guest_id} inv={i} past />)}
        </section>}
      </>}
    </div>
  );
}

function Item({ inv, past = false }: { inv: MyInvitation; past?: boolean }) {
  const { t, i18n } = useTranslation("myInvitations");
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: ["my-invitations"] });
  const rsvp = useMutation({
    mutationFn: async (status: string) => {
      const { data, error } = await supabase.rpc("my_rsvp", { _guest_id: inv.guest_id, _status: status });
      if (error || data !== "ok") throw error ?? new Error(String(data));
    },
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: async () => { const { error } = await supabase.rpc("unclaim_invitation", { _guest_id: inv.guest_id }); if (error) throw error; },
    onSettled: refresh,
  });
  const Icon = inv.location_kind === "virtual" ? Video : MapPin;
  return (
    <article className="rounded-2xl border border-border bg-card/60 p-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h3 className="text-xl text-ivory">{inv.title}</h3>
          <p className="mt-1 text-sm text-ivory/90">{formatInZone(inv.starts_at, inv.timezone, i18n.language)}</p>
          {(inv.location_text || inv.location_kind === "virtual") && <p className="mt-1 flex items-start gap-2 text-sm text-muted-foreground"><Icon className="mt-0.5 size-4 shrink-0 text-champagne" aria-hidden /><span className="min-w-0 break-words">{inv.location_text || t("online")}</span></p>}
        </div>
        <span className="shrink-0 rounded-full border border-champagne/40 px-3 py-1 text-xs text-champagne">{t(`status.${inv.status}`)}</span>
      </div>
      {!past && <Countdown target={new Date(inv.starts_at)} className="mt-4" />}
      {!past && <div className="mt-4" role="group" aria-label={t("answer")}>
        <p className="text-sm text-muted-foreground">{t("answer")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {CHOICES.map((c) => (
            <Button key={c} size="sm" variant={inv.status === c ? "default" : "outline"} aria-pressed={inv.status === c} disabled={rsvp.isPending} onClick={() => rsvp.mutate(c)}>{t(`choice.${c}`)}</Button>
          ))}
        </div>
        {rsvp.isError && <p role="alert" className="mt-2 text-sm text-destructive-foreground">{t("error")}</p>}
        <p className="mt-2 text-xs text-muted-foreground">{t("details")}</p>
      </div>}
      <Button variant="ghost" size="sm" className="mt-3 px-0 text-muted-foreground" disabled={remove.isPending} onClick={() => remove.mutate()}>{t("remove")}</Button>
    </article>
  );
}
