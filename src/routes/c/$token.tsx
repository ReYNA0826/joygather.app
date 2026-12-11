import { createFileRoute } from '@tanstack/react-router';
import { SharedCardPage } from '@/features/cards/CardPages';
export const Route = createFileRoute('/c/$token')({
  head: () => ({ meta: [{ title: 'Una tarjeta para ti · JoyGather' }, { name: 'description', content: 'Abre tu tarjeta personal de JoyGather.' }, { property: 'og:title', content: 'Una tarjeta para ti · JoyGather' }, { property: 'og:description', content: 'Un mensaje especial, compartido contigo mediante un enlace privado.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex, nofollow' }, { name: 'referrer', content: 'no-referrer' }] }),
  component: SharedRoute,
});
function SharedRoute() { return <SharedCardPage token={Route.useParams().token} />; }
