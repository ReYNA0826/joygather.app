import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import i18n, { LANGUAGE_STORAGE_KEY } from '@/lib/i18n';
import { LanguageSync } from '@/app/language';

afterEach(() => { cleanup(); localStorage.clear(); window.history.replaceState(null, '', '/'); void i18n.changeLanguage('es'); });

describe('?lang= on shared links', () => {
  it('opens in the requested language without overwriting the saved choice', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'es');
    window.history.replaceState(null, '', '/we/screen/X?lang=en');
    render(<LanguageSync />);
    await waitFor(() => expect(i18n.language).toBe('en'));
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('es');
  });
  it('ignores unsupported values', async () => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, 'es');
    window.history.replaceState(null, '', '/we/screen/X?lang=fr');
    render(<LanguageSync />);
    await waitFor(() => expect(i18n.language).toBe('es'));
  });
});
