import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { GiftReveal } from "@/design-system/3d/GiftReveal";
import { GameCenterScene, type GameCenterHandle } from "@/design-system/3d/GameCenterScene";
import { JollyScene, type JollyHandle } from "@/design-system/3d/JollyScene";
import { GC_COMPONENTS, GC_SIMPLE, WHEEL_COLORS, type GcCommand } from "@/design-system/3d/game-center-protocol";
import { JOLLY_ANIMATIONS } from "@/design-system/3d/jolly-protocol";
import type { RawSceneMessage } from "@/design-system/3d/use-spline-frame";

type Scene = "gift" | "gc" | "jolly";
interface Entry { n: number; at: number; scene: Scene; dir: "sent" | "recv" | "ignored"; origin: string; data: unknown }

const btn = "min-h-11";

/** Dev-only lab: forces all three scenes on and logs every message for on-device verification. */
export function SplineLab() {
  const { t } = useTranslation("design");
  const [log, setLog] = useState<Entry[]>([]);
  const [ready, setReady] = useState<Record<Scene, boolean>>({ gift: false, gc: false, jolly: false });
  const n = useRef(0);
  const gc = useRef<GameCenterHandle>(null);
  const jolly = useRef<JollyHandle>(null);
  const [dice, setDice] = useState(4);
  const [wheel, setWheel] = useState(3);
  const [door, setDoor] = useState(2);
  const [piece, setPiece] = useState<string>(GC_COMPONENTS[2]);

  const add = useCallback((scene: Scene, dir: Entry["dir"], origin: string, data: unknown) => {
    setLog((l) => [{ n: ++n.current, at: Date.now(), scene, dir, origin, data }, ...l].slice(0, 300));
  }, []);
  const raw = (scene: Scene) => (m: RawSceneMessage) => {
    if (m.origin === "→ sent") { add(scene, "sent", "/scenes/gift-box.html", m.data); return; }
    add(scene, m.fromOurFrame ? "recv" : "ignored", m.origin, m.data);
    if (scene === "gift" && m.fromOurFrame && (m.data as { type?: unknown } | null)?.type === "ready") setReady((r) => ({ ...r, gift: true }));
  };
  const send = (cmd: GcCommand) => gc.current?.send(cmd);

  return (
    <section className="space-y-6 rounded-2xl border border-border bg-card/50 p-4 sm:p-6">
      <header>
        <h2 className="text-2xl text-ivory">{t("lab.title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("lab.note")}</p>
        <ul className="mt-3 flex flex-wrap gap-2 text-xs">
          {(["gift", "gc", "jolly"] as const).map((s) => (
            <li key={s} data-testid={`ready-${s}`} className="rounded-full border border-champagne/40 px-3 py-1">{t(`lab.${s}`)}: {ready[s] ? t("lab.readyYes") : t("lab.readyNo")}</li>
          ))}
        </ul>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3">
          <h3 className="text-lg text-ivory">{t("lab.gift")}</h3>
          <GiftReveal forceSpline onRaw={raw("gift")} />
        </div>

        <div className="space-y-3">
          <h3 className="text-lg text-ivory">{t("lab.gc")}</h3>
          <GameCenterScene ref={gc} onRaw={raw("gc")} onSent={(m) => add("gc", "sent", "/scenes/game-center.html", m)} onReady={() => setReady((r) => ({ ...r, gc: true }))} />
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
            <label className="text-sm">{t("lab.dice")}<input type="number" min={1} max={6} value={dice} onChange={(e) => setDice(Number(e.target.value))} className="mt-1 block h-11 w-full rounded-md border border-border bg-background px-2" /></label>
            <Button className={btn} onClick={() => send({ type: "dice", payload: { value: Math.min(6, Math.max(1, Math.round(dice))) } })}>dice</Button>
            <label className="text-sm">{t("lab.wheel")} ({WHEEL_COLORS[wheel] ?? "?"})<input type="number" min={0} max={7} value={wheel} onChange={(e) => setWheel(Number(e.target.value))} className="mt-1 block h-11 w-full rounded-md border border-border bg-background px-2" /></label>
            <Button className={btn} onClick={() => send({ type: "wheel", payload: { segment: Math.min(7, Math.max(0, Math.round(wheel))) } })}>wheel</Button>
            <label className="text-sm">{t("lab.door")}<input type="number" min={1} max={3} value={door} onChange={(e) => setDoor(Number(e.target.value))} className="mt-1 block h-11 w-full rounded-md border border-border bg-background px-2" /></label>
            <Button className={btn} onClick={() => send({ type: "doors", payload: { door: Math.min(3, Math.max(1, Math.round(door))) } })}>doors</Button>
            <label className="text-sm">{t("lab.show")}
              <select value={piece} onChange={(e) => setPiece(e.target.value)} className="mt-1 block h-11 w-full rounded-md border border-border bg-background px-2">
                {GC_COMPONENTS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <Button className={btn} onClick={() => send({ type: "show", payload: { component: piece as (typeof GC_COMPONENTS)[number] } })}>show</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {GC_SIMPLE.map((ty) => <Button key={ty} variant="outline" className={`${btn} bg-transparent`} onClick={() => send({ type: ty })}>{ty}</Button>)}
            {(["overview", "reset", "hello"] as const).map((ty) => <Button key={ty} variant="secondary" className={btn} onClick={() => send({ type: ty })}>{ty}</Button>)}
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-lg text-ivory">{t("lab.jolly")}</h3>
          <JollyScene ref={jolly} onRaw={raw("jolly")} onReady={() => setReady((r) => ({ ...r, jolly: true }))} onSent={(m) => add("jolly", "sent", "/scenes/jolly.html", m)} />
          <div className="flex flex-wrap gap-2">
            {JOLLY_ANIMATIONS.map((a) => <Button key={a} variant="outline" className={`${btn} bg-transparent`} onClick={() => jolly.current?.play(a)}>{a}</Button>)}
            <Button variant="secondary" className={btn} onClick={() => jolly.current?.reset()}>reset</Button>
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg text-ivory">{t("lab.log")}</h3>
          <Button variant="outline" className={`${btn} bg-transparent`} onClick={() => setLog([])}>{t("lab.clear")}</Button>
        </div>
        <ol data-testid="lab-log" className="mt-2 max-h-96 overflow-auto rounded-xl border border-border bg-background p-3 font-mono text-xs">
          {log.length === 0 && <li className="text-muted-foreground">{t("lab.empty")}</li>}
          {log.map((e) => (
            <li key={e.n} className="break-all border-b border-border/40 py-1">
              {new Date(e.at).toISOString().slice(11, 23)} [{e.scene}] {t(`lab.${e.dir}`)} {e.origin} {JSON.stringify(e.data)}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
