"use client";

import { Icon } from "@iconify/react";
import { CrewStatusPill } from "./SimulatedPill";
import { STAGES, formatMinutes } from "@/lib/tracking/simulation";
import { HQ } from "@/constant/tracking/demoData";

const MEMBER_STATUS = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  absent: "bg-rose-50 text-rose-700 border-rose-200",
  off_duty: "bg-slate-100 text-slate-600 border-slate-200",
};

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-slate-500 shrink-0">{label}</span>
      <span className="font-semibold text-slate-900 text-right">{children}</span>
    </div>
  );
}

export default function CrewDrawer({ crew, onClose }) {
  if (!crew) return null;
  const { state, members } = crew;
  const { job } = state;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      <div onClick={onClose} className="fixed inset-0 bg-slate-900/10 animate-fade-in" />

      <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col z-10 animate-slide-left border-l border-slate-100">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold font-jetbrains text-slate-900">{crew.name}</h2>
              <CrewStatusPill status={state.status} />
            </div>
            <p className="text-xs text-slate-500 mt-1">{crew.vehicle}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-all cursor-pointer"
          >
            <Icon icon="lucide:x" className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
          <section className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Current job</h4>
            <div className="bg-slate-50 p-4 rounded-xl space-y-2 border border-slate-100">
              <Row label="Job">
                <span className="font-jetbrains">#{job.jobId}</span>
              </Row>
              <Row label="Client">{job.client}</Row>
              <Row label="Property">{job.property}</Row>
              <Row label="Service">{job.service}</Row>
              <Row label="Address">
                <span className="font-medium">{job.address}</span>
              </Row>
              <Row label="Drive from HQ">{formatMinutes(state.driveMinutes)}</Row>
              <Row label="Planned on site">{formatMinutes(job.onSiteMinutes)}</Row>
            </div>
          </section>

          {state.stageIndex >= 0 && (
            <section className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Progress</h4>
              <ol className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3">
                {STAGES.map((s, i) => {
                  const done = i < state.stageIndex;
                  const current = i === state.stageIndex;
                  return (
                    <li key={s.key} className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                          done
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : current
                              ? "bg-[#ed0505] border-[#ed0505] text-white"
                              : "bg-white border-slate-300 text-slate-400"
                        }`}
                      >
                        <Icon icon={done ? "lucide:check" : current ? "lucide:loader" : "lucide:circle"} className={`w-3.5 h-3.5 ${current ? "animate-spin [animation-duration:3s]" : ""}`} />
                      </span>
                      <span className={`flex-1 ${current ? "font-bold text-slate-900" : done ? "text-slate-600" : "text-slate-400"}`}>
                        {s.label}
                      </span>
                      {current && (
                        <span className="text-xs font-jetbrains text-slate-600">
                          {formatMinutes(state.minutesLeft)} left
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          <section className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Crew members ({crew.activeMembers} on shift)
            </h4>
            <ul className="bg-slate-50 rounded-xl border border-slate-100 divide-y divide-slate-100">
              {members.length === 0 && <li className="p-4 text-slate-400 text-xs">No employees assigned to this crew.</li>}
              {members.map((m) => (
                <li key={m.id} className="p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-[#1d2f64] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                      {m.name
                        .split(" ")
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join("")}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{m.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {m.role} · {m.phone}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${MEMBER_STATUS[m.status] || MEMBER_STATUS.off_duty}`}>
                    {m.status === "off_duty" ? "Off duty" : m.status === "absent" ? "Absent" : "Active"}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50/50 text-[11px] text-slate-500 flex items-center gap-2">
          <Icon icon="lucide:building-2" className="w-4 h-4 shrink-0" />
          <span>Base: {HQ.address}</span>
        </div>
      </div>
    </div>
  );
}
