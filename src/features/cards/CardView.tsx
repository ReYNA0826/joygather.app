import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { MagicEnvelope } from '@/design-system/components/MagicEnvelope';
import { GiftReveal } from '@/design-system/3d/GiftReveal';
import { RevealCard } from '@/design-system/components/RevealCard';
import { useConfetti } from '@/design-system/effects/confetti';
import { useEffects } from '@/design-system/effects/effects-provider';
import { cn } from '@/lib/utils';
import type { CardDesign } from './schema';
import { SnowGlobe } from './SnowGlobe';
const surfaces = { ivory: 'bg-ivory text-emerald-deep', burgundy: 'bg-burgundy text-ivory', midnight: 'bg-midnight text-ivory', emerald: 'bg-emerald-deep text-ivory' };
const accents = { champagne: 'text-champagne', snow: 'text-snow', burgundy: 'text-burgundy' };
export function CardView({ design, mediaUrl = null, opening = true }: { design: CardDesign; mediaUrl?: string | null; opening?: boolean }) {
  const { t } = useTranslation('cards'); const { movement } = useEffects(); const confetti = useConfetti();
  const [open, setOpen] = useState(!opening); const pending = useRef(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const reveal = (delay = 0) => {
    if (pending.current || open) return; pending.current = true;
    timer.current = setTimeout(() => { setOpen(true); confetti(); }, movement ? delay : 0);
  };
  if (!open) return <section className="mx-auto max-w-lg space-y-6 py-8 text-center">
    <p className="break-words text-champagne">{t('for', { name: design.recipient || t('you') })}</p>
    {design.template === 'gift' ? <GiftReveal labels={{ ariaLabel: t('open') }} onOpen={() => reveal()} fallbackContent={<span>{t('open')}</span>} />
      : design.template === 'envelope' ? <MagicEnvelope label={t('open')} onOpen={() => reveal(950)}><p>{design.title}</p></MagicEnvelope>
      : design.template === 'globe' ? <SnowGlobe label={t('open')} onOpen={() => reveal(350)} />
      : <RevealCard className="mx-auto" label={t('open')} front={<span className="font-heading text-2xl">{t('flip')}</span>} back={<span className="font-heading text-xl">{design.title}</span>} onReveal={() => reveal(750)} />}
    <Button variant="outline" onClick={() => reveal()}>{t('skip')}</Button>
  </section>;
  return <article className={cn('mx-auto w-full max-w-2xl overflow-hidden rounded-lg border border-border p-6 sm:p-10', surfaces[design.scheme])}>
    {design.recipient && <p className="mb-4 break-words text-sm">{t('for', { name: design.recipient })}</p>}
    <h1 className={cn('break-words text-3xl sm:text-4xl', accents[design.accent])}>{design.title}</h1>
    {mediaUrl && <img className="my-6 max-h-96 w-full rounded-md object-contain" src={mediaUrl} alt={t('photo')} />}
    <p className="my-6 whitespace-pre-wrap break-words leading-relaxed">{design.message}</p>
    {design.sender && <p className="break-words font-heading text-xl">{t('from', { name: design.sender })}</p>}
  </article>;
}
