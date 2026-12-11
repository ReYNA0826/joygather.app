import { createFileRoute } from "@tanstack/react-router";
import { PartyHostPage } from "@/features/party/PartyPages";
export const Route = createFileRoute("/app/voting/$id")({
head:()=>({meta:[{title:"Votaciones · Anfitrión · JoyGather"},{name:"description",content:"Abre preguntas, cierra votos y revela los resultados de tu sala en JoyGather."},{property:"og:title",content:"Votaciones · Anfitrión · JoyGather"},{property:"og:description",content:"Abre preguntas, cierra votos y revela los resultados de tu sala en JoyGather."},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex, nofollow"}]}),
component:Page,
});
function Page(){const {id}=Route.useParams();return <PartyHostPage id={id}/>;}
