import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CalendarDays, Gift, Hourglass, Lock, Sparkles, Star, Trash2, TreePine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Confirm } from "@/features/celebrations/Confirm";
import { useAppUser } from "@/features/app/use-app-user";
import { formatInZone, utcToZoned, zonedToUtc } from "@/lib/datetime";
import { useEffects } from "@/design-system/effects/effects-provider";
import { ADVENT_DAYS, ORNAMENT_SLOTS, adventDoorInput, capsuleEntryInput, capsuleInput, wishInput } from "./rules";
import { addCapsuleEntry, addWish, adventQuery, capsulesQuery, createAdvent, createCapsule, deleteAdvent, deleteCapsule, deleteWish, openDoor, saveDoor, spacesQuery, treeQuery, type Advent, type Door, type Space } from "./api";

type Kind = "wishes" | "capsules" | "advent";
const ICONS = { wishes: TreePine, capsules: Hourglass, advent: CalendarDays } as const;

function Shell({ kind, cid, children }: { kind: Kind; cid?: string | undefined; children: (space: Space) => ReactNode }) {
  const { t } = useTranslation("traditions");
  const navigate = useNavigate();
  const { data: spaces } = useSuspenseQuery(spacesQuery());
  const space = spaces.find((s) => s.id === cid) ?? spaces[0];
  const Icon = ICONS[kind];
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-champagne"><Icon className="size-4" aria-hidden /> {t("eyebrow")}</p>
        <h1 className="mt-2 text-3xl text-ivory sm:text-4xl">{t(`${kind}.title`)}</h1>
        <p className="mt-2 text-muted-foreground">{t(`${kind}.subtitle`)}</p>
      </header>
      {!space ? (
        <section className="rounded-2xl border border-dashed border-border p-6 text-center">
          <p className="text-muted-foreground">{t("noSpaces")}</p>
          <Button asChild className="mt-4"><Link to="/app/celebrations/new">{t("createCelebration")}</Link></Button>
        </section>
      ) : (
        <>
          <label className="block text-sm text-ivory/90">{t("celebration")}
            <select value={space.id} onChange={(e) => void navigate({ to: ".", search: { c: e.target.value } })}
              className="mt-1 h-11 w-full rounded-md border border-input bg-background px-3 text-ivory">
              {spaces.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          </label>
          {children(space)}
        </>
      )}
    </div>
  );
}

const statusCls = (error: boolean) => "min-h-5 text-sm " + (error ? "text-destructive" : "text-ivory/80");

/* ---------------- Tree of Wishes ---------------- */
export function WishTreePage({ cid }: { cid?: string | undefined }) {
  return <Shell kind="wishes" cid={cid}>{(s) => <WishTree space={s} />}</Shell>;
}

function WishTree({ space }: { space: Space }) {
  const { t } = useTranslation("traditions");
  const { user } = useAppUser();
  const { level } = useEffects();
  const qc = useQueryClient();
  const tree = useQuery(treeQuery(space.id));
  const [kind, setKind] = useState<"wish" | "thanks">("wish");
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);
  const wishes = tree.data ?? [];
  const refresh = () => qc.invalidateQueries({ queryKey: ["jg-tree", space.id] });

  async function submit() {
    const parsed = wishInput.safeParse({ kind, message });
    if (!parsed.success) { setStatus({ error: true, text: t("wishes.invalid") }); return; }
    try { await addWish(space.id, user.id, kind, parsed.data.message); setMessage(""); setStatus({ error: false, text: t("wishes.added") }); await refresh(); }
    catch { setStatus({ error: true, text: t("error") }); }
  }

  return (
    <div className="space-y-6">
      <section className="relative mx-auto aspect-[4/5] w-full max-w-sm" aria-label={t("wishes.treeLabel")}>
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden>
          <polygon points="50,8 86,84 14,84" fill="var(--forest)" stroke="var(--champagne)" strokeOpacity=".35" />
          <rect x="45" y="84" width="10" height="9" fill="var(--burgundy)" />
          <path d="M50 4 l2 4 4.5.6-3.3 3 .8 4.4-4-2.2-4 2.2.8-4.4-3.3-3 4.5-.6z" fill="var(--champagne)" />
        </svg>
        {ORNAMENT_SLOTS.map(([x, y], i) => {
          const w = wishes[i];
          return (
            <button key={i} type="button" disabled={!w} onClick={() => w && setSelected(w.id)}
              aria-label={w ? t("wishes.ornament", { n: i + 1 }) : t("wishes.emptyOrnament")} aria-pressed={w ? selected === w.id : undefined}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={"absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border transition " +
                (w ? (w.kind === "thanks" ? "border-ivory bg-burgundy" : "border-ivory bg-champagne") + (selected === w.id ? " scale-125 ring-2 ring-ivory" : "") + (level === "full" ? " shadow-[0_0_14px_var(--champagne)]" : "")
                  : "border-champagne/30 bg-transparent")} />
          );
        })}
      </section>
      <p className="text-center text-sm text-muted-foreground">{t("wishes.count", { count: wishes.length })}</p>

      <section className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
        <h2 className="text-lg text-ivory">{t("wishes.add")}</h2>
        <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label={t("wishes.type")}>
          {(["wish", "thanks"] as const).map((k) => (
            <Button key={k} type="button" role="radio" aria-checked={kind === k} variant={kind === k ? "default" : "outline"} onClick={() => setKind(k)}>{t(`wishes.${k}`)}</Button>
          ))}
        </div>
        <Textarea className="mt-3" value={message} maxLength={500} onChange={(e) => setMessage(e.target.value)} aria-label={t("wishes.message")} placeholder={t("wishes.message")} />
        <Button type="button" className="mt-3 w-full sm:w-auto" onClick={() => void submit()}><Sparkles aria-hidden /> {t("wishes.hang")}</Button>
        <p role="status" aria-live="polite" className={statusCls(!!status?.error) + " mt-2"}>{status?.text ?? ""}</p>
      </section>

      <ul className="space-y-3">
        {wishes.map((w) => (
          <li key={w.id} id={`wish-${w.id}`} className={"rounded-xl border p-4 " + (selected === w.id ? "border-champagne bg-champagne/10" : "border-border bg-card/40")}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-champagne">{t(`wishes.${w.kind}`)}</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-ivory">{w.message}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t("by", { name: w.author || t("someone") })}</p>
              </div>
              {(w.mine || space.is_host) && (
                <Confirm title={t("delete")} body={t("wishes.confirmDelete")} action={t("delete")} onConfirm={() => void deleteWish(w.id).then(refresh)}
                  trigger={<Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" aria-label={t("delete")}><Trash2 className="size-4" aria-hidden /></Button>} />
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------- Time Capsule ---------------- */
export function CapsulesPage({ cid }: { cid?: string | undefined }) {
  return <Shell kind="capsules" cid={cid}>{(s) => <Capsules space={s} />}</Shell>;
}

function Capsules({ space }: { space: Space }) {
  const { t, i18n } = useTranslation("traditions");
  const qc = useQueryClient();
  const list = useQuery(capsulesQuery(space.id));
  const tomorrow = utcToZoned(new Date(Date.now() + 86_400_000).toISOString(), space.timezone);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(tomorrow.date);
  const [time, setTime] = useState("12:00");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["jg-capsules", space.id] });

  async function create() {
    const opensAt = zonedToUtc(date, time, space.timezone);
    const parsed = capsuleInput.safeParse({ title, opensAt });
    if (!parsed.success) { setStatus({ error: true, text: t("capsules.invalid") }); return; }
    try { await createCapsule(space.id, parsed.data.title, opensAt); setTitle(""); setStatus({ error: false, text: t("capsules.created") }); await refresh(); }
    catch { setStatus({ error: true, text: t("error") }); }
  }
  async function contribute(id: string) {
    const parsed = capsuleEntryInput.safeParse(drafts[id] ?? "");
    if (!parsed.success) { setStatus({ error: true, text: t("capsules.invalidMessage") }); return; }
    try { await addCapsuleEntry(id, parsed.data); setDrafts((d) => ({ ...d, [id]: "" })); setStatus({ error: false, text: t("capsules.sealed") }); await refresh(); }
    catch { setStatus({ error: true, text: t("capsules.closed") }); await refresh(); }
  }

  return (
    <div className="space-y-6">
      {space.is_host && (
        <section className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
          <h2 className="text-lg text-ivory">{t("capsules.new")}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Input className="sm:col-span-3" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} aria-label={t("capsules.name")} placeholder={t("capsules.name")} />
            <label className="text-sm text-ivory/90 sm:col-span-2">{t("capsules.date")}<Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1" /></label>
            <label className="text-sm text-ivory/90">{t("capsules.time")}<Input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="mt-1" /></label>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{t("capsules.zone", { zone: space.timezone })}</p>
          <Button type="button" className="mt-3 w-full sm:w-auto" onClick={() => void create()}><Lock aria-hidden /> {t("capsules.create")}</Button>
        </section>
      )}
      <p role="status" aria-live="polite" className={statusCls(!!status?.error)}>{status?.text ?? ""}</p>
      {(list.data ?? []).length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-muted-foreground">{space.is_host ? t("capsules.emptyHost") : t("capsules.empty")}</p>
      ) : (
        <ul className="space-y-4">
          {(list.data ?? []).map((c) => (
            <li key={c.id} className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                <div className="min-w-0">
                  <h2 className="break-words text-xl text-ivory">{c.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{c.locked ? t("capsules.opensOn", { date: formatInZone(c.opens_at, space.timezone, i18n.language) }) : t("capsules.opened")}</p>
                  <p className="mt-1 text-sm text-ivory/80">{t("capsules.messages", { count: c.count })}{c.my_count > 0 ? ` · ${t("capsules.mine", { count: c.my_count })}` : ""}</p>
                </div>
                {space.is_host && <Confirm title={t("delete")} body={t("capsules.confirmDelete")} action={t("delete")} onConfirm={() => void deleteCapsule(c.id).then(refresh)}
                  trigger={<Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" aria-label={t("delete")}><Trash2 className="size-4" aria-hidden /></Button>} />}
              </div>
              {c.locked ? (
                <div className="mt-4">
                  <p className="flex items-start gap-2 text-sm text-ivory/80"><Lock className="mt-0.5 size-4 shrink-0 text-champagne" aria-hidden /> {t("capsules.privacy")}</p>
                  <Textarea className="mt-3" value={drafts[c.id] ?? ""} maxLength={2000} onChange={(e) => setDrafts((d) => ({ ...d, [c.id]: e.target.value }))} aria-label={t("capsules.message")} placeholder={t("capsules.message")} />
                  <Button type="button" variant="outline" className="mt-3 w-full sm:w-auto" onClick={() => void contribute(c.id)}>{t("capsules.add")}</Button>
                </div>
              ) : (
                <ul className="mt-4 space-y-3">
                  {(c.entries ?? []).map((e) => (
                    <li key={e.id} className="rounded-xl border border-champagne/30 bg-background/40 p-3">
                      <p className="whitespace-pre-wrap break-words text-ivory">{e.message}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{t("by", { name: e.author || t("someone") })}</p>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------- Advent Calendar ---------------- */
export function AdventPage({ cid }: { cid?: string | undefined }) {
  return <Shell kind="advent" cid={cid}>{(s) => <AdventCalendar space={s} />}</Shell>;
}

function AdventCalendar({ space }: { space: Space }) {
  const { t } = useTranslation("traditions");
  const qc = useQueryClient();
  const cal = useQuery(adventQuery(space.id));
  const [title, setTitle] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["jg-advent", space.id] });

  if (cal.isPending) return <p className="text-muted-foreground">{t("loading")}</p>;
  if (!cal.data) {
    if (!space.is_host) return <p className="rounded-2xl border border-dashed border-border p-6 text-center text-muted-foreground">{t("advent.empty")}</p>;
    return (
      <section className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
        <h2 className="text-lg text-ivory">{t("advent.new")}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <Input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} aria-label={t("advent.name")} placeholder={t("advent.name")} />
          <Input type="number" min={2020} max={2100} value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label={t("advent.year")} />
        </div>
        <Button type="button" className="mt-3 w-full sm:w-auto" onClick={() => void (async () => {
          if (!title.trim() || year < 2020 || year > 2100) { setStatus({ error: true, text: t("advent.invalid") }); return; }
          try { await createAdvent(space.id, title, year); await refresh(); } catch { setStatus({ error: true, text: t("error") }); }
        })()}><Gift aria-hidden /> {t("advent.create")}</Button>
        <p role="status" aria-live="polite" className={statusCls(!!status?.error) + " mt-2"}>{status?.text ?? ""}</p>
      </section>
    );
  }
  return <AdventGrid space={space} cal={cal.data} refresh={refresh} />;
}

function AdventGrid({ space, cal, refresh }: { space: Space; cal: Advent; refresh: () => Promise<void> }) {
  const { t } = useTranslation("traditions");
  const [active, setActive] = useState<number | null>(null);
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);
  const door = active ? cal.doors[active - 1] : undefined;
  const configured = cal.doors.filter((d) => d.configured).length;

  async function open(d: Door) {
    setActive(d.day);
    if (space.is_host || d.opened || !d.available || !d.configured) return;
    const r = await openDoor(cal.id, d.day).catch(() => ({ error: "error" }));
    if (r.error) setStatus({ error: true, text: t(r.error === "locked" ? "advent.locked" : "error") });
    await refresh();
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <h2 className="break-words text-2xl text-ivory">{cal.title}</h2>
          <p className="text-sm text-muted-foreground">{t("advent.meta", { year: cal.year, zone: cal.timezone })}{space.is_host ? ` · ${t("advent.ready", { count: configured })}` : ""}</p>
        </div>
        {space.is_host && <Confirm title={t("delete")} body={t("advent.confirmDelete")} action={t("delete")} onConfirm={() => void deleteAdvent(cal.id).then(refresh)}
          trigger={<Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" aria-label={t("delete")}><Trash2 className="size-4" aria-hidden /></Button>} />}
      </div>
      <ol className="grid grid-cols-4 gap-2 sm:grid-cols-6" aria-label={t("advent.doors")}>
        {cal.doors.map((d) => (
          <li key={d.day}>
            <button type="button" onClick={() => void open(d)} aria-pressed={active === d.day}
              aria-label={t("advent.door", { day: d.day, state: t(`advent.state.${d.opened ? "opened" : d.available ? (d.configured ? "available" : "empty") : "locked"}`) })}
              className={"flex aspect-square w-full flex-col items-center justify-center rounded-xl border text-lg font-semibold transition " +
                (d.opened ? "border-champagne bg-champagne text-emerald-deep" : d.available && d.configured ? "border-champagne bg-forest text-champagne" : "border-border bg-card/40 text-ivory/50") +
                (active === d.day ? " ring-2 ring-ivory" : "")}>
              {d.opened ? <Star className="size-4" aria-hidden /> : !d.available ? <Lock className="size-3.5" aria-hidden /> : null}{d.day}
            </button>
          </li>
        ))}
      </ol>
      <p role="status" aria-live="polite" className={statusCls(!!status?.error)}>{status?.text ?? ""}</p>
      {door && (space.is_host ? <DoorEditor key={door.day} cal={cal} door={door} refresh={refresh} /> : (
        <section className="rounded-2xl border border-champagne/40 bg-card/60 p-5" aria-live="polite">
          <p className="text-xs font-semibold uppercase tracking-wide text-champagne">{t("advent.day", { day: door.day })}</p>
          {door.opened && door.message ? (<><h3 className="mt-1 break-words text-xl text-ivory">{door.title}</h3><p className="mt-2 whitespace-pre-wrap break-words text-ivory/90">{door.message}</p></>)
            : <p className="mt-2 text-muted-foreground">{t(!door.available ? "advent.locked" : !door.configured ? "advent.notReady" : "advent.opening")}</p>}
        </section>
      ))}
    </div>
  );
}

function DoorEditor({ cal, door, refresh }: { cal: Advent; door: Door; refresh: () => Promise<void> }) {
  const { t } = useTranslation("traditions");
  const [title, setTitle] = useState(door.title ?? "");
  const [message, setMessage] = useState(door.message ?? "");
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);
  async function save() {
    const parsed = adventDoorInput.safeParse({ day: door.day, title, message });
    if (!parsed.success) { setStatus({ error: true, text: t("advent.invalidDoor") }); return; }
    const r = await saveDoor(cal.id, door.day, parsed.data.title, parsed.data.message).catch(() => "error");
    setStatus(r === "ok" ? { error: false, text: t("advent.saved") } : { error: true, text: t(r === "opened" ? "advent.alreadyOpened" : "error") });
    await refresh();
  }
  return (
    <section className="rounded-2xl border border-border bg-card/50 p-4 sm:p-5">
      <h3 className="text-lg text-ivory">{t("advent.edit", { day: door.day })}</h3>
      <Input className="mt-3" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} aria-label={t("advent.surpriseTitle")} placeholder={t("advent.surpriseTitle")} />
      <Textarea className="mt-3" value={message} maxLength={2000} onChange={(e) => setMessage(e.target.value)} aria-label={t("advent.surprise")} placeholder={t("advent.surprise")} />
      <Button type="button" className="mt-3 w-full sm:w-auto" onClick={() => void save()}>{t("advent.save")}</Button>
      <p role="status" aria-live="polite" className={statusCls(!!status?.error) + " mt-2"}>{status?.text ?? ""}</p>
    </section>
  );
}

export const TRADITION_LINKS = [
  { kind: "wishes", to: "/app/wishes" }, { kind: "capsules", to: "/app/capsules" }, { kind: "advent", to: "/app/advent" },
] as const;
export { ADVENT_DAYS };
