import Image from "next/image";

/*
 * Illustrations for the participant journey, drawn as layered vector art (gradients, highlights, soft shadows)
 * in the same glossy 3D style as the approved design, so they stay sharp on every screen.
 * The official iZhinga logo is the real image from /brand/logo.webp wherever it appears on an illustration.
 */

const LOGO_MARK = "/brand/logo-mark.webp"; // the official logo, trimmed to its drawn edges so it centres exactly

/** Travel hero: the generated suitcase scene with the real iZhinga logo placed on its blank badge. */
export function SuitcaseArt() {
  return (
    <div className="hero-suitcase relative mx-auto lg:!w-[88%] lg:!max-w-[27.5rem]" aria-hidden="true">
      <Image src="/brand/ref/hero-suitcase.webp" alt="" width={900} height={1040} priority className="h-auto w-full drop-shadow-[0_16px_18px_rgba(60,50,170,.22)]" />
      <div className="absolute grid place-items-center" style={{ left: "25.44%", top: "37.5%", width: "38.67%", height: "32.5%" }}>
        <Image src={LOGO_MARK} alt="" width={153} height={182} className="h-[66%] w-auto object-contain" />
      </div>
    </div>
  );
}

/** Celebration gift box for the reward screen, with the real logo on its blank plate. */
export function GiftArt({ className = "max-w-[12.5rem] lg:max-w-[18.75rem]" }: { className?: string }) {
  return (
    <div className={`relative mx-auto w-[50%] ${className}`} aria-hidden="true">
      <Image src="/brand/ref/gift-box.webp" alt="" width={720} height={802} className="h-auto w-full drop-shadow-[0_14px_16px_rgba(60,50,170,.22)]" />
      {/* The picture has no plate of its own: this badge (30% of the box width) is centred on the ribbon, below the lid. */}
      <div
        className="absolute grid place-items-center rounded-[24%] bg-white shadow-[0_8px_14px_-6px_rgba(0,30,110,.5),inset_0_-3px_5px_rgba(0,0,0,.05)]"
        style={{ left: "34.1%", top: "53%", width: "30%", aspectRatio: "1 / 1" }}
      >
        <Image src={LOGO_MARK} alt="" width={153} height={182} className="h-[62%] w-auto object-contain" />
      </div>
    </div>
  );
}

/** Travel skyline along the bottom of every participant page: world landmarks in soft lavender, with the Golden Temple for Amritsar. */
export function Skyline() {
  return (
    <svg viewBox="0 0 440 120" preserveAspectRatio="xMidYMax meet" className="pointer-events-none absolute bottom-0 left-1/2 h-auto w-full max-w-[27.5rem] -translate-x-1/2 lg:max-w-[51.25rem]" aria-hidden="true">
      <defs>
        <linearGradient id="sk-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#EEF0FD" />
          <stop offset="1" stopColor="#E1E4FA" />
        </linearGradient>
        <linearGradient id="sk-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E0E3FA" />
          <stop offset="1" stopColor="#CDD2F4" />
        </linearGradient>
        <linearGradient id="sk-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F8E9B8" />
          <stop offset="1" stopColor="#EBD28C" />
        </linearGradient>
      </defs>

      {/* far city blocks */}
      <g fill="url(#sk-far)">
        <rect x="0" y="86" width="22" height="34" rx="2" />
        <rect x="24" y="72" width="16" height="48" rx="2" />
        <rect x="92" y="90" width="20" height="30" rx="2" />
        <rect x="204" y="88" width="22" height="32" rx="2" />
        <rect x="228" y="76" width="14" height="44" rx="2" />
        <rect x="298" y="82" width="20" height="38" rx="2" />
        <rect x="320" y="92" width="14" height="28" rx="2" />
        <rect x="392" y="84" width="18" height="36" rx="2" />
        <rect x="416" y="70" width="24" height="50" rx="2" />
      </g>

      <g fill="url(#sk-near)">
        {/* Eiffel Tower */}
        <path d="M62 16 L65.5 46 L74 120 L68 120 L62 96 L56 120 L50 120 L58.5 46 Z" />
        <rect x="56.5" y="63" width="11" height="3" />
        <rect x="53" y="86" width="18" height="3" />
        <rect x="58.5" y="41" width="7" height="3" />

        {/* Taj Mahal */}
        <rect x="128" y="86" width="44" height="34" />
        <path d="M150 56 C138 64 136 80 140 86 L160 86 C164 80 162 64 150 56 Z" />
        <rect x="149" y="45" width="2" height="12" />
        <path d="M128 86 a6 6 0 0 1 12 0 Z" />
        <path d="M160 86 a6 6 0 0 1 12 0 Z" />
        <rect x="108" y="70" width="6" height="50" />
        <path d="M108 70 a3 3 0 0 1 6 0 Z" />
        <rect x="186" y="70" width="6" height="50" />
        <path d="M186 70 a3 3 0 0 1 6 0 Z" />
        <path d="M144 120 V104 a6 6 0 0 1 12 0 V120 Z" fill="#E7EAFB" />

        {/* India Gate */}
        <rect x="336" y="68" width="38" height="52" />
        <rect x="332" y="63" width="46" height="6" />
        <rect x="346" y="56" width="18" height="7" />
        <path d="M347 120 V96 a8 8 0 0 1 16 0 V120 Z" fill="#E7EAFB" />

        {/* pagoda */}
        <path d="M414 52 L426 62 L402 62 Z" />
        <rect x="405" y="62" width="18" height="9" />
        <path d="M414 68 L430 80 L398 80 Z" />
        <rect x="403" y="80" width="22" height="11" />
        <path d="M414 88 L434 102 L394 102 Z" />
        <rect x="401" y="102" width="26" height="18" />
      </g>

      {/* Golden Temple (Harmandir Sahib), the Amritsar landmark, in soft gold */}
      <g>
        <rect x="240" y="102" width="50" height="18" fill="url(#sk-near)" />
        <rect x="248" y="90" width="34" height="12" fill="url(#sk-near)" />
        <path d="M265 64 C255 70 252 82 256 90 L274 90 C278 82 275 70 265 64 Z" fill="url(#sk-gold)" />
        <rect x="264.2" y="55" width="1.6" height="9" fill="#EBD28C" />
        <path d="M244 96 a3 3 0 0 1 6 0 V102 H244 Z" fill="url(#sk-gold)" />
        <path d="M280 96 a3 3 0 0 1 6 0 V102 H280 Z" fill="url(#sk-gold)" />
        <path d="M232 120 H298 V117 H232 Z" fill="#D5DAF6" />
      </g>

      <rect x="0" y="117" width="440" height="3" fill="#D5DAF6" />
    </svg>
  );
}

/** Cone-shaped confetti around the wheel and the reward gift. */
export function Sparkles({ className = "" }: { className?: string }) {
  const bits: { x: string; y: string; c: string; r: number; w: number; h: number }[] = [
    { x: "3%", y: "10%", c: "#FFC13D", r: -28, w: 14, h: 26 },
    { x: "11%", y: "36%", c: "#B58CFF", r: 18, w: 9, h: 18 },
    { x: "2%", y: "58%", c: "#FFB02E", r: -50, w: 12, h: 22 },
    { x: "92%", y: "8%", c: "#FFC13D", r: 30, w: 14, h: 26 },
    { x: "85%", y: "34%", c: "#F02AA3", r: -16, w: 9, h: 18 },
    { x: "94%", y: "56%", c: "#FFB02E", r: 48, w: 12, h: 22 },
    { x: "22%", y: "3%", c: "#7B4DFF", r: 10, w: 7, h: 14 },
    { x: "76%", y: "2%", c: "#F02AA3", r: -20, w: 7, h: 14 },
  ];
  return (
    <div className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden="true">
      {bits.map((b, i) => (
        <i key={i} className="cone" style={{ left: b.x, top: b.y, width: b.w, height: b.h, background: b.c, transform: `rotate(${b.r}deg)` }} />
      ))}
    </div>
  );
}

const REWARD_IMG: Record<string, { src: string; w: number; h: number }> = {
  MILES: { src: "/brand/ref/r-miles.webp", w: 360, h: 308 },
  COUPON: { src: "/brand/ref/r-coupon.webp", w: 360, h: 289 },
  GIFT: { src: "/brand/ref/r-gift.webp", w: 360, h: 360 },
  LUCKY: { src: "/brand/ref/r-lucky.webp", w: 360, h: 223 },
  RETRY: { src: "/brand/ref/r-retry.webp", w: 360, h: 390 },
};

/** Reward pictures: sized by height so every reward sits on the same baseline. */
/** Four-leaf clover for the "Oops! Better luck next time" result. */
export function CloverArt({ size = 56 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" style={{ height: `${size / 16}rem`, width: `${size / 16}rem` }} aria-hidden="true" className="drop-shadow-[0_4px_6px_rgba(18,161,95,.35)]">
      <defs>
        <linearGradient id="clv" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4BD68F" />
          <stop offset="1" stopColor="#0E9455" />
        </linearGradient>
      </defs>
      <g fill="url(#clv)">
        <path d="M32 31C23 31 14 26 14 17.5 14 10 23 8 28 13c2.5 2.5 4 6 4 18Z" />
        <path d="M33 31c0-12 1.500-15.500 4-18 5-5 14-3 14 4.500C51 26 42 31 33 31Z" />
        <path d="M32 33c9 0 18 5 18 13.500C50 54 41 56 36 51c-2.500-2.500-4-6-4-18Z" />
        <path d="M31 33c0 12-1.500 15.500-4 18-5 5-14 3-14-4.500C13 38 22 33 31 33Z" />
      </g>
      <path d="M32 32c1 8 4 14 9 20" stroke="#0A6E3F" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M32 31c-5-6-9-6-9-6M32 31c5-6 9-6 9-6" stroke="#fff" strokeOpacity=".45" strokeWidth="1.600" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function RewardArt({ kind, size = 56 }: { kind: "MILES" | "COUPON" | "GIFT" | "LUCKY" | "RETRY"; size?: number }) {
  if (kind === "RETRY") return <CloverArt size={size} />;
  const r = REWARD_IMG[kind];
  return <Image src={r.src} alt="" width={r.w} height={r.h} style={{ height: `${size / 16}rem`, width: "auto", maxWidth: `${(size * 1.5) / 16}rem` }} className="object-contain mix-blend-multiply" aria-hidden="true" />;
}

/** Brand marks for the four activities. lucide has no brand icons, so they are drawn here. */
export function InstagramIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-10 drop-shadow-[0_4px_6px_rgba(214,41,118,.35)]" aria-hidden="true">
      <defs>
        <linearGradient id="ig-g" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#FEDA75" />
          <stop offset=".3" stopColor="#FA7E1E" />
          <stop offset=".58" stopColor="#D62976" />
          <stop offset="1" stopColor="#4F5BD5" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="42" height="42" rx="13" fill="url(#ig-g)" />
      <rect x="3" y="3" width="42" height="21" rx="13" fill="#fff" opacity=".12" />
      <rect x="12" y="12" width="24" height="24" rx="7.5" fill="none" stroke="#fff" strokeWidth="3" />
      <circle cx="24" cy="24" r="5.8" fill="none" stroke="#fff" strokeWidth="3" />
      <circle cx="31.4" cy="16.6" r="1.9" fill="#fff" />
    </svg>
  );
}

export function FacebookIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-10 drop-shadow-[0_4px_6px_rgba(24,119,242,.4)]" aria-hidden="true">
      <defs>
        <linearGradient id="fb-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b9bff" />
          <stop offset="1" stopColor="#0a5fe0" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="21" fill="url(#fb-g)" />
      <ellipse cx="24" cy="13" rx="15" ry="9" fill="#fff" opacity=".13" />
      <path d="M26.6 39V26.2h4.2l.7-5h-4.9v-3.1c0-1.4.5-2.5 2.5-2.5h2.5V11.2c-.5-.1-2-.2-3.6-.2-3.7 0-6.3 2.3-6.3 6.4v3.8h-4.1v5h4.1V39Z" fill="#fff" />
    </svg>
  );
}

export function PlayIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-10 drop-shadow-[0_4px_6px_rgba(60,70,140,.3)]" aria-hidden="true">
      <rect x="3" y="3" width="42" height="42" rx="12" fill="#fff" />
      <rect x="3" y="3" width="42" height="42" rx="12" fill="none" stroke="#e6e9f5" />
      <path d="M13 11.5v25c0 .9 1 1.4 1.8 1L36 25c.8-.5.8-1.5 0-2L14.8 10.5c-.8-.4-1.8.1-1.8 1Z" fill="#fff" />
      <path d="M13 11.5 25.4 24 13 36.5v-25Z" fill="#00B8FF" />
      <path d="M13 11.5 31 21.8 25.4 24 13 11.5Z" fill="#00E676" />
      <path d="M13 36.5 25.4 24l5.6 2.2L13 36.5Z" fill="#FF3D57" />
      <path d="M31 21.8l5 2.9c.6.4.6 1.2 0 1.6L31 27.2l-5.6-3.2Z" fill="#FFC400" />
    </svg>
  );
}

export function StarIcon() {
  return (
    <svg viewBox="0 0 48 48" className="size-10 drop-shadow-[0_4px_6px_rgba(245,158,11,.35)]" aria-hidden="true">
      <defs>
        <linearGradient id="st-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE680" />
          <stop offset="1" stopColor="#FF9800" />
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="42" height="42" rx="12" fill="#fff" />
      <rect x="3" y="3" width="42" height="42" rx="12" fill="none" stroke="#e6e9f5" />
      <path d="m24 9 4.4 9.2 10.1 1.4-7.3 7 1.8 10L24 31.8 15 36.6l1.8-10-7.3-7 10.1-1.4Z" fill="url(#st-g)" stroke="#F59E0B" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M24 12.6l2.7 5.6" stroke="#fff" strokeOpacity=".7" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Four-point sparkle used as quiet decoration around hero illustrations. */
export function Star4({ className = "", color = "#FFC13D" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 1.5c.9 5.6 4.9 9.6 10.5 10.5-5.6.9-9.6 4.9-10.5 10.5-.9-5.6-4.9-9.6-10.5-10.5C7.1 11.1 11.1 7.1 12 1.5Z" fill={color} />
    </svg>
  );
}
