"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { adminAuthClient } from "@/lib/auth/admin-client";
import { GradientButton, inputClass, labelClass, Notice } from "@/components/customer/ui";
import { PasswordField } from "@/components/ui/PasswordField";
import { Wordmark } from "@/components/ui/Wordmark";
import { emailError } from "@/lib/validation/registration";

type Errors = { email?: string; password?: string };

function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    // Check the boxes first so a typo never costs a round trip.
    const errs: Errors = {};
    const em = emailError(email);
    if (em) errs.email = em;
    if (!password) errs.password = "Enter your password";
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setBusy(true);
    try {
      const { error: authError } = await adminAuthClient.signIn.email({ email: email.trim(), password });
      if (authError) {
        setError(authError.status === 429 ? "Too many attempts. Please wait a few minutes and try again." : authError.status === 403 ? authError.message || "This account has been disabled." : "Email or password is incorrect.");
        setBusy(false);
        return;
      }
      // /admin shows the dashboard once signed in, so reload it.
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Could not sign in. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <h1 className="t-h1 text-navy">Team sign-in</h1>
      <p className="mt-1 text-sm text-body">For the iZhinga admin team only.</p>
      <label className={labelClass} htmlFor="email">Email</label>
      <input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="username"
        autoFocus
        required
        placeholder="you@movodream.com"
        maxLength={254}
        disabled={busy}
        aria-invalid={Boolean(fieldErrors.email) || undefined}
        aria-describedby={fieldErrors.email ? "email-err" : undefined}
        className={inputClass}
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setFieldErrors((f) => ({ ...f, email: undefined }));
        }}
      />
      {fieldErrors.email ? <p id="email-err" role="alert" className="mt-1 text-xs font-semibold text-danger-ink">{fieldErrors.email}</p> : null}
      <label className={labelClass} htmlFor="password">Password</label>
      <PasswordField
        id="password"
        name="password"
        autoComplete="current-password"
        required
        placeholder="Enter your password"
        maxLength={200}
        disabled={busy}
        aria-invalid={Boolean(fieldErrors.password) || undefined}
        aria-describedby={fieldErrors.password ? "password-err" : undefined}
        inputClassName={inputClass}
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          setFieldErrors((f) => ({ ...f, password: undefined }));
        }}
      />
      {fieldErrors.password ? <p id="password-err" role="alert" className="mt-1 text-xs font-semibold text-danger-ink">{fieldErrors.password}</p> : null}
      <GradientButton type="submit" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </GradientButton>
      {error ? (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      ) : null}
    </form>
  );
}

/** The sign-in screen shown at /admin when nobody is signed in. */
export function AdminLogin() {
  return (
    <main className="page-bg page-calm grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-[26rem]">
        <div className="mb-5 flex justify-center">
          <Wordmark suffix="Admin" />
        </div>
        <div className="rounded-3xl bg-white p-6 shadow-[0_0_0_1px_rgba(226,232,240,0.95),0_24px_48px_-28px_rgba(76,56,180,0.4)] sm:p-8">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
