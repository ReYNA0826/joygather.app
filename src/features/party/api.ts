import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { PartyMode } from "./rules";
const player = z.object({ id: z.string(), name: z.string(), score: z.number().int().nonnegative() });
export const partySnapshotSchema = z.object({
 id:z.string(),name:z.string(),mode:z.enum(["wheel","voting"]),status:z.enum(["lobby","playing","reveal","finished"]),version:z.number().int(),index:z.number().int(),total:z.number().nullable(),join_code:z.string().nullable(),screen_code:z.string().nullable(),
 players:z.array(player), me:player.extend({choice:z.number().int().nullable()}).nullable(),
 round:z.object({id:z.string(),prompt:z.string(),options:z.array(z.string()),segment:z.number().int().min(0).max(7).nullable(),player_id:z.string().nullable(),resolved:z.boolean(),awarded:z.number(),voted:z.number(),counts:z.array(z.number().int().nonnegative()).nullable()}).nullable(),
});
export type PartySnapshot=z.infer<typeof partySnapshotSchema>;
function unwrap<T>(res:{data:unknown;error:{message:string}|null}):T {if(res.error)throw new Error(res.error.message);return res.data as T;}
const live=(key:unknown[],fn:()=>Promise<unknown>,enabled=true)=>({queryKey:key,enabled,retry:1,refetchInterval:1500,refetchIntervalInBackground:false,queryFn:async()=>{const s=await fn();return s==null?null:partySnapshotSchema.parse(s);}});
export const usePartyHost=(id:string)=>useQuery(live(["pg-host",id],async()=>unwrap(await supabase.rpc("pg_host",{_game:id}))));
export const usePartyPlayer=(token:string|null)=>useQuery(live(["pg-player",token],async()=>unwrap(await supabase.rpc("pg_state",{_token:token??""})),token!=null));
export const usePartyScreen=(code:string)=>useQuery(live(["pg-screen",code],async()=>unwrap(await supabase.rpc("pg_screen",{_code:code}))));
export const partyGamesQuery=(mode:PartyMode)=>queryOptions({queryKey:["pg-games",mode],queryFn:async()=>{const {data,error}=await supabase.from("pg_games").select("id,name,mode,status,join_code").eq("mode",mode).order("created_at",{ascending:false});if(error)throw new Error(error.message);return data??[];}});
export const createParty=async(mode:PartyMode,name:string,config:unknown)=>unwrap<string>(await supabase.rpc("pg_create",{_mode:mode,_name:name,_config:config as never}));
export async function deleteParty(id:string){const {error}=await supabase.from("pg_games").delete().eq("id",id);if(error)throw new Error(error.message);}
export const partyStep=async(id:string,action:string,version:number)=>unwrap<string>(await supabase.rpc("pg_step",{_game:id,_action:action,_version:version}));
export const partyJoin=async(code:string,name:string)=>unwrap<{game_id?:string;token?:string;error?:string}>(await supabase.rpc("pg_join",{_code:code,_name:name}));
export const partyLookup=async(code:string)=>unwrap<{id:string}|null>(await supabase.rpc("pg_lookup",{_code:code}));
export const partyVote=async(token:string,round:string,choice:number)=>unwrap<string>(await supabase.rpc("pg_vote",{_token:token,_round:round,_choice:choice}));
export function readSeat(id:string){try{return localStorage.getItem(`jg-pg-seat:${id}`);}catch{return null;}}
export function saveSeat(id:string,token:string){localStorage.setItem(`jg-pg-seat:${id}`,token);}
const screenSchema=z.object({id:z.string(),name:z.string(),kind:z.enum(["wheel","voting","trivia","bingo","elephant"]),status:z.string(),code:z.string()});
export const partyScreensQuery=()=>queryOptions({queryKey:["party-screens"],queryFn:async()=>z.array(screenSchema).parse(unwrap(await supabase.rpc("party_screens")))});
export const standingsSchema=z.array(z.object({id:z.string(),name:z.string(),kind:z.enum(["wheel","trivia","bingo"]),status:z.string(),players:z.array(z.object({id:z.string(),name:z.string(),score:z.number().nullable(),rank:z.number().nullable()}))}));
export const standingsQuery=()=>queryOptions({queryKey:["party-standings"],queryFn:async()=>standingsSchema.parse(unwrap(await supabase.rpc("party_leaderboards")))});
