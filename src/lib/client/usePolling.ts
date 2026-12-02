"use client";

import { useEffect, useRef } from "react";

/**
 * Run `fn` every `ms` while `enabled`, but only while the page is visible: a locked phone or a background tab
 * makes no requests. When the visitor comes back, it runs once straight away so the screen is fresh.
 */
export function usePolling(fn: () => void | Promise<unknown>, ms: number, enabled: boolean) {
  const latest = useRef(fn);
  useEffect(() => {
    latest.current = fn;
  });

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const run = async () => {
      if (stopped || document.hidden) return;
      try {
        await latest.current();
      } catch {
        /* a failed refresh just waits for the next one */
      }
    };
    const loop = () => {
      timer = setTimeout(async () => {
        await run();
        if (!stopped) loop();
      }, ms);
    };
    const onVisible = () => {
      if (!document.hidden) void run();
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    loop();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [ms, enabled]);
}
