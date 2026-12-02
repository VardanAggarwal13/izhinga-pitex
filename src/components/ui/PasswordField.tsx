"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  /** Classes for the input itself (the same ones the other inputs in the form use). */
  inputClassName: string;
};

/**
 * Password input with a show/hide button and a Caps Lock warning. Use it for every password box so
 * they all look and behave the same: the button is keyboard reachable, announces its state, and never submits the form.
 */
export function PasswordField({ inputClassName, onKeyUp, onBlur, ...props }: Props) {
  const [shown, setShown] = useState(false);
  const [caps, setCaps] = useState(false);
  const capsId = useId();
  return (
    <div>
      <div className="relative">
        <input
          {...props}
          type={shown ? "text" : "password"}
          className={`${inputClassName} !pr-12`}
          aria-describedby={[props["aria-describedby"], caps ? capsId : null].filter(Boolean).join(" ") || undefined}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onKeyUp={(e) => {
            setCaps(e.getModifierState("CapsLock"));
            onKeyUp?.(e);
          }}
          onBlur={(e) => {
            setCaps(false);
            onBlur?.(e);
          }}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          disabled={props.disabled}
          className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-body hover:text-navy focus-visible:outline-2 focus-visible:outline-brand-blue disabled:opacity-50"
        >
          {shown ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
        </button>
      </div>
      {caps ? (
        <p id={capsId} role="status" className="mt-1 text-xs font-semibold text-warn-ink">
          Caps Lock is on
        </p>
      ) : null}
    </div>
  );
}
