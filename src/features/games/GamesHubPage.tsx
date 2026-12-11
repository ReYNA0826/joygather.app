import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Dices, Gift, KeyRound, MonitorPlay, Plus, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeatureArt, type ArtKind } from "@/design-system/components/FeatureArt";
import { SeasonHero } from "@/design-system/components/SeasonHero";
import { ComingSoonBadge } from "@/design-system/components/Badges";
import { useLocalizedMeta } from "@/app/language";
import { gamesQuery } from "@/features/elephant/api";
import { groupsQuery } from "@/features/santa/api";
import { bingoGamesQuery } from "@/features/bingo/api";
import { partyGamesQuery } from "@/features/party/api";
import { triviaGamesQuery } from "@/features/trivia/api";
import { formatInZone } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { GAME_MODES, soonModes } from "./modes";

const card = "rounded-lg border border-border bg-card/50 p-5";
const errCls = "text-sm text-destructive";

/**
 * Games hub: the rooms and groups that really exist for this account, plus the
 * modes that are still being built (clearly disabled, no buttons that pretend).
 */
export function GamesHubPage() {
  const { t } = useTranslation("games");
  useLocalizedMeta(`${t("title")} · JoyGather`, t("intro"));

  const rooms = useQuery(gamesQuery());
  const groups = useQuery(groupsQuery());
  const bingos = useQuery(bingoGamesQuery());
  const trivias = useQuery(triviaGamesQuery());
  const wheels = useQuery(partyGamesQuery("wheel"));
  const polls = useQuery(partyGamesQuery("voting"));
  const { t: tp } = useTranslation("party");
  const { t: tb } = useTranslation("bingo");
  const { t: tt } = useTranslation("trivia");
  const loading = rooms.isPending || groups.isPending || bingos.isPending || trivias.isPending || wheels.isPending || polls.isPending;
  const failed = rooms.isError || groups.isError || bingos.isError || trivias.isError || wheels.isError || polls.isError;
  const roomList = rooms.data ?? [];
  const groupList = groups.data ?? [];
  const empty = !loading && !failed && roomList.length === 0 && groupList.length === 0 && bingos.data?.length === 0 && trivias.data?.length === 0 && wheels.data?.length === 0 && polls.data?.length === 0;

  return (
    <div className="space-y-8">
      <SeasonHero compact title={t("title")} subtitle={t("intro")} />

      {loading && <p role="status" className="text-muted-foreground">{t("loading")}</p>}
      {failed && <p role="alert" className={errCls}>{t("error")}</p>}

      {empty && (
        <section className={"games-welcome space-y-4"}>
          <FeatureArt kind="games" className="mx-auto w-40" />
          <h2 className="text-2xl text-ivory">{t("empty.title")}</h2>
          <p className="mx-auto max-w-md text-muted-foreground">{t("empty.body")}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button asChild><Link to="/app/white-elephant"><Plus aria-hidden /> {t("empty.we")}</Link></Button>
            <Button asChild variant="outline"><Link to="/app/secret-santa"><Plus aria-hidden /> {t("empty.santa")}</Link></Button>
          </div>
        </section>
      )}

      {!loading && !failed && roomList.length > 0 && (
        <section aria-labelledby="we-rooms" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="we-rooms" className="flex min-w-0 items-center gap-2 text-lg text-ivory"><Dices className="size-5 shrink-0 text-champagne" aria-hidden /> {t("rooms.title")}</h2>
            <Button asChild variant="outline" size="sm" className="shrink-0"><Link to="/app/white-elephant"><Plus aria-hidden /><span className="hidden sm:inline"> {t("empty.we")}</span><span className="sr-only sm:hidden">{t("empty.we")}</span></Link></Button>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {roomList.map((g) => <WeRoomCard key={g.id} room={g} />)}
          </ul>
        </section>
      )}

      {!loading && !failed && groupList.length > 0 && (
        <section aria-labelledby="ss-groups" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="ss-groups" className="flex min-w-0 items-center gap-2 text-lg text-ivory"><Gift className="size-5 shrink-0 text-champagne" aria-hidden /> {t("groups.title")}</h2>
            <Button asChild variant="outline" size="sm" className="shrink-0"><Link to="/app/secret-santa"><Plus aria-hidden /><span className="hidden sm:inline"> {t("empty.santa")}</span><span className="sr-only sm:hidden">{t("empty.santa")}</span></Link></Button>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">{groupList.map((g) => <SantaGroupCard key={g.id} group={g} />)}</ul>
        </section>
      )}

      <section aria-labelledby="join-h" className={cn(card, "space-y-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-3")}>
        <div className="min-w-0">
          <h2 id="join-h" className="text-lg text-ivory">{t("join.title")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("join.body")}</p>
        </div>
        <Button asChild variant="outline" className="shrink-0"><Link to="/join"><KeyRound aria-hidden /> {t("join.cta")}</Link></Button>
      </section>

      <section aria-labelledby="live-h" className="space-y-3">
        <h2 id="live-h" className="text-lg text-ivory">{t("live.title")}</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {bingos.data?.map((g) => <li key={g.id}><Link to="/app/bingo/$id" params={{ id: g.id }} className={cn(card, "block")}><h3 className="truncate text-xl text-ivory">{g.name}</h3><p className="mt-1 text-sm text-muted-foreground">{t("modes.bingo.name")} · {tb(`status.${g.status}`)} · {g.join_code}</p></Link></li>)}
          {trivias.data?.map((g) => <li key={g.id}><Link to="/app/trivia/$id" params={{ id: g.id }} className={cn(card, "block")}><h3 className="truncate text-xl text-ivory">{g.name}</h3><p className="mt-1 text-sm text-muted-foreground">{t("modes.trivia.name")} · {tt(`status.${g.status}`)} · {g.join_code}</p></Link></li>)}
          {wheels.data?.map(g=><li key={g.id}><Link to="/app/challenge-wheel/$id" params={{id:g.id}} className={cn(card,"block")}><h3 className="truncate text-xl text-ivory">{g.name}</h3><p className="text-sm text-muted-foreground">{tp("wheel")} · {tp(`status.${g.status}`)} · {g.join_code}</p></Link></li>)}
          {polls.data?.map(g=><li key={g.id}><Link to="/app/voting/$id" params={{id:g.id}} className={cn(card,"block")}><h3 className="truncate text-xl text-ivory">{g.name}</h3><p className="text-sm text-muted-foreground">{tp("voting")} · {tp(`status.${g.status}`)} · {g.join_code}</p></Link></li>)}
        </ul>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {([
            ["/app/white-elephant", t("empty.we"), "games", "wine"],
            ["/app/secret-santa", t("empty.santa"), "gift", "paper"],
            ["/app/trivia", t("modes.trivia.name"), "invitation", "night"],
            ["/app/bingo", t("modes.bingo.name"), "advent", "forest"],
            ["/app/challenge-wheel", tp("wheel"), "wheel", "paper"],
            ["/app/voting", tp("voting"), "wishes", "wine"],
          ] as const).map(([to, title, art, tone]) => <Link key={to} to={to} className={`illustrated-tile tile-${tone} game-tile`}><FeatureArt kind={art satisfies ArtKind}/><div className="tile-copy"><h3>{title}</h3><span className="tile-cta">{t("catalog.open")}<Plus className="size-4" aria-hidden /></span></div></Link>)}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline" className="min-h-11"><Link to="/app/leaderboards"><Trophy/>{tp("leaderboards")}</Link></Button>
          <Button asChild variant="outline" className="min-h-11"><Link to="/app/party-tv"><MonitorPlay/>{tp("tv")}</Link></Button>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="ghost"><Link to="/trivia/join"><KeyRound />{t("live.joinTrivia")}</Link></Button>
          <Button asChild variant="ghost"><Link to="/bingo/join"><KeyRound />{t("live.joinBingo")}</Link></Button>
          <Button asChild variant="ghost"><Link to="/party/join"><KeyRound/>{tp("join")}</Link></Button>
        </div>
      </section>

      {soonModes().length > 0 && <section aria-labelledby="soon-h" className="space-y-3">
        <h2 id="soon-h" className="flex min-w-0 items-center gap-2 text-lg text-ivory"><MonitorPlay className="size-5 shrink-0 text-champagne" aria-hidden /> {t("more.title")}</h2>
        <p className="text-sm text-muted-foreground">{t("more.body")}</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {soonModes(GAME_MODES).map((m) => (
            <li key={m.key} aria-disabled="true" className={cn(card, "opacity-70")}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <h3 className="min-w-0 text-base text-ivory">{t(`modes.${m.key}.name`)}</h3>
                <ComingSoonBadge className="shrink-0" />
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{t(`modes.${m.key}.body`)}</p>
            </li>
          ))}
        </ul>
      </section>}
    </div>
  );
}

function WeRoomCard({ room }: { room: { id: string; name: string; status: string; join_code: string; gift_count: number } }) {
  const { t } = useTranslation("games");
  const { t: te } = useTranslation("elephant");
  return (
    <li>
      <Link to="/app/white-elephant/$id" params={{ id: room.id }} className={cn(card, "block transition-colors hover:border-champagne/50 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring")}>
        <p className="truncate font-display text-xl text-ivory">{room.name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span className="shrink-0 rounded-full border border-champagne/50 px-2.5 py-0.5 text-xs text-champagne">{te(`status.${room.status}`)}</span>
          <span>{t("rooms.code")}: <span className="font-mono text-champagne">{room.join_code}</span> · {t("rooms.gifts", { count: room.gift_count })}</span>
        </div>
        <p className="mt-2 text-sm text-champagne underline-offset-4 hover:underline">{t("rooms.open")}</p>
      </Link>
    </li>
  );
}

function SantaGroupCard({ group }: { group: { id: string; name: string; status: string; exchange_at: string | null; timezone: string } }) {
  const { t, i18n } = useTranslation("games");
  const { t: ts } = useTranslation("santa");
  return (
    <li>
      <Link to="/app/secret-santa/$id" params={{ id: group.id }} className={cn(card, "block transition-colors hover:border-champagne/50 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring")}>
        <p className="truncate font-display text-xl text-ivory">{group.name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
          <span className="shrink-0 rounded-full border border-champagne/50 px-2.5 py-0.5 text-xs text-champagne">{ts(`status.${group.status}`)}</span>
          <span>{group.exchange_at ? t("groups.exchange", { date: formatInZone(group.exchange_at, group.timezone, i18n.language, { dateStyle: "medium", timeStyle: "short" }) }) : t("groups.noExchange")}</span>
        </div>
        <p className="mt-2 text-sm text-champagne underline-offset-4 hover:underline">{t("groups.open")}</p>
      </Link>
    </li>
  );
}
