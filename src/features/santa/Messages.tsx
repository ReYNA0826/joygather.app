import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Flag, Loader2, MessageCircleHeart, Send, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { controlCls } from "@/features/celebrations/fields";
import { cn } from "@/lib/utils";
import { MESSAGE_MAX, inboxQuery, messageProblem, modQueueQuery, amModeratorQuery, sentQuery, useModerate, useReportMessage, useSendMessage } from "./messages";

const card = "rounded-2xl border border-border bg-card/50 p-5";
const errCls = "text-sm text-[hsl(0_85%_75%)]";

export function SantaMessages({ groupId }: { groupId: string }) {
  const { t } = useTranslation("santa");
  const sent = useQuery(sentQuery(groupId));
  const inbox = useQuery(inboxQuery(groupId));
  const send = useSendMessage(groupId);
  const report = useReportMessage(groupId);
  const [body, setBody] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setOk(false);
    const problem = messageProblem(body);
    if (problem) { setError(problem); return; }
    setError(null);
    try {
      const r = await send.mutateAsync({ body, key });
      if (r.error) { setError(r.error); return; }
      setBody(""); setKey(crypto.randomUUID()); setOk(true);
    } catch { setError("network"); }
  }
  return (
    <section className={card} aria-labelledby="msg-h">
      <h2 id="msg-h" className="flex items-center gap-2 text-lg text-ivory"><MessageCircleHeart className="size-5 text-champagne" aria-hidden /> {t("messages.title")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("messages.intro")}</p>
      <form onSubmit={submit} className="mt-4 space-y-2">
        <Label htmlFor="msg-body">{t("messages.label")}</Label>
        <textarea id="msg-body" value={body} maxLength={MESSAGE_MAX} rows={3} onChange={(e) => setBody(e.target.value)} className={cn(controlCls, "min-h-24 py-2")} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{body.trim().length}/{MESSAGE_MAX}</span>
          <Button type="submit" disabled={send.isPending}>{send.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />} {t("messages.send")}</Button>
        </div>
        {error && <p role="alert" className={errCls}>{t(`messages.errors.${error}`)}</p>}
        {ok && <p role="status" className="text-sm text-champagne">{t("messages.sentOk")}</p>}
      </form>
      {(sent.data?.length ?? 0) > 0 && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-ivory">{t("messages.mine")}</h3>
          <ul className="mt-2 space-y-2">{sent.data!.map((m) => (
            <li key={m.id} className="rounded-xl border border-border p-3 text-sm">
              <p className="whitespace-pre-wrap break-words text-ivory/90">{m.body}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t(`messages.status.${m.status}`)}</p>
            </li>))}</ul>
        </div>
      )}
      <div className="mt-5">
        <h3 className="text-sm font-semibold text-ivory">{t("messages.inbox")}</h3>
        {inbox.isError && <p role="alert" className={errCls}>{t("messages.errors.network")}</p>}
        {inbox.data?.length === 0 && <p className="mt-1 text-sm text-muted-foreground">{t("messages.inboxEmpty")}</p>}
        <ul className="mt-2 space-y-2">{inbox.data?.map((m) => (
          <li key={m.id} className="rounded-xl border border-champagne/30 p-3 text-sm">
            <p className="whitespace-pre-wrap break-words text-ivory">{m.body}</p>
            <Button variant="ghost" size="sm" className="mt-1" disabled={report.isPending} onClick={() => report.mutate(m.id)}><Flag aria-hidden /> {t("messages.report")}</Button>
          </li>))}</ul>
      </div>
    </section>
  );
}

/** Moderators only: bounded queue, no names, never their own conversations (server-filtered). */
export function SantaModerationQueue() {
  const { t } = useTranslation("santa");
  const me = useQuery(amModeratorQuery());
  const [after, setAfter] = useState<string | null>(null);
  const queue = useQuery(modQueueQuery(me.data === true, after));
  const act = useModerate();
  const [notice, setNotice] = useState<string | null>(null);
  if (me.data !== true) return null;
  const items = queue.data ?? [];
  return (
    <section className={card} aria-labelledby="mod-h">
      <h2 id="mod-h" className="flex items-center gap-2 text-lg text-ivory"><ShieldCheck className="size-5 text-champagne" aria-hidden /> {t("moderation.title")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("moderation.intro")}</p>
      {queue.isPending && <p role="status" className="mt-3 text-sm text-muted-foreground">{t("loading")}</p>}
      {queue.isError && <p role="alert" className={errCls}>{t("messages.errors.network")}</p>}
      {queue.data && items.length === 0 && <p className="mt-3 text-sm text-muted-foreground">{t("moderation.empty")}</p>}
      {notice && <p role="status" className="mt-3 text-sm text-champagne">{t(`moderation.result.${notice}`)}</p>}
      <ul className="mt-3 space-y-3">{items.map((m) => (
        <li key={m.id} className="rounded-xl border border-border p-3">
          <p className="text-xs text-muted-foreground">{t(`moderation.kind.${m.status}`)}</p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-ivory">{m.body}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["approve", "reject", "hide"] as const).map((a) => (
              <Button key={a} size="sm" variant={a === "approve" ? "default" : "outline"} disabled={act.isPending}
                onClick={async () => { try { setNotice(await act.mutateAsync({ id: m.id, action: a, version: m.version })); } catch { setNotice("error"); } }}>
                {t(`moderation.${a}`)}
              </Button>))}
          </div>
        </li>))}</ul>
      <div className="mt-3 flex gap-2">
        {after && <Button size="sm" variant="ghost" onClick={() => setAfter(null)}>{t("moderation.first")}</Button>}
        {items.length === 25 && <Button size="sm" variant="ghost" onClick={() => setAfter(items[items.length - 1]!.created_at)}>{t("moderation.next")}</Button>}
      </div>
    </section>
  );
}
