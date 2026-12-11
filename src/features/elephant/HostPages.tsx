import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { cleanDeletedPhotos } from "@/lib/cleanup.functions";
import { useTranslation } from "react-i18next";
import { ArrowDown, ArrowLeft, ArrowUp, Gift, KeyRound, Loader2, Monitor, Pause, Play, Plus, SkipForward, Square, Trash2, UserMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useLocalizedMeta } from "@/app/language";
import { Confirm } from "@/features/celebrations/Confirm";
import { controlCls } from "@/features/celebrations/fields";
import { SharePanel } from "@/features/sharing/SharePanel";
import { JoinGuide } from "@/features/sharing/JoinGuide";
import { confirmedRow } from "@/lib/confirmed-write";
import { publicUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import { SeasonHero } from "@/design-system/components/SeasonHero";
import { FeatureArt } from "@/design-system/components/FeatureArt";
import { ModePicker, TwistPanel } from "./Variants";
import { createGame, gamesQuery, hostAction, hostRemove, hostSeatLink, hostSetOrder, hostSkip, useHostState, type HostAction, type LiveSnapshot } from "./api";
import { parseCreate } from "./schema";
import { GiftBoard, StealHistory, Summary, TimerBadge, eventText, nameOf, useRemaining } from "./Board";

const errCls = "text-sm text-destructive";
const card = "host-surface rounded-lg border border-border p-5";

/* ---------------- List + create ---------------- */
export function ElephantListPage() {
  const { t } = useTranslation("elephant");
  useLocalizedMeta(`${t("title")} · JoyGather`, t("intro"));
  const games = useQuery(gamesQuery());
  const [creating, setCreating] = useState(false);
  const list = games.data ?? [];
  return (
    <div className="space-y-6">
      <SeasonHero compact title={t("title")} subtitle={t("intro")}>
        {!creating && <Button onClick={() => setCreating(true)} className="min-h-11"><Plus aria-hidden />{t("create.open")}</Button>}
      </SeasonHero>
      <JoinGuide />
      {creating && <CreateGame onCancel={() => setCreating(false)} />}
      {games.isPending ? <p role="status" className="text-muted-foreground">{t("loading")}</p>
        : games.isError ? <p role="alert" className={errCls}>{t("host.errors.generic")}</p>
        : list.length === 0 ? (
          <div className="games-welcome p-8 text-center">
            <FeatureArt kind="games" className="mx-auto w-48" /><p className="mt-3 text-ivory">{t("empty.title")}</p><p className="mt-1 text-sm text-muted-foreground">{t("empty.body")}</p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {list.map((g) => (
              <li key={g.id}><Link to="/app/white-elephant/$id" params={{ id: g.id }} className="block rounded-lg border border-border bg-midnight p-5 hover:border-champagne/60 focus-visible:outline-2 focus-visible:outline-champagne">
                <p className="text-lg text-ivory">{g.name}</p>
                <p className="text-sm text-muted-foreground">{t(`status.${g.status}`)} · {t("host.code")}: <span className="font-mono text-champagne">{g.join_code}</span></p>
              </Link></li>
            ))}
          </ul>
        )}
    </div>
  );
}

function CreateGame({ onCancel }: { onCancel: () => void }) {
  const { t } = useTranslation("elephant");
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [f, setF] = useState<Record<string, string | boolean>>({ name: "", bmin: "", bmax: "", currency: "USD", players: "8", gifts: "8", steals: "2", seconds: "60", final: true, order: "random" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const r = parseCreate(f);
    if ("error" in r) return setError(r.error);
    setBusy(true); setError(null);
    try {
      const id = await createGame(r.value);
      await qc.invalidateQueries({ queryKey: ["we-games"] });
      await navigate({ to: "/app/white-elephant/$id", params: { id } });
    } catch { setError("save"); } finally { setBusy(false); }
  };
  const num = (k: string, label: string, hint?: string) => (
    <div><Label htmlFor={`we-${k}`}>{label}</Label><Input id={`we-${k}`} inputMode="numeric" value={String(f[k])} onChange={set(k)} className="mt-1 h-11" aria-describedby={hint ? `we-${k}-h` : undefined} />{hint && <p id={`we-${k}-h`} className="mt-1 text-xs text-muted-foreground">{hint}</p>}</div>
  );
  return (
    <form onSubmit={(e) => void submit(e)} noValidate className={cn(card, "space-y-4")} aria-labelledby="we-create">
      <h2 id="we-create" className="text-xl text-ivory">{t("create.title")}</h2>
      <div><Label htmlFor="we-name">{t("create.name")}</Label><Input id="we-name" value={String(f["name"])} onChange={set("name")} maxLength={100} placeholder={t("create.namePh")} className="mt-1 h-11" /></div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div><Label htmlFor="we-bmin">{t("create.budgetMin")}</Label><Input id="we-bmin" inputMode="decimal" value={String(f["bmin"])} onChange={set("bmin")} className="mt-1 h-11" /></div>
        <div><Label htmlFor="we-bmax">{t("create.budgetMax")}</Label><Input id="we-bmax" inputMode="decimal" value={String(f["bmax"])} onChange={set("bmax")} className="mt-1 h-11" /></div>
        <div><Label htmlFor="we-cur">{t("create.currency")}</Label><select id="we-cur" value={String(f["currency"])} onChange={set("currency")} className={cn(controlCls, "mt-1")}>{["USD", "EUR", "MXN", "COP", "ARS", "CLP", "PEN", "GTQ", "DOP", "CAD", "GBP"].map((c) => <option key={c}>{c}</option>)}</select></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{num("players", t("create.players"))}{num("gifts", t("create.gifts"), t("create.giftsHint"))}</div>
      <fieldset className="space-y-4"><legend className="text-lg text-ivory">{t("create.rules")}</legend>
        <div className="grid gap-4 sm:grid-cols-2">{num("steals", t("create.steals"))}{num("seconds", t("create.timer"))}</div>
        <label className="flex min-h-11 items-center gap-3 text-ivory"><input type="checkbox" checked={f["final"] === true} onChange={(e) => setF((p) => ({ ...p, final: e.target.checked }))} className="size-5 accent-[hsl(var(--champagne))]" />{t("create.finalSwap")}</label>
        <div role="radiogroup" aria-label={t("create.order")} className="flex flex-wrap gap-4 text-ivory">
          <span className="w-full text-sm text-muted-foreground">{t("create.order")}</span>
          {(["random", "manual"] as const).map((o) => <label key={o} className="flex min-h-11 items-center gap-2"><input type="radio" name="we-order" checked={f["order"] === o} onChange={() => setF((p) => ({ ...p, order: o }))} className="size-5" />{t(o === "random" ? "create.orderRandom" : "create.orderManual")}</label>)}
        </div>
      </fieldset>
      {error && <p role="alert" className={errCls}>{t(`create.errors.${error}`)}</p>}
      <div className="flex gap-2"><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden />}{t("create.submit")}</Button><Button type="button" variant="ghost" onClick={onCancel}>{t("cancel")}</Button></div>
    </form>
  );
}

/* ---------------- Host control room ---------------- */
export function ElephantHostPage({ id }: { id: string }) {
  const { t } = useTranslation("elephant");
  const q = useHostState(id);
  useLocalizedMeta(`${t("title")} · JoyGather`, t("intro"));
  if (q.isPending) return <p role="status" className="text-muted-foreground">{t("loading")}</p>;
  if (q.isError && !q.data) return <div role="alert" className="space-y-3"><p>{t("host.errors.generic")}</p><Button onClick={() => void q.refetch()} disabled={q.isFetching}>{t("retry")}</Button></div>;
  if (!q.data) return <div className="space-y-4"><p role="alert" className="text-ivory">{t("host.notFound")}</p><Button asChild variant="outline"><Link to="/app/white-elephant"><ArrowLeft aria-hidden />{t("back")}</Link></Button></div>;
  return <Host snap={q.data} />;
}

function Host({ snap }: { snap: LiveSnapshot }) {
  const clean = useServerFn(cleanDeletedPhotos);
  const { t, i18n } = useTranslation("elephant");
  const qc = useQueryClient();
  const navigate = useNavigate();
  const g = snap.game;
  const seconds = useRemaining(g, snap.offset);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [seat, setSeat] = useState<{ name: string; url: string } | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["we-host", g.id] });
  const run = async (fn: () => Promise<string>) => {
    setBusy(true); setMsg(null);
    try { const r = await fn(); if (r !== "ok") setMsg(["too_few", "too_many", "started", "stale"].includes(r) ? r : "generic"); }
    catch { setMsg("generic"); } finally { setBusy(false); await refresh(); }
  };
  const act = (fn: HostAction) => run(() => hostAction(fn, g.id));
  const joinUrl = publicUrl(`/we/join?code=${g.join_code ?? ""}`);
  const screenUrl = g.screen_code ? publicUrl(`/we/screen/${g.screen_code}?lang=${i18n.language === "en" ? "en" : "es"}`) : null;
  const deleteGame = async () => {
    setBusy(true); setMsg(null);
    try {
      confirmedRow(await supabase.from("we_games").delete().eq("id", g.id).select("id").maybeSingle(), g.id);
      await clean().catch(() => undefined);
      await qc.invalidateQueries({ queryKey: ["we-games"] });
      await navigate({ to: "/app/white-elephant" });
    } catch { setMsg("delete"); } finally { setBusy(false); }
  };
  const current = nameOf(snap.players, g.current_player_id);

  const [order, setOrder] = useState<string[]>([]);
  const ids = snap.players.map((p) => p.id).join(",");
  useEffect(() => { setOrder(snap.players.map((p) => p.id)); }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps
  const moveP = (i: number, d: -1 | 1) => setOrder((o) => { const n = [...o]; const j = i + d; if (j < 0 || j >= n.length) return o; [n[i], n[j]] = [n[j] as string, n[i] as string]; return n; });

  const newSeat = async (pid: string, name: string) => {
    const tok = await hostSeatLink(g.id, pid).catch(() => null);
    if (tok) setSeat({ name, url: publicUrl(`/we/rejoin/${tok}`) }); else setMsg("generic");
  };

  return (
    <div className="space-y-6">
      <Link to="/app/white-elephant" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-ivory"><ArrowLeft className="size-4" aria-hidden />{t("title")}</Link>
      <header className="host-title grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">{t(`status.${g.status}`)}</p>
          <h1 className="break-words text-3xl text-ivory">{g.name}</h1>
          <p className="text-sm text-muted-foreground">{t("host.rulesSummary", { steals: g.max_steals, seconds: g.turn_seconds, swap: g.final_swap ? t("host.yes") : t("host.no") })}</p>
        </div>
        <TimerBadge seconds={seconds} total={g.turn_seconds} />
      </header>

      <section className={cn(card, "space-y-3")} aria-live="polite">
        {g.status !== "lobby" && g.status !== "finished" && <p className="text-xl text-ivory">{g.status === "final_swap" ? t("play.finalOf", { name: current }) : g.status === "paused" ? t("play.paused") : t("play.turnOf", { name: current })}</p>}
        <div className="flex flex-wrap gap-2">
          {g.status === "lobby" && <Button disabled={busy} onClick={() => void act("we_start")}><Play aria-hidden />{t("host.start")}</Button>}
          {(g.status === "playing" || g.status === "final_swap") && <Button variant="outline" className="bg-transparent" disabled={busy} onClick={() => void act("we_pause")}><Pause aria-hidden />{t("host.pause")}</Button>}
          {g.status === "paused" && <Button disabled={busy} onClick={() => void act("we_resume")}><Play aria-hidden />{t("host.resume")}</Button>}
          {(g.status === "playing" || g.status === "final_swap") && g.current_player_id && (
            <Button variant="outline" className="bg-transparent" disabled={busy} onClick={() => void run(() => hostSkip(g.id, g.version))} aria-describedby="we-skip-hint"><SkipForward aria-hidden />{t("host.skip", { name: current })}</Button>
          )}
          {g.status !== "finished" && g.status !== "lobby" && <Confirm trigger={<Button variant="outline" className="bg-transparent" disabled={busy}><Square aria-hidden />{t("host.end")}</Button>} title={t("host.end")} body={t("host.endConfirm")} action={t("host.end")} onConfirm={() => void act("we_end")} />}
        </div>
        {(g.status === "playing" || g.status === "final_swap") && <p id="we-skip-hint" className="text-xs text-muted-foreground">{t("host.skipHint")}</p>}
        {msg && <p role="alert" className={errCls}>{msg === "delete" ? t("common:requests.deleteError") : t(`host.errors.${msg}`)}</p>}
      </section>

      {g.status === "lobby" && <ModePicker g={g} />}
      <TwistPanel g={g} />

      {g.status === "lobby" && g.join_code && (
        <section className={cn(card, "grid gap-5 md:grid-cols-2")}>
          <div>
            <p className="text-sm text-muted-foreground">{t("host.code")}</p>
            <p className="font-mono text-5xl tracking-[0.25em] text-champagne">{g.join_code}</p>
            <SharePanel className="mt-4" title={t("host.share")} url={joinUrl} message={t("host.shareMsg", { name: g.name, code: g.join_code })} subject={g.name} qr qrFileName={`elefante-${g.join_code}.png`} />
          </div>
          {screenUrl && <ScreenLink url={screenUrl} />}
        </section>
      )}
      {g.status !== "lobby" && screenUrl && <section className={card}><ScreenLink url={screenUrl} /></section>}

      <section className={card} aria-labelledby="we-players">
        <h2 id="we-players" className="text-lg text-ivory">{t("host.players", { count: snap.players.length, max: g.max_players })}</h2>
        {snap.players.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">{t("host.noPlayers")}</p> : (
          <ol className="mt-3 divide-y divide-border">
            {(g.status === "lobby" ? order.map((pid) => snap.players.find((p) => p.id === pid)).filter((p) => p != null) : snap.players).map((p, i) => (
              <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate text-ivory">{p.seat ?? (g.status === "lobby" ? i + 1 : "–")}. {p.name}</p>
                  <p className={cn("text-xs", p.connected ? "text-champagne" : "text-muted-foreground")}>{p.connected ? t("host.online") : t("host.offline")}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {g.status === "lobby" && <>
                    <Button size="icon" variant="ghost" className="size-11" aria-label={t("host.up", { name: p.name })} disabled={i === 0} onClick={() => moveP(i, -1)}><ArrowUp aria-hidden /></Button>
                    <Button size="icon" variant="ghost" className="size-11" aria-label={t("host.down", { name: p.name })} disabled={i === order.length - 1} onClick={() => moveP(i, 1)}><ArrowDown aria-hidden /></Button>
                    <Button size="icon" variant="ghost" className="size-11" aria-label={t("host.remove", { name: p.name })} onClick={() => void run(() => hostRemove(g.id, p.id))}><UserMinus aria-hidden /></Button>
                  </>}
                  <Button size="icon" variant="ghost" className="size-11" aria-label={t("host.seatLink", { name: p.name })} title={t("host.seatLink", { name: p.name })} onClick={() => void newSeat(p.id, p.name)}><KeyRound aria-hidden /></Button>
                </div>
              </li>
            ))}
          </ol>
        )}
        {g.status === "lobby" && snap.players.length > 1 && (
          <div className="mt-3 space-y-1">
            <p className="text-xs text-muted-foreground">{g.order_mode === "random" ? t("host.orderRandomNote") : t("host.orderSaved")}</p>
            <Button variant="outline" className="bg-transparent" disabled={busy} onClick={() => void run(() => hostSetOrder(g.id, order))}>{t("host.orderSet")}</Button>
          </div>
        )}
      </section>

      {g.status === "finished" && <Summary snap={snap} />}
      {g.status !== "lobby" && <GiftBoard snap={snap} mode="host" />}
      {g.status !== "lobby" && <StealHistory snap={snap} />}
      {g.status !== "lobby" && snap.events.length > 0 && (
        <details className={card}><summary className="cursor-pointer text-ivory">{t("play.history")} · log</summary>
          <ol className="mt-2 space-y-1 text-sm text-muted-foreground">{snap.events.map((e) => <li key={e.id}>{new Date(e.at).toLocaleTimeString(i18n.language)} — {eventText(t, e, snap)}</li>)}</ol>
        </details>
      )}

      <Confirm trigger={<Button disabled={busy} variant="ghost" className="text-destructive"><Trash2 aria-hidden />{t("host.delete")}</Button>} title={t("host.delete")} body={t("host.deleteConfirm")} action={t("host.delete")}
        onConfirm={() => void deleteGame()} />

      <Dialog open={seat != null} onOpenChange={(o) => { if (!o) setSeat(null); }}>
        <DialogContent className="border-border bg-forest">
          <DialogHeader><DialogTitle className="text-ivory">{t("host.seatLinkTitle", { name: seat?.name ?? "" })}</DialogTitle><DialogDescription>{t("host.seatLinkBody", { name: seat?.name ?? "" })}</DialogDescription></DialogHeader>
          {seat && <><p className="break-all rounded-md bg-background/50 p-2 font-mono text-xs text-ivory">{seat.url}</p><SharePanel url={seat.url} message={g.name} subject={g.name} qr qrFileName="joygather-seat.png" /></>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ScreenLink({ url }: { url: string }) {
  const { t } = useTranslation("elephant");
  return (
    <div>
      <p className="flex items-center gap-2 text-lg text-ivory"><Monitor className="size-5 text-champagne" aria-hidden />{t("host.screen")}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t("host.screenHint")}</p>
      <Button asChild className="mt-3"><a href={url} target="_blank" rel="noopener noreferrer">{t("host.openScreen")}</a></Button>
    </div>
  );
}
