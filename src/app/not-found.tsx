import Link from "next/link";
import { Shell } from "@/components/customer/ui";

/** Shown for any address that does not exist, in the same design as the rest of the campaign. */
export default function NotFound() {
  return (
    <Shell title="Page not found" subtitle="That address doesn't exist or has moved. Head back to the start.">
      <p aria-hidden="true" className="grad-text -mt-3 text-center text-[clamp(5rem,28vw,8rem)] font-black leading-none tracking-[-0.05em]">
        404
      </p>
      <Link href="/" className="btn-cta !flex mx-auto mt-6 max-w-[23.75rem]">
        Go to PITEX
      </Link>
    </Shell>
  );
}
