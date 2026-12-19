import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Crown, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { refreshBilling } from "@/lib/billing.functions";
import { useAppUser } from "@/features/app/use-app-user";
import { isNativeApp } from "@/lib/platform";

export function useBillingAccess() {
  const { user } = useAppUser();
  const refresh = useServerFn(refreshBilling);
  return useQuery({ queryKey: ["billing-access", user.id], queryFn: () => refresh({ data: {} }), staleTime: 60_000, refetchOnWindowFocus: true });
}
export function PremiumNotice({ unavailable = false }: { unavailable?: boolean }) {
  const { t } = useTranslation("billing");
  // Store apps: no Plans link and no Premium sales copy, only a neutral "not available here".
  if (isNativeApp()) return <p role="status" className="border-y border-border py-5 text-muted-foreground">{t("nativeUnavailable")}</p>;
  return <section className="space-y-3 border-y border-border py-5">
    <p role="status" className="text-muted-foreground">{t(unavailable ? "verificationError" : "premiumRequired")}</p>
    <Button asChild variant="outline"><Link to="/app/plans"><Crown aria-hidden />{t("title")}</Link></Button>
  </section>;
}
export function BillingRefreshButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  const { t } = useTranslation("billing");
  return <Button variant="outline" disabled={busy} onClick={onClick}><RefreshCw aria-hidden />{t("refreshStatus")}</Button>;
}
