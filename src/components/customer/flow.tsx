import { Check, Gift, ListChecks, UserRound, type LucideIcon } from "lucide-react";
import { BALLS } from "@/lib/brand";

/** The three stages every visitor passes through. One source of truth for the progress bar and "How it works". */
export const STAGES: { key: string; label: string; title: string; text: string; Icon: LucideIcon; a: string; b: string; s: string }[] = [
  {
    key: "register",
    label: "Register",
    title: "Register",
    text: "Enter your name and your email or mobile number, or continue with Google.",
    Icon: UserRound,
    a: BALLS.blue[0],
    b: BALLS.blue[1],
    s: "rgba(21,135,246,.55)",
  },
  {
    key: "activities",
    label: "Activities",
    title: "Complete the activities",
    text: "Follow iZhinga, get the app and share a rating, then check in with the stall team.",
    Icon: ListChecks,
    a: BALLS.purple[0],
    b: BALLS.purple[1],
    s: "rgba(124,92,255,.5)",
  },
  {
    key: "spin",
    label: "Spin",
    title: "Spin & claim",
    text: "Spin the wheel once, then show your reward ticket at the stall.",
    Icon: Gift,
    a: BALLS.pink[0],
    b: BALLS.pink[1],
    s: "rgba(217,0,115,.5)",
  },
];

export type Progress = { /** Stages already finished (0-3). */ done: number; /** The stage being worked on (1-3), or 0 for none. */ current: number };

/** Three-stage tracker at the top of every step screen: Register, Activities, Spin. */
export function Stepper({ done, current }: Progress) {
  return (
    <ol aria-label="Your progress" className="mx-auto mt-4 flex w-full max-w-[18.75rem] items-start">
      {STAGES.map((s, i) => {
        const n = i + 1;
        const isDone = n <= done;
        const isCurrent = n === current;
        return (
          <li key={s.key} aria-current={isCurrent ? "step" : undefined} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 ? (
              <span aria-hidden="true" className={`absolute left-[-50%] top-[0.8125rem] h-[0.2rem] w-full rounded-full ${n <= done + 1 && done >= i ? "bg-gradient-to-r from-brand-blue to-brand-purple" : "bg-line"}`} />
            ) : null}
            <span
              className={`relative z-10 grid size-[1.75rem] place-items-center rounded-full text-[0.8125rem] font-extrabold ${
                isDone
                  ? "bg-brand-blue text-white shadow-[0_4px_10px_-3px_rgba(21,135,246,.7)]"
                  : isCurrent
                    ? "bg-gradient-to-br from-brand-blue to-brand-purple text-white shadow-[0_0_0_4px_rgba(124,92,255,.18),0_6px_12px_-3px_rgba(124,92,255,.6)]"
                    : "bg-line text-faint"
              }`}
            >
              {isDone ? <Check size={15} strokeWidth={3.2} aria-hidden="true" /> : n}
            </span>
            <span className={`mt-1.5 text-[0.6875rem] font-semibold ${isCurrent || isDone ? "text-navy" : "text-body"}`}>
              {s.label}
              <span className="sr-only">{isDone ? " (done)" : isCurrent ? " (current step)" : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
