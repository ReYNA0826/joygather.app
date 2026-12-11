import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Check, Loader2, MonitorPlay, Plus, Trash2, Trophy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocalizedMeta } from "@/app/language";
import { useConfetti } from "@/design-system/effects/confetti";
import { SharePanel } from "@/features/sharing/SharePanel";
import { publicUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import {
  answer, createTrivia, deleteTrivia, hostStep, joinTrivia, lookupTrivia, readSeat, saveSeat,
  triviaGamesQuery, useHostState, usePlayerState, useScreenState, type LiveTq,
} from "./api";
import { christmasPack, isValidQuestion, type TriviaQuestion } from "./questions";

const card = "rounded-2xl border border-border bg-card/50 p-5";
const errCls = "text-sm text-[hsl(0_85%_75%)]";
const LETTERS = ["A", "B", "C", "D"];
const optCls = ["bg-burgundy/80", "bg-forest", "bg-midnight", "bg-emerald-deep"];

function Spinner({ label }: { label: string }) {
  return <div className="flex min-h-[40vh] items-center justify-center"><Loader2 className="size-6 animate-spin text-champagne" aria-label={label} /></div>;
}

function useSecondsLeft(s: LiveTq | null | undefined) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(i); }, []);
  if (!s?.deadline || s.status !== "question") return null;
  return Math.max(0, Math.ceil((new Date(s.deadline).getTime() - (now + s.offset)) / 1000));
}

function Leaderboard({ s, limit = 10 }: { s: LiveTq; limit?: number }) {
  const { t } = useTranslation("trivia");
  if (s.players.length === 0) return <p className="text-muted-foreground">{t("noPlayers")}</p>;
  return (
    <ol className="space-y-2" aria-label={t("leaderboard")}>
      {s.players.slice(0, limit).map((p, i) => (
        <li key={p.id} className={cn("grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-3 py-2", i === 0 ? "bg-champagne/15" : "bg-background/40")}>
          <span className="font-display text-champagne">{i + 1}</span>
          <span className="min-w-0 truncate text-ivory">{p.name}</span>
          <span className="tabular-nums text-ivory">{p.score}</span>
        </li>
      ))}
    </ol>
  );
}

function QuestionView({ s, big = false }: { s: LiveTq; big?: boolean }) {
  const { t } = useTranslation("trivia");
  const left = useSecondsLeft(s);
  if (!s.question) return null;
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <span>{t("questionOf", { n: s.index + 1, total: s.total })}</span>
        {left !== null && <span className="tabular-nums text-champagne" aria-live="off">{t("secondsLeft", { s: left })}</span>}
      </div>
      <h2 className={cn("mt-3 text-ivory", big ? "text-4xl" : "text-2xl")}>{s.question.prompt}</h2>
      <ul className={cn("mt-5 grid gap-3", big ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2")}>
        {s.question.options.map((o, i) => (
          <li key={i} className={cn("flex items-center gap-3 rounded-xl p-4 text-ivory", optCls[i], s.correct !== null && s.correct !== i && "opacity-40", s.correct === i && "ring-2 ring-champagne")}>
            <span className="font-display text-xl text-champagne">{LETTERS[i]}</span>
            <span className={cn("min-w-0 flex-1", big && "text-2xl")}>{o}</span>
            {s.counts && <span className="tabular-nums">{s.counts[i] ?? 0}</span>}
          </li>
        ))}
      </ul>
      {s.status === "question" && <p className="mt-3 text-sm text-muted-foreground">{t("answered", { n: s.answered, total: s.players.length })}</p>}
    </div>
  );
}

/* ---------------- Host: list + create ---------------- */
export function TriviaListPage() {
  const { t, i18n } = useTranslation("trivia");
  useLocalizedMeta(`${t("title")} · JoyGather`, t("intro"));
  const navigate = useNavigate();
  const qc = useQueryClient();
  const games = useQuery(triviaGamesQuery());
  const [name, setName] = useState("");
  const [seconds, setSeconds] = useState(20);
  const [custom, setCustom] = useState<TriviaQuestion[]>([]);
  const [usePack, setUsePack] = useState(true);
  const [draft, setDraft] = useState<TriviaQuestion>({ prompt: "", options: ["", "", "", ""], correct: 0 });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const addCustom = () => {
    const q = { ...draft, options: draft.options.map((o) => o.trim()).filter(Boolean) };
    if (!isValidQuestion(q) || !draft.options[draft.correct]?.trim()) return setError("question");
    setCustom((c) => [...c, q].slice(0, 50)); setDraft({ prompt: "", options: ["", "", "", ""], correct: 0 }); setError(null);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (n.length < 1 || n.length > 100) return setError("name");
    const questions = [...(usePack ? christmasPack(i18n.language) : []), ...custom];
    if (questions.length === 0) return setError("noQuestions");
    setBusy(true); setError(null);
    try {
      const id = await createTrivia(n, seconds, questions);
      await qc.invalidateQueries({ queryKey: ["tq-games"] });
      await navigate({ to: "/app/trivia/$id", params: { id } });
    } catch { setError("generic"); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-8">
      <header><h1 className="text-3xl text-ivory sm:text-4xl">{t("title")}</h1><p className="mt-2 text-muted-foreground">{t("intro")}</p></header>
      <form onSubmit={(e) => void submit(e)} noValidate className={cn(card, "space-y-4")}>
        <h2 className="text-xl text-ivory">{t("create.title")}</h2>
        <div><Label htmlFor="tq-name">{t("create.name")}</Label><Input id="tq-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} className="mt-1 h-12" /></div>
        <div>
          <Label htmlFor="tq-sec">{t("create.seconds")}</Label>
          <select id="tq-sec" value={seconds} onChange={(e) => setSeconds(Number(e.target.value))} className="mt-1 h-12 w-full rounded-md border border-input bg-background px-3 text-ivory">
            {[10, 15, 20, 30, 45, 60].map((s) => <option key={s} value={s}>{t("create.secondsN", { s })}</option>)}
          </select>
        </div>
        <label className="flex items-start gap-3 text-ivory"><input type="checkbox" checked={usePack} onChange={(e) => setUsePack(e.target.checked)} className="mt-1 size-5" /><span>{t("create.pack")}<span className="block text-sm text-muted-foreground">{t("create.packHint")}</span></span></label>
        <fieldset className="space-y-3 rounded-xl border border-border p-4">
          <legend className="px-1 text-ivory">{t("create.own", { n: custom.length })}</legend>
          {custom.map((q, i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm"><span className="min-w-0 truncate text-ivory">{i + 1}. {q.prompt}</span>
              <Button type="button" size="icon" variant="ghost" aria-label={t("create.remove")} onClick={() => setCustom((c) => c.filter((_, j) => j !== i))}><X /></Button></div>
          ))}
          <div><Label htmlFor="tq-q">{t("create.prompt")}</Label><Input id="tq-q" value={draft.prompt} maxLength={300} onChange={(e) => setDraft({ ...draft, prompt: e.target.value })} className="mt-1" /></div>
          {draft.options.map((o, i) => (
            <div key={i} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
              <input type="radio" name="tq-correct" checked={draft.correct === i} onChange={() => setDraft({ ...draft, correct: i })} aria-label={t("create.markCorrect", { l: LETTERS[i] })} className="size-5" />
              <Input value={o} maxLength={120} placeholder={t("create.option", { l: LETTERS[i] })} aria-label={t("create.option", { l: LETTERS[i] })} onChange={(e) => setDraft({ ...draft, options: draft.options.map((x, j) => (j === i ? e.target.value : x)) })} />
            </div>
          ))}
          <p className="text-xs text-muted-foreground">{t("create.correctHint")}</p>
          <Button type="button" variant="outline" onClick={addCustom}><Plus />{t("create.add")}</Button>
        </fieldset>
        {error && <p role="alert" className={errCls}>{t(`errors.${error}`)}</p>}
        <Button type="submit" disabled={busy} className="h-12 w-full">{busy && <Loader2 className="animate-spin" />}{t("create.submit")}</Button>
      </form>

      <section className="space-y-3">
        <h2 className="text-xl text-ivory">{t("mine")}</h2>
        {games.isPending && <p role="status" className="text-muted-foreground">{t("loading")}</p>}
        {games.isError && <p role="alert" className={errCls}>{t("errors.generic")}</p>}
        {games.data?.length === 0 && <p className="text-muted-foreground">{t("none")}</p>}
        {games.data?.map((g) => (
          <div key={g.id} className={cn(card, "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3")}>
            <Link to="/app/trivia/$id" params={{ id: g.id }} className="min-w-0"><p className="truncate text-ivory">{g.name}</p><p className="text-sm text-muted-foreground">{t(`status.${g.status}`)} · {g.join_code}</p></Link>
            <Button size="icon" variant="ghost" aria-label={t("delete")} onClick={() => { if (confirm(t("deleteConfirm"))) void deleteTrivia(g.id).then(() => qc.invalidateQueries({ queryKey: ["tq-games"] })); }}><Trash2 /></Button>
          </div>
        ))}
      </section>
    </div>
  );
}

/* ---------------- Host control ---------------- */
export function TriviaHostPage({ id }: { id: string }) {
  const { t } = useTranslation("trivia");
  const qc = useQueryClient();
  const q = useHostState(id);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  useLocalizedMeta(`${t("title")} · JoyGather`, t("intro"));
  if (q.isPending) return <Spinner label={t("loading")} />;
  if (!q.data && q.isError) return <div role="alert" className="space-y-3"><p className={errCls}>{t("errors.generic")}</p><Button onClick={() => void q.refetch()} disabled={q.isFetching}>{t("retry")}</Button></div>;
  if (!q.data) return <p role="alert" className={errCls}>{t("errors.notFound")}</p>;
  const s = q.data;
  const step = async (a: "start" | "reveal" | "next" | "end") => {
    setBusy(true); setMsg(null);
    try { const r = await hostStep(id, a, s.version); if (r !== "ok" && r !== "stale") setMsg(r); }
    catch { setMsg("generic"); } finally { setBusy(false); await qc.invalidateQueries({ queryKey: ["tq-host", id] }); }
  };
  const joinUrl = publicUrl(`/trivia/join?code=${s.join_code ?? ""}`);
  return (
    <div className="space-y-6">
      <header className="min-w-0"><Link to="/app/trivia" className="text-sm text-champagne">← {t("title")}</Link><h1 className="mt-1 truncate text-3xl text-ivory">{s.name}</h1><p className="text-muted-foreground">{t(`status.${s.status}`)}</p></header>
      {s.status === "lobby" && (
        <div className={cn(card, "space-y-3")}>
          <p className="text-muted-foreground">{t("host.code")}</p>
          <p className="font-display text-4xl tracking-[0.3em] text-champagne">{s.join_code}</p>
          <SharePanel title={t("host.share")} url={joinUrl} message={t("host.shareMsg", { name: s.name, code: s.join_code })} subject={s.name} qr qrFileName={`trivia-${s.join_code}.png`} />
        </div>
      )}
      {s.screen_code && <Button asChild variant="outline"><a href={`/trivia/screen/${s.screen_code}`} target="_blank" rel="noreferrer"><MonitorPlay />{t("host.screen")}</a></Button>}
      {(s.status === "question" || s.status === "reveal") && <div className={card}><QuestionView s={s} /></div>}
      <div className="flex flex-wrap gap-3">
        {s.status === "lobby" && <Button disabled={busy} onClick={() => void step("start")} className="h-12">{t("host.start", { n: s.players.length })}</Button>}
        {s.status === "question" && <Button disabled={busy} onClick={() => void step("reveal")} className="h-12">{t("host.reveal")}</Button>}
        {s.status === "reveal" && <Button disabled={busy} onClick={() => void step("next")} className="h-12">{s.index + 1 >= s.total ? t("host.finish") : t("host.next")}</Button>}
        {s.status !== "finished" && s.status !== "lobby" && <Button variant="outline" disabled={busy} onClick={() => { if (confirm(t("host.endConfirm"))) void step("end"); }} className="h-12">{t("host.end")}</Button>}
      </div>
      {msg && <p role="alert" className={errCls}>{t(`errors.${msg === "no_players" ? "noPlayers" : "generic"}`)}</p>}
      <section className={card}><h2 className="mb-3 flex items-center gap-2 text-xl text-ivory"><Trophy className="size-5 text-champagne" />{t("leaderboard")}</h2><Leaderboard s={s} limit={100} /></section>
    </div>
  );
}

/* ---------------- Join (no account) ---------------- */
export function TriviaJoinPage({ initialCode }: { initialCode: string }) {
  const { t } = useTranslation("trivia");
  useLocalizedMeta(`${t("join.title")} · JoyGather`, t("join.intro"));
  const navigate = useNavigate();
  const [code, setCode] = useState(initialCode.toUpperCase().slice(0, 6));
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(c)) return setError("code");
    setBusy(true); setError(null);
    try {
      const g = await lookupTrivia(c);
      if (g && readSeat(g.id)) { await navigate({ to: "/trivia/play/$gameId", params: { gameId: g.id } }); return; }
      const n = name.trim();
      if (n.length < 1 || n.length > 40) { setError("name"); return; }
      const r = await joinTrivia(c, n);
      if (r.error || !r.game_id || !r.token) { setError(r.error ?? "generic"); return; }
      saveSeat(r.game_id, r.token);
      await navigate({ to: "/trivia/play/$gameId", params: { gameId: r.game_id } });
    } catch { setError("generic"); } finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl text-ivory">{t("join.title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("join.intro")}</p>
      <form onSubmit={(e) => void submit(e)} noValidate className="mt-6 space-y-4">
        <div><Label htmlFor="tq-code">{t("join.code")}</Label><Input id="tq-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))} autoComplete="off" className="mt-1 h-12 text-center text-xl uppercase tracking-[0.4em]" /></div>
        <div><Label htmlFor="tq-pname">{t("join.name")}</Label><Input id="tq-pname" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} className="mt-1 h-12" /></div>
        {error && <p role="alert" className={errCls}>{t(`join.errors.${error}`)}</p>}
        <Button type="submit" disabled={busy} className="h-12 w-full">{busy && <Loader2 className="animate-spin" />}{t("join.submit")}</Button>
      </form>
    </div>
  );
}

/* ---------------- Player ---------------- */
export function TriviaPlayPage({ gameId }: { gameId: string }) {
  const { t } = useTranslation("trivia");
  const [token, setToken] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  useEffect(() => { setToken(readSeat(gameId)); setChecked(true); }, [gameId]);
  const q = usePlayerState(token);
  useLocalizedMeta(`${t("title")} · JoyGather`, t("intro"));
  if (!checked || (token && q.isPending)) return <Spinner label={t("loading")} />;
  if (!token || q.data === null) return (
    <div className="mx-auto max-w-md px-4 py-16 text-center"><h1 className="text-2xl text-ivory">{t("play.noSeat")}</h1>
      <Button asChild className="mt-6"><Link to="/trivia/join">{t("join.title")}</Link></Button></div>
  );
  if (!q.data) return <div className="mx-auto max-w-md px-4 py-16 text-center"><p role="alert" className={errCls}>{t("play.reconnecting")}</p><Button className="mt-4" onClick={() => void q.refetch()}>{t("retry")}</Button></div>;
  return <Play s={q.data} token={token} />;
}

function Play({ s, token }: { s: LiveTq; token: string }) {
  const { t } = useTranslation("trivia");
  const qc = useQueryClient();
  const fire = useConfetti();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const left = useSecondsLeft(s);
  const prev = useRef(s.status);
  useEffect(() => { if (prev.current !== "finished" && s.status === "finished" && s.players[0]?.id === s.me?.id) fire(); prev.current = s.status; }, [s.status, s.players, s.me, fire]);
  const pick = async (i: number) => {
    setBusy(true); setMsg(null);
    try { const r = await answer(token, s.index, i); if (r !== "ok") setMsg(r === "closed" ? "closed" : "generic"); }
    catch { setMsg("generic"); } finally { setBusy(false); await qc.invalidateQueries({ queryKey: ["tq-player", token] }); }
  };
  const rank = s.players.findIndex((p) => p.id === s.me?.id) + 1;
  return (
    <div className="mx-auto max-w-md space-y-5 px-4 py-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0"><p className="truncate text-ivory">{s.me?.name}</p><p className="text-sm text-muted-foreground">{s.name}</p></div>
        <p className="text-right"><span className="block font-display text-2xl text-champagne tabular-nums">{s.me?.score ?? 0}</span><span className="text-xs text-muted-foreground">{t("play.points")}</span></p>
      </header>
      {s.status === "lobby" && <div className={cn(card, "text-center")}><p className="text-ivory">{t("play.waiting")}</p><p className="mt-2 text-sm text-muted-foreground">{t("play.inRoom", { n: s.players.length })}</p></div>}
      {s.status === "question" && s.question && (
        <div>
          <div className="flex justify-between text-sm text-muted-foreground"><span>{t("questionOf", { n: s.index + 1, total: s.total })}</span>{left !== null && <span className="tabular-nums text-champagne">{t("secondsLeft", { s: left })}</span>}</div>
          <h2 className="mt-2 text-2xl text-ivory">{s.question.prompt}</h2>
          {s.me?.choice != null ? <p role="status" className={cn(card, "mt-4 text-center text-ivory")}>{t("play.locked", { l: LETTERS[s.me.choice] })}</p> : (
            <div className="mt-4 grid gap-3">
              {s.question.options.map((o, i) => (
                <button key={i} type="button" disabled={busy || left === 0} onClick={() => void pick(i)} className={cn("flex min-h-14 items-center gap-3 rounded-xl p-4 text-left text-ivory disabled:opacity-50", optCls[i])}>
                  <span className="font-display text-xl text-champagne">{LETTERS[i]}</span><span className="min-w-0 flex-1">{o}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {s.status === "reveal" && (
        <div className={cn(card, "space-y-2 text-center")}>
          {s.me?.choice == null ? <p className="text-ivory">{t("play.noAnswer")}</p>
            : s.me.choice === s.correct ? <p className="flex items-center justify-center gap-2 text-ivory"><Check className="text-champagne" />{t("play.right", { p: s.me.points ?? 0 })}</p>
            : <p className="flex items-center justify-center gap-2 text-ivory"><X />{t("play.wrong")}</p>}
          {s.question && s.correct !== null && <p className="text-sm text-muted-foreground">{t("play.correctWas", { a: s.question.options[s.correct] })}</p>}
          <p className="text-sm text-muted-foreground">{t("play.rank", { n: rank, total: s.players.length })}</p>
        </div>
      )}
      {s.status === "finished" && <div className={card}><h2 className="mb-3 text-xl text-ivory">{t("final")}</h2><Leaderboard s={s} /></div>}
      {msg && <p role="alert" className={errCls}>{t(`play.errors.${msg}`)}</p>}
    </div>
  );
}

/* ---------------- Big screen ---------------- */
export function TriviaScreenPage({ code }: { code: string }) {
  const { t } = useTranslation("trivia");
  const q = useScreenState(code);
  useLocalizedMeta(`${t("title")} · JoyGather`, t("intro"));
  if (q.isPending) return <Spinner label={t("loading")} />;
  if (!q.data && q.isError) return <div role="alert" className="flex flex-col items-center gap-4 p-10 text-center text-ivory"><p>{t("errors.generic")}</p><Button onClick={() => void q.refetch()} disabled={q.isFetching}>{t("retry")}</Button></div>;
  if (!q.data) return <p role="alert" className="p-10 text-center text-ivory">{t("errors.notFound")}</p>;
  const s = q.data;
  return (
    <div className="min-h-screen bg-background p-8 lg:p-12">
      <h1 className="text-3xl text-champagne">{s.name}</h1>
      {s.status === "lobby" && (
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div><p className="text-2xl text-ivory">{t("screen.join")}</p><p className="mt-2 text-muted-foreground">{publicUrl("/trivia/join")}</p><p className="mt-6 font-display text-7xl tracking-[0.3em] text-champagne">{s.join_code}</p></div>
          <div><p className="mb-4 text-xl text-ivory">{t("play.inRoom", { n: s.players.length })}</p><ul className="flex flex-wrap gap-2">{s.players.map((p) => <li key={p.id} className="rounded-full bg-card px-4 py-2 text-ivory">{p.name}</li>)}</ul></div>
        </div>
      )}
      {(s.status === "question" || s.status === "reveal") && <div className="mt-8"><QuestionView s={s} big /></div>}
      {(s.status === "reveal" || s.status === "finished") && (
        <div className="mx-auto mt-6 max-w-2xl"><h2 className="mb-3 text-2xl text-ivory">{s.status === "finished" ? t("final") : t("leaderboard")}</h2><Leaderboard s={s} limit={s.status === "finished" ? 8 : 3} /></div>
      )}
    </div>
  );
}
