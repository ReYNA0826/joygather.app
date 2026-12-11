import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Download, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { deleteMyAccount, exportMyData } from "./account.functions";

export function AccountDataCard() {
  const { t } = useTranslation("app");
  const navigate = useNavigate();
  const exp = useServerFn(exportMyData);
  const del = useServerFn(deleteMyAccount);
  const [word, setWord] = useState("");
  const expected = t("account.deleteWordValue");
  const exporting = useMutation({
    mutationFn: () => exp(),
    onSuccess: (data) => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url; a.download = `joygather-data-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
  const deleting = useMutation({
    mutationFn: () => del({ data: { confirm: expected as "ELIMINAR" | "DELETE" } }),
    onSuccess: async () => { await supabase.auth.signOut().catch(() => undefined); void navigate({ to: "/" }); },
  });
  return (
    <section className="space-y-6 rounded-2xl border border-border bg-card/50 p-5 sm:p-6">
      <h2 className="text-xl text-ivory">{t("account.data")}</h2>
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">{t("account.exportBody")}</p>
        <Button variant="outline" className="bg-transparent" disabled={exporting.isPending} onClick={() => exporting.mutate()}>
          {exporting.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />} {exporting.isPending ? t("account.exporting") : t("account.export")}
        </Button>
        {exporting.isError && <p role="alert" className="text-sm text-destructive">{t("account.exportError")}</p>}
      </div>
      <div className="space-y-3 rounded-xl border border-burgundy/60 bg-burgundy/10 p-4">
        <h3 className="text-base text-ivory">{t("account.delete")}</h3>
        <p className="text-sm text-ivory/80">{t("account.deleteBody")}</p>
        <Label htmlFor="delete-word">{t("account.deleteWord")}</Label>
        <Input id="delete-word" autoComplete="off" value={word} onChange={(e) => setWord(e.target.value)} />
        <Button variant="outline" className="border-burgundy text-ivory hover:bg-burgundy/30" disabled={word.trim() !== expected || deleting.isPending} onClick={() => deleting.mutate()}>
          {deleting.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />} {t("account.deleteConfirm")}
        </Button>
        {deleting.isError && <p role="alert" className="text-sm text-destructive">{t("account.deleteError")}</p>}
      </div>
    </section>
  );
}
