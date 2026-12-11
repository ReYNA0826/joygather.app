import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { notificationsQuery, notificationText, unreadCount, type AppNotification } from "./api";

export function NotificationsPage() {
  const { t, i18n } = useTranslation("notifications");
  const qc = useQueryClient();
  const { data } = useSuspenseQuery(notificationsQuery());
  const markRead = useMutation({
    mutationFn: async (ids: string[] | "all") => {
      let q = supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
      if (ids !== "all") q = q.in("id", ids);
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const unread = unreadCount(data);
  const fmt = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium", timeStyle: "short" });
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="grid gap-3 sm:flex sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl text-ivory sm:text-4xl">{t("title")}</h1>
          <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
        </div>
        {unread > 0 && <Button variant="outline" size="sm" className="w-fit shrink-0" disabled={markRead.isPending} onClick={() => markRead.mutate("all")}>{t("markAll")}</Button>}
      </header>
      {data.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-border p-6 text-center">
          <Bell className="mx-auto size-8 text-champagne" aria-hidden />
          <p className="mt-3 text-muted-foreground">{t("empty")}</p>
        </section>
      ) : (
        <ul className="space-y-2">
          {data.map((n) => {
            const { key, values } = notificationText(n);
            const vals = { ...values, author: values["author"] || t("someone") };
            return (
              <li key={n.id} className={"rounded-xl border p-4 " + (n.read_at ? "border-border bg-card/30" : "border-champagne/50 bg-card/70")}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    {!n.read_at && <span className="mb-1 inline-block rounded-full bg-champagne px-2 py-0.5 text-[11px] font-semibold text-emerald-deep">{t("unread")}</span>}
                    <p className="break-words text-ivory">{t(key, vals)}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{fmt.format(new Date(n.created_at))}</p>
                  </div>
                  <Target n={n} onOpen={() => { if (!n.read_at) markRead.mutate([n.id]); }} label={t("open")} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Target({ n, onOpen, label }: { n: AppNotification; onOpen: () => void; label: string }) {
  const cls = "shrink-0 text-sm text-champagne underline-offset-4 hover:underline";
  if (n.santa_group_id) return <Link to="/app/secret-santa/$id" params={{ id: n.santa_group_id }} onClick={onOpen} className={cls}>{label}</Link>;
  if (!n.celebration_id) return null;
  if (n.kind === "rsvp") return <Link to="/app/celebrations/$id" params={{ id: n.celebration_id }} onClick={onOpen} className={cls}>{label}</Link>;
  if (n.kind === "memory") return <Link to="/app/memories/$id" params={{ id: n.celebration_id }} onClick={onOpen} className={cls}>{label}</Link>;
  return <Link to="/app/invitations" onClick={onOpen} className={cls}>{label}</Link>;
}
