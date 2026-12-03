/**
 * Artwork for the left of the closing banners: a layered city skyline with an exhibition-hall dome, and a plane
 * leaving a dashed trail (a travel fair). Drawn as vector shapes, so it stays sharp at any size and weighs almost
 * nothing. It is a column of its own inside the banner's flex row, so it takes real space and can never run
 * underneath the heading. Pass the banner's padding as `bleed` (negative margins) so the art reaches the banner edges.
 */
export function BannerSkyline({ bleed }: { bleed: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative hidden w-[clamp(9rem,16vw,16rem)] shrink-0 self-stretch lg:block ${bleed}`}>
      <svg viewBox="0 18 236 152" preserveAspectRatio="xMinYMax meet" className="absolute bottom-0 left-0 h-full w-full [mask-image:linear-gradient(90deg,#000_80%,transparent)]">
        <defs>
          <linearGradient id="banner-far" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="banner-near" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.18" />
          </linearGradient>
        </defs>

        {/* plane and its dashed trail */}
        <path d="M8 74 C60 70 108 52 156 30" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="2 6" strokeLinecap="round" />
        <path d="M156 30 l30 -12 -9 22 -6 -8 -8 7z M171 22 l-9 18" fill="#fff" fillOpacity="0.9" stroke="#fff" strokeOpacity="0.9" strokeWidth="1" strokeLinejoin="round" />
        <circle cx="236" cy="38" r="2" fill="#fff" fillOpacity="0.5" />
        <circle cx="268" cy="64" r="1.5" fill="#fff" fillOpacity="0.4" />
        <circle cx="206" cy="14" r="1.5" fill="#fff" fillOpacity="0.4" />

        {/* far buildings */}
        <path
          d="M0 170 V112 h16 V96 h14 V120 h12 V84 h10 V70 h8 V84 h10 V108 h14 V92 h12 V116 h16 V100 h14 V122 h16 V104 h12 V170z"
          fill="url(#banner-far)"
        />

        {/* near buildings: tower, exhibition hall with dome, blocks */}
        <path
          d="M0 170 V138 h20 V122 h16 V138 h10 V100 h4 V86 h4 V100 h4 V138 h14
             V128 C74 128 76 108 100 108 C124 108 126 128 126 128 V138 h8 V118 h14 V138 h10 V126 h16 V138 h12 V112 h12 V138 h14 V130 h16 V170z"
          fill="url(#banner-near)"
        />
        {/* dome highlight and windows */}
        <path d="M80 128 C82 114 90 110 100 110 C110 110 118 114 120 128z" fill="#fff" fillOpacity="0.25" />
        <path d="M100 108 V100" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round" />
        <g fill="#fff" fillOpacity="0.38">
          <rect x="52" y="108" width="2" height="3" rx="0.5" />
          <rect x="52" y="116" width="2" height="3" rx="0.5" />
          <rect x="52" y="124" width="2" height="3" rx="0.5" />
          <rect x="150" y="122" width="3" height="3" rx="0.5" />
          <rect x="156" y="122" width="3" height="3" rx="0.5" />
          <rect x="150" y="129" width="3" height="3" rx="0.5" />
          <rect x="156" y="129" width="3" height="3" rx="0.5" />
          <rect x="190" y="118" width="3" height="3" rx="0.5" />
          <rect x="196" y="118" width="3" height="3" rx="0.5" />
          <rect x="190" y="126" width="3" height="3" rx="0.5" />
        </g>
        <path d="M0 169.5 H236" stroke="#fff" strokeOpacity="0.25" />
      </svg>
    </div>
  );
}
