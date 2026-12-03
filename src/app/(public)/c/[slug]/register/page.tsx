"use client";

import { legalHref } from "@/lib/legal-links";
import { useEffect, useState } from "react";
import { LegalDialog, preloadLegal, type LegalKind } from "@/components/customer/LegalDialog";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import {
  Mail,
  ShieldCheck,
  Smartphone,
  UserRound,
} from "lucide-react";
import { GoogleButton } from "@/components/customer/GoogleButton";
import { api, apiShared, ApiError, seedShared } from "@/lib/client/api";
import { campaignBase } from "@/lib/client/paths";
import { nextStepPath } from "@/lib/client/steps";
import { RESUME_REDIRECT_SCRIPT } from "@/lib/client/resume";
import { contactError, nameError, phoneDigits } from "@/lib/validation/registration";
import type { ParticipantState } from "@/server/services/participant";
import type { PublicCampaign } from "@/server/services/campaign";
import { GradientButton, Notice, Shell } from "@/components/customer/ui";

/** One look for every field of the form. */
const LABEL = "mb-1 block text-[0.8rem] font-semibold text-navy";
const BOX =
  "flex min-h-[2.6rem] items-center gap-2 rounded-xl border border-line bg-white px-3 transition-[border-color,box-shadow] duration-200 focus-within:border-brand-blue focus-within:shadow-[0_0_0_3px_rgba(17,153,255,0.12)]";
const INPUT =
  "min-h-8 w-full min-w-0 bg-transparent py-1 text-[1rem] font-medium text-ink outline-none placeholder:text-faint";
const FieldError = ({ children }: { children: React.ReactNode }) => (
  <span
    role="alert"
    className="mt-1.5 block text-sm font-medium text-danger"
  >
    {children}
  </span>
);

type Method = "email" | "phone";
type Values = {
  name: string;
  contact: string;
  termsConsent: boolean;
};

/** A link to the terms or privacy notice. On this site's own pages it opens the pop-up; a custom address set on the campaign opens in a new tab. */
function LegalLink({ kind, href, onOpen, children }: { kind: LegalKind; href: string; onOpen: (k: LegalKind) => void; children: React.ReactNode }) {
  // The campaign may store this site's own full address (https://izhinga.travel/terms); that opens the pop-up too.
  const own = legalHref(href, kind) === `/${kind}`;
  return (
    <a
      className="font-semibold underline"
      href={own ? `/${kind}` : href}
      {...(own ? {} : { target: "_blank", rel: "noopener noreferrer" })}
      onMouseEnter={preloadLegal}
      onFocus={preloadLegal}
      onClick={
        own
          ? (e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; // keep "open in a new tab" working
              e.preventDefault();
              onOpen(kind);
            }
          : undefined
      }
    >
      {children}
    </a>
  );
}

/** Screen 2: register with a name and an email or mobile number (no password), or continue with Google. */
export default function RegisterPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [campaign, setCampaign] = useState<PublicCampaign | null>(null);
  const [method, setMethod] = useState<Method>("email");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [legal, setLegal] = useState<LegalKind | null>(null);

  // Fields are checked when the visitor leaves them, then re-checked on every keystroke until they are fixed.
  const form = useForm<Values>({
    mode: "onTouched",
    defaultValues: { name: "", contact: "", termsConsent: false },
  });
  const { errors } = form.formState;

  // Returning visitors resume where they left off; also load terms links and prefetch next step.
  useEffect(() => {
    router.prefetch(`${campaignBase(slug)}/activities`);
    // Fetch the terms and privacy text in the background, so the pop-up opens already filled.
    const warm = setTimeout(preloadLegal, 1200);
    apiShared<PublicCampaign>(`/api/campaigns/${slug}`, 120_000)
      .then(setCampaign)
      .catch(() => undefined);
    apiShared<ParticipantState | null>("/api/me?soft=1", 3000)
      .then((s) => {
        if (s) router.replace(nextStepPath(slug, s));
      })
      .catch(() => undefined);
    return () => clearTimeout(warm);
  }, [slug, router]);

  function chooseMethod(m: Method) {
    setMethod(m);
    setError(null);
    form.clearErrors("contact");
    form.setValue("contact", "");
  }

  async function submit(values: Values) {
    setError(null);
    setBusy(true);
    try {
      const res = await api<{ participantId: string; state?: ParticipantState }>("/api/auth/register", {
        json: {
          slug,
          name: values.name.trim(),
          channel: method,
          contact: values.contact.trim(),
          termsConsent: true,
          marketingConsent: false,
        },
      });
      const state = res.state ?? (await api<ParticipantState>("/api/me"));
      seedShared("/api/me", state);
      router.replace(nextStepPath(slug, state));
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.message
          : "We couldn't continue. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  const other: Method = method === "email" ? "phone" : "email";
  const hasGoogle = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);

  return (
    <>
      <LegalDialog kind={legal} onClose={() => setLegal(null)} />
      {/* A returning visitor is sent on before the form is painted, so it never flashes. */}
      <script dangerouslySetInnerHTML={{ __html: RESUME_REDIRECT_SCRIPT }} />
      {/* Start fetching Google's sign-in script right away so the button is ready sooner. */}
      {hasGoogle ? (
        <>
          <link rel="preconnect" href="https://accounts.google.com" />
          <link rel="preload" as="script" href="https://accounts.google.com/gsi/client" />
        </>
      ) : null}
      <Shell
        step={{ done: 0, current: 1 }}
        title="Register for Participation"
        subtitle={<span className="[@media(max-height:48.75em)]:hidden">Enter your name and your email or mobile number to take part in the PITEX campaign.</span>}
      >
        <div className="mx-auto max-w-[30.5rem]">
        {campaign && campaign.status !== "live" ? (
          <div className="mb-3">
            <Notice tone="warn">
              {campaign.status === "ended"
                ? "This campaign has ended. Returning participants can still sign in to view their reward."
                : "This campaign is temporarily paused. Returning participants can still sign in."}
            </Notice>
          </div>
        ) : null}
        <form
          method="post"
          onSubmit={form.handleSubmit(submit)}
          noValidate
          className="mt-0"
        >
          <>
              <label className={LABEL} htmlFor="name">
                Full name
              </label>
              <div
                className={`${BOX} ${errors.name ? "!border-danger !shadow-[0_0_0_3px_rgba(244,63,94,0.12)]" : ""}`}
              >
                <UserRound
                  size={20}
                  className="shrink-0 text-body"
                  aria-hidden="true"
                />
                <input
                  id="name"
                  autoComplete="name"
                  placeholder="e.g. Rahul Sharma"
                  maxLength={60}
                  aria-invalid={Boolean(errors.name) || undefined}
                  className={INPUT}
                  {...form.register("name", {
                    validate: (v) => nameError(v) || true,
                    // Letters and spaces only: anything else is dropped as it is typed or pasted.
                    onChange: (e) => {
                      form.setValue("name", e.target.value.replace(/[^\p{L}\p{M} ]/gu, "").replace(/ {2,}/g, " "), { shouldValidate: form.formState.isSubmitted || form.formState.touchedFields.name });
                    },
                  })}
                />
              </div>
              {errors.name?.message ? (
                <FieldError>{errors.name.message}</FieldError>
              ) : null}
          </>

          <div
            className="mt-[clamp(0.35rem,1.2svh,0.6rem)] flex items-end justify-between gap-2"
          >
            <label className={`${LABEL} !mb-1`} htmlFor="contact">
              {method === "email" ? "Email address" : "Mobile number"}
            </label>
            <button
              type="button"
              onClick={() => chooseMethod(other)}
              className="mb-0.5 inline-flex min-h-8 items-center gap-1 rounded-lg px-1 text-[0.8rem] font-semibold text-brand-blue underline-offset-2 hover:underline"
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
            className={`${BOX} ${errors.contact ? "!border-danger !shadow-[0_0_0_3px_rgba(244,63,94,0.12)]" : ""}`}
          >
            {method === "phone" ? (
              <>
                <svg
                  viewBox="0 0 24 16"
                  className="h-4 w-6 shrink-0 rounded-[0.2rem] shadow-[0_0_0_1px_rgba(15,23,42,.12)]"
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
                <span className="shrink-0 text-base font-bold text-navy">
                  +91
                </span>
              </>
            ) : (
              <Mail
                size={20}
                className="shrink-0 text-body"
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
                method === "phone" ? "e.g. 98765 43210" : "e.g. rahul@gmail.com"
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

          <>
              <label className="mt-[clamp(0.35rem,1.2svh,0.6rem)] flex min-h-9 cursor-pointer items-center gap-2.5 text-[0.8667rem] leading-snug text-body">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-brand-blue"
                  {...form.register("termsConsent", {
                    validate: (v) =>
                      v === true ||
                      "Please accept the campaign terms to continue",
                  })}
                />
                <span>
                  I accept the campaign{" "}
                  <LegalLink kind="terms" href={campaign?.termsUrl || "/terms"} onOpen={setLegal}>
                    terms
                  </LegalLink>{" "}
                  and{" "}
                  <LegalLink kind="privacy" href={campaign?.privacyUrl || "/privacy"} onOpen={setLegal}>
                    privacy notice
                  </LegalLink>
                  .
                </span>
              </label>
              {errors.termsConsent?.message ? (
                <FieldError>{errors.termsConsent.message}</FieldError>
              ) : null}
          </>

          <div className="mt-1 empty:mt-0" aria-live="polite">
            {error ? <Notice tone="error">{error}</Notice> : null}
          </div>
          <GradientButton type="submit" disabled={busy} className="!mt-2">
            {busy ? "Registering…" : "Continue"}
          </GradientButton>

        </form>

        <div className="my-[clamp(0.35rem,1.2svh,0.7rem)] flex items-center gap-3 text-xs font-semibold text-faint" aria-hidden="true">
          <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
        </div>

        <GoogleButton
          slug={slug}
          onError={(msg) => {
            setError(msg);
          }}
          onBusyChange={(b) => {
            if (b) setError(null);
            setBusy(b);
          }}
          onSignedIn={async (state) => {
            const s = state ?? (await api<ParticipantState>("/api/me"));
            seedShared("/api/me", s);
            router.replace(nextStepPath(slug, s));
          }}
        />
        <p className="mt-2 text-center text-xs leading-snug text-body">
          By continuing with Google you accept the campaign{" "}
          <LegalLink kind="terms" href={campaign?.termsUrl || "/terms"} onOpen={setLegal}>
            terms
          </LegalLink>{" "}
          and{" "}
          <LegalLink kind="privacy" href={campaign?.privacyUrl || "/privacy"} onOpen={setLegal}>
            privacy notice
          </LegalLink>
          .
        </p>

        <aside className="glass mt-6 flex [@media(max-height:56.25em)]:hidden lg:hidden items-start gap-3 p-4">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-tint text-brand-blue"
            aria-hidden="true"
          >
            <ShieldCheck size={22} />
          </span>
          <div>
            <h2 className="t-h3 text-navy">
              Why register?
            </h2>
            <p className="mt-0.5 text-[0.8125rem] leading-[1.55] text-body">
              It helps us track your activities and reward you for completing
              the campaign.
            </p>
          </div>
        </aside>
        </div>
      </Shell>
    </>
  );
}
