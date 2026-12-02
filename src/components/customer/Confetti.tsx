"use client";

import { BRAND } from "@/lib/brand";

import { useEffect, useState } from "react";

const COLORS = [BRAND.blue, BRAND.pink, BRAND.purple, BRAND.sky, "#ffffff"];
// Fixed layout so server and client render identically (no Math.random during render).
const PIECES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100,
  dx: ((i * 53) % 160) - 80,
  rot: 240 + ((i * 71) % 480),
  delay: ((i * 13) % 14) / 10,
  color: COLORS[i % COLORS.length],
}));

/** One short burst when a winning result is first shown. Hidden for reduced-motion users (via CSS). */
export function Confetti() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShow(false), 4500);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <div className="confetti" aria-hidden="true">
      {PIECES.map((p, i) => (
        <i key={i} style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s`, ["--dx" as string]: `${p.dx}px`, ["--rot" as string]: `${p.rot}deg` }} />
      ))}
    </div>
  );
}
