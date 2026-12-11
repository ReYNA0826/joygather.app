import { Check, Snowflake, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLanguage } from "@/app/language";
import { useEffects } from "@/design-system/effects/effects-provider";
import { EFFECTS_LEVELS } from "@/design-system/effects/effects-prefs";
import { useTheme } from "@/design-system/theme-provider";
import { seasons, themes } from "@/design-system/themes";
import { cn } from "@/lib/utils";

export function LanguageSelector({ className, large = false }: { className?: string; large?: boolean }) {
  const { t } = useTranslation();
  const { lang, setLanguage } = useLanguage();
  return (
    <div role="group" aria-label={t("language.label")} className={cn("flex rounded-full border border-input p-0.5", className)}>
      {(["es", "en"] as const).map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={lang === code}
          aria-label={t(`language.${code}`)}
          onClick={() => setLanguage(code)}
          className={cn(
            large ? "h-11 min-w-11 rounded-full px-2 text-xs font-semibold uppercase tracking-wider transition-colors" : "h-8 min-w-9 rounded-full px-2 text-xs font-semibold uppercase tracking-wider transition-colors",
            lang === code ? "bg-champagne text-emerald-deep" : "text-ivory hover:bg-accent",
          )}
        >
          {code}
        </button>
      ))}
    </div>
  );
}

export function SeasonSelector() {
  const { t } = useTranslation();
  const { theme, setThemeId } = useTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`${t("season.choose")}: ${t(theme.nameKey)}`} className="rounded-full">
          <Snowflake />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>{t("season.label")}</DropdownMenuLabel>
        {seasons.map((s) => {
          const available = Boolean(themes[s.id]);
          const active = theme.id === s.id;
          return (
            <DropdownMenuItem key={s.id} disabled={!available} onSelect={() => setThemeId(s.id)} className="justify-between gap-3">
              <span>{t(s.nameKey)}</span>
              {active ? (
                <span className="flex items-center gap-1 text-xs text-champagne">
                  <Check className="size-3.5" aria-hidden="true" />
                  {t("season.active")}
                </span>
              ) : !available ? (
                <span className="text-xs">{t("season.comingSoon")}</span>
              ) : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function EffectsSettings({ large = false }: { large?: boolean } = {}) {
  const { t } = useTranslation();
  const { level, setLevel, sound, setSound } = useEffects();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t("effects.label")} className={large ? "size-11 rounded-full" : "rounded-full"}>
          <SlidersHorizontal />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">{t("effects.title")}</legend>
          <div className="space-y-1">
            {EFFECTS_LEVELS.map((l) => (
              <label
                key={l}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-md p-2 transition-colors hover:bg-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-champagne",
                  level === l && "bg-accent",
                )}
              >
                <input type="radio" name="effects-level" value={l} checked={level === l} onChange={() => setLevel(l)} className="mt-1 accent-[var(--champagne)]" />
                <span>
                  <span className="block text-sm font-medium">{t(`effects.${l}`)}</span>
                  <span className="block text-xs text-muted-foreground">{t(`effects.${l}Hint`)}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-3 flex items-center justify-between gap-3 border-t pt-3">
          <div>
            <Label htmlFor="sound-toggle" className="text-sm font-medium">{t("effects.sound")}</Label>
            <p className="text-xs text-muted-foreground">{t("effects.soundHint")}</p>
          </div>
          <Switch id="sound-toggle" checked={sound} onCheckedChange={setSound} />
        </div>
      </PopoverContent>
    </Popover>
  );
}
