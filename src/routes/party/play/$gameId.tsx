import { createFileRoute } from "@tanstack/react-router";
import { PartyPlayPage } from "@/features/party/PartyPages";
export const Route = createFileRoute("/party/play/$gameId")({
ssr:false,
head:()=>({meta:[{title:"Mi partida · JoyGather"},{name:"description",content:"Participa en desafíos y vota desde tu teléfono en tu sala de JoyGather."},{property:"og:title",content:"Mi partida · JoyGather"},{property:"og:description",content:"Participa en desafíos y vota desde tu teléfono en tu sala de JoyGather."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex, nofollow"}]}),
component:Page,
});
function Page(){const {gameId}=Route.useParams();return <PartyPlayPage gameId={gameId}/>;}
