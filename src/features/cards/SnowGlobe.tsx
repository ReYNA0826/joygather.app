import { useEffect, useId, useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { useEffects } from '@/design-system/effects/effects-provider';
export function SnowGlobe({ label, onOpen }: { label: string; onOpen: () => void }) {
  const { particles } = useEffects(); const id = useId(); const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref); const [visible, setVisible] = useState(true);
  useEffect(() => { const change = () => setVisible(!document.hidden); change(); document.addEventListener('visibilitychange', change); return () => document.removeEventListener('visibilitychange', change); }, []);
  const animate = particles && visible && inView;
  return <div ref={ref} className="mx-auto w-full max-w-xs"><button type="button" aria-label={label} onClick={onOpen} className="block w-full cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne">
    <svg viewBox="0 0 280 330" className="h-auto w-full" aria-hidden="true">
      <defs><clipPath id={id}><circle cx="140" cy="132" r="112" /></clipPath></defs>
      <circle cx="140" cy="132" r="112" className="fill-forest stroke-champagne" strokeWidth="2" />
      <g clipPath={`url(#${id})`}><path d="M22 211 Q85 194 143 211 T265 211 V256 H20Z" className="fill-ivory" />
        <path d="M140 63 L97 142 H111 L81 180 H199 L169 142 H183Z" className="fill-emerald-deep stroke-champagne" />
        <path d="M140 47 L145 59 L158 60 L148 68 L150 82 L140 74 L129 82 L132 68 L122 60 L135 59Z" className="fill-champagne" />
        {[0,1,2,3,4,5,6,7,8,9,10,11].map(n => <motion.circle key={n} cx={42+(n*37)%193} cy={45+(n*29)%145} r="2.5" className="fill-snow" animate={animate ? { y: [0,45,0], opacity: [0.3,1,0.3] } : { y: 0, opacity: 0.6 }} transition={animate ? { duration: 3+n%3, repeat: Infinity, delay: n/12 } : { duration: 0 }} />)}
        <path d="M71 58 Q34 105 44 153" className="fill-none stroke-snow/40" strokeWidth="6" strokeLinecap="round" />
      </g><path d="M66 250 H214 L232 304 H48Z" className="fill-burgundy stroke-champagne" strokeWidth="2" /><path d="M51 284 H230" className="stroke-champagne" strokeWidth="2" />
    </svg></button></div>;
}
