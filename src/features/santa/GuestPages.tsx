import { useEffect, useState, type FormEvent } from "react";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Gift, KeyRound, Loader2, Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useLocalizedMeta } from "@/app/language";
import { TextField } from "@/features/celebrations/fields";
import { LoadFeedback } from "@/features/celebrations/RequestFeedback";
import { GiftReveal } from "@/design-system/3d/GiftReveal";
import { useConfetti } from "@/design-system/effects/confetti";
import { guestUrl } from "./guest-links";
import { nextSearch } from "@/lib/next-path";
import { SharePanel } from "@/features/sharing/SharePanel";
import { cn } from "@/lib/utils";
import { GroupFacts, WishList } from "./SantaPages";
import { wishSchema, type WishForm } from "./schema";
import type { Group } from "./api";

const errCls = "text-sm text-[hsl(0_85%_75%)]";
const card = "rounded-2xl border border-border bg-card/50 p-5";
const page = "mx-auto max-w-lg space-y-6 px-4 py-8";

const GUEST_JOIN_ERRORS = ["name", "invalid", "drawn", "closed", "full", "taken"] as const;
type GroupFactsData = Pick<
  Group,
  | "name"
  | "status"
  | "budget_min"
  | "budget_max"
  | "budget_max_note"
  | "currency"
  | "exchange_at"
  | "signup_deadline"
  | "timezone"
>;
type WishItem = { id: string; title: string; url: string | null; note: string | null };
type GuestView = {
  group: GroupFactsData & { join_code: string };
  me: string;
  names: string[];
  wishlist: WishItem[];
  receiver: { name: string; wishlist: WishItem[] } | null;
};

/* ---------- Private link, remembered on this device ---------- */
const storeKey = (code: string) => `jg-santa-guest:${code}`;
function rememberGuestToken(code: string, token: string) {
  try {
    localStorage.setItem(storeKey(code), token);
  } catch {
    /* storage blocked */
  }
}
/** "This link is mine" on this device: set when joining here or after answering the identity question. */
const mineKey = (token: string) => `jg-santa-mine:${token}`;
function markMine(code: string, token: string) {
  rememberGuestToken(code, token);
  try {
    localStorage.setItem(mineKey(token), "1");
  } catch {
    /* storage blocked: the question is simply asked again next time */
  }
}
function isMine(token: string): boolean {
  try {
    return localStorage.getItem(mineKey(token)) === "1";
  } catch {
    return false;
  }
}
function storedGuestToken(code: string): string | null {
  try {
    const v = localStorage.getItem(storeKey(code));
    return v && /^[0-9a-f]{36}$/.test(v) ? v : null;
  } catch {
    return null;
  }
}

/* ---------- Data ---------- */
const guestViewQuery = (token: string) =>
  queryOptions({
    queryKey: ["santa-guest", token],
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ss_guest_view", { _token: token });
      if (error) throw new Error(error.message);
      return data as unknown as GuestView | null;
    },
  });
function useGuestWrite<A>(token: string, fn: (a: A) => Promise<string>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["santa-guest", token] }),
  });
}
async function rpcText(p: PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return String(data);
}

/* ---------- Join without an account ---------- */
export function SantaGuestJoinPage({ code }: { code: string }) {
  const { t } = useTranslation("santa");
  useLocalizedMeta(`${t("join.title")} · JoyGather`, t("intro"));
  const navigate = useNavigate();
  const [saved, setSaved] = useState<string | null>(null);
  useEffect(() => {
    setSaved(storedGuestToken(code));
  }, [code]);
  const info = useQuery({
    queryKey: ["santa-code", code],
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ss_group_by_code", { _code: code });
      if (error) throw new Error(error.message);
      return data as unknown as (GroupFactsData & { id: string; joined: boolean }) | null;
    },
  });
  const join = useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await supabase.rpc("ss_guest_join", {
        _code: code,
        _display_name: name,
      });
      if (error) throw new Error(error.message);
      return data as unknown as { token?: string; error?: string };
    },
  });
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const accountLogin = (
    <Link
      to="/auth/login"
      search={nextSearch(`/app/secret-santa/join/${code}`)}
      className="text-champagne underline underline-offset-4"
    >
      {t("guest.withAccount")}
    </Link>
  );

  if (info.isPending)
    return (
      <div className={page}>
        <p role="status" className="text-muted-foreground">
          {t("loading")}
        </p>
      </div>
    );
  if (info.isError || !info.data)
    return (
      <div className={page}>
        <h1 className="text-2xl text-ivory">{t("join.invalid")}</h1>
        <p className="text-muted-foreground">{t("join.invalidBody")}</p>
      </div>
    );
  const g = info.data;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return setErr(t("join.errors.name"));
    if (n.length > 60) return setErr(t("errors.tooLong"));
    setErr(null);
    join.mutate(n, {
      onSuccess: (r) => {
        if (r.token) {
          markMine(code, r.token);
          void navigate({
            to: "/santa/me/$token",
            params: { token: r.token },
            search: { nuevo: 1 },
          });
        } else
          setErr(
            t(
              `guest.errors.${(GUEST_JOIN_ERRORS as readonly string[]).includes(r.error ?? "") ? r.error : "invalid"}`,
            ),
          );
      },
    });
  };

  return (
    <div className={page}>
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
          {t("join.eyebrow")}
        </p>
        <h1 className="mt-1 break-words text-3xl text-ivory">{g.name}</h1>
      </header>
      <section className={card}>
        <GroupFacts g={g} />
      </section>
      {g.joined ? (
        <section className={cn(card, "space-y-3")}>
          <p className="text-ivory">{t("join.already", { name: g.name })}</p>
          <Button asChild>
            <Link to="/app/secret-santa/$id" params={{ id: g.id }}>
              {t("join.openGroup")}
            </Link>
          </Button>
        </section>
      ) : saved ? (
        <section className={cn(card, "space-y-3")}>
          <p className="text-ivory">{t("guest.savedHere")}</p>
          <Button asChild>
            <Link to="/santa/me/$token" params={{ token: saved }}>
              <Gift aria-hidden /> {t("guest.openMine")}
            </Link>
          </Button>
        </section>
      ) : g.status !== "open" ? (
        <section className={cn(card, "space-y-2")}>
          <p role="alert" className="text-ivory">
            {t("guest.drawnNoLink")}
          </p>
          <p className="text-sm text-muted-foreground">{accountLogin}</p>
        </section>
      ) : (
        <form onSubmit={submit} className={cn(card, "space-y-3")}>
          <div className="space-y-1.5">
            <Label htmlFor="guest-name">{t("join.name")}</Label>
            <Input
              id="guest-name"
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
            <p className="text-xs text-muted-foreground">{t("guest.nameHint")}</p>
          </div>
          {err && (
            <p role="alert" className={errCls}>
              {err}
            </p>
          )}
          {join.isError && (
            <p role="alert" className={errCls}>
              {t("errors.save")}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={join.isPending}>
            {join.isPending ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <Users aria-hidden />
            )}{" "}
            {t("join.submit")}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            {t("guest.noAccount")} · {accountLogin}
          </p>
        </form>
      )}
    </div>
  );
}

/* ---------- The guest's private page ---------- */
export function SantaGuestPage({ token, isNew }: { token: string; isNew: boolean }) {
  const { t } = useTranslation("santa");
  useLocalizedMeta(`${t("title")} · JoyGather`, t("intro"));
  const q = useQuery(guestViewQuery(token));
  // A link forwarded to the wrong person must not reveal someone else's draw, nor be remembered as theirs.
  const [answer, setAnswer] = useState<"yes" | "no" | null>(() => (isMine(token) ? "yes" : null));
  useEffect(() => {
    setAnswer(isMine(token) ? "yes" : null);
  }, [token]);
  if (q.isPending)
    return (
      <div className={page}>
        <p role="status" className="text-muted-foreground">
          {t("loading")}
        </p>
      </div>
    );
  if (q.isError)
    return (
      <div className={page}>
        <LoadFeedback pending={false} error retry={() => void q.refetch()} />
      </div>
    );
  if (!q.data)
    return (
      <div className={page}>
        <h1 className="text-2xl text-ivory">{t("guest.linkInvalid")}</h1>
        <p className="text-muted-foreground">{t("guest.linkInvalidBody")}</p>
      </div>
    );
  const v = q.data;
  const drawn = v.group.status === "drawn";
  if (answer !== "yes")
    return (
      <div className={page}>
        <header className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
            {t(`status.${v.group.status}`)}
          </p>
          <h1 className="break-words text-3xl text-ivory">{v.group.name}</h1>
        </header>
        <IdentityCheck
          name={v.me}
          denied={answer === "no"}
          onYes={() => {
            markMine(v.group.join_code, token);
            setAnswer("yes");
          }}
          onNo={() => setAnswer("no")}
          onBack={() => setAnswer(null)}
        />
      </div>
    );
  return (
    <div className={page}>
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne">
          {t(`status.${v.group.status}`)} · {t("guest.hello", { name: v.me })}
        </p>
        <h1 className="break-words text-3xl text-ivory">{v.group.name}</h1>
      </header>
      <section className={card}>
        <GroupFacts g={v.group} />
      </section>
      {(isNew || !drawn) && <SaveLink token={token} groupName={v.group.name} highlight={isNew} />}
      {drawn ? (
        v.receiver ? (
          <GuestReveal receiver={v.receiver} token={token} />
        ) : (
          <p role="alert" className={errCls}>
            {t("errors.assignment")}
          </p>
        )
      ) : (
        <p className={cn(card, "text-sm text-ivory/85")}>{t("waiting")}</p>
      )}
      {!drawn && (
        <section className={card}>
          <h2 className="text-lg text-ivory">
            {t("participants.title", { count: v.names.length })}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {v.names.map((n, i) => (
              <li
                key={`${n}-${i}`}
                className="rounded-full border border-border px-3 py-1 text-sm text-ivory/85"
              >
                {n}
              </li>
            ))}
          </ul>
        </section>
      )}
      <GuestWishlist token={token} items={v.wishlist} />
      {!isNew && drawn && <SaveLink token={token} groupName={v.group.name} highlight={false} />}
    </div>
  );
}

/** "Are you <name>?" — shown before anything personal when this device has not confirmed the link yet. */
function IdentityCheck({
  name,
  denied,
  onYes,
  onNo,
  onBack,
}: {
  name: string;
  denied: boolean;
  onYes: () => void;
  onNo: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation("santa");
  if (denied)
    return (
      <section className={cn(card, "space-y-3 text-center")} role="alert">
        <h2 className="text-2xl text-ivory">{t("guest.notYoursTitle")}</h2>
        <p className="text-sm text-ivory/85">{t("guest.notYoursBody", { name })}</p>
        <Button variant="ghost" onClick={onBack}>
          {t("guest.notYoursBack", { name })}
        </Button>
      </section>
    );
  return (
    <section
      className={cn(card, "glow-warm space-y-4 border-champagne/60 text-center")}
      aria-labelledby="guest-identity-h"
    >
      <p className="text-sm text-muted-foreground">{t("guest.identityEyebrow")}</p>
      <h2 id="guest-identity-h" className="break-words font-display text-3xl text-champagne">
        {t("guest.identityTitle", { name })}
      </h2>
      <p className="text-sm text-ivory/85">{t("guest.identityBody", { name })}</p>
      <div className="grid gap-2">
        <Button className="min-h-11 w-full whitespace-normal" onClick={onYes}>
          {t("guest.identityYes", { name })}
        </Button>
        <Button variant="outline" className="min-h-11 w-full bg-transparent" onClick={onNo}>
          {t("guest.identityNo")}
        </Button>
      </div>
    </section>
  );
}

function SaveLink({
  token,
  groupName,
  highlight,
}: {
  token: string;
  groupName: string;
  highlight: boolean;
}) {
  const { t } = useTranslation("santa");
  const url = guestUrl(token);
  return (
    <section className={cn(card, "space-y-3", highlight && "glow-warm border-champagne/60")}>
      <h2 className="flex items-center gap-2 text-lg text-ivory">
        <KeyRound className="size-5 text-champagne" aria-hidden />{" "}
        {t(highlight ? "guest.saveTitleNew" : "guest.saveTitle")}
      </h2>
      <p className="text-sm text-muted-foreground">{t("guest.saveBody")}</p>
      <Input
        readOnly
        value={url}
        aria-label={t("guest.saveTitle")}
        onFocus={(e) => e.currentTarget.select()}
      />
      <SharePanel
        url={url}
        message={t("guest.saveMessage", { name: groupName })}
        subject={t("guest.saveSubject", { name: groupName })}
      />
    </section>
  );
}

function GuestReveal({ receiver, token }: { receiver: { name: string; wishlist: WishItem[] }; token: string }) {
  const { t } = useTranslation("santa");
  const confetti = useConfetti();
  const [opened, setOpened] = useState(false);
  return (
    <section
      className={cn(card, "glow-warm border-champagne/40 text-center")}
      aria-labelledby="guest-reveal-h"
    >
      <h2 id="guest-reveal-h" className="text-xl text-ivory">
        {t("reveal.title")}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {opened ? t("reveal.secret") : t("reveal.tap")}
      </p>
      <GiftReveal
        className="mt-4"
        labels={{ ariaLabel: t("reveal.open") }}
        fallbackContent={
          <span className="font-display text-2xl text-champagne">{receiver.name}</span>
        }
        onOpen={() => {
          setOpened(true);
          confetti();
          // Lets the organizer see this link was opened; a failure must never block the reveal.
          void supabase.rpc("ss_guest_mark_seen", { _token: token }).then(
            () => undefined,
            () => undefined,
          );
        }}
      />
      {opened && (
        <div className="mt-6 text-left">
          <p className="text-center text-ivory" aria-live="polite">
            {t("reveal.youGive", { name: receiver.name })}
          </p>
          <div className="mt-4 rounded-xl border border-border bg-background/40 p-4">
            <h3 className="text-base text-ivory">
              {t("wishlist.theirs", { name: receiver.name })}
            </h3>
            {receiver.wishlist.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">{t("wishlist.theirsEmpty")}</p>
            ) : (
              <WishList items={receiver.wishlist} />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function GuestWishlist({ token, items }: { token: string; items: WishItem[] }) {
  const { t } = useTranslation("santa");
  const add = useGuestWrite(token, (v: WishForm) =>
    rpcText(
      supabase.rpc("ss_guest_wish_add", {
        _token: token,
        _title: v.title,
        _url: v.url,
        _note: v.note,
      }),
    ),
  );
  const del = useGuestWrite(token, (id: string) =>
    rpcText(supabase.rpc("ss_guest_wish_delete", { _token: token, _wish: id })),
  );
  const [err, setErr] = useState<string | null>(null);
  const form = useForm<WishForm>({
    resolver: zodResolver(wishSchema),
    defaultValues: { title: "", url: "", note: "" },
  });
  const submit = form.handleSubmit((v) => {
    setErr(null);
    add.mutate(v, {
      onSuccess: (r) => {
        if (r === "ok") form.reset();
        else setErr(t(r === "limit" ? "guest.wishLimit" : "errors.save"));
      },
    });
  });
  return (
    <section className={cn(card, "space-y-3")}>
      <h2 className="text-lg text-ivory">{t("wishlist.mine")}</h2>
      <p className="text-sm text-muted-foreground">{t("wishlist.mineBody")}</p>
      {items.length > 0 ? (
        <WishList items={items} deletePending={del.isPending} onDelete={(id) => del.mutate(id)} />
      ) : (
        <p className="text-sm text-muted-foreground">{t("wishlist.mineEmpty")}</p>
      )}
      {del.isError && (
        <p role="alert" className={errCls}>
          {t("errors.save")}
        </p>
      )}
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-3">
        <TextField form={form} name="title" label={t("wishlist.title")} autoComplete="off" />
        <TextField
          form={form}
          name="url"
          type="url"
          inputMode="url"
          label={t("wishlist.url")}
          hint={t("create.optional")}
          autoComplete="off"
        />
        <TextField
          form={form}
          name="note"
          label={t("wishlist.note")}
          hint={t("create.optional")}
          autoComplete="off"
        />
        {(err || add.isError) && (
          <p role="alert" className={errCls}>
            {err ?? t("errors.save")}
          </p>
        )}
        <Button type="submit" variant="outline" disabled={add.isPending}>
          {add.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Plus aria-hidden />}{" "}
          {t("wishlist.add")}
        </Button>
      </form>
    </section>
  );
}
