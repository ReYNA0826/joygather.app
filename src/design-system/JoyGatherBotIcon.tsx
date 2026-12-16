import { cn } from "@/lib/utils";

/**
 * Small drawn version of the JoyGather helper robot (the 3D elf from public/scenes/jolly-ai.html):
 * red Santa hat, silver face, green elf collar. Used where a lucide icon would be too plain to notice.
 */
export function JoyGatherBotIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-7 shrink-0", className)}>
      {/* hat */}
      <path
        d="M7 13.2C7.6 7.4 11.6 3.6 17.4 3.8c3.2.1 5.6 1.7 7 4.4l-2.6.6c-1-1.2-2.4-1.8-4-1.8 3.4 1.6 5.6 4 6 6.2z"
        fill="#E2453F"
      />
      <circle cx="25.6" cy="7.6" r="2.1" fill="#F4F1EA" />
      <rect x="5.6" y="11.6" width="20.8" height="3.6" rx="1.8" fill="#F4F1EA" />
      {/* ears */}
      <rect x="4.2" y="16.4" width="3" height="5.6" rx="1.4" fill="#9AA3AD" />
      <rect x="24.8" y="16.4" width="3" height="5.6" rx="1.4" fill="#9AA3AD" />
      {/* face */}
      <rect x="6.6" y="14.4" width="18.8" height="11.4" rx="5.4" fill="#D7DCE1" />
      <circle cx="12.4" cy="19.4" r="2.3" fill="#2B2F36" />
      <circle cx="19.6" cy="19.4" r="2.3" fill="#2B2F36" />
      <circle cx="13.1" cy="18.7" r="0.7" fill="#fff" />
      <circle cx="20.3" cy="18.7" r="0.7" fill="#fff" />
      <path
        d="M13.8 22.6q2.2 1.6 4.4 0"
        stroke="#2B2F36"
        strokeWidth="1.2"
        fill="none"
        strokeLinecap="round"
      />
      {/* green elf collar */}
      <path
        d="M6.4 25.2h19.2l-2.4 4.4-2.4-2.4-2.4 2.6-2.4-2.6-2.4 2.6-2.4-2.4-2.4 2.4z"
        fill="#2FA84F"
      />
    </svg>
  );
}
