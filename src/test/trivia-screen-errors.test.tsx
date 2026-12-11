import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ q: {} as Record<string, unknown> }));
vi.mock('@/features/trivia/api', async (orig) => ({ ...(await orig<object>()), useScreenState: () => state.q }));
vi.mock('react-i18next', async (orig) => ({ ...(await orig<typeof import('react-i18next')>()), useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'es' } }) }));
import { TriviaScreenPage } from '@/features/trivia/TriviaPages';

const mount = () => render(<QueryClientProvider client={new QueryClient()}><TriviaScreenPage code="X" /></QueryClientProvider>);
afterEach(cleanup);

describe('Trivia big screen', () => {
  it('a failed request offers Retry, not "not found"', () => {
    const refetch = vi.fn(); state.q = { isPending: false, isError: true, isFetching: false, data: undefined, refetch };
    mount();
    expect(screen.queryByText('errors.notFound')).toBeNull();
    fireEvent.click(screen.getByText('retry'));
    expect(refetch).toHaveBeenCalled();
  });
  it('no game means "not found"', () => {
    state.q = { isPending: false, isError: false, isFetching: false, data: null, refetch: vi.fn() };
    mount();
    expect(screen.getByText('errors.notFound')).toBeTruthy();
  });
});
