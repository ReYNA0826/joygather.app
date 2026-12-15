import { useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  ChevronDown,
  Clapperboard,
  Gift,
  Loader2,
  Lock,
  Mic,
  MicOff,
  MonitorPlay,
  MoonStar,
  Play,
  ShieldCheck,
  Sparkles,
  Trash2,
  Tv,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { adminRoleQuery } from "@/features/admin/api";
import {
  giftsQuery,
  programQuery,
  showQuery,
  useDeleteGift,
  useImportProgram,
  useRevealGift,
  useSaveGift,
  useShowScene,
  useUploadVideo,
  videosQuery,
} from "./api";
import { sceneLabel, type Moment, type Program, type Scene } from "./program";

// Private tool for one host (Reyna) on one night: the copy is Spanish on purpose and never shown to guests.

const panel = "rounded-2xl border border-border bg-card/50 p-4 sm:p-5";

export function SantaVipControlRoom({ userId }: { userId: string }) {
  const role = useQuery(adminRoleQuery(userId));
  if (role.isPending)
    return (
      <p role="status" className="text-muted-foreground">
        Cargando…
      </p>
    );
  if (role.data !== true) {
    return (
      <section className="mx-auto max-w-lg py-12 text-center">
        <Lock className="mx-auto size-10 text-champagne" aria-hidden />
        <h1 className="mt-4 text-3xl text-ivory">Sección privada</h1>
        <p className="mt-3 text-muted-foreground">
          El cuarto de control de Santa VIP es solo para la anfitriona.
        </p>
      </section>
    );
  }
  return <Room ownerId={userId} />;
}

function Room({ ownerId }: { ownerId: string }) {
  const program = useQuery(programQuery(ownerId));
  const show = useQuery(showQuery(ownerId, 3000));
  const setScene = useShowScene(ownerId);
  const scene = show.data?.scene ?? { kind: "idle" as const };
  const put = (s: Scene) => setScene.mutate(s);

  return (
    <div className="space-y-6 pb-24">
      <header className="space-y-2">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-champagne">
          <ShieldCheck className="size-4" aria-hidden /> Solo para ti
        </p>
        <h1 className="text-3xl text-ivory sm:text-4xl">Santa VIP · Cuarto de control</h1>
        <p className="max-w-2xl text-muted-foreground">
          Desde aquí decides qué aparece en la Pantalla de Santa. Abre la pantalla en la computadora
          conectada a la tele, con tu misma cuenta, y toca «Activar pantalla» una vez.
        </p>
        <Button asChild variant="outline" size="sm">
          <a href="/santa-tv" target="_blank" rel="noopener">
            <Tv aria-hidden /> Abrir la Pantalla de Santa
          </a>
        </Button>
      </header>

      <div className="sticky top-2 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-champagne/40 bg-emerald-deep/95 p-3 shadow-lg backdrop-blur">
        <span className="flex min-w-0 flex-1 items-center gap-2 text-sm text-ivory">
          <MonitorPlay className="size-4 shrink-0 text-champagne" aria-hidden />
          <span className="truncate">
            En pantalla: <strong>{sceneLabel(scene)}</strong>
          </span>
          {setScene.isPending && (
            <Loader2 className="size-4 animate-spin text-champagne" aria-label="Enviando" />
          )}
        </span>
        <Button size="sm" variant="outline" onClick={() => put({ kind: "idle" })}>
          <Sparkles aria-hidden /> Espera
        </Button>
        <Button size="sm" variant="outline" onClick={() => put({ kind: "black" })}>
          <MoonStar aria-hidden /> Negro
        </Button>
      </div>
      {setScene.isError && (
        <p role="alert" className="text-destructive">
          No se pudo cambiar la pantalla. Revisa la conexión e inténtalo otra vez.
        </p>
      )}

      <section
        id="santa-en-vivo"
        className={cn(
          panel,
          "flex flex-wrap items-center justify-between gap-3 border-champagne/40",
        )}
      >
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-xl text-ivory">
            <Mic className="size-5 text-champagne" aria-hidden /> Santa en vivo
          </h2>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Santa conversa en la tele con quien se acerque (usa el micrófono de la computadora de la
            tele). Con mucho ruido, pon el micrófono en pausa y actívalo solo cuando alguien le
            hable.
          </p>
          {scene.kind === "live" && (
            <p
              role="status"
              className={cn(
                "mt-2 text-sm font-semibold",
                scene.muted ? "text-[hsl(0_85%_75%)]" : "text-champagne",
              )}
            >
              {scene.muted ? "Micrófono en pausa: Santa no escucha." : "Santa está escuchando."}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {scene.kind === "live" && (
            <Button
              size="lg"
              variant={scene.muted ? "default" : "outline"}
              aria-pressed={scene.muted === true}
              onClick={() => put({ kind: "live", nonce: scene.nonce, muted: !scene.muted })}
            >
              {scene.muted ? (
                <>
                  <Mic aria-hidden /> Activar micrófono
                </>
              ) : (
                <>
                  <MicOff aria-hidden /> Silenciar micrófono
                </>
              )}
            </Button>
          )}
          <Button onClick={() => put({ kind: "live", nonce: Date.now() })}>
            <Mic aria-hidden /> Iniciar
          </Button>
          <Button
            variant="outline"
            disabled={scene.kind !== "live"}
            onClick={() => put({ kind: "idle" })}
          >
            Terminar
          </Button>
        </div>
      </section>

      {program.isPending && (
        <p role="status" className="text-muted-foreground">
          Cargando el programa…
        </p>
      )}
      {program.isError && (
        <p role="alert" className="text-destructive">
          No se pudo cargar el programa.
        </p>
      )}
      {program.data === null && <ImportProgram ownerId={ownerId} />}
      {program.data && (
        <>
          {program.data.segments.map((seg) => (
            <section key={seg.id} className="space-y-3">
              <h2 className="font-display text-2xl text-champagne">{seg.title}</h2>
              {seg.moments.map((m) => (
                <MomentCard
                  key={m.id}
                  moment={m}
                  program={program.data!}
                  ownerId={ownerId}
                  put={put}
                />
              ))}
            </section>
          ))}
          <VideosPanel ownerId={ownerId} program={program.data} />
          <details className={panel}>
            <summary className="cursor-pointer text-sm text-muted-foreground">
              Actualizar el programa desde un archivo
            </summary>
            <div className="mt-3">
              <ImportProgram ownerId={ownerId} compact />
            </div>
          </details>
        </>
      )}
    </div>
  );
}

function ImportProgram({ ownerId, compact }: { ownerId: string; compact?: boolean }) {
  const imp = useImportProgram(ownerId);
  const [err, setErr] = useState<string | null>(null);
  const onFile = async (file: File | undefined) => {
    setErr(null);
    if (!file) return;
    try {
      imp.mutate(JSON.parse(await file.text()) as unknown);
    } catch {
      setErr("El archivo no es un JSON válido.");
    }
  };
  return (
    <div className={compact ? "space-y-2" : cn(panel, "space-y-3")}>
      {!compact && <h2 className="text-xl text-ivory">Cargar el programa de la noche</h2>}
      <p className="text-sm text-muted-foreground">
        Elige el archivo <code>santa_vip_control_room.json</code> del paquete de Santa VIP. Se
        guarda solo en tu cuenta.
      </p>
      <Input
        type="file"
        accept="application/json,.json"
        onChange={(e) => void onFile(e.target.files?.[0])}
      />
      {imp.isPending && (
        <p role="status" className="text-sm text-muted-foreground">
          Guardando…
        </p>
      )}
      {imp.isSuccess && (
        <p role="status" className="text-sm text-champagne">
          Programa cargado.
        </p>
      )}
      {(err || imp.isError) && (
        <p role="alert" className="text-sm text-destructive">
          {err ?? "No se pudo cargar: el archivo no tiene el formato del programa."}
        </p>
      )}
    </div>
  );
}

function Script({ text, label = "Guion de Santa" }: { text?: string | undefined; label?: string }) {
  if (!text) return null;
  return (
    <details className="group rounded-xl bg-background/40 p-3">
      <summary className="flex cursor-pointer items-center gap-2 text-sm text-champagne">
        <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />{" "}
        {label}
      </summary>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ivory/90">{text}</p>
    </details>
  );
}

function MomentCard({
  moment: m,
  program,
  ownerId,
  put,
}: {
  moment: Moment;
  program: Program;
  ownerId: string;
  put: (s: Scene) => void;
}) {
  const videos = useQuery(videosQuery(ownerId));
  if (m.kind === "gifts") return <GiftsPanel ownerId={ownerId} title={m.title} script={m.script} />;
  if (m.kind === "award") return <AwardCard moment={m} ownerId={ownerId} put={put} />;
  const ready = m.kind !== "video" || videos.data?.has(m.video);
  const label =
    program.videos.find((v) => m.kind === "video" && v.slot === m.video)?.label ?? m.title;
  return (
    <article className={cn(panel, "space-y-3")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg text-ivory">{m.title}</h3>
          {m.note && <p className="mt-1 text-sm text-muted-foreground">{m.note}</p>}
          {m.kind === "title" && (
            <p className="mt-1 text-sm text-muted-foreground">Pantalla: «{m.screen.title}»</p>
          )}
          {m.kind === "video" && (
            <p className="mt-1 text-sm text-muted-foreground">
              Archivo en la computadora de la tele: <code>{m.video}.mp4</code>
              {ready ? " (también hay copia en línea)" : ""}
            </p>
          )}
        </div>
        <Button
          onClick={() => {
            if (m.kind === "idle") put({ kind: "idle" });
            else if (m.kind === "title") put({ kind: "title", ...m.screen });
            else if (m.kind === "video")
              put({ kind: "video", slot: m.video, label, nonce: Date.now() });
          }}
        >
          {m.kind === "video" ? (
            <>
              <Play aria-hidden /> Reproducir
            </>
          ) : (
            <>
              <Tv aria-hidden /> Mostrar
            </>
          )}
        </Button>
      </div>
      <Script text={m.script} />
    </article>
  );
}

function AwardCard({
  moment: m,
  ownerId,
  put,
}: {
  moment: Extract<Moment, { kind: "award" }>;
  ownerId: string;
  put: (s: Scene) => void;
}) {
  const videos = useQuery(videosQuery(ownerId));
  const [style, setStyle] = useState(m.speeches[0]?.style ?? "");
  const [step, setStep] = useState(-1);
  const speech = m.speeches.find((s) => s.style === style);
  const styleName: Record<string, string> = {
    CIN: "Cinematográfico",
    HUM: "Con humor",
    EMO: "Emotivo",
  };
  const showStep = (i: number) => {
    const s = m.steps[i];
    if (!s) return;
    setStep(i);
    put({
      kind: "title",
      eyebrow: "North Pole Excellence Awards 2026",
      title: s.screen,
      subtitle: "",
    });
  };
  const hasVideo = videos.data?.has(m.video);
  return (
    <article className={cn(panel, "space-y-3 border-champagne/30")}>
      <div>
        <h3 className="text-lg text-ivory">{m.title}</h3>
        <p className="text-sm text-muted-foreground">
          Se pronuncia: {m.honoree.spoken} · {m.honoree.pronunciation}
        </p>
      </div>
      <Script text={m.transition} label="1 · Transición (entrega del sobre)" />
      <div className="rounded-xl bg-background/40 p-3">
        <p className="text-sm text-champagne">2 · Discurso de Santa</p>
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Estilo del discurso">
          {m.speeches.map((s) => (
            <Button
              key={s.style}
              size="sm"
              variant={s.style === style ? "default" : "outline"}
              aria-pressed={s.style === style}
              onClick={() => setStyle(s.style)}
            >
              {styleName[s.style] ?? s.style}
            </Button>
          ))}
        </div>
        {speech && (
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ivory/90">
            {speech.text}
          </p>
        )}
      </div>
      <div className="rounded-xl bg-background/40 p-3">
        <p className="text-sm text-champagne">3 · Revelación en pantalla (paso a paso)</p>
        <ol className="mt-2 space-y-1.5">
          {m.steps.map((s, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => showStep(i)}
                className={cn(
                  "w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                  i === step
                    ? "border-champagne bg-champagne/15 text-ivory"
                    : "border-border text-ivory/85 hover:border-champagne/50",
                )}
              >
                <span className="mr-2 text-champagne">{i + 1}.</span>
                {s.screen}
              </button>
            </li>
          ))}
        </ol>
        <Button
          className="mt-3 w-full"
          onClick={() => showStep(Math.min(step + 1, m.steps.length - 1))}
          disabled={step >= m.steps.length - 1}
        >
          Siguiente paso en pantalla
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-background/40 p-3">
        <p className="text-sm text-champagne">
          4 · Mensaje personal de Santa (video <code>{m.video}.mp4</code>)
        </p>
        <Button
          variant="outline"
          onClick={() =>
            put({ kind: "video", slot: m.video, label: m.honoree.name, nonce: Date.now() })
          }
        >
          <Play aria-hidden /> Reproducir
        </Button>
      </div>
    </article>
  );
}

function VideosPanel({ ownerId, program }: { ownerId: string; program: Program }) {
  const videos = useQuery(videosQuery(ownerId));
  const upload = useUploadVideo(ownerId);
  const [busy, setBusy] = useState<string | null>(null);
  return (
    <section className={cn(panel, "space-y-3")}>
      <h2 className="flex items-center gap-2 text-xl text-ivory">
        <Clapperboard className="size-5 text-champagne" aria-hidden /> Videos de Santa
      </h2>
      <p className="text-sm text-muted-foreground">
        Descarga cada video de HeyGen (botón Download) y súbelo aquí en su lugar. Quedan privados en
        tu cuenta.
      </p>
      <ul className="divide-y divide-border">
        {program.videos.map((v) => {
          const has = videos.data?.has(v.slot);
          return (
            <li key={v.slot} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="text-sm text-ivory">
                {v.label}{" "}
                {has ? (
                  <span className="text-champagne">· listo</span>
                ) : (
                  <span className="text-muted-foreground">· falta</span>
                )}
              </span>
              <Label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm text-ivory hover:border-champagne/60">
                {busy === v.slot ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Upload className="size-4" aria-hidden />
                )}
                {has ? "Reemplazar" : "Subir"}
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setBusy(v.slot);
                    upload.mutate({ slot: v.slot, file }, { onSettled: () => setBusy(null) });
                    e.target.value = "";
                  }}
                />
              </Label>
            </li>
          );
        })}
      </ul>
      {upload.isError && (
        <p role="alert" className="text-sm text-destructive">
          No se pudo subir el video: {upload.error.message}
        </p>
      )}
    </section>
  );
}

function GiftsPanel({
  ownerId,
  title,
  script,
}: {
  ownerId: string;
  title: string;
  script?: string | undefined;
}) {
  const gifts = useQuery(giftsQuery(ownerId));
  const save = useSaveGift(ownerId);
  const del = useDeleteGift(ownerId);
  const reveal = useRevealGift(ownerId);
  const [authorized, setAuthorized] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [hidden, setHidden] = useState(true);
  const numberRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ number: "", name: "", description: "" });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(form.number);
    if (!Number.isInteger(n) || n < 1 || n > 999 || !form.name.trim()) return;
    save.mutate(
      {
        gift_number: n,
        gift_name: form.name.trim(),
        gift_description: form.description.trim() || null,
      },
      {
        onSuccess: () => {
          setForm({ number: "", name: "", description: "" });
          numberRef.current?.focus();
        },
      },
    );
  };

  return (
    <article className={cn(panel, "space-y-4 border-champagne/30")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-lg text-ivory">
            <Gift className="size-5 text-champagne" aria-hidden /> {title}
          </h3>
          <p className="text-sm text-muted-foreground">
            La lista número → regalo es privada. Nadie la ve hasta que tú reveles cada número.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setHidden((h) => !h)}>
          {hidden ? "Ver lista" : "Ocultar lista"}
        </Button>
      </div>
      <Script text={script} />

      {!authorized ? (
        confirming ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-champagne/50 p-3">
            <p className="flex-1 text-sm text-ivory">
              ¿Seguro? Desde aquí ya se pueden revelar regalos en la pantalla.
            </p>
            <Button
              onClick={() => {
                setAuthorized(true);
                setConfirming(false);
              }}
            >
              Sí, autorizar
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Cancelar
            </Button>
          </div>
        ) : (
          <Button className="w-full" onClick={() => setConfirming(true)}>
            <Lock aria-hidden /> Autorizar la gran revelación
          </Button>
        )
      ) : (
        <p className="rounded-xl bg-champagne/15 p-3 text-sm text-champagne">
          Revelación autorizada. Toca «Revelar» en el número que diga cada persona.
        </p>
      )}

      {!hidden && (
        <>
          {gifts.isPending && (
            <p role="status" className="text-sm text-muted-foreground">
              Cargando regalos…
            </p>
          )}
          <ul className="space-y-2">
            {(gifts.data ?? []).map((g) => (
              <li
                key={g.id}
                className="flex flex-wrap items-center gap-2 rounded-xl border border-border p-3"
              >
                <span className="w-10 font-display text-xl text-champagne">{g.gift_number}</span>
                <span className="min-w-0 flex-1 text-sm text-ivory">
                  {g.gift_name}
                  {g.gift_description && (
                    <span className="block text-muted-foreground">{g.gift_description}</span>
                  )}
                </span>
                {g.revealed_at ? (
                  <Button size="sm" variant="outline" onClick={() => reveal.mutate(g)}>
                    Mostrar otra vez
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={!authorized || reveal.isPending}
                    onClick={() => reveal.mutate(g)}
                  >
                    <Sparkles aria-hidden /> Revelar
                  </Button>
                )}
                {!g.revealed_at && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Borrar regalo ${g.gift_number}`}
                    onClick={() => del.mutate(g.id)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                )}
              </li>
            ))}
          </ul>
          <form
            onSubmit={submit}
            className="grid gap-2 rounded-xl bg-background/40 p-3 sm:grid-cols-[5rem_1fr_1fr_auto]"
          >
            <Input
              ref={numberRef}
              aria-label="Número"
              placeholder="N.º"
              inputMode="numeric"
              value={form.number}
              onChange={(e) => setForm({ ...form, number: e.target.value })}
            />
            <Input
              aria-label="Regalo"
              placeholder="Regalo (ej.: Monitor 27″)"
              maxLength={120}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              aria-label="Descripción"
              placeholder="Descripción (opcional)"
              maxLength={300}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <Button type="submit" disabled={save.isPending}>
              Guardar
            </Button>
          </form>
          {(save.isError || reveal.isError) && (
            <p role="alert" className="text-sm text-destructive">
              No se pudo guardar. Revisa que el número no esté repetido.
            </p>
          )}
        </>
      )}
      <p className="text-xs text-muted-foreground">
        ¿Volver?{" "}
        <Link to="/santa-vip" className="underline">
          Inicio de Santa VIP
        </Link>
      </p>
    </article>
  );
}
