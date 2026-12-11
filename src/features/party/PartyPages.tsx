import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Check, Loader2, MonitorPlay, Plus, Trash2, Trophy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SharePanel } from "@/features/sharing/SharePanel";
import { publicUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import { pollConfig, wheelConfig, winningChoices, type PartyMode } from "./rules";
import { WheelDisplay } from "./WheelDisplay";
import { createParty, deleteParty, partyGamesQuery, partyStep, partyJoin, partyLookup, partyVote, readSeat, saveSeat, usePartyHost, usePartyPlayer, type PartySnapshot } from "./api";
const band="space-y-4 border-b border-border pb-6";
export function PartyError({code}:{code:string|null}){const {t}=useTranslation("party");return code?<p role="alert" className="text-sm text-destructive">{t(`errors.${code}`,{defaultValue:t("errors.generic")})}</p>:null;}
export function PartyLoading(){const {t}=useTranslation("party");return <p role="status" className="flex items-center gap-2 p-6 text-muted-foreground"><Loader2 className="size-5 animate-spin"/>{t("loading")}</p>;}
export function PartyListPage({mode}:{mode:PartyMode}){
 const {t,i18n}=useTranslation("party");const navigate=useNavigate();const qc=useQueryClient();const {data:games}=useSuspenseQuery(partyGamesQuery(mode));
 const changed=useRef(false);
 const [name,setName]=useState("");const [challenges,setChallenges]=useState<string[]>(()=>Array.from({length:8},(_,i)=>t(`defaults.${i}`)));
 const [polls,setPolls]=useState<{prompt:string;options:string[]}[]>([]);const [prompt,setPrompt]=useState("");const [options,setOptions]=useState("");
 const [error,setError]=useState<string|null>(null);const [busy,setBusy]=useState(false);
 useEffect(()=>{if(!changed.current)setChallenges(Array.from({length:8},(_,i)=>t(`defaults.${i}`)));},[i18n.language,t]);
 const add=()=>{const q={prompt:prompt.trim(),options:options.split("\n").map(v=>v.trim()).filter(Boolean)};if(!pollConfig.safeParse([q]).success||polls.length>=20)return setError("config");setPolls(v=>[...v,q]);setPrompt("");setOptions("");setError(null);};
 const submit=async(e:FormEvent)=>{e.preventDefault();if(!name.trim()||name.trim().length>100)return setError("gameName");const config=mode==="wheel"?wheelConfig.safeParse(challenges):pollConfig.safeParse(polls);if(!config.success)return setError("config");setBusy(true);setError(null);
 try{const id=await createParty(mode,name.trim(),config.data);await qc.invalidateQueries({queryKey:["pg-games",mode]});if(mode==="wheel")await navigate({to:"/app/challenge-wheel/$id",params:{id}});else await navigate({to:"/app/voting/$id",params:{id}});}catch{setError("generic");}finally{setBusy(false);}};
 const remove=async(id:string)=>{if(!confirm(t("deleteConfirm")))return;setBusy(true);try{await deleteParty(id);await qc.invalidateQueries({queryKey:["pg-games",mode]});}catch{setError("generic");}finally{setBusy(false);}};
 return <div className="space-y-8 text-foreground"><header><h1 className="text-3xl">{t(mode)}</h1><p className="mt-2 text-muted-foreground">{t(mode==="wheel"?"introWheel":"introVoting")}</p></header>
 <form onSubmit={e=>void submit(e)} className={band}><div><Label htmlFor="party-name">{t("name")}</Label><Input id="party-name" value={name} maxLength={100} onChange={e=>setName(e.target.value)} className="mt-2 h-12"/></div>
 {mode==="wheel"?<fieldset className="space-y-3"><legend className="mb-3 text-xl">{t("challenges")}</legend>{challenges.map((c,i)=><div key={i}><Label htmlFor={`challenge-${i}`}>{t("challenge",{n:i+1})}</Label><Textarea id={`challenge-${i}`} value={c} maxLength={200} onChange={e=>{changed.current=true;setChallenges(v=>v.map((x,j)=>j===i?e.target.value:x));}} className="mt-1 min-h-16"/></div>)}</fieldset>:<fieldset className="space-y-3"><legend className="mb-3 text-xl">{t("polls",{n:polls.length})}</legend>
 <ul>{polls.map((p,i)=><li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-border py-2"><span className="break-words">{p.prompt}</span><Button type="button" variant="ghost" size="icon" aria-label={t("removePoll")} onClick={()=>setPolls(v=>v.filter((_,j)=>i!==j))}><X/></Button></li>)}</ul>
 <div><Label htmlFor="poll-prompt">{t("prompt")}</Label><Input id="poll-prompt" value={prompt} maxLength={200} onChange={e=>setPrompt(e.target.value)} className="mt-1"/></div><div><Label htmlFor="poll-options">{t("options")}</Label><Textarea id="poll-options" value={options} onChange={e=>setOptions(e.target.value)} maxLength={648} className="mt-1 min-h-28"/></div><Button type="button" variant="outline" onClick={add}><Plus/>{t("addPoll")}</Button></fieldset>}
 <PartyError code={error}/><Button type="submit" disabled={busy} className="h-12"><Plus/>{t("create")}</Button></form>
 <section className="space-y-3"><h2 className="text-xl">{t("mine")}</h2>{!games.length&&<p className="text-muted-foreground">{t("empty")}</p>}<ul className="space-y-3">{games.map(g=><li key={g.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-card p-4"><div className="min-w-0">{mode==="wheel"?<Link to="/app/challenge-wheel/$id" params={{id:g.id}} className="block truncate text-xl">{g.name}</Link>:<Link to="/app/voting/$id" params={{id:g.id}} className="block truncate text-xl">{g.name}</Link>}<p className="text-sm text-muted-foreground">{t(`status.${g.status}`)} · {g.join_code}</p></div><Button size="icon" variant="ghost" disabled={busy} aria-label={t("delete")} onClick={()=>void remove(g.id)}><Trash2/></Button></li>)}</ul></section></div>;
}
export function PartyScores({s}:{s:PartySnapshot}){const {t}=useTranslation("party");return <section className="space-y-3"><h2 className="flex items-center gap-2 text-xl"><Trophy className="size-5 text-champagne"/>{t("standings")}</h2><ol className="space-y-2">{s.players.map((p,i)=><li key={p.id} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] gap-2 border-b border-border py-2"><span className="text-champagne">{s.players.findIndex(x=>x.score===p.score)+1||i+1}</span><span className="break-words">{p.name}</span><span className="text-sm">{t("score",{n:p.score})}</span></li>)}</ol></section>;}
export function PollResults({s}:{s:PartySnapshot}){const {t}=useTranslation("party");const r=s.round;if(!r)return null;const wins=winningChoices(r.counts??[]);return <section className="space-y-4"><h2 className="break-words text-2xl">{r.prompt}</h2><p className="text-sm text-muted-foreground">{t("voted",{n:r.voted,total:s.players.length})}</p><ul className="space-y-3">{r.options.map((o,i)=><li key={i} className={cn("grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-lg border border-border p-4",wins.includes(i)&&"border-champagne bg-champagne/10")}><span className="break-words">{o}</span>{r.counts&&<span className="tabular-nums">{r.counts[i]??0}{wins.includes(i)&&<Check aria-label={t("winner")} className="ml-2 inline size-4"/>}</span>}</li>)}</ul>{r.counts&&wins.length===0&&<p>{t("noVotes")}</p>}</section>;}
export function PartyHostPage({id}:{id:string}){
 const {t}=useTranslation("party");const q=usePartyHost(id);const [busy,setBusy]=useState(false);const [error,setError]=useState<string|null>(null);
 const step=async(a:string)=>{if(!q.data)return;if(a==="end"&&!confirm(t("finishConfirm")))return;setBusy(true);setError(null);try{const r=await partyStep(id,a,q.data.version);if(r!=="ok")setError(r);}catch{setError("generic");}finally{await q.refetch();setBusy(false);}};
 if(q.isPending)return <PartyLoading/>;if(!q.data)return <div><PartyError code={q.isError?"generic":"not_found"}/><Button onClick={()=>void q.refetch()}>{t("retry")}</Button></div>;
 const s=q.data;const url=publicUrl(`/party/join?code=${s.join_code??""}`);
 return <div className="space-y-6 text-foreground"><header><h1 className="break-words text-3xl">{s.name}</h1><p className="text-muted-foreground">{t(s.mode)} · {t(`status.${s.status}`)}</p></header>
 {s.status==="lobby"&&<section className={band}><p>{t("code")}</p><p data-testid="party-code" className="font-display text-4xl text-champagne">{s.join_code}</p><SharePanel title={t("share")} url={url} message={t("shareMsg",{name:s.name,code:s.join_code})} subject={s.name} qr/></section>}
 {s.screen_code&&<Button asChild variant="outline"><Link to="/party/screen/$code" params={{code:s.screen_code}} target="_blank"><MonitorPlay/>{t("screen")}</Link></Button>}
 {s.mode==="wheel"&&s.status!=="lobby"&&<WheelDisplay s={s}/>}{s.mode==="voting"&&s.round&&<PollResults s={s}/>}
 <div className="flex flex-wrap gap-3">{s.status==="lobby"&&<Button disabled={busy||!s.players.length} onClick={()=>void step("start")} className="h-12">{t("start")}</Button>}
 {s.mode==="wheel"&&s.status==="playing"&&(s.round&&!s.round.resolved?<><Button disabled={busy} onClick={()=>void step("complete")} className="h-12">{t("complete")}</Button><Button variant="outline" disabled={busy} onClick={()=>void step("skip")} className="h-12">{t("skip")}</Button></>:<Button disabled={busy} onClick={()=>void step("spin")} className="h-12">{t("spin")}</Button>)}
 {s.mode==="voting"&&s.status==="playing"&&<Button disabled={busy} onClick={()=>void step("reveal")} className="h-12">{t("reveal")}</Button>}{s.mode==="voting"&&s.status==="reveal"&&<Button disabled={busy} onClick={()=>void step("next")} className="h-12">{s.index+1>=(s.total??0)?t("finish"):t("next")}</Button>}
 {s.status!=="finished"&&<Button variant="outline" disabled={busy} onClick={()=>void step("end")} className="h-12">{t("endNow")}</Button>}</div><PartyError code={error??(q.isError?"generic":null)}/>
 {s.mode==="wheel"?<PartyScores s={s}/>:<section><h2 className="text-xl">{t("players",{n:s.players.length})}</h2><ul className="mt-3 flex flex-wrap gap-3">{s.players.map(p=><li key={p.id} className="break-words">{p.name}</li>)}</ul></section>}</div>;
}
export function PartyJoinPage({initialCode}:{initialCode:string}){
 const {t}=useTranslation("party");const navigate=useNavigate();const [code,setCode]=useState(initialCode.toUpperCase().slice(0,6));const [name,setName]=useState("");const [busy,setBusy]=useState(false);const [error,setError]=useState<string|null>(null);
 const submit=async(e:FormEvent)=>{e.preventDefault();if(!/^[A-Z0-9]{6}$/.test(code.trim()))return setError("code");setBusy(true);setError(null);try{const g=await partyLookup(code);if(g&&readSeat(g.id)){await navigate({to:"/party/play/$gameId",params:{gameId:g.id}});return;}if(!name.trim()||name.trim().length>40){setError("name");return;}
 try{localStorage.setItem("jg-pg-check","1");localStorage.removeItem("jg-pg-check");}catch{setError("storage");return;}
 const r=await partyJoin(code.trim(),name.trim());if(!r.game_id||!r.token||r.error){setError(r.error??"generic");return;}saveSeat(r.game_id,r.token);await navigate({to:"/party/play/$gameId",params:{gameId:r.game_id}});}catch{setError("generic");}finally{setBusy(false);}};
 return <div className="mx-auto min-h-screen max-w-md px-4 py-10"><h1 className="text-3xl">{t("join")}</h1><form onSubmit={e=>void submit(e)} className="mt-6 space-y-5"><div><Label htmlFor="party-code">{t("code")}</Label><Input id="party-code" value={code} autoComplete="off" onChange={e=>setCode(e.target.value.toUpperCase().slice(0,6))} className="mt-2 h-12 text-center text-xl"/></div><div><Label htmlFor="party-player">{t("playerName")}</Label><Input id="party-player" value={name} maxLength={40} onChange={e=>setName(e.target.value)} className="mt-2 h-12"/></div><PartyError code={error}/><Button disabled={busy} className="h-12 w-full">{t("enter")}</Button></form></div>;
}
export function PartyPlayPage({gameId}:{gameId:string}){
 const {t}=useTranslation("party");const [token,setToken]=useState<string|null>(null);const [checked,setChecked]=useState(false);useEffect(()=>{setToken(readSeat(gameId));setChecked(true);},[gameId]);const q=usePartyPlayer(token);
 if(!checked||(token&&q.isPending))return <PartyLoading/>;if(!token||q.data===null)return <div className="mx-auto max-w-md space-y-4 px-4 py-10"><p>{t("noSeat")}</p><Button asChild><Link to="/party/join">{t("join")}</Link></Button></div>;
 if(!q.data)return <div className="p-6"><PartyError code="generic"/><Button onClick={()=>void q.refetch()}>{t("retry")}</Button></div>;
 return <Player s={q.data} token={token} refresh={()=>q.refetch()} disconnected={q.isError}/>;
}
function Player({s,token,refresh,disconnected}:{s:PartySnapshot;token:string;refresh:()=>Promise<unknown>;disconnected:boolean}){
 const {t}=useTranslation("party");const [busy,setBusy]=useState(false);const [error,setError]=useState<string|null>(null);
 const vote=async(i:number)=>{if(!s.round)return;setBusy(true);setError(null);try{const r=await partyVote(token,s.round.id,i);if(r!=="ok")setError(r);}catch{setError("generic");}finally{await refresh();setBusy(false);}};
 return <div className="mx-auto min-h-screen max-w-lg space-y-6 px-4 py-6 text-foreground"><header><p className="text-muted-foreground">{s.name}</p><h1 className="break-words text-2xl">{s.me?.name}</h1><p className="text-muted-foreground">{t(`status.${s.status}`)}</p></header>
 {s.status==="lobby"?<p role="status" className="border-y border-border py-6 text-center">{t("waiting")}</p>:s.mode==="wheel"?<><WheelDisplay s={s}/><PartyScores s={s}/></>:s.round?<section className="space-y-4">{!s.round.resolved&&<h2 className="break-words text-2xl">{s.round.prompt}</h2>}
 {s.round.resolved?<PollResults s={s}/>:s.me?.choice!=null?<p role="status" className="border-y border-champagne py-5 text-center">{t("voteLocked")}</p>:<div className="grid gap-3">{s.round.options.map((o,i)=><Button key={i} variant="outline" disabled={busy||disconnected} onClick={()=>void vote(i)} className="h-auto min-h-14 whitespace-normal break-words p-4 text-left">{o}</Button>)}</div>}
 <p className="text-sm text-muted-foreground">{t("voteNote")}</p></section>:null}<PartyError code={disconnected?"generic":error}/>{disconnected&&<Button variant="outline" onClick={()=>void refresh()}>{t("retry")}</Button>}</div>;
}
