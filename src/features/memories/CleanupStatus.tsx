import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useTranslation } from "react-i18next";
import { Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { cleanDeletedPhotos } from "@/lib/cleanup.functions";

export function CleanupStatus() {
  const { t } = useTranslation("memories");
  const qc = useQueryClient();
  const run = useServerFn(cleanDeletedPhotos);
  const count = useQuery({ queryKey: ["cleanup-jobs"], queryFn: async () => {
    const { count, error } = await supabase.from("photo_cleanup_jobs").select("id", { head: true, count: "exact" });
    if (error) throw new Error("cleanup_unavailable"); return count ?? 0;
  } });
  const retry = useMutation({ mutationFn: () => run(), onSuccess: () => qc.invalidateQueries({ queryKey: ["cleanup-jobs"] }) });
  if (!count.data) return null;
  return <section className="space-y-3 border-y border-border py-5"><p className="text-muted-foreground">{t("cleanupPending", { count: count.data })}</p>
    <Button variant="outline" disabled={retry.isPending} onClick={() => retry.mutate()}><Trash2 aria-hidden />{t("cleanupRetry")}</Button>
    {retry.isError && <p role="alert" className="text-destructive">{t("cleanupError")}</p>}
  </section>;
}
