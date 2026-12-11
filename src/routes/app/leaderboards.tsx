import { createFileRoute } from "@tanstack/react-router";
import { LeaderboardsPage } from "@/features/party/PartyViews";
import { standingsQuery } from "@/features/party/api";
export const Route = createFileRoute("/app/leaderboards")({
loader:({context})=>context.queryClient.ensureQueryData(standingsQuery()),
head:()=>({meta:[{title:"Clasificaciones · JoyGather"},{name:"description",content:"Consulta los puntos y puestos reales de tus partidas en JoyGather."},{property:"og:title",content:"Clasificaciones · JoyGather"},{property:"og:description",content:"Consulta los puntos y puestos reales de tus partidas en JoyGather."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex, nofollow"}]}),
component:Page,
});
function Page(){return <LeaderboardsPage/>;}
