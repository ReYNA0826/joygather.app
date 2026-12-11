/** A successful HTTP response can still affect zero rows (e.g. RLS filtering). */
export function confirmedRow<T>(result: { data: T | null; error: unknown }, expectedId: string): T {
  if (result.error) throw result.error;
  if (!result.data || typeof result.data !== 'object' || !('id' in result.data) || result.data.id !== expectedId) throw new Error('No matching row was changed');
  return result.data;
}