import { useEffect, useRef, useState } from 'react';
import { useQueryClient, useSuspenseQuery, useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useTranslation } from 'react-i18next';
import { Heart, Plus, Upload, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useOrderedDraft } from '@/lib/use-ordered-draft';
import { publicUrl } from '@/lib/site';
import { SharePanel } from '@/features/sharing/SharePanel';
import { cardsQuery, cardQuery, saveCard, sharedCardQuery } from './api';
import { deleteCard, duplicateCard } from './cards.functions';
import { cardSchema, localCardDraftSchema, parseCard, mediaKind, CATEGORIES, OPENINGS, type CardDesign } from './schema';
import { ALLOWED_ACCENTS, SCHEMES, type Scheme } from '@/features/invitations/design';
import { CardView } from './CardView';

export function CardsListPage() {
  const { t } = useTranslation('cards'); const { data } = useSuspenseQuery(cardsQuery());
  const navigate = useNavigate(); const [error, setError] = useState(false); const [busy, setBusy] = useState(false);
  const create = async () => { setBusy(true); setError(false); try {
    const id = await saveCard(null, { template: 'envelope', scheme: 'emerald', accent: 'champagne', category: 'family', title: t('newTitle'), message: t('newMessage'), recipient: '', sender: '', mediaPath: '', mediaType: 'image' });
    await navigate({ to: '/app/cards/$id', params: { id } });
  } catch { setError(true); } finally { setBusy(false); } };
  return <div className="space-y-6"><header><h1 className="text-3xl text-ivory">{t('title')}</h1><p className="mt-2 text-muted-foreground">{t('subtitle')}</p></header>
    <Button disabled={busy} onClick={() => void create()}><Plus aria-hidden />{t('create')}</Button>
    {error && <p role="alert">{t('error')}</p>}
    {!data.length ? <p className="border-t border-border py-8 text-muted-foreground">{t('empty')}</p> : <div className="grid gap-4 sm:grid-cols-2">{data.map(card => <Link key={card.id} to="/app/cards/$id" params={{ id: card.id }} className="rounded-lg border border-border bg-card p-5 focus-visible:outline-2 focus-visible:outline-champagne"><Heart className="mb-4 text-champagne" aria-hidden /><h2 className="break-words text-xl text-ivory">{parseCard(card.draft)?.title}</h2><p className="mt-2 text-sm text-muted-foreground">{t(card.published ? 'published' : 'draft')}</p></Link>)}</div>}
  </div>;
}

export function CardEditorPage({ id }: { id: string }) {
  const { data: card } = useSuspenseQuery(cardQuery(id));
  const parsed = parseCard(card.draft);
  if (!parsed) return <CardUnavailable />;
  return <Editor key={id} id={id} owner={card.owner_id} initial={parsed} published={card.published !== null} />;
}
const swatches = { emerald: 'bg-emerald-deep', burgundy: 'bg-burgundy', midnight: 'bg-midnight', ivory: 'bg-ivory', champagne: 'bg-champagne', snow: 'bg-snow' };
function Editor({ id, owner, initial, published }: { id: string; owner: string; initial: CardDesign; published: boolean }) {
  const { t } = useTranslation('cards'); const qc = useQueryClient(); const navigate = useNavigate();
  const remove = useServerFn(deleteCard);
  const duplicate = useServerFn(duplicateCard);
  const [isPublished, setPublished] = useState(published);
  const [status, setStatus] = useState('saved');
  const draft = useOrderedDraft(`card:${owner}:${id}`, initial, async value => { await saveCard(id, cardSchema.parse(value)); await qc.invalidateQueries({ queryKey: ['cards'] }); }, value => localCardDraftSchema.parse(value), 650);
  const design = draft.value;
  const setDesign = draft.setValue;
  const [busy, setBusy] = useState(false); const [url, setUrl] = useState<string | null>(null);
  const [publishError, setPublishError] = useState(false);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null); const [mobile, setMobile] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const enqueue = async (value: CardDesign) => { draft.setValue(value); await draft.flush(); };
  useEffect(() => {
    let alive = true; setMediaUrl(null);
    if (design.mediaPath) void supabase.storage.from('magic-card-media').createSignedUrl(design.mediaPath, 3600).then(r => { if (alive) setMediaUrl(r.data?.signedUrl ?? null); });
    return () => { alive = false; };
  }, [design.mediaPath]);
  const update = <K extends keyof CardDesign>(key: K, value: CardDesign[K]) => { setStatus('saved'); setDesign(d => ({ ...d, [key]: value })); };
  const act = async (action: () => Promise<unknown>) => { setBusy(true); try { await action(); return true; } catch { setStatus('error'); return false; } finally { setBusy(false); } };
  const publish = async () => {
    setPublishError(false);
    const succeeded = await act(async () => {
    if (!cardSchema.safeParse(design).success) { setStatus('invalid'); return; }
    const result = await draft.afterSave(async () => { const r = await supabase.rpc('mc_publish', { _id: id }); if (r.error) throw r.error; return r; });
    setUrl(publicUrl(`/c/${result.data}`)); setPublished(true); setStatus('saved'); await qc.invalidateQueries({ queryKey: ['cards'] });
    });
    if (!succeeded) setPublishError(true);
  };
  const upload = async (file: File) => {
    const kind = mediaKind(file.type, file.size); if (!kind) { setStatus('mediaError'); return; }
    try { const image = await createImageBitmap(file); image.close(); } catch { setStatus('mediaError'); return; }
    await act(async () => {
      await enqueue(design);
      const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
      const path = `${owner}/${id}/${crypto.randomUUID()}.${extension}`;
      const result = await supabase.storage.from('magic-card-media').upload(path, file, { contentType: file.type, upsert: false });
      if (result.error) throw result.error;
      setDesign(d => ({ ...d, mediaPath: path, mediaType: kind }));
    });
  };
  return <div className="space-y-6"><Button asChild variant="ghost"><Link to="/app/cards">{t('back')}</Link></Button><h1 className="text-3xl text-ivory">{t('edit')}</h1>
    <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"><form className="space-y-4" onSubmit={e => { e.preventDefault(); void publish(); }}><fieldset disabled={busy} className="min-w-0 space-y-4">
      {(['recipient','sender','title','message'] as const).map(field => <label key={field} className="block space-y-2 text-sm text-ivory"><span>{t(field === 'title' ? 'titleField' : field)}</span>{field === 'message' ? <Textarea aria-label={t('message')} value={design[field]} maxLength={4000} required onChange={e => update(field, e.target.value)} rows={6} /> : <Input aria-label={t(field === 'title' ? 'titleField' : field)} value={design[field]} maxLength={field === 'title' ? 120 : 100} required={field === 'title'} onChange={e => update(field, e.target.value)} />}</label>)}
      <label className="block space-y-2 text-sm"><span>{t('category')}</span><select aria-label={t('category')} className="min-h-11 w-full rounded-md border border-input bg-background px-3 text-foreground" value={design.category} onChange={e => { const category = CATEGORIES.find(c => c === e.target.value); if (category) update('category', category); }}>{CATEGORIES.map(c => <option key={c} value={c}>{t(`categories.${c}`)}</option>)}</select></label>
      <fieldset><legend className="mb-2 text-sm">{t('template')}</legend><div className="grid grid-cols-2 gap-2">{OPENINGS.map(key => <Button type="button" key={key} variant={design.template === key ? 'default' : 'outline'} aria-pressed={design.template === key} onClick={() => update('template', key)} className="min-h-11 h-auto whitespace-normal py-2">{t(key)}</Button>)}</div></fieldset>
      <fieldset><legend className="mb-2 text-sm">{t('tone')}</legend><div className="flex gap-3">{SCHEMES.map(key => <Button type="button" key={key} variant="outline" size="icon" aria-label={t(key)} title={t(key)} aria-pressed={design.scheme === key} onClick={() => { const accent = ALLOWED_ACCENTS[key][0]; if (accent) setDesign(d => ({ ...d, scheme: key, accent })); }} className={design.scheme === key ? 'ring-2 ring-champagne' : ''}><span className={`size-5 rounded-full ${swatches[key]}`} /></Button>)}</div></fieldset>
      <fieldset><legend className="mb-2 text-sm">{t('accent')}</legend><div className="flex gap-3">{ALLOWED_ACCENTS[design.scheme as Scheme].map(key => <Button type="button" key={key} variant="outline" size="icon" aria-label={t(key)} title={t(key)} aria-pressed={design.accent === key} onClick={() => update('accent', key)} className={design.accent === key ? 'ring-2 ring-champagne' : ''}><span className={`size-5 rounded-full ${swatches[key]}`} /></Button>)}</div></fieldset>
      <input ref={fileInput} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" aria-label={t('upload')} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ''; }} />
      <div className="flex flex-wrap gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => fileInput.current?.click()}><Upload aria-hidden />{t('upload')}</Button>{design.mediaPath && <Button type="button" variant="ghost" disabled={busy} onClick={() => update('mediaPath','')}>{t('removeMedia')}</Button>}</div><p className="text-xs text-muted-foreground">{t('mediaHint')}</p>
      <p aria-live="polite" role={draft.error || ['error','invalid','mediaError'].includes(status) ? 'alert' : 'status'}>{t(draft.error ? (cardSchema.safeParse(design).success ? 'error' : 'invalid') : draft.saving || draft.dirty ? 'saving' : status)}</p>
      {(draft.error || status === 'error') && <Button type="button" variant="outline" onClick={() => { if (publishError) void publish(); else { setStatus('saved'); void draft.flush().catch(() => {}); } }}>{t('retry')}</Button>}
      <Button disabled={busy} type="submit">{t('publish')}</Button><p className="text-xs text-muted-foreground">{t('publishNote')}</p>
    </fieldset></form><section className="min-w-0 space-y-4"><div className="flex flex-wrap items-center gap-2"><h2 className="mr-auto text-lg">{t('preview')}</h2><Button variant={mobile ? 'default' : 'outline'} size="sm" onClick={() => setMobile(true)}>{t('mobile')}</Button><Button variant={!mobile ? 'default' : 'outline'} size="sm" onClick={() => setMobile(false)}>{t('desktop')}</Button></div><div className={mobile ? 'mx-auto max-w-[390px]' : 'w-full'}><CardView design={design} mediaUrl={mediaUrl} opening={false} /></div></section></div>
    <p className="text-sm text-muted-foreground">{t('privacy')}: {t(isPublished ? 'linkPrivacy' : 'unpublished')}</p>
    <div className="flex flex-wrap gap-3 border-t border-border pt-6"><Button disabled={busy || !isPublished} variant="outline" onClick={() => void act(async () => { const r = await supabase.rpc('mc_revoke', { _id: id }); if (r.error) throw r.error; setUrl(null); setPublished(false); setStatus('revoked'); await qc.invalidateQueries({ queryKey: ['cards'] }); })}>{t('revoke')}</Button><Button disabled={busy || !isPublished} variant="outline" onClick={() => void act(async () => { const r = await supabase.rpc('mc_regenerate', { _id: id }); if (r.error) throw r.error; setUrl(publicUrl(`/c/${r.data}`)); })}>{t('regenerate')}</Button><Button disabled={busy} variant="outline" onClick={() => void act(async () => { await enqueue(design); const r = await duplicate({ data: { id } }); await qc.invalidateQueries({ queryKey: ['cards'] }); await navigate({ to: '/app/cards/$id', params: { id: r.id } }); })}>{t('duplicate')}</Button><Button variant="outline" onClick={() => setConfirmDelete(true)}><Trash2 aria-hidden />{t('delete')}</Button></div>
    <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}><DialogContent className="max-h-[90dvh] max-w-[calc(100%_-_2rem)] overflow-y-auto sm:max-w-md [&>button:last-child]:hidden"><DialogTitle>{t('delete')}</DialogTitle><DialogDescription>{t('confirmDelete')}</DialogDescription><Button disabled={busy} onClick={() => void act(async () => { await draft.drain(); await remove({ data: { id } }); draft.discard(); await qc.invalidateQueries({ queryKey: ['cards'] }); await navigate({ to: '/app/cards' }); })}>{t('delete')}</Button><Button variant="outline" onClick={() => setConfirmDelete(false)}>{t('close')}</Button></DialogContent></Dialog>
    <Dialog open={url !== null} onOpenChange={open => { if (!open) setUrl(null); }}><DialogContent className="max-h-[90dvh] max-w-[calc(100%_-_2rem)] overflow-y-auto sm:max-w-lg [&>button:last-child]:hidden"><DialogTitle>{t('shareTitle')}</DialogTitle><DialogDescription>{t('shareNote')}</DialogDescription>{url && <><Input readOnly value={url} aria-label={t('shareTitle')} /><SharePanel url={url} message={t('shareMessage')} subject={t('shareTitle')} qr qrFileName="joygather-card.png" /></>}<Button onClick={() => setUrl(null)}>{t('close')}</Button></DialogContent></Dialog>
  </div>;
}
function CardUnavailable() { const { t } = useTranslation('cards'); return <section className="mx-auto max-w-lg py-20 text-center"><h1 className="text-3xl">{t('unavailable')}</h1><p className="mt-4">{t('unavailableBody')}</p></section>; }
export function SharedCardPage({ token }: { token: string }) {
  const { t, i18n } = useTranslation('cards'); const query = useQuery(sharedCardQuery(token));
  return <div className="min-h-dvh bg-background px-4 py-6 text-foreground"><header className="mx-auto mb-8 flex max-w-2xl items-center justify-between"><Link to="/" className="font-heading text-2xl text-champagne">JoyGather</Link><div className="flex gap-2">{(['es','en'] as const).map(lang => <Button key={lang} size="sm" variant={i18n.language === lang ? 'default' : 'outline'} aria-label={lang === 'es' ? 'Español' : 'English'} onClick={() => void i18n.changeLanguage(lang)}>{lang.toUpperCase()}</Button>)}</div></header>
    {query.isPending ? <p role="status" className="text-center">{t('loading')}</p> : query.isError ? <div className="text-center"><CardUnavailable /><Button onClick={() => void query.refetch()}>{t('retry')}</Button></div> : query.data ? <CardView key={token} design={query.data.design} mediaUrl={query.data.mediaUrl} /> : <CardUnavailable />}
    <footer className="mt-10 text-center"><Button asChild variant="outline" className="h-auto min-h-11 max-w-full whitespace-normal py-3"><Link to="/auth/signup">{t('createOwn')}</Link></Button></footer>
  </div>;
}
