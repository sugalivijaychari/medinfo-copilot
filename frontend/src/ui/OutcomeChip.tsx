// A small label saying what became of a message.
import type { Outcome } from "../types";
import { OUTCOMES } from "./outcomes";

export function OutcomeChip({ outcome }: { outcome: Outcome }) {
  return (
    <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${OUTCOMES[outcome].chip}`}>
      {OUTCOMES[outcome].label}
    </span>
  );
}
