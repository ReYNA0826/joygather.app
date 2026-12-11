import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowRight, Loader2, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocalizedMeta } from "@/app/language";
import { requestLookup } from "./api";
import { joinDestination, resolveCode, type Resolution, type Match } from "./resolver";

export function JoinPage() {
  const { t } = useTranslation();
  const [code, setCode] = useState("");
  const navigate = useNavigate();
  useLocalizedMeta(`${t("join.title")} · JoyGather`, t("join.intro"));
  const [result, setResult] = useState<Resolution | null>(null);
  const [busy, setBusy] = useState(false);
  const current = useRef(0);
  const pending = useRef<AbortController | null>(null);
  const invalidate = () => {
    current.current++;
    pending.current?.abort();
    pending.current = null;
  };
  useEffect(
    () => () => {
      current.current++;
      pending.current?.abort();
    },
    [],
  );
  const enter = async (match: Match, value: string) => {
    await navigate({ to: joinDestination(match.kind), search: { code: value } });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    const version = ++current.current;
    setBusy(true);
    setResult(null);
    const next = await resolveCode(code, requestLookup, controller.signal);
    if (version !== current.current || controller.signal.aborted) return;
    try {
      if (next.state === "found" && next.matches.length === 1) {
        const match = next.matches[0];
        if (match) await enter(match, next.code);
      } else setResult(next);
    } catch {
      if (version === current.current) setResult({ state: "unavailable" });
    } finally {
      if (version === current.current) {
        pending.current = null;
        setBusy(false);
      }
    }
  };

  return (
    <section className="px-4 py-12 sm:py-20">
      <div className="mx-auto max-w-md">
        <Ticket aria-hidden className="mb-5 size-9 text-primary" />
        <h1 className="text-3xl text-foreground sm:text-4xl">{t("join.title")}</h1>
        <p className="mt-4 text-muted-foreground">{t("join.intro")}</p>
        <form
          onSubmit={(e) => void submit(e)}
          className="mt-8 text-left"
          noValidate
          aria-busy={busy}
        >
          <Label htmlFor="party-code">{t("join.codeLabel")}</Label>
          <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Input
              id="party-code"
              value={code}
              onChange={(e) => {
                invalidate();
                setCode(e.target.value);
                setResult(null);
                setBusy(false);
              }}
              placeholder={t("join.codePlaceholder")}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="h-12 min-w-0 uppercase text-base"
              aria-invalid={result?.state === "invalid" || result?.state === "empty"}
              aria-describedby="join-message join-help"
            />
            <Button type="submit" disabled={busy} className="h-12">
              {busy ? (
                <Loader2 aria-hidden className="animate-spin motion-reduce:animate-none" />
              ) : (
                <ArrowRight aria-hidden />
              )}
              {t(
                busy
                  ? "join.searching"
                  : result?.state === "unavailable"
                    ? "join.retry"
                    : "join.submit",
              )}
            </Button>
          </div>
          <p
            id="join-message"
            role="status"
            aria-live="polite"
            className="mt-3 min-h-10 text-sm text-muted-foreground"
          >
            {result ? t(`join.${result.state === "found" ? "choose" : result.state}`) : ""}
          </p>
        </form>
        {result?.state === "found" && (
          <ul className="mb-6 space-y-3" aria-label={t("join.choose")}>
            {result.matches.map((match) => (
              <li key={match.kind}>
                <Button
                  asChild
                  variant="outline"
                  className="h-auto min-h-16 w-full justify-between whitespace-normal py-3 text-left"
                >
                  <Link to={joinDestination(match.kind)} search={{ code: result.code }}>
                    <span className="min-w-0 break-words">
                      <span className="block font-semibold">
                        {t(`join.kinds.${match.kind}`)} · {match.name}
                      </span>
                      <span className="block text-sm text-muted-foreground">
                        {t(`join.status.${match.status}`)}
                      </span>
                    </span>
                    <ArrowRight aria-hidden className="shrink-0" />
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
        <p id="join-help" className="border-t border-border pt-5 text-sm text-muted-foreground">
          {t("join.help")}
        </p>
        <Button asChild variant="link" className="mt-5 min-h-11 px-0">
          <Link to="/">{t("nav.home")}</Link>
        </Button>
      </div>
    </section>
  );
}
