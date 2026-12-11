export type ArtKind = "invitation" | "games" | "wishes" | "capsule" | "memories" | "advent" | "gift" | "wheel";

/** Original, token-colored illustrations; decorative and never game outcomes. */
export function FeatureArt({ kind, className = "" }: { kind: ArtKind; className?: string }) {
  return <svg viewBox="0 0 200 140" aria-hidden="true" focusable="false" className={`feature-art ${className}`}>
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path className="art-spark" d="M25 31v12m-6-6h12M168 24v16m-8-8h16M175 104v10m-5-5h10" />
      {kind === "invitation" && <><rect className="art-paper" x="40" y="36" width="120" height="80" rx="4"/><path d="m41 38 59 43 59-43M41 114l42-34m76 34-42-34"/><circle className="art-seal" cx="100" cy="82" r="13"/><path d="m94 82 6-6 6 6-6 6z"/></>}
      {(kind === "gift" || kind === "games") && <><rect className="art-fill" x="60" y="55" width="87" height="65" rx="3"/><rect className="art-paper" x="55" y="45" width="97" height="17" rx="3"/><path d="M99 45v75M59 85h88M100 45c-35-2-35-27-16-24 12 2 16 24 16 24Zm0 0c34-2 35-27 16-24-12 2-16 24-16 24Z"/>{kind === "games" && <><rect className="art-paper" x="25" y="83" width="42" height="42" rx="6" transform="rotate(-12 46 104)"/><circle cx="37" cy="95" r="2"/><circle cx="55" cy="110" r="2"/><circle cx="46" cy="103" r="2"/></>}</>}
      {kind === "wishes" && <><path className="art-fill" d="m100 19-28 36h15L61 82h20l-30 30h98l-30-30h20l-26-27h15Z"/><path d="M100 112v16M81 61l36 16-39 17 45 8"/><circle className="art-seal" cx="82" cy="79" r="5"/><circle className="art-seal" cx="119" cy="101" r="6"/><path d="m100 8 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></>}
      {kind === "capsule" && <><path className="art-paper" d="M69 26h62v13c0 13-13 23-25 34 12 11 25 21 25 34v12H69v-12c0-13 13-23 25-34-12-11-25-21-25-34Z"/><path d="M61 24h78M61 122h78M77 45l23 21 23-21M78 112l22-23 22 23Z"/><circle className="art-seal" cx="153" cy="100" r="15"/><path d="M153 91v10l6 3"/></>}
      {kind === "memories" && <><path className="art-fill" d="m41 41 112-14 12 83-112 14z"/><rect className="art-paper" x="39" y="43" width="113" height="85" rx="3"/><path d="m48 105 26-26 19 17 22-32 28 41Z"/><circle className="art-seal" cx="70" cy="65" r="8"/><path d="M52 117h72"/></>}
      {kind === "advent" && <><rect className="art-paper" x="48" y="31" width="104" height="92" rx="5"/><path d="M48 53h104M72 24v15m56-15v15M82 54v68m36-68v68M49 88h102"/><path className="art-seal" d="m99 59 4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1Z"/><path d="M60 69h9m25 36h12m24-36h9"/></>}
      {kind === "wheel" && <><circle className="art-paper" cx="100" cy="74" r="49"/><path d="M100 25v98M51 74h98M65 39l70 70M65 109l70-70"/><circle className="art-seal" cx="100" cy="74" r="10"/><path className="art-fill" d="m94 15 6 16 6-16ZM82 124h36"/></>}
    </g>
  </svg>;
}