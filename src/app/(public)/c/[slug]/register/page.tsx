"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  UserRound,
} from "lucide-react";
import { api, apiShared, ApiError } from "@/lib/client/api";
import { nextStepPath } from "@/lib/client/steps";
import { contactError, nameError, passwordError, phoneDigits } from "@/lib/validation/registration";
import type { ParticipantState } from "@/server/services/participant";
import type { PublicCampaign } from "@/server/services/campaign";
import { GradientButton, Notice, Shell } from "@/components/customer/ui";
import { GoogleButton } from "@/components/customer/GoogleButton";

/** One look for every field of the form. */
const LABEL = "mb-1 block text-sm font-bold text-[#14185A]";
const BOX =
  "flex min-h-[clamp(3rem,6.4svh,3.4rem)] items-center gap-2.5 rounded-2xl bg-white/90 px-4 shadow-[0_0_0_1px_rgba(150,160,225,.45),0_10px_20px_-14px_rgba(76,56,180,.4)] focus-within:shadow-[0_0_0_2px_#7B4DFF,0_0_0_6px_rgba(123,77,255,.18)]";
const INPUT =
  "min-h-10 w-full min-w-0 bg-transparent py-2 text-base font-medium text-[#14185A] outline-none placeholder:text-[#666CA3]";
const FieldError = ({ children }: { children: React.ReactNode }) => (
  <span
    role="alert"
    className="mt-1.5 block text-sm font-medium text-[#E11D48]"
  >
    {children}
  </span>
);

type Method = "email" | "phone";
type Mode = "register" | "signin";
type Values = {
  name: string;
  contact: string;
  password: string;
  termsConsent: boolean;
};

/** Screen 2: create an account (name, email or mobile, password), sign back in, or continue with Google. */
export default function RegisterPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [campaign, setCampaign] = useState<PublicCampaign | null>(null);
  const [mode, setMode] = useState<Mode>("register");
  const [method, setMethod] = useState<Method>("email");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Fields are checked when the visitor leaves them, then re-checked on every keystroke until they are fixed.
  const form = useForm<Values>({
    mode: "onTouched",
    defaultValues: { name: "", contact: "", password: "", termsConsent: false },
  });
  const { errors } = form.formState;
  const terms = useWatch({ control: form.control, name: "termsConsent" });
  const registering = mode === "register";

  // Returning visitors resume where they left off; also load terms links.
  useEffect(() => {
    apiShared<PublicCampaign>(`/api/campaigns/${slug}`, 120_000)
      .then(setCampaign)
      .catch(() => undefined);
    apiShared<ParticipantState>("/api/me")
      .then((s) => router.replace(nextStepPath(slug, s)))
      .catch(() => undefined);
  }, [slug, router]);

  function chooseMethod(m: Method) {
    setMethod(m);
    setError(null);
    form.clearErrors("contact");
    form.setValue("contact", "");
  }

  function chooseMode(m: Mode) {
    setMode(m);
    setError(null);
    form.clearErrors();
  }

  async function submit(values: Values) {
    setError(null);
    setBusy(true);
    try {
      if (registering) {
        await api("/api/auth/register", {
          json: {
            slug,
            name: values.name.trim(),
            channel: method,
            contact: values.contact.trim(),
            password: values.password,
            termsConsent: true,
            marketingConsent: false,
          },
        });
      } else {
        await api("/api/auth/login", {
          json: {
            slug,
            channel: method,
            contact: values.contact.trim(),
            password: values.password,
          },
        });
      }
      const state = await api<ParticipantState>("/api/me");
      router.replace(nextStepPath(slug, state));
    } catch (e) {
      if (e instanceof ApiError && e.code === "ALREADY_REGISTERED")
        setMode("signin");
      setError(
        e instanceof ApiError
          ? e.message
          : "We couldn't continue. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  const other: Method = method === "email" ? "phone" : "email";

  return (
    <>
      {/* Start fetching Google's sign-in script right away so the button is ready sooner. */}
      <link rel="preconnect" href="https://accounts.google.com" />
      <link
        rel="preload"
        as="script"
        href="https://accounts.google.com/gsi/client"
      />
      <Shell
        step={{ done: 0, current: 1 }}
        title={registering ? "Create your account" : "Welcome back"}
        subtitle={
          registering
            ? <span className="[@media(max-height:780px)]:hidden">Enter your name, email and a password to take part in the PITEX campaign.</span>
            : <span className="[@media(max-height:780px)]:hidden">Sign in with the email or mobile number you registered with.</span>
        }
      >
        <form
          method="post"
          onSubmit={form.handleSubmit(submit)}
          noValidate
          className="mt-0"
        >
          {registering ? (
            <>
              <label className={LABEL} htmlFor="name">
                Full name
              </label>
              <div
                className={`${BOX} ${errors.name ? "!shadow-[0_0_0_2px_#F43F5E]" : ""}`}
              >
                <UserRound
                  size={20}
                  className="shrink-0 text-[#666CA3]"
                  aria-hidden="true"
                />
                <input
                  id="name"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  maxLength={60}
                  aria-invalid={Boolean(errors.name) || undefined}
                  className={INPUT}
                  {...form.register("name", {
                    validate: (v) => !registering || nameError(v) || true,
                  })}
                />
              </div>
              {errors.name?.message ? (
                <FieldError>{errors.name.message}</FieldError>
              ) : null}
            </>
          ) : null}

          <div
            className={`flex items-end justify-between gap-2 ${registering ? "mt-[clamp(0.5rem,1.8svh,1rem)]" : ""}`}
          >
            <label className={`${LABEL} !mb-1`} htmlFor="contact">
              {method === "email" ? "Email address" : "Mobile number"}
            </label>
            <button
              type="button"
              onClick={() => chooseMethod(other)}
              className="mb-0.5 inline-flex min-h-8 items-center gap-1 rounded-lg px-1 text-[0.75rem] font-bold text-[#1E7BFF] underline-offset-2 hover:underline"
            >
              {other === "phone" ? (
                <Smartphone size={14} aria-hidden="true" />
              ) : (
                <Mail size={14} aria-hidden="true" />
              )}
              {other === "phone" ? "Use mobile instead" : "Use email instead"}
            </button>
          </div>
          <div
            className={`${BOX} ${errors.contact ? "!shadow-[0_0_0_2px_#F43F5E]" : ""}`}
          >
            {method === "phone" ? (
              <>
                <svg
                  viewBox="0 0 24 16"
                  className="h-4 w-6 shrink-0 rounded-[3px] shadow-[0_0_0_1px_rgba(15,23,42,.12)]"
                  aria-hidden="true"
                >
                  <rect width="24" height="5.4" fill="#FF9933" />
                  <rect y="5.3" width="24" height="5.4" fill="#fff" />
                  <rect y="10.6" width="24" height="5.4" fill="#138808" />
                  <circle
                    cx="12"
                    cy="8"
                    r="2"
                    fill="none"
                    stroke="#000080"
                    strokeWidth=".8"
                  />
                </svg>
                <span className="shrink-0 text-base font-bold text-[#14185A]">
                  +91
                </span>
              </>
            ) : (
              <Mail
                size={20}
                className="shrink-0 text-[#666CA3]"
                aria-hidden="true"
              />
            )}
            <input
              id="contact"
              key={method}
              type={method === "phone" ? "tel" : "email"}
              inputMode={method === "phone" ? "numeric" : "email"}
              autoComplete={method === "phone" ? "tel-national" : "email"}
              autoCapitalize="none"
              spellCheck={false}
              placeholder={
                method === "phone" ? "98765 43210" : "you@example.com"
              }
              aria-invalid={Boolean(errors.contact) || undefined}
              className={INPUT}
              maxLength={method === "email" ? 254 : undefined}
              {...form.register("contact", {
                validate: (v) => contactError(method, v) || true,
                // Mobile box: only digits, never more than 10, and a pasted +91 / 0 prefix is dropped.
                onChange: (e) => {
                  if (method === "phone") form.setValue("contact", phoneDigits(e.target.value), { shouldValidate: form.formState.isSubmitted || form.formState.touchedFields.contact });
                },
              })}
            />
          </div>
          {errors.contact?.message ? (
            <FieldError>{errors.contact.message}</FieldError>
          ) : null}

          <label className={`${LABEL} mt-[clamp(0.25rem,1.2svh,0.75rem)]`} htmlFor="password">
            Password
          </label>
          <div
            className={`${BOX} ${errors.password ? "!shadow-[0_0_0_2px_#F43F5E]" : ""}`}
          >
            <Lock
              size={20}
              className="shrink-0 text-[#666CA3]"
              aria-hidden="true"
            />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete={registering ? "new-password" : "current-password"}
              placeholder={
                registering ? "Letter + number, 8+ chars" : "Your password"
              }
              maxLength={72}
              aria-invalid={Boolean(errors.password) || undefined}
              className={INPUT}
              {...form.register("password", {
                validate: (v) =>
                  registering
                    ? passwordError(v, {
                        name: form.getValues("name"),
                        contact: form.getValues("contact"),
                      }) || true
                    : v.length > 0 || "Enter your password",
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-[#666CA3] hover:text-[#14185A]"
            >
              {showPassword ? (
                <EyeOff size={20} aria-hidden="true" />
              ) : (
                <Eye size={20} aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password?.message ? (
            <FieldError>{errors.password.message}</FieldError>
          ) : registering ? (
            <p className="mt-1 text-xs text-[#4F559B] [@media(max-height:780px)]:hidden">At least 8 characters, with a letter and a number.</p>
          ) : null}

          {registering ? (
            <>
              <label className="mt-[clamp(0.5rem,1.8svh,1rem)] flex items-start gap-2.5 text-[0.8125rem] leading-snug text-[#4F559B]">
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 shrink-0 accent-[#7B4DFF]"
                  {...form.register("termsConsent", {
                    validate: (v) =>
                      !registering ||
                      v === true ||
                      "Please accept the campaign terms to continue",
                  })}
                />
                <span>
                  I accept the campaign{" "}
                  {campaign?.termsUrl ? (
                    <a
                      className="font-semibold underline"
                      href={campaign.termsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      terms
                    </a>
                  ) : (
                    "terms"
                  )}{" "}
                  and{" "}
                  {campaign?.privacyUrl ? (
                    <a
                      className="font-semibold underline"
                      href={campaign.privacyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      privacy notice
                    </a>
                  ) : (
                    "privacy notice"
                  )}
                  .
                </span>
              </label>
              {errors.termsConsent?.message ? (
                <FieldError>{errors.termsConsent.message}</FieldError>
              ) : null}
            </>
          ) : null}

          <div className="mt-1 empty:mt-0" aria-live="polite">
            {error ? <Notice tone="error">{error}</Notice> : null}
          </div>
          <GradientButton type="submit" disabled={busy} className="!mt-2">
            {busy
              ? registering
                ? "Creating account…"
                : "Signing in…"
              : registering
                ? "Create account"
                : "Sign in"}
          </GradientButton>

          <p className="mt-0.5 text-center text-sm text-[#3A3F86]">
            {registering ? "Already registered?" : "New here?"}{" "}
            <button
              type="button"
              onClick={() => chooseMode(registering ? "signin" : "register")}
              className="min-h-10 rounded-lg px-1 font-bold text-[#1E7BFF] underline-offset-2 hover:underline"
            >
              {registering ? "Sign in" : "Create an account"}
            </button>
          </p>
        </form>

        <div
          className="my-1.5 flex items-center gap-3 text-xs font-semibold text-[#666CA3]"
          aria-hidden="true"
        >
          <span className="h-px flex-1 bg-[#D7DAF3]" /> or{" "}
          <span className="h-px flex-1 bg-[#D7DAF3]" />
        </div>

        <GoogleButton
          slug={slug}
          termsAccepted={registering ? terms : true}
          onNeedTerms={() => {
            setError(null);
            form.setError("termsConsent", {
              message: "Please accept the campaign terms to continue",
            });
          }}
          onError={setError}
          onSignedIn={async () => {
            const s = await api<ParticipantState>("/api/me");
            router.replace(nextStepPath(slug, s));
          }}
        />

        {!registering ? (
          <p className="mt-2 text-center text-xs leading-snug text-[#4F559B]">
            By continuing with Google you accept the campaign terms and privacy
            notice.
          </p>
        ) : null}

        <aside className="glass mt-6 flex [@media(max-height:900px)]:hidden items-start gap-3 p-4">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e8efff] text-[#1E7BFF]"
            aria-hidden="true"
          >
            <ShieldCheck size={22} />
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-[#14185A]">
              Why register?
            </h2>
            <p className="mt-0.5 text-[0.8125rem] leading-[1.55] text-[#4F559B]">
              It helps us track your activities and reward you for completing
              the campaign.
            </p>
          </div>
        </aside>
      </Shell>
    </>
  );
}
