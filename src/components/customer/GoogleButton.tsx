"use client";

import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/client/api";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

type GoogleId = {
  initialize: (cfg: { client_id: string; callback: (r: { credential?: string }) => void; ux_mode?: "popup"; auto_select?: boolean; cancel_on_tap_outside?: boolean }) => void;
  renderButton: (el: HTMLElement, opts: Record<string, string | number>) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const GoogleG = () => (
  <svg viewBox="0 0 48 48" className="size-5" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5Z" />
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.1 5.5c4.2-3.9 6.6-9.6 6.6-16.9Z" />
    <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1Z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.1-5.5c-2 1.4-4.9 2.3-8.8 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48Z" />
  </svg>
);

/**
 * "Continue with Google". With NEXT_PUBLIC_GOOGLE_CLIENT_ID set it renders Google's own button and signs the
 * visitor in through /api/auth/google (the server verifies Google's token). The terms checkbox must be ticked
 * first: until then a transparent cover turns any tap into a reminder.
 */
export function GoogleButton({
  slug,
  termsAccepted,
  onNeedTerms,
  onError,
  onSignedIn,
}: {
  slug: string;
  termsAccepted: boolean;
  onNeedTerms: () => void;
  onError: (message: string) => void;
  onSignedIn: () => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const accepted = useRef(termsAccepted);
  useEffect(() => {
    accepted.current = termsAccepted;
  }, [termsAccepted]);

  // Latest callbacks without re-initialising Google's script on every render.
  const cb = useRef({ onError, onSignedIn, onNeedTerms });
  useEffect(() => {
    cb.current = { onError, onSignedIn, onNeedTerms };
  });

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    const render = () => {
      const g = window.google?.accounts.id;
      if (cancelled || !g || !holder.current) return;
      g.initialize({
        client_id: CLIENT_ID,
        ux_mode: "popup",
        auto_select: false,
        cancel_on_tap_outside: true,
        callback: async (r) => {
          if (!r.credential) return cb.current.onError("Google sign-in was cancelled.");
          if (!accepted.current) return cb.current.onNeedTerms();
          try {
            await api("/api/auth/google", { json: { slug, credential: r.credential, termsConsent: true, marketingConsent: false } });
            cb.current.onSignedIn();
          } catch (e) {
            cb.current.onError(e instanceof ApiError ? e.message : "We couldn't sign you in with Google. Please try again.");
          }
        },
      });
      const width = Math.min(400, Math.max(200, Math.round(holder.current.offsetWidth)));
      g.renderButton(holder.current, { type: "standard", theme: "outline", size: "large", shape: "pill", text: "continue_with", logo_alignment: "center", width });
      setReady(true);
    };
    if (window.google?.accounts.id) render();
    else {
      let s = document.querySelector<HTMLScriptElement>("script[data-gsi]");
      if (!s) {
        s = document.createElement("script");
        s.src = "https://accounts.google.com/gsi/client";
        s.async = true;
        s.defer = true;
        s.dataset.gsi = "1";
        document.head.appendChild(s);
      }
      s.addEventListener("load", render);
      s.addEventListener("error", () => !cancelled && cb.current.onError("Google sign-in couldn't load. Check your connection."));
    }
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Not configured yet: a preview in development, nothing at all in production.
  if (!CLIENT_ID) {
    if (process.env.NODE_ENV === "production") return null;
    return (
      <button
        type="button"
        onClick={() => cb.current.onError("Google sign-in is ready in the code. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to .env.local to turn it on.")}
        className="btn-outline !gap-2.5"
      >
        <GoogleG /> Continue with Google
      </button>
    );
  }

  return (
    <div className="relative min-h-[2.75rem]">
      <div ref={holder} className="flex min-h-[2.75rem] w-full justify-center" />
      {/* Looks the same as Google's own button, so there is no empty gap while Google's script downloads. It
          disappears when the real button arrives and answers taps with a reminder until the terms are ticked. */}
      {!ready ? (
        <button
          type="button"
          onClick={() => (termsAccepted ? cb.current.onError("Google sign-in is almost ready. Give it a second and tap again.") : onNeedTerms())}
          className="absolute inset-0 flex items-center justify-center gap-2.5 rounded-full border border-[#DADCE0] bg-white text-[0.875rem] font-medium text-[#3C4043]"
        >
          <GoogleG /> Continue with Google
        </button>
      ) : null}
      {ready && !termsAccepted ? (
        <button type="button" aria-label="Continue with Google: accept the terms first" className="absolute inset-0 z-10 cursor-pointer rounded-full" onClick={onNeedTerms} />
      ) : null}
    </div>
  );
}
