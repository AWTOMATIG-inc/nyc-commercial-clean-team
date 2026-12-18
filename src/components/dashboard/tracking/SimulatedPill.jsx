import { Icon } from "@iconify/react";
import { STATUS_META } from "@/lib/tracking/simulation";

export default function SimulatedPill() {
  return (
    <span
      title="Demo with made-up data. No real employee locations are tracked."
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-slate-100 text-slate-500 border-slate-200"
    >
      <Icon icon="lucide:flask-conical" className="w-3 h-3" />
      Simulated data
    </span>
  );
}

export function CrewStatusPill({ status }) {
  const meta = STATUS_META[status] || STATUS_META.off_duty;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${meta.bg} ${meta.text} ${meta.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}
