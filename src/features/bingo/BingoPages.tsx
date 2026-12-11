import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Check, Loader2, MonitorPlay, Plus, Trash2, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SharePanel } from "@/features/sharing/SharePanel";
import { useConfetti } from "@/design-system/effects/confetti";
import { publicUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import { SYMBOLS } from "./symbols";
import { FREE_CELL } from "./rules";
import { bingoGamesQuery, claimBingo, createBingo, deleteBingo, hostStep, joinBingo, lookupBingo, markCell,
  readSeat, saveSeat, useHostState, usePlayerState, useScreenState, type BingoSnapshot } from "./api";

const panel = "border-b border-border pb-6";
function ErrorMessage({ code }: { code: string | null }) {
  const { t } = useTranslation("bingo");
  return code ? <p role="alert" className="text-sm text-destructive">{t(`errors.${code}`, { defaultValue: t("errors.generic") })}</p> : null;
}
function Loading() { const { t } = useTranslation("bingo"); return <p role="status" className="flex items-center gap-2 p-6 text-muted-foreground"><Loader2 className="size-5 animate-spin" />{t("loading")}</p>; }
function Picture({ id, big = false }: { id: number; big?: boolean }) {
  const { t } = useTranslation("bingo");
  const Icon = SYMBOLS[id];
  return <span className="flex w-full min-w-0 flex-col items-center justify-center gap-1 whitespace-normal">
    {Icon && <Icon aria-hidden className={big ? "size-24 text-champagne sm:size-32" : "size-6 shrink-0 text-current"} strokeWidth={1.5} />}
    <span className={cn("w-full max-w-full break-words text-center", big ? "mt-3 text-2xl" : "text-[10px] leading-tight sm:text-xs")}>{t(`symbols.${id}`)}</span>
  </span>;
}
function Called({ s, big = false }: { s: BingoSnapshot; big?: boolean }) {
  const { t } = useTranslation("bingo");
  const last = s.drawn.at(-1);
  return <section aria-label={t("called")} aria-live="polite" className="py-6 text-center">
    <h2 className="mb-4 text-sm uppercase text-muted-foreground">{t("called")}</h2>
    {last == null ? <p className="text-muted-foreground">{t("noneCalled")}</p> : <Picture id={last} big={big} />}
  </section>;
}
function History({ s }: { s: BingoSnapshot }) {
  const { t } = useTranslation("bingo");
  return <section className="space-y-3"><h2 className="text-lg">{t("history", { n: s.drawn.length })}</h2>
    <ul className="grid grid-cols-5 gap-2 sm:grid-cols-8">{[...s.drawn].reverse().map((id) => <li key={id} className="flex min-h-16 items-center justify-center rounded-md border border-border bg-card p-1"><Picture id={id} /></li>)}</ul>
  </section>;
}
function Winners({ s }: { s: BingoSnapshot }) {
  const { t } = useTranslation("bingo");
  const winners = s.players.filter((p) => p.rank !== null);
  return <section className="space-y-3"><h2 className="flex items-center gap-2 text-xl"><Trophy className="size-5 text-champagne" />{t("winners")}</h2>
    {winners.length === 0 && <p className="text-muted-foreground">{t("noWinners")}</p>}
    <ol className="space-y-2">{winners.map((p) => <li key={p.id} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-2 border-b border-border py-2"><span className="text-champagne">{p.rank}</span><span className="break-words">{p.name}</span></li>)}</ol>
  </section>;
}
export function BingoListPage() {
  const { t } = useTranslation("bingo"); const qc = useQueryClient(); const navigate = useNavigate();
  const { data: games } = useSuspenseQuery(bingoGamesQuery());
  const [name, setName] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (!name.trim() || name.trim().length > 100) return setError("gameName");
    setBusy(true); setError(null);
    try { const id = await createBingo(name.trim()); await qc.invalidateQueries({ queryKey: ["bg-games"] }); await navigate({ to: "/app/bingo/$id", params: { id } }); }
    catch { setError("generic"); } finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    if (!confirm(t("deleteConfirm"))) return;
    setBusy(true); setError(null);
    try { await deleteBingo(id); await qc.invalidateQueries({ queryKey: ["bg-games"] }); }
    catch { setError("generic"); } finally { setBusy(false); }
  };
  return <div className="space-y-8 text-foreground"><header><h1 className="text-3xl sm:text-4xl">{t("title")}</h1><p className="mt-2 text-muted-foreground">{t("description")}</p></header>
    <form onSubmit={(e) => void submit(e)} className={cn(panel, "space-y-4")}><h2 className="text-xl">{t("new")}</h2>
      <div><Label htmlFor="bg-name">{t("name")}</Label><Input id="bg-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} className="mt-2 h-12" /></div>
      <Button type="submit" disabled={busy} className="h-12"><Plus />{t("create")}</Button><ErrorMessage code={error} />
    </form>
    <section className="space-y-3"><h2 className="text-xl">{t("mine")}</h2>{games.length === 0 && <p className="text-muted-foreground">{t("empty")}</p>}
      <ul className="space-y-3">{games.map((g) => <li key={g.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-card p-4">
        <Link to="/app/bingo/$id" params={{ id: g.id }} className="min-w-0"><h3 className="truncate text-xl">{g.name}</h3><p className="text-sm text-muted-foreground">{t(`status.${g.status}`)} · {g.join_code}</p></Link>
        <Button size="icon" variant="ghost" aria-label={t("delete")} disabled={busy} onClick={() => void remove(g.id)}><Trash2 /></Button>
      </li>)}</ul>
    </section>
  </div>;
}
export function BingoHostPage({ id }: { id: string }) {
  const { t } = useTranslation("bingo"); const q = useHostState(id); const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  const step = async (action: "start" | "draw" | "end") => {
    if (!q.data) return; if (action === "end" && !confirm(t("finishConfirm"))) return;
    setBusy(true); setError(null);
    try { const r = await hostStep(id, action, q.data.version); if (r !== "ok") setError(r); } catch { setError("generic"); }
    finally { await q.refetch(); setBusy(false); }
  };
  if (q.isPending) return <Loading />;
  if (!q.data) return <div><ErrorMessage code={q.isError ? "generic" : "not_found"} /><Button onClick={() => void q.refetch()}>{t("retry")}</Button></div>;
  const s = q.data; const url = publicUrl(`/bingo/join?code=${s.join_code ?? ""}`);
  return <div className="space-y-6 text-foreground"><header><Link to="/app/bingo" className="text-sm text-champagne">← {t("title")}</Link><h1 className="mt-2 break-words text-3xl">{s.name}</h1><p className="text-muted-foreground">{t(`status.${s.status}`)}</p></header>
    {s.status === "lobby" && <section className={cn(panel, "space-y-3")}><p className="text-muted-foreground">{t("code")}</p><p data-testid="bingo-code" className="font-display text-4xl text-champagne">{s.join_code}</p>
      <SharePanel title={t("share")} url={url} message={t("shareMsg", { name: s.name, code: s.join_code, url })} subject={s.name} qr qrFileName={`bingo-${s.join_code}.png`} />
    </section>}
    {s.screen_code && <Button asChild variant="outline"><Link to="/bingo/screen/$code" params={{ code: s.screen_code }} target="_blank"><MonitorPlay />{t("screen")}</Link></Button>}
    {s.status !== "lobby" && <Called s={s} big />}
    <div className="flex flex-wrap gap-3">
      {s.status === "lobby" && <Button disabled={busy || s.players.length === 0} onClick={() => void step("start")} className="h-12">{t("start")}</Button>}
      {s.status === "playing" && <Button disabled={busy || s.drawn.length >= s.deck_size} onClick={() => void step("draw")} className="h-12">{t("draw")}</Button>}
      {s.status !== "finished" && <Button disabled={busy} variant="outline" onClick={() => void step("end")} className="h-12">{t("finish")}</Button>}
    </div><ErrorMessage code={error ?? (q.isError ? "generic" : null)} />
    <Winners s={s} />
    <section className={cn(panel, "space-y-3")}><h2 className="text-xl">{t("players", { n: s.players.length })}</h2><ul className="flex flex-wrap gap-2">{s.players.map((p) => <li key={p.id} className="max-w-full break-words rounded-md border border-border px-3 py-2">{p.name}</li>)}</ul></section>
    <History s={s} />
  </div>;
}
export function BingoJoinPage({ initialCode }: { initialCode: string }) {
  const { t } = useTranslation("bingo"); const navigate = useNavigate(); const [code, setCode] = useState(initialCode.toUpperCase().slice(0, 6)); const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (!/^[A-Z0-9]{6}$/.test(code.trim())) return setError("code");
    setBusy(true); setError(null);
    try {
      const existing = await lookupBingo(code);
      if (existing && readSeat(existing.id)) { await navigate({ to: "/bingo/play/$gameId", params: { gameId: existing.id } }); return; }
      if (!name.trim() || name.trim().length > 40) { setError("name"); return; }
      // Check local storage before creating a seat to avoid leaving an unusable player.
      try { localStorage.setItem("jg-bg-check", "1"); localStorage.removeItem("jg-bg-check"); } catch { setError("storage"); return; }
      const r = await joinBingo(code.trim(), name.trim());
      if (!r.game_id || !r.token || r.error) { setError(r.error ?? "generic"); return; }
      if (!saveSeat(r.game_id, r.token)) { setError("storage"); return; }
      await navigate({ to: "/bingo/play/$gameId", params: { gameId: r.game_id } });
    } catch { setError("generic"); } finally { setBusy(false); }
  };
  return <main className="mx-auto min-h-screen max-w-md px-4 py-10 text-foreground"><h1 className="text-3xl">{t("join")}</h1><p className="mt-3 text-muted-foreground">{t("help")}</p>
    <form onSubmit={(e) => void submit(e)} className="mt-6 space-y-5"><div><Label htmlFor="bg-code">{t("code")}</Label><Input id="bg-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))} autoComplete="off" className="mt-2 h-12 text-center text-xl" /></div>
      <div><Label htmlFor="bg-player">{t("playerName")}</Label><Input id="bg-player" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} className="mt-2 h-12" /></div><ErrorMessage code={error} />
      <Button type="submit" disabled={busy} className="h-12 w-full">{busy && <Loader2 className="animate-spin" />}{t("enter")}</Button>
    </form>
  </main>;
}
export function BingoPlayPage({ gameId }: { gameId: string }) {
  const { t } = useTranslation("bingo"); const [token, setToken] = useState<string | null>(null); const [checked, setChecked] = useState(false);
  useEffect(() => { setToken(readSeat(gameId)); setChecked(true); }, [gameId]);
  const q = usePlayerState(token);
  if (!checked || (token && q.isPending)) return <Loading />;
  if (!token || q.data === null) return <main className="mx-auto max-w-md space-y-5 px-4 py-10"><p>{t("noSeat")}</p><Button asChild><Link to="/bingo/join">{t("join")}</Link></Button></main>;
  if (!q.data) return <div className="p-6"><ErrorMessage code="generic" /><Button onClick={() => void q.refetch()}>{t("retry")}</Button></div>;
  return <Play s={q.data} token={token} refresh={() => q.refetch()} disconnected={q.isError} />;
}
function Play({ s, token, refresh, disconnected }: { s: BingoSnapshot; token: string; refresh: () => Promise<unknown>; disconnected: boolean }) {
  const { t } = useTranslation("bingo"); const fire = useConfetti(); const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null); const rank = useRef(s.me?.rank);
  useEffect(() => { if (!rank.current && s.me?.rank) fire(); rank.current = s.me?.rank; }, [s.me?.rank, fire]);
  const action = async (cell?: number) => {
    setBusy(true); setError(null);
    try { const r = cell == null ? await claimBingo(token) : await markCell(token, cell); if (r !== "ok" && r !== "already") setError(r); }
    catch { setError("generic"); } finally { await refresh(); setBusy(false); }
  };
  const me = s.me;
  return <main className="mx-auto min-h-screen max-w-lg space-y-5 px-4 py-6 text-foreground"><header><p className="text-muted-foreground">{s.name}</p><h1 className="mt-1 break-words text-2xl">{me?.name}</h1><p className="text-sm text-muted-foreground">{t(`status.${s.status}`)}</p></header>
    {s.status === "lobby" ? <p role="status" className="border-y border-border py-5 text-center">{t("waiting")}</p> : <Called s={s} />}
    {me && <section aria-label={t("card")} className="space-y-3"><h2 className="text-xl">{t("card")}</h2><div className="grid grid-cols-5 gap-1.5" data-testid="bingo-card">
      {me.card.map((id, cell) => {
        const marked = cell === FREE_CELL || me.marks.includes(cell); const available = s.drawn.includes(id);
        return <Button key={cell} type="button" variant={marked ? "default" : "outline"} aria-pressed={marked} aria-label={cell === FREE_CELL ? t("free") : t(`symbols.${id}`)}
          data-cell={cell} data-picture={id} disabled={cell === FREE_CELL || busy || disconnected || s.status !== "playing" || me.rank != null || !available} onClick={() => void action(cell)}
          className={cn("relative h-auto min-h-16 w-full min-w-0 aspect-square flex-col gap-0 whitespace-normal rounded-md p-1 disabled:opacity-100", !marked && !available && "text-muted-foreground", available && !marked && "border-champagne text-champagne")}>
          {cell === FREE_CELL ? <><StarFree /><span className="text-[10px] sm:text-xs">{t("free")}</span></> : <Picture id={id} />}
          {marked && cell !== FREE_CELL && <Check aria-hidden className="absolute right-0.5 top-0.5 size-3" />}
        </Button>;
      })}
    </div></section>}
    {me?.rank ? <p role="status" className="border-y border-champagne py-4 text-center text-xl text-champagne">{t("confirmed", { n: me.rank })}</p> : s.status === "playing" && <Button className="h-12 w-full" disabled={busy || disconnected} onClick={() => void action()}><Trophy />{t("claim")}</Button>}
    <ErrorMessage code={disconnected ? "generic" : error} />
    {disconnected && <Button variant="outline" onClick={() => void refresh()}>{t("retry")}</Button>}
    {s.status === "finished" && <Winners s={s} />}<History s={s} />
  </main>;
}
function StarFree() { const Icon = SYMBOLS[2]; return Icon ? <Icon aria-hidden className="size-6" /> : null; }
export function BingoScreenPage({ code }: { code: string }) {
  const { t } = useTranslation("bingo"); const q = useScreenState(code);
  if (q.isPending) return <Loading />;
  if (!q.data) return <div className="p-8"><ErrorMessage code={q.isError ? "generic" : "not_found"} /><Button onClick={() => void q.refetch()}>{t("retry")}</Button></div>;
  const s = q.data;
  return <main className="min-h-screen space-y-8 bg-background p-5 text-foreground sm:p-10"><header><h1 className="break-words text-3xl text-champagne">{s.name}</h1><p className="text-muted-foreground">{t(`status.${s.status}`)}</p></header>
    {s.status === "lobby" && <section className="space-y-4"><h2 className="text-2xl">{t("joinScreen")}</h2><p className="break-all text-muted-foreground">{publicUrl("/bingo/join")}</p><p className="font-display text-6xl text-champagne">{s.join_code}</p><p>{t("players", { n: s.players.length })}</p><ul className="flex flex-wrap gap-3">{s.players.map((p) => <li key={p.id} className="break-words">{p.name}</li>)}</ul></section>}
    {s.status !== "lobby" && <div className="grid gap-8 lg:grid-cols-2"><Called s={s} big /><Winners s={s} /></div>}
    <ErrorMessage code={q.isError ? "generic" : null} /><History s={s} />
  </main>;
}
