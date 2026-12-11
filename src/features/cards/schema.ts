import { z } from 'zod';
import { ALLOWED_ACCENTS, SCHEMES, ACCENTS } from '@/features/invitations/design';
export const CATEGORIES = ['family','couples','friends','children','companies','thanks','congratulations','religious','elegant','fun','memory','new_year'] as const;
export const OPENINGS = ['envelope','gift','globe','flip'] as const;
export const sanitizeText = (v: string) => v.replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
const text = (max: number, required = false) => z.string().transform(sanitizeText).pipe(required ? z.string().min(1).max(max) : z.string().max(max));
export const cardSchema = z.object({
  template: z.enum(OPENINGS), scheme: z.enum(SCHEMES), accent: z.enum(ACCENTS), category: z.enum(CATEGORIES),
  title: text(120, true), message: text(4000, true), recipient: text(100), sender: text(100),
  mediaPath: z.string().default(''), mediaType: z.literal('image').default('image'),
}).refine(d => ALLOWED_ACCENTS[d.scheme].includes(d.accent), { path: ['accent'], message: 'unreadable_pair' });
export type CardDesign = z.infer<typeof cardSchema>;
/** Recovery may contain an unfinished title/message; publication still uses cardSchema. */
export const localCardDraftSchema = cardSchema.safeExtend({ title: text(120), message: text(4000) });
export const MEDIA_LIMIT = 5 * 1024 * 1024;
export function mediaKind(type: string, size: number) {
  if (size <= 0 || size > MEDIA_LIMIT) return null;
  if (['image/jpeg','image/png','image/webp'].includes(type)) return 'image' as const;
  return null;
}
export function parseCard(value: unknown): CardDesign | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const scheme = v['scheme'] ?? v['tone'] ?? 'emerald';
  const parsed = cardSchema.safeParse({ ...v, scheme, accent: v['accent'] ?? (scheme === 'ivory' ? 'burgundy' : 'champagne'), category: v['category'] ?? 'family', template: v['template'] === 'classic' ? 'flip' : v['template'] });
  return parsed.success ? parsed.data : null;
}
