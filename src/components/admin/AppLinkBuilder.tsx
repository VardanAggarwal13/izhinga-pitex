"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Shows the trackable link and makes a separate copy of it for each team member (the name becomes the "source"). */
export function AppLinkBuilder({ base }: { base: string }) {
  const [name, setName] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const label = name.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32);
  const personal = label ? `${base}?s=${label}` : "";

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* clipboard blocked: the link is still selectable on screen */
    }
    setCopied(text);
    setTimeout(() => setCopied((c) => (c === text ? null : c)), 1800);
  }

  const row = (title: string, link: string) => (
    <div>
      <p className="text-xs font-semibold text-body">{title}</p>
      <div className="mt-1 flex items-center gap-2">
        <code className="min-w-0 flex-1 select-all break-all rounded-lg bg-surface px-3 py-2.5 text-[0.8125rem] text-navy">{link}</code>
        <button
          type="button"
          onClick={() => copy(link)}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-navy hover:bg-surface"
        >
          {copied === link ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          {copied === link ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {row("Main link (all visits are counted under “direct”)", base)}
      <div>
        <label htmlFor="link-name" className="text-xs font-semibold text-body">
          Make a link for one team member, so you can see who brings the most people
        </label>
        <input
          id="link-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="Team member name, for example ravi"
          className="mt-1 min-h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-navy outline-none focus:border-brand-purple"
        />
      </div>
      {personal ? row(`Link for ${label}`, personal) : null}
    </div>
  );
}
