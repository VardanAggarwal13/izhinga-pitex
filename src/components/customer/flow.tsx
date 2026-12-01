import { Check, Gift, ListChecks, UserRound, type LucideIcon } from "lucide-react";

/** The three stages every visitor passes through. One source of truth for the progress bar and "How it works". */
export const STAGES: { key: string; label: string; title: string; text: string; Icon: LucideIcon; a: string; b: string; s: string }[] = [
  {
    key: "register",
    label: "Register",
    title: "Register",
    text: "Enter your name and your email or mobile number, or continue with Google.",
    Icon: UserRound,
    a: "#52bcff",
    b: "#1587F6",
    s: "rgba(21,135,246,.55)",
  },
  {
    key: "activities",
    label: "Activities",
    title: "Complete the activities",
    text: "Follow iZhinga, get the app and share a rating, then check in with the stall team.",
    Icon: ListChecks,
    a: "#a58bff",
    b: "#7C5CFF",
    s: "rgba(124,92,255,.5)",
  },
  {
    key: "spin",
    label: "Spin",
    title: "Spin & claim",
    text: "Spin the wheel once, then show your reward ticket at the stall.",
    Icon: Gift,
    a: "#ff6fd0",
    b: "#D90073",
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
              <span aria-hidden="true" className={`absolute left-[-50%] top-[0.8125rem] h-[3px] w-full rounded-full ${n <= done + 1 && done >= i ? "bg-gradient-to-r from-[#1587F6] to-[#7C5CFF]" : "bg-[#dcdff0]"}`} />
            ) : null}
            <span
              className={`relative z-10 grid size-[1.75rem] place-items-center rounded-full text-[0.8125rem] font-extrabold ${
                isDone
                  ? "bg-[#1587F6] text-white shadow-[0_4px_10px_-3px_rgba(21,135,246,.7)]"
                  : isCurrent
                    ? "bg-gradient-to-br from-[#1587F6] to-[#7C5CFF] text-white shadow-[0_0_0_4px_rgba(124,92,255,.18),0_6px_12px_-3px_rgba(124,92,255,.6)]"
                    : "bg-[#e3e5f2] text-[#8d93b3]"
              }`}
            >
              {isDone ? <Check size={15} strokeWidth={3.2} aria-hidden="true" /> : n}
            </span>
            <span className={`mt-1.5 text-[0.6875rem] font-semibold ${isCurrent || isDone ? "text-[#14185A]" : "text-[#666CA3]"}`}>
              {s.label}
              <span className="sr-only">{isDone ? " (done)" : isCurrent ? " (current step)" : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** "How it works": the three stages in order, shown on the landing page. */
export function HowItWorks() {
  return (
    <ol className="mt-4">
      {STAGES.map(({ key, title, text, Icon, a, b, s }, i) => (
        <li key={key} className="relative flex gap-4 pb-5 last:pb-0">
          {i < STAGES.length - 1 ? <span aria-hidden="true" className="absolute left-[1.375rem] top-12 h-[calc(100%-2.5rem)] w-[2px] bg-gradient-to-b from-slate-300 to-slate-200" /> : null}
          <span className="tile-3d relative !h-11 !w-11 !rounded-[0.875rem]" aria-hidden="true" style={{ ["--tile-a" as string]: a, ["--tile-b" as string]: b, ["--tile-shadow" as string]: s }}>
            <Icon size={20} />
          </span>
          <div className="pt-0.5">
            <h3 className="text-base font-extrabold leading-tight tracking-[-0.01em] text-[#14185A]">
              <span className="mr-1.5 text-[#666CA3]">{i + 1}.</span>
              {title}
            </h3>
            <p className="mt-1 text-[0.9375rem] leading-[1.6] text-[#4F559B]">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
