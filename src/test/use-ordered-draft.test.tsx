import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useOrderedDraft } from '@/lib/use-ordered-draft';
import { cardSchema, localCardDraftSchema } from '@/features/cards/schema';
const route = vi.hoisted(() => ({ guard: async () => false }));
vi.mock('@tanstack/react-router', () => ({ useBlocker: (options: { shouldBlockFn: () => Promise<boolean> }) => { route.guard = options.shouldBlockFn; } }));
afterEach(() => { cleanup(); localStorage.clear(); });
describe('Editor departure and local recovery', () => {
  it('flushes immediately on navigation before the debounce delay expires', async () => {
    const write = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useOrderedDraft('nav', 'initial', write, String, 800));
    act(() => result.current.setValue('last keystroke'));
    expect(write).not.toHaveBeenCalled();
    let blocked = true; await act(async () => { blocked = await route.guard(); });
    expect(blocked).toBe(false); expect(write).toHaveBeenCalledWith('last keystroke');
    expect(localStorage.getItem('joygather:unsaved:nav')).toBeNull();
  });
  it('blocks navigation on failure and keeps a recoverable last edit', async () => {
    const write = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
    const { result } = renderHook(() => useOrderedDraft('failed', 'initial', write, String, 800));
    act(() => result.current.setValue('last'));
    let blocked = false; await act(async () => { blocked = await route.guard(); });
    expect(blocked).toBe(true); expect(result.current.error).toBe(true);
    expect(JSON.parse(localStorage.getItem('joygather:unsaved:failed') ?? 'null')).toBe('last');
    await act(async () => result.current.flush());
    expect(result.current.error).toBe(false); expect(result.current.dirty).toBe(false);
  });
  it('recovers a local edit after reload and saves it rather than overwriting it with the old fetched value', async () => {
    localStorage.setItem('joygather:unsaved:reload', JSON.stringify('recovered'));
    const write = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useOrderedDraft('reload', 'old server value', write, String, 10));
    expect(result.current.value).toBe('recovered');
    await waitFor(() => expect(write).toHaveBeenCalledWith('recovered'));
    await waitFor(() => expect(result.current.dirty).toBe(false));
  });
  it('retains unfinished card fields for recovery without making them publishable', () => {
    const unfinished = { template: 'envelope', scheme: 'emerald', accent: 'champagne', category: 'family', title: '', message: 'Last message', recipient: '', sender: '', mediaPath: '', mediaType: 'image' };
    expect(localCardDraftSchema.parse(unfinished).message).toBe('Last message');
    expect(localCardDraftSchema.parse(unfinished).title).toBe('');
    expect(cardSchema.safeParse(unfinished).success).toBe(false);
  });
});