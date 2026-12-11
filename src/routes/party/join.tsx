import { createFileRoute } from "@tanstack/react-router";
import { PartyJoinPage } from "@/features/party/PartyPages";
export const Route = createFileRoute("/party/join")({
ssr:false,
validateSearch:(s:Record<string,unknown>):{code?:string}=>typeof s["code"]==="string"?{code:s["code"]}:{},
head:()=>({meta:[{title:"Unirme a jugar · JoyGather"},{name:"description",content:"Únete a una Ruleta o Votación de JoyGather con el código del anfitrión, sin cuenta."},{property:"og:title",content:"Unirme a jugar · JoyGather"},{property:"og:description",content:"Únete a una Ruleta o Votación de JoyGather con el código del anfitrión, sin cuenta."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex, nofollow"}]}),
component:Page,
});
function Page(){const {code}=Route.useSearch();return <PartyJoinPage initialCode={code??""}/>;}
