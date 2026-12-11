import { useTranslation } from "react-i18next";
import { Flame, Gift, Leaf, MapPin, Snowflake, Sparkles, Star, Ticket, Video } from "lucide-react";
import { formatInZone } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import type { Accent, InvitationDesign, Scheme, TemplateId } from "./design";

export interface CardData {
  title: string;
  starts_at: string;
  timezone: string;
  location_kind: string;
  location_text: string | null;
  dress_code: string | null;
}

const surface: Record<Scheme, string> = {
  emerald: "bg-emerald-deep text-ivory",
  burgundy: "bg-burgundy text-ivory",
  midnight: "bg-midnight text-ivory",
  ivory: "bg-ivory text-midnight",
};
const accentText: Record<Accent, string> = { champagne: "text-champagne", snow: "text-snow", burgundy: "text-burgundy" };
const accentBorder: Record<Accent, string> = { champagne: "border-champagne/60", snow: "border-snow/50", burgundy: "border-burgundy/50" };
const muted: Record<Scheme, string> = { emerald: "text-ivory/80", burgundy: "text-ivory/85", midnight: "text-ivory/80", ivory: "text-midnight/75" };
const icons = { magic_envelope: Sparkles, gift_box: Gift, golden_ticket: Ticket, luxury: Sparkles, winter_wreath: Leaf, candlelight: Flame, snowflakes: Snowflake, starlight: Star, golden_pine: Star } satisfies Record<TemplateId, typeof Sparkles>;

/** The invitation itself, rendered from the celebration's real data plus the host's design. */
export function InvitationCard({ design, data, guestName, className }: { design: InvitationDesign; data: CardData; guestName?: string | undefined; className?: string }) {
  const { t, i18n } = useTranslation("studio");
  const a = accentText[design.accent];
  const b = accentBorder[design.accent];
  const m = muted[design.scheme];
  const headline = design.headline.trim() || data.title;
  const when = formatInZone(data.starts_at, data.timezone, i18n.language);
  const place = data.location_text || (data.location_kind === "virtual" ? t("card.online") : "");
  const Icon = icons[design.template];

  const body = (
    <>
      {guestName && <p className={cn("text-xs font-semibold uppercase tracking-[0.22em]", a)}>{t("card.for", { name: guestName })}</p>}
      <h2 className="mt-3 break-words font-display text-3xl leading-tight sm:text-4xl">{headline}</h2>
      {design.message.trim() && <p className={cn("mx-auto mt-4 max-w-md whitespace-pre-line break-words text-sm sm:text-base", m)}>{design.message}</p>}
      <div className={cn("mx-auto my-5 h-px w-16 bg-current opacity-40", a)} aria-hidden />
      <p className="text-base first-letter:uppercase sm:text-lg">{when}</p>
      {place && (
        <p className={cn("mt-2 flex items-center justify-center gap-1.5 text-sm", m)}>
          {data.location_kind === "virtual" ? <Video className={cn("size-4 shrink-0", a)} aria-hidden /> : <MapPin className={cn("size-4 shrink-0", a)} aria-hidden />}
          <span className="min-w-0 break-words">{place}</span>
        </p>
      )}
      {data.dress_code && <p className={cn("mt-1 text-sm", m)}>{t("card.dress")}: {data.dress_code}</p>}
      {design.closing.trim() && <p className={cn("mt-5 font-display text-lg italic", a)}>{design.closing}</p>}
    </>
  );

  if (design.template === "golden_ticket") {
    return (
      <article className={cn("relative mx-auto w-full max-w-lg overflow-hidden rounded-2xl border-2 text-center shadow-xl", surface[design.scheme], b, className)}>
        <div className="grid grid-cols-[minmax(0,1fr)_3.5rem] sm:grid-cols-[minmax(0,1fr)_4.5rem]">
          <div className="px-5 py-8 sm:px-8">{body}</div>
          <div className={cn("flex flex-col items-center justify-center gap-3 border-l-2 border-dashed", b)}>
            <Icon className={cn("size-6", a)} aria-hidden />
            <span className={cn("text-[10px] font-bold uppercase tracking-[0.3em] [writing-mode:vertical-rl]", a)}>{t("card.admit")}</span>
          </div>
        </div>
        <span className="absolute -left-3 top-1/2 size-6 -translate-y-1/2 rounded-full bg-background" aria-hidden />
        <span className="absolute -right-3 top-1/2 size-6 -translate-y-1/2 rounded-full bg-background" aria-hidden />
      </article>
    );
  }

  if (design.template === "luxury") {
    return (
      <article className={cn("mx-auto w-full max-w-lg p-2 text-center shadow-xl", surface[design.scheme], className)}>
        <div className={cn("border px-6 py-10 sm:px-10", b)}>
          <div className={cn("border px-4 py-8", b)}>
            <p className={cn("text-[11px] font-semibold uppercase tracking-[0.4em]", a)}>✦ {t("card.luxuryEyebrow")} ✦</p>
            <div className="mt-4">{body}</div>
          </div>
        </div>
      </article>
    );
  }

  if (design.template === "gift_box") {
    return (
      <article className={cn("relative mx-auto w-full max-w-lg overflow-hidden rounded-3xl px-6 pb-8 pt-14 text-center shadow-xl sm:px-10", surface[design.scheme], className)}>
        <span className={cn("absolute inset-y-0 left-1/2 w-3 -translate-x-1/2 bg-current opacity-25", a)} aria-hidden />
        <span className={cn("absolute inset-x-0 top-8 h-3 bg-current opacity-25", a)} aria-hidden />
        <Icon className={cn("relative mx-auto -mt-10 mb-4 size-9", a)} aria-hidden />
        <div className="relative">{body}</div>
      </article>
    );
  }

  if (design.template === "winter_wreath") {
    return (
      <article className={cn("mx-auto w-full max-w-lg rounded-[2rem] border px-6 py-9 text-center shadow-xl sm:px-10", surface[design.scheme], b, className)}>
        <div className={cn("relative mx-auto mb-6 flex size-24 items-center justify-center rounded-full border", b)} aria-hidden>
          <Leaf className={cn("absolute left-0 top-3 size-7 -rotate-45", a)} />
          <Leaf className={cn("absolute right-0 top-3 size-7 rotate-45", a)} />
          <Leaf className={cn("absolute bottom-2 left-1 size-7 rotate-45", a)} />
          <Leaf className={cn("absolute bottom-2 right-1 size-7 -rotate-45", a)} />
          <Star className={cn("size-8", a)} />
        </div>
        {body}
      </article>
    );
  }

  if (design.template === "candlelight") {
    return (
      <article className={cn("mx-auto w-full max-w-lg rounded-b-2xl rounded-t-[9rem] border px-6 pb-10 pt-12 text-center shadow-xl sm:px-10", surface[design.scheme], b, className)}>
        <div className={cn("mx-auto mb-7 flex h-20 items-end justify-center gap-4", a)} aria-hidden>
          {["h-10", "h-16", "h-12"].map((height, index) => (
            <span key={height} className="relative flex flex-col items-center">
              <Flame className={cn("mb-1 size-5", index === 1 && "size-6")} />
              <span className={cn("w-3 rounded-t-sm border bg-current/15", height, b)} />
            </span>
          ))}
        </div>
        {body}
      </article>
    );
  }

  if (design.template === "snowflakes") {
    return (
      <article className={cn("relative mx-auto w-full max-w-lg overflow-hidden rounded-2xl border px-6 py-10 text-center shadow-xl sm:px-10", surface[design.scheme], b, className)}>
        <Snowflake className={cn("absolute -left-5 -top-5 size-28 opacity-10", a)} aria-hidden />
        <Snowflake className={cn("absolute -bottom-7 -right-5 size-32 opacity-10", a)} aria-hidden />
        <Snowflake className={cn("absolute right-6 top-8 size-10 opacity-20", a)} aria-hidden />
        <div className="relative">
          <Icon className={cn("mx-auto mb-5 size-10", a)} aria-hidden />
          {body}
        </div>
      </article>
    );
  }

  if (design.template === "golden_pine") {
    return (
      <div className={cn("mx-auto w-full max-w-lg overflow-hidden rounded-2xl shadow-xl", className)}>
        <article
          className="relative bg-[#1d5a3c] px-14 py-20 text-center text-ivory [border-image-width:80px_104px] [border-style:solid] [border-width:0] sm:px-14 sm:py-32 sm:[border-image-width:140px_182px] [&_h2]:drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)] [&_p]:drop-shadow-[0_1px_3px_rgba(0,0,0,0.75)]"
          style={{ borderImageSource: "url(/images/invitation-golden-pine.webp)", borderImageSlice: "330 430 330 430 fill", borderImageRepeat: "round" }}
        >
          <span className="pointer-events-none absolute inset-x-[10%] inset-y-[16%] bg-[radial-gradient(ellipse_at_center,rgba(14,58,38,0.85)_0%,rgba(14,58,38,0)_72%)]" aria-hidden />
          <div className="relative">{body}</div>
        </article>
      </div>
    );
  }

  if (design.template === "starlight") {
    return (
      <article className={cn("relative mx-auto w-full max-w-lg border-4 border-double px-6 py-10 text-center shadow-xl sm:px-10", surface[design.scheme], b, className)}>
        <div className="mb-5 flex items-center justify-center gap-4" aria-hidden>
          <Star className={cn("size-4", a)} />
          <span className={cn("flex size-14 items-center justify-center rounded-full border", b)}><Star className={cn("size-7 fill-current", a)} /></span>
          <Star className={cn("size-4", a)} />
        </div>
        {body}
      </article>
    );
  }

  return (
    <article className={cn("mx-auto w-full max-w-lg rounded-2xl border px-6 py-10 text-center shadow-xl sm:px-10", surface[design.scheme], b, className)}>
      <div className={cn("mx-auto mb-5 flex size-12 items-center justify-center rounded-full bg-burgundy font-display text-xl text-ivory ring-2", design.accent === "burgundy" ? "ring-burgundy/30" : "ring-champagne/60")} aria-hidden>
        {(guestName || headline).charAt(0).toUpperCase()}
      </div>
      {body}
    </article>
  );
}
