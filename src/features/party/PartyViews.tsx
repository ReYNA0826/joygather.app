import { useEffect, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { CircleDot, Dice5, Gift, Grid3x3, Lightbulb, Maximize, Minimize, MonitorPlay, RefreshCw, Vote, type LucideIcon } from "lucide-react";
import { Garland, GoldDivider, Sparkles } from "@/design-system/components/Festive";
import { Button } from "@/components/ui/button";
import { PremiumNotice, useBillingAccess } from "@/features/billing/access";
import { publicUrl } from "@/lib/site";
import { partyScreensQuery, standingsQuery, usePartyScreen } from "./api";
import { PartyError, PartyLoading, PartyScores, PollResults } from "./PartyPages";
import { WheelDisplay } from "./WheelDisplay";
export function LeaderboardsPage(){
 const {t}=useTranslation("party");const qc=useQueryClient();const {data, isFetching}=useSuspenseQuery(standingsQuery());
 return <div className="space-y-8"><header><h1 className="text-3xl">{t("leaderboards")}</h1><p className="mt-2 text-muted-foreground">{t("standingsIntro")}</p></header><Button variant="outline" disabled={isFetching} onClick={()=>void qc.invalidateQueries({queryKey:["party-standings"]})}><RefreshCw/>{t("refresh")}</Button>
 {!data.length&&<p>{t("noResults")}</p>}{data.map(g=><section key={g.id} className="space-y-3 border-b border-border pb-6"><h2 className="break-words text-2xl">{g.name}</h2><p className="text-sm text-muted-foreground">{t(`kinds.${g.kind}`)}</p>
 {!g.players.length?<p>{t("noParticipants")}</p>:<ol className="space-y-2">{g.players.map(p=><li key={p.id} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-2 border-b border-border py-3"><span className="text-champagne">{g.kind==="bingo"?p.rank??"—":g.players.findIndex(x=>x.score===p.score)+1}</span><span className="break-words">{p.name}</span><span className="text-sm">{g.kind==="bingo"?(p.rank==null?t("notWinner"):t("place")+" "+p.rank):t("score",{n:p.score??0})}</span></li>)}</ol>}</section>)}</div>;
}
const KIND_ICON:Record<string,LucideIcon>={wheel:CircleDot,voting:Vote,trivia:Lightbulb,bingo:Grid3x3,elephant:Gift};
function TvHero({children}:{children?:React.ReactNode}){
 const {t}=useTranslation("party");
 return <header className="tv-hero"><Garland/><Sparkles/><div className="relative z-10 text-center"><p className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-ruby-deep/70 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-light"><MonitorPlay className="size-3.5" aria-hidden/>{t("tvBadge")}</p><h1 className="text-gold-shine mt-4 pb-1 text-4xl font-semibold sm:text-5xl">{t("tv")}</h1><GoldDivider className="mt-2"/><p className="mx-auto mt-3 max-w-md text-ivory/90">{t("tvIntro")}</p>{children}</div></header>;
}
export function PartyTvPage(){
 const billing=useBillingAccess();
 if(billing.isPending)return <PartyLoading/>;
 if(!billing.data?.premium)return <div className="space-y-6"><TvHero/><PremiumNotice unavailable={!billing.data?.verified}/></div>;
 return <PremiumTvPage/>;
}
function PremiumTvPage(){
 const {t}=useTranslation("party");const qc=useQueryClient();const {data,isFetching}=useSuspenseQuery(partyScreensQuery());
 return <div className="space-y-8"><TvHero><Button variant="outline" className="mt-5 rounded-full border-gold/60 bg-emerald-deep/60 text-ivory" disabled={isFetching} onClick={()=>void qc.invalidateQueries({queryKey:["party-screens"]})}><RefreshCw/>{t("refresh")}</Button></TvHero>
 <section aria-labelledby="tv-screens-h"><h2 id="tv-screens-h" className="mb-4 flex items-center gap-2 text-2xl text-ivory"><span aria-hidden className="text-gold">✦</span>{t("tvScreens")}</h2>
 {!data.length&&<div className="tv-empty"><p className="text-ivory/90">{t("noScreens")}</p><Button asChild className="btn-gold mt-4 rounded-full px-5"><Link to="/app/games">{t("tvStart")}</Link></Button></div>}
 <ul className="grid gap-4 sm:grid-cols-2">{data.map(g=>{const Icon=KIND_ICON[g.kind]??MonitorPlay;const live=g.status==="playing";return <li key={g.id} className={`tv-card tv-${g.kind}`}><div className="flex items-start gap-4"><span className="tv-icon"><Icon aria-hidden/></span><div className="min-w-0 flex-1"><h3 className="break-words font-heading text-xl text-ivory">{g.name}</h3><p className="mt-1 text-sm text-ivory/80">{t(`kinds.${g.kind}`)}{!live&&<> · {t(`status.${g.status}`,{defaultValue:g.status})}</>}</p></div>{live&&<span className="live-badge"><span aria-hidden/>{t("tvLive")}</span>}</div><ScreenLink kind={g.kind} code={g.code}><MonitorPlay/>{t("screen")}</ScreenLink></li>;})}</ul></section>
 <section aria-labelledby="tv-games-h"><h2 id="tv-games-h" className="mb-4 flex items-center gap-2 text-2xl text-ivory"><span aria-hidden className="text-gold">✦</span>{t("tvGames")}</h2>
 <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
 <Link to="/app/white-elephant" className="quick-tile quick-ruby"><Gift aria-hidden/><strong>{t("kinds.elephant")}</strong></Link>
 <Link to="/app/trivia" className="quick-tile quick-night"><Lightbulb aria-hidden/><strong>{t("kinds.trivia")}</strong></Link>
 <Link to="/app/bingo" className="quick-tile quick-ivory"><Grid3x3 aria-hidden/><strong>{t("kinds.bingo")}</strong></Link>
 <Link to="/app/challenge-wheel" className="quick-tile quick-gold"><CircleDot aria-hidden/><strong>{t("kinds.wheel")}</strong></Link>
 <Link to="/app/voting" className="quick-tile"><Vote aria-hidden/><strong>{t("kinds.voting")}</strong></Link>
 </div></section></div>;
}
function ScreenLink({kind,code,children}:{kind:string;code:string;children:React.ReactNode}){
 if(kind==="elephant")return <Button asChild className="btn-gold mt-4 w-full rounded-full"><Link to="/we/screen/$code" params={{code}} target="_blank">{children}</Link></Button>;
 if(kind==="bingo")return <Button asChild className="btn-gold mt-4 w-full rounded-full"><Link to="/bingo/screen/$code" params={{code}} target="_blank">{children}</Link></Button>;
 if(kind==="trivia")return <Button asChild className="btn-gold mt-4 w-full rounded-full"><Link to="/trivia/screen/$code" params={{code}} target="_blank">{children}</Link></Button>;
 return <Button asChild className="btn-gold mt-4 w-full rounded-full"><Link to="/party/screen/$code" params={{code}} target="_blank">{children}</Link></Button>;
}
export function PartyScreenPage({code}:{code:string}){
 const {t}=useTranslation("party");const q=usePartyScreen(code);const [full,setFull]=useState(false);const [supported,setSupported]=useState(false);const [error,setError]=useState<string|null>(null);
 useEffect(()=>{setSupported(document.fullscreenEnabled);const change=()=>setFull(Boolean(document.fullscreenElement));document.addEventListener("fullscreenchange",change);return()=>document.removeEventListener("fullscreenchange",change);},[]);
 const toggle=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{setError("generic");}};
 if(q.isPending)return <PartyLoading/>;if(!q.data)return <div className="p-6"><PartyError code={q.isError?"generic":"not_found"}/><Button onClick={()=>void q.refetch()}>{t("retry")}</Button></div>;
 const s=q.data;
 return <div className="min-h-screen space-y-6 bg-background p-5 text-foreground sm:p-8"><header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4"><div><h1 className="break-words text-3xl text-champagne">{s.name}</h1><p className="text-muted-foreground">{t(s.mode)} · {t(`status.${s.status}`)}</p></div><Button variant="outline" size="icon" disabled={!supported} aria-label={t(full?"exitFullscreen":"fullscreen")} onClick={()=>void toggle()}>{full?<Minimize/>:<Maximize/>}</Button></header>
 {s.status==="lobby"?<section className="space-y-4"><p className="break-all text-muted-foreground">{publicUrl("/party/join")}</p><p className="font-display text-5xl text-champagne">{s.join_code}</p><h2 className="text-xl">{t("players",{n:s.players.length})}</h2><ul className="flex flex-wrap gap-3">{s.players.map(p=><li key={p.id} className="break-words">{p.name}</li>)}</ul></section>:s.mode==="wheel"?<div className="grid gap-8 lg:grid-cols-2"><WheelDisplay s={s} threeD/><PartyScores s={s}/></div>:<PollResults s={s}/>}
 <PartyError code={q.isError?"generic":error}/></div>;
}
