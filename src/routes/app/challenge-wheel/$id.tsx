import { createFileRoute } from "@tanstack/react-router";
import { PartyHostPage } from "@/features/party/PartyPages";
export const Route = createFileRoute("/app/challenge-wheel/$id")({
head:()=>({meta:[{title:"Ruleta · Anfitrión · JoyGather"},{name:"description",content:"Controla los turnos y confirma los desafíos de tu Ruleta en JoyGather."},{property:"og:title",content:"Ruleta · Anfitrión · JoyGather"},{property:"og:description",content:"Controla los turnos y confirma los desafíos de tu Ruleta en JoyGather."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex, nofollow"}]}),
component:Page,
});
function Page(){const {id}=Route.useParams();return <PartyHostPage id={id}/>;}
