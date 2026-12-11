import { createFileRoute } from "@tanstack/react-router";
import { PartyListPage } from "@/features/party/PartyPages";
import { partyGamesQuery } from "@/features/party/api";
export const Route = createFileRoute("/app/challenge-wheel/")({
loader:({context})=>context.queryClient.ensureQueryData(partyGamesQuery("wheel")),
head:()=>({meta:[{title:"Ruleta de desafíos · JoyGather"},{name:"description",content:"Crea una ruleta de ocho desafíos y comparte una sala con tus invitados en JoyGather."},{property:"og:title",content:"Ruleta de desafíos · JoyGather"},{property:"og:description",content:"Crea una ruleta de ocho desafíos y comparte una sala con tus invitados en JoyGather."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex, nofollow"}]}),
component:Page,
});
function Page(){return <PartyListPage mode="wheel"/>;}
