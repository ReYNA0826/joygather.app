import { useEffect, useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Download, Globe, Loader2, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocalizedMeta } from "@/app/language";
import { nativePlatform } from "@/lib/native";
import { APP_STORE_URL, PLAY_STORE_LIVE, PLAY_STORE_URL, storeUrlFor, visitorDevice } from "@/lib/stores";

/**
 * Smart download link used by ads and shared links: iPhone/iPad visitors go straight to the App Store,
 * Android to Google Play once it is live (until then the web app), everyone else sees both options.
 */
export function DownloadPage() {
  const hydrated = useHydrated();
  const { t } = useTranslation("common", hydrated ? {} : { lng: "es" });
  useLocalizedMeta(`${t("download.title")} · JoyGather`, t("download.intro"));
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    // Inside the store app there is nothing to download.
    if (nativePlatform()) {
      window.location.replace("/");
      return;
    }
    const target = storeUrlFor(visitorDevice());
    if (target) {
      setRedirecting(true);
      window.location.replace(target);
    }
  }, []);

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center" aria-labelledby="download-title">
      <img src="/icons/icon-192.png" alt="" width={96} height={96} className="mb-6 rounded-2xl shadow-lg" />
      <h1 id="download-title" className="text-3xl text-foreground sm:text-4xl">{t("download.title")}</h1>
      <p className="mt-4 leading-7 text-muted-foreground">{t("download.intro")}</p>
      {redirecting && (
        <p className="mt-6 inline-flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t("download.redirecting")}
        </p>
      )}
      <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto">
        <Button asChild size="lg" className="min-h-12">
          <a href={APP_STORE_URL} rel="noopener">
            <Download className="mr-2 h-5 w-5" aria-hidden="true" />
            {t("download.appStore")}
          </a>
        </Button>
        {PLAY_STORE_LIVE ? (
          <Button asChild size="lg" variant="secondary" className="min-h-12">
            <a href={PLAY_STORE_URL} rel="noopener">
              <Smartphone className="mr-2 h-5 w-5" aria-hidden="true" />
              {t("download.googlePlay")}
            </a>
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">{t("download.playSoon")}</p>
        )}
        <Button asChild size="lg" variant="outline" className="min-h-12">
          <Link to="/auth/signup">
            <Globe className="mr-2 h-5 w-5" aria-hidden="true" />
            {t("download.web")}
          </Link>
        </Button>
      </div>
    </section>
  );
}
