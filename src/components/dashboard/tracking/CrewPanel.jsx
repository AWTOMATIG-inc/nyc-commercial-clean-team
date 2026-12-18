"use client";

import { Icon } from "@iconify/react";
import { CrewStatusPill } from "./SimulatedPill";
import { formatMinutes } from "@/lib/tracking/simulation";

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "en_route", label: "En route" },
  { value: "on_site", label: "On site" },
  { value: "returning", label: "Returning" },
  { value: "at_hq", label: "At HQ" },
];

function crewLine(state) {
  switch (state.status) {
    case "en_route":
      return `ETA ${formatMinutes(state.minutesLeft)}`;
    case "on_site":
      return `On site ${formatMinutes(state.minutesInStage)} · ${formatMinutes(state.minutesLeft)} left`;
    case "returning":
      return `Back at HQ in ${formatMinutes(state.minutesLeft)}`;
    case "at_hq":
      return `Leaves in ${formatMinutes(state.minutesLeft)}`;
    default:
      return "No one on shift";
  }
}

export default function CrewPanel({
  crews,
  search,
  onSearch,
  statusFilter,
  onStatusFilter,
  borough,
  onBorough,
  boroughs,
  selectedId,
  onSelect,
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col min-h-0 h-full">
      <div className="p-4 border-b border-slate-100 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Crews</h3>
          <span className="text-xs text-slate-500 font-medium">{crews.length} shown</span>
        </div>

        <div className="relative">
          <Icon icon="lucide:search" className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search crew, client or employee"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:ring-2 focus:ring-[#ed0505]/20 focus:border-[#ed0505]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => onStatusFilter(f.value)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                statusFilter === f.value
                  ? "bg-[#1d2f64] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <select
          value={borough}
          onChange={(e) => onBorough(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#ed0505]/20"
        >
          <option value="all">All boroughs</option>
          {boroughs.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      <ul className="flex-1 overflow-y-auto divide-y divide-slate-100 custom-scrollbar">
        {crews.length === 0 && (
          <li className="p-8 text-center text-xs text-slate-400">
            <Icon icon="lucide:map-pin-off" className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            No crews match these filters
          </li>
        )}
        {crews.map((c) => (
          <li key={c.crewId}>
            <button
              onClick={() => onSelect(c.crewId)}
              className={`w-full text-left p-4 transition-colors cursor-pointer ${
                selectedId === c.crewId ? "bg-slate-50" : "hover:bg-slate-50/70"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{c.name}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{c.state.job.client}</p>
                </div>
                <CrewStatusPill status={c.state.status} />
              </div>
              <div className="flex items-center justify-between mt-2 text-[11px]">
                <span className="text-slate-600 font-medium font-jetbrains">{crewLine(c.state)}</span>
                <span className="flex items-center gap-1 text-slate-500">
                  <Icon icon="lucide:users" className="w-3.5 h-3.5" />
                  {c.activeMembers}
                </span>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
