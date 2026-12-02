/**
 * Form styles shared by the visitor screens and the admin dashboard, so every input, select and label
 * looks the same everywhere. Colours come from the brand tokens in globals.css.
 */
const control =
  "w-full rounded-2xl bg-white/90 px-4 font-medium text-navy outline-none placeholder:text-faint " +
  "shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-brand-purple)_28%,transparent),0_10px_20px_-14px_color-mix(in_srgb,var(--color-brand-purple)_40%,transparent)] " +
  "focus:shadow-[0_0_0_2px_var(--color-brand-purple),0_0_0_6px_color-mix(in_srgb,var(--color-brand-purple)_18%,transparent)] " +
  "disabled:opacity-60";

/** Large input for the visitor screens (touch friendly). */
export const inputClass = `mt-1.5 min-h-[3.4rem] text-base ${control}`;
/** Same look, a little denser, for the admin dashboard. Works on input, select and textarea. */
export const fieldClass = `mt-1.5 min-h-11 py-2 text-sm ${control}`;
export const labelClass = "mt-4 block text-sm font-bold text-navy";
