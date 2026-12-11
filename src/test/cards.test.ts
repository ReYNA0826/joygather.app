import { describe, expect, it } from 'vitest';
import { cardSchema, mediaKind, MEDIA_LIMIT, parseCard, CATEGORIES } from '@/features/cards/schema';
const valid = { template: 'gift', scheme: 'ivory', accent: 'burgundy', category: 'family', title: 'Feliz Navidad', message: 'Un mensaje real', recipient: 'Ana', sender: 'Reyna', mediaPath: '', mediaType: 'image' };
describe('Magic Cards validation', () => {
  it('rejects an empty title', () => expect(cardSchema.safeParse({ ...valid, title: '' }).success).toBe(false));
  it('rejects messages longer than 4000 characters', () => expect(cardSchema.safeParse({ ...valid, message: 'x'.repeat(4001) }).success).toBe(false));
  it('rejects a recipient longer than 100 characters', () => expect(cardSchema.safeParse({ ...valid, recipient: 'x'.repeat(101) }).success).toBe(false));
  it('allows only supported opening styles', () => expect(parseCard({ ...valid, template: 'unknown' })).toBeNull());
  it('rejects untrusted SVG uploads', () => expect(mediaKind('image/svg+xml', 200)).toBeNull());
  it('rejects video in the photo-only MVP', () => expect(mediaKind('video/mp4', 100)).toBeNull());
  it('rejects photos exceeding 5MB', () => expect(mediaKind('image/jpeg', MEDIA_LIMIT + 1)).toBeNull());
  it('accepts photos up to 5MB', () => expect(mediaKind('image/jpeg', MEDIA_LIMIT)).toBe('image'));
  it('supports exactly the 12 requested categories', () => expect(CATEGORIES).toEqual(['family','couples','friends','children','companies','thanks','congratulations','religious','elegant','fun','memory','new_year']));
  it.each(['envelope','gift','globe','flip'])('supports %s opening', template => expect(cardSchema.safeParse({ ...valid, template }).success).toBe(true));
  it('rejects champagne on ivory', () => expect(cardSchema.safeParse({ ...valid, accent: 'champagne' }).success).toBe(false));
  it('sanitizes markup and control characters while preserving newlines', () => expect(cardSchema.parse({ ...valid, message: '<b>Hola</b>\u0001\nAna' }).message).toBe('Hola\nAna'));
});
