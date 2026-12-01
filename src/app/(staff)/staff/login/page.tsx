"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import { api, ApiError } from "@/lib/client/api";
import { Card, GradientButton, inputClass, labelClass, Notice, Shell } from "@/components/customer/ui";

type Stage = "credentials" | "totp" | "setup";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [stage, setStage] = useState<Stage>(params.get("setup") ? "setup" : "credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function go(role: string) {
    router.replace(params.get("next") ?? (role === "admin" ? "/admin" : "/staff"));
    router.refresh();
  }

  async function beginSetup() {
    const s = await api<{ secret: string; otpauthUrl: string }>("/api/staff/mfa", { json: { action: "start" } });
    setSetup({ secret: s.secret, qr: await QRCode.toDataURL(s.otpauthUrl, { margin: 1, width: 200 }) });
    setStage("setup");
  }

  // Coming back to the setup screen (for example after closing the tab mid-way): load the QR code again.
  useEffect(() => {
    if (!params.get("setup")) return;
    const t = setTimeout(() => {
      beginSetup().catch(() => {
        // Not signed in any more: start from the beginning.
        setStage("credentials");
      });
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (stage === "setup") {
        await api("/api/staff/mfa", { json: { action: "confirm", code } });
        const me = await api<{ role: string }>("/api/staff/session");
        return go(me.role);
      }
      const r = await api<{ role: string; mfaVerified: boolean }>("/api/staff/login", {
        json: { email, password, ...(stage === "totp" && code ? { totp: code } : {}) },
      });
      if (!r.mfaVerified) {
        setCode("");
        return await beginSetup();
      }
      await go(r.role);
    } catch (err) {
      if (err instanceof ApiError && err.code === "MFA_REQUIRED") {
        setStage("totp");
        setCode("");
      } else setError(err instanceof ApiError ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <h2 className="text-xl font-extrabold tracking-tight text-[#14185A]">{stage === "setup" ? "Set up your authenticator" : stage === "totp" ? "Enter your code" : "Sign in"}</h2>
      <form onSubmit={submit} noValidate>
        {stage === "credentials" ? (
          <>
            <label className={labelClass} htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="username" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
            <label className={labelClass} htmlFor="password">Password</label>
            <input id="password" type="password" autoComplete="current-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
          </>
        ) : null}
        {stage === "setup" && setup ? (
          <div className="mt-3 text-sm">
            <p className="leading-relaxed text-[#3A3F86]">Scan this QR code with an authenticator app (Google Authenticator, Microsoft Authenticator or Authy), then enter the 6-digit code it shows.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={setup.qr} alt="Authenticator QR code" width={200} height={200} className="mx-auto my-3 rounded-2xl bg-white p-2 shadow-[0_0_0_1px_rgba(120,130,220,.3)]" />
            <p className="break-all text-xs text-[#4F559B]">Can&apos;t scan? Enter this key manually: {setup.secret}</p>
          </div>
        ) : null}
        {stage !== "credentials" ? (
          <>
            <label className={labelClass} htmlFor="code">Authenticator code</label>
            <input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className={inputClass} value={code} onChange={(e) => setCode(e.target.value)} />
          </>
        ) : null}
        <GradientButton type="submit" disabled={busy}>
          {busy ? "Please wait…" : stage === "setup" ? "Confirm and continue" : "Sign in"}
        </GradientButton>
      </form>
      {error ? (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      ) : null}
    </Card>
  );
}

export default function StaffLoginPage() {
  return (
    <Shell title="Team sign-in" subtitle="For iZhinga staff and admins only.">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </Shell>
  );
}
