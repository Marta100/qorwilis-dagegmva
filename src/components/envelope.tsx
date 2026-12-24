/** Gold olive branch for the envelope's lower-left pocket (mirrored for the right). */
function Sprig({ mirror }: { mirror?: boolean }) {
  const leaves: [number, number, number][] = [[24, 236, -35], [30, 222, 25], [38, 214, -45], [46, 202, 15], [54, 196, -55], [62, 186, 5], [70, 180, -60]];
  return (
    <g transform={mirror ? "translate(200 0) scale(-1 1)" : undefined} fill="none" stroke="#cfae72" strokeWidth="0.9" strokeLinecap="round">
      <path d="M12 252C28 228 48 204 78 176" />
      <path d="M30 236c10-2 20 0 28 6" />
      {leaves.map(([x, y, r]) => (
        <path key={`${x}-${y}`} d="M0 0c3-6 9-8 13-6-3 6-9 8-13 6Z" transform={`translate(${x} ${y}) rotate(${r})`} />
      ))}
    </g>
  );
}

const SEAL = "M100 158c6 0 9 3 13 5 5 2 7 7 7 12 2 5 0 10-4 13-1 6-7 9-12 9-4 3-10 2-13-1-6-1-9-5-10-10-4-4-4-10 0-14 1-6 5-9 10-10 3-3 6-4 9-4Z";

/**
 * An open burgundy greeting envelope: back flap up, card peeking out, gold sprigs and a wax seal on the front.
 * `children` is the card's content. Pure markup: no images, no client JS.
 */
export function Envelope({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative aspect-[200/258] drop-shadow-[0_14px_18px_rgb(60_25_30/0.22)] ${className ?? ""}`}>
      <svg aria-hidden viewBox="0 0 200 258" className="absolute inset-0 size-full">
        <polygon points="0,104 100,2 200,104" fill="#4c1522" />
        <rect y="100" width="200" height="158" rx="3" fill="#4c1522" />
      </svg>
      <div className="absolute inset-x-[9%] top-[15.5%] h-[62%] rounded-[2px] bg-[#fbf7ef] shadow-sm">{children}</div>
      <svg aria-hidden viewBox="0 0 200 258" className="absolute inset-0 size-full">
        <defs>
          <radialGradient id="env-seal" cx="40%" cy="35%" r="70%">
            <stop offset="0" stopColor="#9c3a4c" />
            <stop offset="0.6" stopColor="#6e1f30" />
            <stop offset="1" stopColor="#4a111e" />
          </radialGradient>
          <linearGradient id="env-glint">
            <stop offset="0" stopColor="#f3d9a4" stopOpacity="0" />
            <stop offset="0.5" stopColor="#f3d9a4" stopOpacity="0.55" />
            <stop offset="1" stopColor="#f3d9a4" stopOpacity="0" />
          </linearGradient>
          <clipPath id="env-seal-clip"><path d={SEAL} /></clipPath>
        </defs>
        <polygon points="0,122 100,180 0,258" fill="#5e1a2a" />
        <polygon points="200,122 100,180 200,258" fill="#5e1a2a" />
        <polygon points="0,258 100,170 200,258" fill="#6a1f31" />
        <path d="M0 258 100 170 200 258" fill="none" stroke="rgb(0 0 0 / 0.14)" strokeWidth="0.8" />
        <Sprig />
        <Sprig mirror />
        {/* Wax seal with a pressed sprig. */}
        <path d={SEAL} fill="url(#env-seal)" />
        <circle cx="100" cy="178" r="12.5" fill="none" stroke="#c99a74" strokeOpacity="0.55" strokeWidth="0.8" />
        <g fill="none" stroke="#d9a98a" strokeOpacity="0.8" strokeWidth="0.9" strokeLinecap="round">
          <path d="M100 188v-19" />
          <path d="M100 173c-3-2-5-1-6 1 2 1 4 1 6-1ZM100 178c3-2 5-1 6 1-2 1-4 1-6-1ZM100 183c-3-2-5-1-6 1 2 1 4 1 6-1Z" />
        </g>
        {/* Rests just left of the seal, outside the clip, so it is invisible until it moves. */}
        <g clipPath="url(#env-seal-clip)"><rect className="seal-glint" x="58" y="154" width="22" height="48" fill="url(#env-glint)" /></g>
      </svg>
    </div>
  );
}
