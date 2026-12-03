"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { resumePath } from "@/lib/client/resume";

/**
 * The "Get Started" button. For a first-time visitor it opens the registration page; for someone who has already
 * registered it goes straight to where they left off (their reward, if they have spun), with no form in between.
 */
export function ResumeLink({ href, onClick, ...props }: ComponentProps<typeof Link>) {
  const router = useRouter();
  function go(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    const resume = resumePath();
    if (!resume || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    router.push(resume);
  }
  return <Link href={href} onClick={go} {...props} />;
}
