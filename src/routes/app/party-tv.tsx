import { createFileRoute } from "@tanstack/react-router";
import { PartyTvPage } from "@/features/party/PartyViews";
export const Route = createFileRoute("/app/party-tv")({
head:()=>({meta:[{title:"Party TV · JoyGather"},{name:"description",content:"Elige una partida de JoyGather para mostrar su tablero y resultados en Party TV."},{property:"og:title",content:"Party TV · JoyGather"},{property:"og:description",content:"Elige una partida de JoyGather para mostrar su tablero y resultados en Party TV."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex, nofollow"}]}),
component:Page,
});
function Page(){return <PartyTvPage/>;}
