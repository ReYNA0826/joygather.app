import { useEffect, useRef, useState } from 'react';
import { useBlocker } from '@tanstack/react-router';
import { OrderedDraft } from './ordered-draft';

/** Warn on browser close; retain an unsaved local copy for recovery after reload. */
export function useOrderedDraft<T>(key: string, initial: T, write: (value: T) => Promise<unknown>, parse: (value: unknown) => T, delay: number) {
  const [, render] = useState(0);
  const mounted = useRef(false);
  const writer = useRef(write); writer.current = write;
  const storageKey = `joygather:unsaved:${key}`;
  const [draft] = useState(() => new OrderedDraft(initial, value => writer.current(value), () => {
    if (mounted.current) render(n => n + 1);
  }));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelTimer = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  const persist = () => {
    try { if (draft.dirty) localStorage.setItem(storageKey, JSON.stringify(draft.value)); else localStorage.removeItem(storageKey); } catch { /* Navigation guard still protects changes when storage is unavailable. */ }
  };
  const flush = async () => { cancelTimer(); try { await draft.leave(); } finally { persist(); } };
  const schedule = () => {
    cancelTimer();
    timer.current = setTimeout(() => { timer.current = null; void draft.flush().catch(() => {}).finally(persist); }, delay);
  };
  useEffect(() => {
    mounted.current = true;
    try { const raw = localStorage.getItem(storageKey); if (raw) { draft.update(parse(JSON.parse(raw))); schedule(); } } catch { /* Ignore invalid local copies. */ }
    const onUnload = (event: BeforeUnloadEvent) => { if (draft.dirty || draft.pending) { persist(); event.preventDefault(); event.returnValue = ''; } };
    const onHidden = () => { if (document.visibilityState === 'hidden' && draft.dirty) void flush().catch(() => {}); };
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      mounted.current = false; cancelTimer(); persist();
      if (draft.dirty) void draft.leave().catch(() => {}).finally(persist);
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, [draft, storageKey]);
  useBlocker({ shouldBlockFn: async () => { try { await flush(); return false; } catch { return true; } }, enableBeforeUnload: false });
  const setValue = (next: T | ((prev: T) => T)) => {
    draft.update(typeof next === 'function' ? (next as (prev: T) => T)(draft.value) : next);
    persist(); schedule();
  };
  const afterSave = async <R,>(action: (value: T) => Promise<R>) => {
    cancelTimer(); try { return await draft.afterSave(action); } finally { persist(); }
  };
  return { discard: () => { cancelTimer(); draft.discard(); persist(); }, value: draft.value, setValue, dirty: draft.dirty, saving: draft.pending > 0, error: draft.error, flush, afterSave, drain: () => { cancelTimer(); return draft.drain(); } };
}