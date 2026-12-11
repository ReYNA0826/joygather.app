import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Clock, ListChecks, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatInZone, utcToZoned, zonedToUtc } from "@/lib/datetime";
import { agendaQuery, guestsQuery, tasksQuery, useAddTask, useDeleteAgenda, useDeleteTask, useSaveAgenda, useUpdateTask, type Celebration } from "./api";
import { LoadFeedback, WriteFeedback } from "./RequestFeedback";
import { controlCls } from "./fields";
import { ItineraryPlanner } from "@/features/itinerary/ItineraryPlanner";

const errCls = "text-sm text-[hsl(0_85%_75%)]";

export function AgendaTab({ celebration: c }: { celebration: Celebration }) {
  const { t, i18n } = useTranslation("celebrations");
  const agenda = useQuery(agendaQuery(c.id));
  const save = useSaveAgenda(c.id);
  const del = useDeleteAgenda(c.id);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const items = agenda.data ?? [];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return setError(t("errors.required"));
    if (clean.length > 120 || description.length > 500) return setError(t("errors.tooLong"));
    setError(null);
    const day = utcToZoned(c.starts_at, c.timezone).date;
    save.mutate(
      { title: clean, description: description.trim() || null, starts_at: time ? zonedToUtc(day, time, c.timezone).toISOString() : null, sort: items.length },
      { onSuccess: () => { setTitle(""); setTime(""); setDescription(""); } },
    );
  };

  return (
    <div className="space-y-5">
      <ItineraryPlanner celebration={c} />
      <LoadFeedback pending={agenda.isPending} error={agenda.isError} retry={() => void agenda.refetch()} />
      <WriteFeedback error={del.isError} pending={del.isPending} operation="delete" retry={() => { if (del.variables) del.mutate(del.variables); }} />
      {!agenda.isPending && !agenda.isError && (items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          <Clock className="mx-auto mb-2 size-7 text-champagne" aria-hidden />{t("agenda.empty")}
        </div>
      ) : (
        <ol className="space-y-2">
          {items.map((a) => (
            <li key={a.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-start gap-3 rounded-xl border border-border bg-card/50 p-3">
              <span className="pt-0.5 text-sm font-semibold text-champagne">{a.starts_at ? formatInZone(a.starts_at, c.timezone, i18n.language, { timeStyle: "short" }) : "—"}</span>
              <div className="min-w-0">
                <p className="break-words text-ivory">{a.title}</p>
                {a.description && <p className="mt-0.5 break-words text-sm text-muted-foreground">{a.description}</p>}
              </div>
              <Button size="icon" variant="ghost" disabled={del.isPending} onClick={() => del.mutate(a.id)} aria-label={`${t("common.delete")} ${a.title}`}><Trash2 aria-hidden /></Button>
            </li>
          ))}
        </ol>
      ))}
      <form onSubmit={submit} noValidate className="space-y-3 rounded-2xl border border-border bg-card/50 p-4">
        <h3 className="text-base text-ivory">{t("agenda.add")}</h3>
        <div className="grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
          <div className="space-y-1.5"><Label htmlFor="ag-time">{t("agenda.time")}</Label><Input id="ag-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor="ag-title">{t("agenda.title")}</Label><Input id="ag-title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} aria-invalid={error ? true : undefined} /></div>
        </div>
        <div className="space-y-1.5"><Label htmlFor="ag-desc">{t("agenda.description")}</Label><textarea id="ag-desc" rows={2} maxLength={500} className={controlCls} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
        {(error || save.isError) && <p role="alert" className={errCls}>{error ?? t("errors.save")}</p>}
        <Button type="submit" disabled={save.isPending}><Plus aria-hidden /> {t("agenda.add")}</Button>
      </form>
    </div>
  );
}

export function TasksTab({ celebrationId }: { celebrationId: string }) {
  const { t } = useTranslation("celebrations");
  const tasks = useQuery(tasksQuery(celebrationId));
  const guests = useQuery(guestsQuery(celebrationId));
  const add = useAddTask(celebrationId);
  const update = useUpdateTask(celebrationId);
  const del = useDeleteTask(celebrationId);
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [error, setError] = useState<string | null>(null);
  const items = tasks.data ?? [];
  const guestList = guests.data ?? [];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return setError(t("errors.required"));
    if (clean.length > 160) return setError(t("errors.tooLong"));
    setError(null);
    add.mutate({ title: clean, assignee_guest_id: assignee || null }, { onSuccess: () => { setTitle(""); setAssignee(""); } });
  };

  return (
    <div className="space-y-5">
      <LoadFeedback pending={tasks.isPending} error={tasks.isError} retry={() => void tasks.refetch()} />
      <LoadFeedback pending={guests.isPending} error={guests.isError} retry={() => void guests.refetch()} />
      <WriteFeedback error={update.isError} pending={update.isPending} operation="update" retry={() => { if (update.variables) update.mutate(update.variables); }} />
      <WriteFeedback error={del.isError} pending={del.isPending} operation="delete" retry={() => { if (del.variables) del.mutate(del.variables); }} />
      {!tasks.isPending && !tasks.isError && (items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          <ListChecks className="mx-auto mb-2 size-7 text-champagne" aria-hidden />{t("tasks.empty")}
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((task) => (
            <li key={task.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card/50 p-3">
              <Checkbox id={`task-${task.id}`} checked={task.done} disabled={update.isPending || del.isPending} onCheckedChange={(v) => update.mutate({ id: task.id, done: v === true })} className="size-5" />
              <div className="min-w-0">
                <label htmlFor={`task-${task.id}`} className={`block break-words ${task.done ? "text-muted-foreground line-through" : "text-ivory"}`}>{task.title}</label>
                <select disabled={update.isPending || guests.isPending || guests.isError} aria-label={t("tasks.assignee")} value={task.assignee_guest_id ?? ""} onChange={(e) => update.mutate({ id: task.id, assignee_guest_id: e.target.value || null })}
                  className="mt-1 max-w-full rounded border-none bg-transparent p-0 text-xs text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
                  <option value="" className="bg-forest">{t("tasks.unassigned")}</option>
                  {guestList.map((g) => <option key={g.id} value={g.id} className="bg-forest">{g.name}</option>)}
                </select>
              </div>
              <Button size="icon" variant="ghost" disabled={del.isPending || update.isPending} onClick={() => del.mutate(task.id)} aria-label={`${t("common.delete")} ${task.title}`}><Trash2 aria-hidden /></Button>
            </li>
          ))}
        </ul>
      ))}
      <form onSubmit={submit} noValidate className="space-y-3 rounded-2xl border border-border bg-card/50 p-4">
        <h3 className="text-base text-ivory">{t("tasks.add")}</h3>
        <div className="space-y-1.5"><Label htmlFor="task-title">{t("tasks.title")}</Label><Input id="task-title" value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} aria-invalid={error ? true : undefined} /></div>
        <div className="space-y-1.5">
          <Label htmlFor="task-assignee">{t("tasks.assignee")}</Label>
          <select disabled={guests.isPending || guests.isError} id="task-assignee" className={`${controlCls} h-10`} value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            <option value="" className="bg-forest">{t("tasks.unassigned")}</option>
            {guestList.map((g) => <option key={g.id} value={g.id} className="bg-forest">{g.name}</option>)}
          </select>
        </div>
        {(error || add.isError) && <p role="alert" className={errCls}>{error ?? t("errors.save")}</p>}
        <Button type="submit" disabled={add.isPending}><Plus aria-hidden /> {t("tasks.add")}</Button>
      </form>
    </div>
  );
}
