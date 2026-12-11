import { describe, expect, it } from 'vitest';
import { confirmedRow } from '@/lib/confirmed-write';
describe('Confirmed White Elephant deletion', () => {
  it('rejects an actual service error even if data exists', () => {
    expect(() => confirmedRow({ data: { id: 'game-1' }, error: new Error('denied') }, 'game-1')).toThrow('denied');
  });
  it('rejects a successful HTTP response with no deleted row', () => {
    expect(() => confirmedRow({ data: null, error: null }, 'game-1')).toThrow('No matching row');
  });
  it('accepts only confirmation of the intended game', () => {
    expect(() => confirmedRow({ data: { id: 'game-2' }, error: null }, 'game-1')).toThrow('No matching row');
    expect(confirmedRow({ data: { id: 'game-1' }, error: null }, 'game-1')).toEqual({ id: 'game-1' });
  });
});