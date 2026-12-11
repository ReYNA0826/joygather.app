import { createFileRoute } from "@tanstack/react-router";
import { PartyScreenPage } from "@/features/party/PartyViews";
export const Route = createFileRoute("/party/screen/$code")({
ssr:false,
head:()=>({meta:[{title:"Party TV · En vivo · JoyGather"},{name:"description",content:"Muestra desafíos, votos y clasificaciones en la pantalla grande de JoyGather."},{property:"og:title",content:"Party TV · En vivo · JoyGather"},{property:"og:description",content:"Muestra desafíos, votos y clasificaciones en la pantalla grande de JoyGather."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex, nofollow"}]}),
component:Page,
});
function Page(){const {code}=Route.useParams();return <PartyScreenPage code={code}/>;}
