import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { Camera, Loader2, PauseCircle, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useLocalizedMeta } from "@/app/language";
import { useConfetti } from "@/design-system/effects/confetti";
import { giftPhotoUrls, uploadGiftPhoto } from "@/lib/elephant-photos.functions";
import { describeGift, joinGame, lookupGame, playerMove, readSeat, saveSeat, usePlayerState, type LiveSnapshot } from "./api";
import { GiftBoard, StealHistory, Summary, TimerBadge, nameOf, useRemaining } from "./Board";
import { isMyTurn, type WeGift } from "./rules";
import { VariantDisplay } from "./VariantDisplay";
import { LobbyWelcome } from "./LobbyWelcome";

const errCls = "text-sm text-[hsl(0_85%_75%)]";

/* ---------------- Join ---------------- */
export function JoinGamePage({ initialCode }: { initialCode: string }) {
  const { t } = useTranslation("elephant");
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
      const game = await lookupGame(c);
      if (game && readSeat(game.id)) { await navigate({ to: "/we/play/$gameId", params: { gameId: game.id } }); return; }
      const n = name.trim();
      if (n.length < 1 || n.length > 40) { setError("name"); return; }
      const r = await joinGame(c, n);
      if (r.error || !r.game_id || !r.token) { setError(r.error ?? "generic"); return; }
      saveSeat(r.game_id, r.token);
      await navigate({ to: "/we/play/$gameId", params: { gameId: r.game_id } });
    } catch { setError("generic"); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl text-ivory">{t("join.title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("join.intro")}</p>
      <form onSubmit={(e) => void submit(e)} noValidate className="mt-6 space-y-4">
        <div>
          <Label htmlFor="we-code">{t("join.code")}</Label>
          <Input id="we-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 6))} autoComplete="off" autoCapitalize="characters" className="mt-1 h-12 text-center text-xl uppercase tracking-[0.4em]" />
        </div>
        <div>
          <Label htmlFor="we-name">{t("join.name")}</Label>
          <Input id="we-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" className="mt-1 h-12" />
        </div>
        {error && <p role="alert" className={errCls}>{t(`join.errors.${error}`)}</p>}
        <Button type="submit" disabled={busy} className="h-12 w-full">{busy && <Loader2 className="animate-spin" aria-hidden />}{t("join.submit")}</Button>
      </form>
    </div>
  );
}

/* ---------------- Rejoin link from the host ---------------- */
export function RejoinPage({ token }: { token: string }) {
  const { t } = useTranslation("elephant");
  const navigate = useNavigate();
  const [bad, setBad] = useState(false);
  useEffect(() => {
    let alive = true;
    void supabase.rpc("we_state", { _token: token }).then(({ data }) => {
      const id = (data as { game?: { id?: string } } | null)?.game?.id;
      if (!alive) return;
      if (!id) { setBad(true); return; }
      saveSeat(id, token);
      void navigate({ to: "/we/play/$gameId", params: { gameId: id }, replace: true });
    });
    return () => { alive = false; };
  }, [token, navigate]);
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      {bad ? <><p role="alert" className="text-ivory">{t("rejoin.invalid")}</p><Button asChild variant="outline" className="mt-6"><Link to="/we/join">{t("join.title")}</Link></Button></>
        : <p role="status" className="text-muted-foreground"><Loader2 className="mx-auto mb-3 size-6 animate-spin text-champagne" aria-hidden />{t("rejoin.working")}</p>}
    </div>
  );
}

/* ---------------- Play ---------------- */
export function PlayPage({ gameId }: { gameId: string }) {
  const { t } = useTranslation("elephant");
  const [token, setToken] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  useEffect(() => { setToken(readSeat(gameId)); setChecked(true); }, [gameId]);
  const q = usePlayerState(token);
  useLocalizedMeta(`${t("title")} · JoyGather`, t("intro"));

  if (!checked || (token && q.isPending)) return <div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="size-6 animate-spin text-champagne" aria-label={t("loading")} /></div>;
  if (!token || q.data === null) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-2xl text-ivory">{t("play.noSeat")}</h1>
        <p className="mt-3 text-muted-foreground">{t("play.noSeatBody")}</p>
        <Button asChild className="mt-6"><Link to="/we/join">{t("join.title")}</Link></Button>
      </div>
    );
  }
  if (!q.data) return <div className="mx-auto max-w-md px-4 py-16 text-center"><p role="alert" className={errCls}>{t("play.reconnecting")}</p><Button className="mt-4" onClick={() => void q.refetch()}>{t("retry")}</Button></div>;
  return <Play snap={q.data} token={token} offline={q.isError} />;
}

function Play({ snap, token, offline }: { snap: LiveSnapshot; token: string; offline: boolean }) {
  const { t } = useTranslation("elephant");
  const qc = useQueryClient();
  const fire = useConfetti();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const g = snap.game;
  const seconds = useRemaining(g, snap.offset);
  const me = snap.players.find((p) => p.id === snap.me);
  const mine = isMyTurn(snap);
  const getPhotos = useServerFn(giftPhotoUrls);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const photoKey = snap.gifts.filter((x) => x.has_photo).map((x) => x.id).join(",");
  useEffect(() => { if (!photoKey) return; void getPhotos({ data: { token } }).then(setPhotos).catch(() => undefined); }, [photoKey, token, getPhotos]);
  const prevStatus = useRef(g.status);
  useEffect(() => { if (prevStatus.current !== "finished" && g.status === "finished") fire(); prevStatus.current = g.status; }, [g.status, fire]);

  const move = async (kind: "open" | "steal" | "final", gift: WeGift | null) => {
    setBusy(true); setMsg(null);
    try {
      const r = await playerMove(kind, token, gift?.id ?? null, g.version);
      if (r === "ok") { if (kind === "open") fire(); }
      else setMsg(["stale", "not_your_turn", "locked", "no_steal_back", "already_open", "paused"].includes(r) ? r : "generic");
    } catch { setMsg("generic"); }
    finally { setBusy(false); await qc.invalidateQueries({ queryKey: ["we-player", token] }); }
  };

  // Lobby has its own welcome; leaving the lobby unmounts it (and its Jolly scene).
  if (g.status === "lobby") return <LobbyWelcome key={g.id} snap={snap} offline={offline} />;
  const toDescribe = snap.gifts.filter((x) => x.opened_by === snap.me && x.status !== "closed");
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
      <header>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">{t(`status.${g.status}`)}</p>
          <h1 className="truncate text-2xl text-ivory">{g.name}</h1>
          {me && <p className="text-sm text-champagne">{me.name}{me.seat ? ` · ${t("play.seat", { n: me.seat })}` : ""}</p>}
        </div>
      </header>
      {offline && <p role="status" className="flex items-center gap-2 text-sm text-champagne"><WifiOff className="size-4" aria-hidden />{t("play.reconnecting")}</p>}

      <section aria-live="polite" className={mine ? "glow-warm rounded-2xl border-2 border-champagne bg-card/70 p-4" : "rounded-2xl border border-border bg-card/50 p-4"}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <p className="min-w-0 text-xl text-ivory">
            {g.status === "paused" ? <span className="inline-flex items-center gap-2"><PauseCircle className="size-5" aria-hidden />{t("play.paused")}</span>
              : g.status === "finished" ? t("play.finished")
              : g.status === "final_swap" ? (mine ? t("play.finalYou") : t("play.finalOf", { name: nameOf(snap.players, g.current_player_id) }))
              : mine ? t("play.yourTurn") : t("play.turnOf", { name: nameOf(snap.players, g.current_player_id) })}
          </p>
          <TimerBadge seconds={seconds} total={g.turn_seconds} />
        </div>
        {mine && g.status === "final_swap" && <Button className="mt-3 min-h-11" disabled={busy} onClick={() => void move("final", null)}>{t("play.keep")}</Button>}
        {msg && <p role="alert" className={`${errCls} mt-2`}>{t(`play.results.${msg}`)}</p>}
      </section>

      <VariantDisplay g={g} stale={offline} />
      {toDescribe.map((x) => <Describe key={x.id} gift={x} token={token} />)}
      {g.status === "finished" && <Summary snap={snap} />}
      <GiftBoard snap={snap} mode="player" busy={busy} photos={photos} onOpen={(x) => void move("open", x)} onSteal={(x) => void move("steal", x)} onSwap={(x) => void move("final", x)} />
      <StealHistory snap={snap} />
    </div>
  );
}

async function resizeToJpeg(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")?.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}

function Describe({ gift, token }: { gift: WeGift; token: string }) {
  const { t } = useTranslation("elephant");
  const qc = useQueryClient();
  const upload = useServerFn(uploadGiftPhoto);
  const [text, setText] = useState(gift.description ?? "");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error" | "photo" | "photoError">("idle");
  const save = async (e: FormEvent) => {
    e.preventDefault(); setState("saving");
    const r = await describeGift(token, gift.id, text).catch(() => "error");
    setState(r === "ok" ? "saved" : "error");
    await qc.invalidateQueries({ queryKey: ["we-player", token] });
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setState("saving");
    try {
      const r = await upload({ data: { token, giftId: gift.id, dataUrl: await resizeToJpeg(f) } });
      setState(r.ok ? "photo" : "photoError");
      await qc.invalidateQueries({ queryKey: ["we-player", token] });
    } catch { setState("photoError"); }
  };
  if (gift.description && state === "idle") return null;
  return (
    <form onSubmit={(e) => void save(e)} className="rounded-2xl border border-champagne/50 bg-card/60 p-4">
      <Label htmlFor={`d-${gift.id}`} className="text-ivory">{t("play.describe", { n: gift.number })}</Label>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <Input id={`d-${gift.id}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={120} placeholder={t("play.describePh")} className="h-11" />
        <Button type="submit" className="h-11" disabled={state === "saving" || text.trim().length === 0}>{t("play.save")}</Button>
      </div>
      <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-sm text-ivory focus-within:outline-2 focus-within:outline-champagne">
        <Camera className="size-4" aria-hidden />{t("play.photo")}
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
      </label>
      <p role="status" className="mt-2 min-h-5 text-sm text-muted-foreground">
        {state === "photo" ? t("play.photoSaved") : state === "photoError" ? t("play.photoError") : state === "error" ? t("play.results.generic") : ""}
      </p>
    </form>
  );
}
