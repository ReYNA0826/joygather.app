import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { GameCenterScene, type GameCenterHandle } from "@/design-system/3d/GameCenterScene";
import { useEffects } from "@/design-system/effects/effects-provider";
import { flags } from "@/lib/flags";
import type { PartySnapshot } from "./api";
const fills = ["fill-burgundy", "fill-ivory", "fill-forest", "fill-champagne"];
export function DrawnWheel({ segment, zeroBased = false }: { segment: number | null; zeroBased?: boolean }) {
 return <svg viewBox="0 0 220 220" aria-hidden className="mx-auto h-48 w-48 sm:h-60 sm:w-60">
  {Array.from({length:8},(_,i)=>{
   const a=(i*45-90)*Math.PI/180,b=((i+1)*45-90)*Math.PI/180;
   return <g key={i}><path d={`M110 110 L${110+100*Math.cos(a)} ${110+100*Math.sin(a)} A100 100 0 0 1 ${110+100*Math.cos(b)} ${110+100*Math.sin(b)} Z`} className={fills[i%4]} />
    <text x={110+70*Math.cos((a+b)/2)} y={115+70*Math.sin((a+b)/2)} textAnchor="middle" className={i%4===0||i%4===2?"fill-ivory":"fill-emerald-deep"} fontSize="18">{zeroBased ? i : i+1}</text></g>;
  })}
  {segment!=null&&<circle cx={110+84*Math.cos(((segment+.5)*45-90)*Math.PI/180)} cy={110+84*Math.sin(((segment+.5)*45-90)*Math.PI/180)} r="15" className="fill-none stroke-foreground" strokeWidth="4"/>}
 </svg>;
}
/** Sends only the server-decided segment; personal names and challenge text never enter the iframe. */
export function WheelDisplay({ s, threeD=false }: { s:PartySnapshot;threeD?:boolean }) {
 const {t}=useTranslation("party");const {level}=useEffects();const [wide,setWide]=useState(false);
 useEffect(()=>{const m=window.matchMedia("(min-width: 768px)");const change=()=>setWide(m.matches);change();m.addEventListener("change",change);return()=>m.removeEventListener("change",change);},[]);
 const segment=s.round?.segment??null;
 return <div className="space-y-3">{threeD&&wide&&level==="full"&&flags.spline_game_center?<LiveWheel s={s}/>:<><DrawnWheel segment={segment}/><p data-testid="scene-status" className="sr-only">{t("sceneFallback")}</p></>}
  {s.round?<div className="space-y-2 text-center"><p className="text-muted-foreground">{t("round",{n:s.index+1})} · {(segment??0)+1}</p><h2 className="break-words text-2xl text-foreground">{s.round.prompt}</h2><p className="text-champagne">{t("turn",{name:s.players.find(p=>p.id===s.round?.player_id)?.name??""})}</p>{s.round.resolved&&<p>{t("resolved",{n:s.round.awarded})}</p>}</div>:<p className="text-center text-muted-foreground">{t("noRound")}</p>}
 </div>;
}
function LiveWheel({s}:{s:PartySnapshot}){
 const {t}=useTranslation("party");const ref=useRef<GameCenterHandle>(null);const [framed,setFramed]=useState(false);const [generation,setGeneration]=useState(0);const [state,setState]=useState("sceneLoading");const [unavailable,setUnavailable]=useState(false);const last=useRef<string|null>(null);
 const send=useCallback(()=>{if(!framed||!s.round||s.round.segment==null||last.current===s.round.id)return;const m=ref.current?.send({type:"wheel",payload:{segment:s.round.segment}});if(m){last.current=s.round.id;setState("sceneReady");}},[framed,s.round]);
 useEffect(send,[send]);
 useEffect(()=>{if(generation>0)ref.current?.send({type:"show",payload:{component:"MagicWheel"}});},[generation]);
 if(unavailable)return <><DrawnWheel segment={s.round?.segment??null}/><p data-testid="scene-status" className="sr-only">{t("sceneFallback")}</p></>;
 return <div data-testid="live-wheel" className="mx-auto max-w-[280px]"><GameCenterScene ref={ref} onUnavailable={()=>setUnavailable(true)} onReady={()=>{last.current=null;setFramed(false);setState("sceneReady");setGeneration(v=>v+1);}} onFramed={()=>setFramed(true)} onEvent={(e)=>{if(e.event==="animationDone"&&e.type==="wheel")setState("sceneFinished");if(e.event==="rejected")setUnavailable(true);}}/>
 <p data-testid="scene-status" className="sr-only">{t(state)}</p></div>;
}
