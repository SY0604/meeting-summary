import type { ReactNode } from "react";

/** Реплика Маркера: белый «комикс»-пузырь с жёсткой тенью. */
export function Bubble({
  children,
  label = true,
  tone = "ink",
  className = "",
}: {
  children: ReactNode;
  label?: boolean;
  tone?: "ink" | "danger";
  className?: string;
}) {
  const border = tone === "danger" ? "border-danger shadow-[3px_3px_0_#B3261E]" : "border-ink shadow-[3px_3px_0_#17181A]";
  return (
    <div className={`flex flex-col gap-1.5 rounded-[14px] border-[1.5px] bg-white px-3.5 pt-2.5 pb-3 ${border} ${className}`}>
      {label && <span className="font-mono text-[10px] tracking-[0.1em] text-muted">МАРКЕР</span>}
      <div className="text-sm leading-normal text-ink">{children}</div>
    </div>
  );
}

export function TourButtons({
  next = "Дальше",
  skip = "Пропустить",
  onNext,
  onSkip,
  step,
}: {
  next?: string;
  skip?: string;
  onNext: () => void;
  onSkip: () => void;
  step?: string;
}) {
  return (
    <div className="mt-1 flex items-center gap-1.5">
      <button type="button" onClick={onNext} className="btn-focus min-h-9 rounded-[9px] bg-ink px-3.5 text-[13px] font-semibold text-white hover:bg-black">
        {next}
      </button>
      <button type="button" onClick={onSkip} className="btn-focus min-h-9 rounded-[9px] px-2.5 text-[13px] text-muted hover:bg-paper">
        {skip}
      </button>
      {step && <span className="ml-auto font-mono text-[11px] text-faint">{step}</span>}
    </div>
  );
}
