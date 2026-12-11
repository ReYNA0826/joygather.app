import { createFileRoute } from '@tanstack/react-router';
import { CardsListPage } from '@/features/cards/CardPages';
import { cardsQuery } from '@/features/cards/api';
export const Route = createFileRoute('/app/cards/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(cardsQuery()),
  head: () => ({ meta: [{ title: 'Mis tarjetas · JoyGather' }, { name: 'description', content: 'Crea y comparte tarjetas personales de JoyGather.' }, { property: 'og:title', content: 'Mis tarjetas · JoyGather' }, { property: 'og:description', content: 'Tus tarjetas personales y borradores privados.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  component: CardsListPage,
});
