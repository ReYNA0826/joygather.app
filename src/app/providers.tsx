import { useEffect, type ReactNode } from "react";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { I18nextProvider } from "react-i18next";
import i18n from "@/lib/i18n";
import { ThemeProvider } from "@/design-system/theme-provider";
import { EffectsProvider } from "@/design-system/effects/effects-provider";
import { LanguageSync } from "./language";
import { AuthListener } from "@/features/auth/AuthListener";
import { registerAppServiceWorker } from "./pwa-register";

export function AppProviders({ queryClient, children }: { queryClient: QueryClient; children: ReactNode }) {
  useEffect(() => {
    void registerAppServiceWorker();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <EffectsProvider>
            <LanguageSync />
            <AuthListener />
            {children}
          </EffectsProvider>
        </ThemeProvider>
      </I18nextProvider>
    </QueryClientProvider>
  );
}
