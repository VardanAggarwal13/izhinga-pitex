import Image from "next/image";

/**
 * The official iZhinga mark (globe-Z logo) plus the "iZhinga" wordmark, set exactly like the main
 * site's navbar: font-black, tight tracking, text-xl on mobile and text-2xl from sm up.
 * The optional suffix is a dark pill on light pages and a translucent pill on dark ones.
 */
export function Wordmark({ suffix, tone = "dark" }: { suffix?: React.ReactNode; tone?: "dark" | "light" }) {
  const light = tone === "light";
  return (
    <span className="inline-flex items-center gap-1">
      <span className="relative h-9 w-9 shrink-0 sm:h-[2.375rem] sm:w-[2.375rem]">
        <Image src="/brand/logo.webp" alt="iZhinga logo" width={34} height={34} priority className="h-full w-full object-contain" />
      </span>
      <span className={`text-[1.35rem] font-extrabold tracking-[-0.03em] sm:text-2xl ${light ? "text-white" : "text-[#14185A]"}`}>iZhinga</span>
      {suffix ? (
        <>
          <span className={`ml-2.5 whitespace-nowrap rounded-full px-2.5 py-[0.2rem] text-[0.6875rem] font-extrabold tracking-wide ${light ? "bg-white/15 text-white/90" : "bg-[#14185A] text-white"}`}>{suffix}</span>
        </>
      ) : null}
    </span>
  );
}
