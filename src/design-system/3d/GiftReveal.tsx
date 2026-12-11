import { forwardRef, useEffect, useState } from "react";
import { GiftBox } from "@/design-system/components/GiftBox";
import { isEnabled } from "@/lib/flags";
import { MagicGiftBox, type MagicGiftBoxHandle, type MagicGiftBoxProps } from "./MagicGiftBox";
import { hasWebGL } from "./spline-protocol";

export interface GiftRevealProps extends MagicGiftBoxProps {
  /** Forces the Spline box regardless of the flag (design page testing only). */
  forceSpline?: boolean;
}

/** Use this wherever a gift is revealed: Spline box when the flag is on and WebGL works, else the SVG GiftBox. */
export const GiftReveal = forwardRef<MagicGiftBoxHandle, GiftRevealProps>(function GiftReveal({ forceSpline, ...props }, ref) {
  const wanted = forceSpline === true || isEnabled("spline_gift_box");
  const [webgl, setWebgl] = useState(false);
  useEffect(() => {
    if (wanted) setWebgl(hasWebGL());
  }, [wanted]);

  if (wanted && webgl) return <MagicGiftBox ref={ref} {...props} />;
  return (
    <div className={props.className}>
      <GiftBox {...(props.labels?.ariaLabel ? { label: props.labels.ariaLabel } : {})} onOpen={() => { props.onOpening?.(); props.onStateChange?.("open"); props.onOpen?.(); }}>
        {props.fallbackContent ?? <span className="font-heading text-xl">🎁</span>}
      </GiftBox>
    </div>
  );
});
