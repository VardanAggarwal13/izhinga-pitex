"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, TriangleAlert } from "lucide-react";

type Tone = "success" | "error";
type ToastApi = { show: (message: string, tone?: Tone) => void };

const ToastContext = createContext<ToastApi>({ show: () => undefined });

/** Small confirmations ("Export ready", "Account created") and errors, shown at the bottom of the screen for a few seconds. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; tone: Tone; id: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((message: string, tone: Tone = "success") => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, tone, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), tone === "error" ? 6000 : 3500);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const api = useMemo(() => ({ show }), [show]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div role="status" aria-live={toast?.tone === "error" ? "assertive" : "polite"} className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[60] flex justify-center px-4">
        {toast ? (
          <p key={toast.id} className={`toast-in pointer-events-auto flex max-w-[min(100%,28rem)] items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-[0_18px_34px_-14px_rgba(20,24,90,0.7)] ${toast.tone === "error" ? "bg-danger-ink" : "bg-navy"}`}>
            {toast.tone === "error" ? <TriangleAlert size={18} className="shrink-0" aria-hidden="true" /> : <CheckCircle2 size={18} className="shrink-0 text-brand-aqua" aria-hidden="true" />}
            {toast.message}
          </p>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
