import {describe,it,expect} from "vitest";
import {wheelConfig,pollConfig,winningChoices,CHALLENGE_POINTS} from "@/features/party/rules";
import {partySnapshotSchema,standingsSchema} from "@/features/party/api";
describe("Party game rules",()=>{
 it("requires exactly eight nonempty wheel challenges",()=>{expect(wheelConfig.safeParse(Array(8).fill("Reto")).success).toBe(true);expect(wheelConfig.safeParse(Array(7).fill("Reto")).success).toBe(false);expect(wheelConfig.safeParse([...Array(7).fill("Reto")," "]).success).toBe(false);});
 it("requires at least one poll with two to eight options",()=>{expect(pollConfig.safeParse([{prompt:"Pregunta",options:["A","B"]}]).success).toBe(true);expect(pollConfig.safeParse([]).success).toBe(false);expect(pollConfig.safeParse([{prompt:"Pregunta",options:["A"]}]).success).toBe(false);expect(pollConfig.safeParse([{prompt:"Pregunta",options:Array(9).fill("A")}]).success).toBe(false);});
 it("identifies all tied winners, never invents a winner for zero votes",()=>{expect(winningChoices([3,1,3])).toEqual([0,2]);expect(winningChoices([0,0])).toEqual([]);expect(winningChoices([])).toEqual([]);});
 it("awards 100 points for completed wheel challenges",()=>{expect(CHALLENGE_POINTS).toBe(100);});
 it("rejects forged out of range wheel results",()=>{const base={id:"game",name:"Wheel",mode:"wheel",status:"playing",version:1,index:0,total:null,join_code:null,screen_code:null,players:[],me:null,round:{id:"r",prompt:"Reto",options:Array(8).fill("Reto"),segment:7,player_id:null,resolved:false,awarded:0,voted:0,counts:null}};expect(partySnapshotSchema.safeParse(base).success).toBe(true);expect(partySnapshotSchema.safeParse({...base,round:{...base.round,segment:8}}).success).toBe(false);});
 it("supports real bingo ranks without inventing points",()=>{expect(standingsSchema.parse([{id:"g",name:"Bingo",kind:"bingo",status:"finished",players:[{id:"p",name:"Ana",score:null,rank:1}]}])[0]?.players[0]?.score).toBeNull();});
});
