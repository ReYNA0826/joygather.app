import { createFileRoute } from '@tanstack/react-router';
import { CardEditorPage } from '@/features/cards/CardPages';
import { cardQuery } from '@/features/cards/api';
export const Route = createFileRoute('/app/cards/$id')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(cardQuery(params.id)),
  head: () => ({ meta: [{ title: 'Editor de tarjetas · JoyGather' }, { name: 'description', content: 'Personaliza y publica una tarjeta de JoyGather.' }, { property: 'og:title', content: 'Editor de tarjetas · JoyGather' }, { property: 'og:description', content: 'Mensajes, fotos y videos para una tarjeta personal.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  component: EditorRoute,
});
function EditorRoute() { return <CardEditorPage id={Route.useParams().id} />; }
