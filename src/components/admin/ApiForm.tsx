"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/client/api";
import { useToast } from "./Toaster";
import { PasswordField } from "@/components/ui/PasswordField";
import { btnGhost, btnPrimary, fieldClass } from "./ui";

export type Field = {
  name: string; // dot paths build nested objects: "links.instagram"
  label: string;
  type?: "text" | "url" | "number" | "password" | "email" | "datetime-ist" | "select" | "textarea" | "list";
  options?: { value: string; label: string }[];
  help?: string;
  required?: boolean;
};

const IST_MS = 5.5 * 60 * 60 * 1000;
/** ISO (UTC) -> value for <input type="datetime-local"> shown in IST. */
const toIstInput = (iso?: string | null) => (iso ? new Date(new Date(iso).getTime() + IST_MS).toISOString().slice(0, 16) : "");
/** datetime-local string typed in IST -> ISO (UTC). */
const fromIstInput = (v: string) => new Date(`${v}:00+05:30`).toISOString();

function setPath(obj: Record<string, unknown>, path: string, value: unknown) {
  const parts = path.split(".");
  let cur = obj;
  parts.slice(0, -1).forEach((p) => (cur = (cur[p] ??= {}) as Record<string, unknown>));
  cur[parts[parts.length - 1]] = value;
}

export function ApiForm({
  endpoint,
  method = "POST",
  fields,
  initial = {},
  extraBody = {},
  submitLabel = "Save",
  successMessage = "Saved.",
  confirm,
  resetOnSuccess = false,
  compact = false,
}: {
  endpoint: string;
  method?: "POST" | "PATCH";
  fields: Field[];
  initial?: Record<string, string | number | null | undefined>;
  extraBody?: Record<string, unknown>;
  submitLabel?: string;
  successMessage?: string;
  confirm?: string;
  resetOnSuccess?: boolean;
  compact?: boolean;
}) {
  const router = useRouter();
  const start = () =>
    Object.fromEntries(fields.map((f) => [f.name, f.type === "datetime-ist" ? toIstInput(initial[f.name] as string) : String(initial[f.name] ?? "")]));
  const [values, setValues] = useState<Record<string, string>>(start);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (confirm && !window.confirm(confirm)) return;
    const missing = fields.find((f) => f.required && !(values[f.name] ?? "").trim());
    if (missing) {
      setMsg({ ok: false, text: `Fill in ${missing.label.toLowerCase()}.` });
      return;
    }
    const short = fields.find((f) => f.type === "password" && (values[f.name] ?? "").length > 0 && (values[f.name] ?? "").length < 8);
    if (short) {
      setMsg({ ok: false, text: "Password must be at least 8 characters." });
      return;
    }
    setBusy(true);
    setMsg(null);
    const body: Record<string, unknown> = { ...extraBody };
    for (const f of fields) {
      const raw = values[f.name] ?? "";
      if (raw === "" && !f.required && f.type !== "text" && f.type !== "url" && f.type !== "textarea" && f.type !== "list") continue;
      const v = f.type === "list" ? raw.split(",").map((s) => s.trim()).filter(Boolean) : f.type === "number" ? Number(raw) : f.type === "datetime-ist" ? (raw ? fromIstInput(raw) : undefined) : raw;
      if (v !== undefined) setPath(body, f.name, v);
    }
    try {
      await api(endpoint, { method, json: body });
      setMsg({ ok: true, text: successMessage });
      toast.show(successMessage);
      if (resetOnSuccess) setValues(start());
      router.refresh();
    } catch (err) {
      const text = err instanceof ApiError ? err.message : "Something went wrong.";
      setMsg({ ok: false, text });
      toast.show(text, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={compact ? "flex flex-wrap items-end gap-3" : "grid gap-4 sm:grid-cols-2"} noValidate>
      {fields.map((f) => (
        <label key={f.name} className={`text-sm font-semibold ${f.type === "textarea" ? "sm:col-span-2" : ""}`}>
          {f.label}
          {f.type === "select" ? (
            <select className={fieldClass} value={values[f.name]} onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}>
              {f.options?.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          ) : f.type === "textarea" ? (
            <textarea className={fieldClass} rows={3} value={values[f.name]} onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))} />
          ) : f.type === "password" ? (
            <PasswordField
              inputClassName={fieldClass}
              required={f.required}
              autoComplete="new-password"
              minLength={8}
              maxLength={200}
              value={values[f.name]}
              onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
            />
          ) : (
            <input
              className={fieldClass}
              type={f.type === "datetime-ist" ? "datetime-local" : (f.type ?? "text")}
              required={f.required}
              autoComplete="off"
              value={values[f.name]}
              onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
            />
          )}
          {f.help ? <span className="mt-1 block text-xs font-normal text-body">{f.help}</span> : null}
        </label>
      ))}
      <div className={compact ? "" : "sm:col-span-2"}>
        <button type="submit" className={btnPrimary} disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
        {msg ? (
          <p role={msg.ok ? "status" : "alert"} className={`mt-2 text-sm ${msg.ok ? "text-success-ink" : "text-danger-ink"}`}>
            {msg.text}
          </p>
        ) : null}
      </div>
    </form>
  );
}

/** One-click action (POST/PATCH with a fixed body), optionally behind a confirm dialog. */
export function ActionButton({
  endpoint,
  method = "PATCH",
  body,
  label,
  confirm,
  danger,
}: {
  endpoint: string;
  method?: "POST" | "PATCH";
  body: unknown;
  label: string;
  confirm?: string;
  danger?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <span>
      <button
        type="button"
        className={`${btnGhost} ${danger ? "text-danger-ink" : ""}`}
        disabled={busy}
        onClick={async () => {
          if (confirm && !window.confirm(confirm)) return;
          setBusy(true);
          setErr(null);
          try {
            await api(endpoint, { method, json: body });
            router.refresh();
          } catch (e) {
            setErr(e instanceof ApiError ? e.message : "Failed.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {label}
      </button>
      {err ? <span role="alert" className="ml-2 text-xs text-danger-ink">{err}</span> : null}
    </span>
  );
}
