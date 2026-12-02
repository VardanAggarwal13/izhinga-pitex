"use client";

import { useEffect, useRef, useState } from "react";

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
type DetectorCtor = new (opts: { formats: string[] }) => Detector;

/**
 * Camera QR scanner using the browser BarcodeDetector (Chrome/Android). Needs HTTPS. When the camera or
 * the API is unavailable it says so and the manual code field next to it keeps working.
 */
export function QrScanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"idle" | "scanning" | "unsupported" | "error">("idle");
  const stream = useRef<MediaStream | null>(null);

  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  async function start() {
    const Ctor = (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;
    if (!Ctor || !navigator.mediaDevices?.getUserMedia) return setState("unsupported");
    try {
      const detector = new Ctor({ formats: ["qr_code"] });
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      const v = video.current!;
      v.srcObject = stream.current;
      await v.play();
      setState("scanning");
      const tick = async () => {
        if (!stream.current) return;
        try {
          const found = await detector.detect(v);
          if (found[0]?.rawValue) {
            stream.current.getTracks().forEach((t) => t.stop());
            stream.current = null;
            setState("idle");
            return onCode(found[0].rawValue);
          }
        } catch {
          /* keep scanning */
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } catch {
      setState("error");
    }
  }

  function stop() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setState("idle");
  }

  return (
    <div>
      <video ref={video} playsInline muted className={`mx-auto mb-3 w-full max-w-xs rounded-xl bg-black ${state === "scanning" ? "" : "hidden"}`} />
      {state === "scanning" ? (
        <button type="button" onClick={stop} className="min-h-11 rounded-lg border border-[#dbe4ef] bg-white px-4 text-sm font-semibold">
          Stop camera
        </button>
      ) : (
        <button type="button" onClick={start} className="min-h-11 rounded-lg border border-[#dbe4ef] bg-white px-4 text-sm font-semibold">
          Scan QR with camera
        </button>
      )}
      {state === "unsupported" ? <p className="mt-2 text-sm text-slate-600">This browser can&apos;t scan QR codes. Type the code instead.</p> : null}
      {state === "error" ? <p role="alert" className="mt-2 text-sm text-[#a0073f]">Camera unavailable (it needs HTTPS and permission). Type the code instead.</p> : null}
    </div>
  );
}
