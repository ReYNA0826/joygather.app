import { createFileRoute } from "@tanstack/react-router";
import { PartyListPage } from "@/features/party/PartyPages";
import { partyGamesQuery } from "@/features/party/api";
export const Route = createFileRoute("/app/voting/")({
loader:({context})=>context.queryClient.ensureQueryData(partyGamesQuery("voting")),
head:()=>({meta:[{title:"Votaciones · JoyGather"},{name:"description",content:"Prepara preguntas y opciones para tus votaciones en vivo en JoyGather."},{property:"og:title",content:"Votaciones · JoyGather"},{property:"og:description",content:"Prepara preguntas y opciones para tus votaciones en vivo en JoyGather."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex, nofollow"}]}),
component:Page,
});
function Page(){return <PartyListPage mode="voting"/>;}
