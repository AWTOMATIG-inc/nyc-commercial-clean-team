"use client";

// DEMO ONLY: simulated crews, no database or API calls.
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Icon } from "@iconify/react";
import MetricCard from "@/components/dashboard/ui/MetricCard";
import SimulatedPill from "@/components/dashboard/tracking/SimulatedPill";
import CrewPanel from "@/components/dashboard/tracking/CrewPanel";
import CrewDrawer from "@/components/dashboard/tracking/CrewDrawer";
import { CREWS, JOBS } from "@/constant/tracking/demoData";
import { getCrewState, STATUS_META } from "@/lib/tracking/simulation";
import { useDemoEmployees } from "@/hook/useDemoEmployees";

const TrackingMap = dynamic(() => import("@/components/dashboard/tracking/TrackingMap"), {
  ssr: false,
  loading: () => <div className="w-full h-full min-h-[420px] bg-slate-100 animate-pulse" />,
});

const BOROUGHS = [...new Set(JOBS.map((j) => j.borough))].sort();

function nyClock(now) {
  return new Date(now).toLocaleTimeString("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function LiveTrackingPage() {
  const { employees } = useDemoEmployees();
  const [now, setNow] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [borough, setBorough] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [focus, setFocus] = useState(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const crews = useMemo(() => {
    if (now === null) return [];
    return CREWS.map((crew) => {
      const members = employees.filter((e) => e.crewId === crew.crewId);
      const activeMembers = members.filter((e) => e.status === "active").length;
      return { ...crew, members, activeMembers, state: getCrewState(crew, now, activeMembers) };
    });
  }, [now, employees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return crews.filter((c) => {
      if (statusFilter !== "all" && c.state.status !== statusFilter) return false;
      if (borough !== "all" && c.state.job.borough !== borough) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.state.job.client.toLowerCase().includes(q) ||
        c.members.some((m) => m.name.toLowerCase().includes(q))
      );
    });
  }, [crews, search, statusFilter, borough]);

  const counts = useMemo(() => {
    const by = (s) => crews.filter((c) => c.state.status === s).length;
    return {
      onSite: by("on_site"),
      moving: by("en_route") + by("returning"),
      atHq: by("at_hq"),
      absent: employees.filter((e) => e.status === "absent").length,
      onShift: employees.filter((e) => e.status === "active").length,
    };
  }, [crews, employees]);

  const selectedCrew = crews.find((c) => c.crewId === selectedId) || null;

  const handleSelect = (crewId) => {
    const crew = crews.find((c) => c.crewId === crewId);
    setSelectedId(crewId);
    if (crew) setFocus({ coords: crew.state.coords, at: Date.now() });
    setDrawerOpen(true);
  };

  return (
    <div className="space-y-6 font-inter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-extrabold text-slate-900 font-jetbrains tracking-tight">Live Tracking</h1>
            <SimulatedPill />
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Where every crew is right now: dispatched from HQ, on site, or on the way back.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 text-xs border border-slate-200 rounded-xl bg-white shadow-xs">
            <span className="relative flex w-2 h-2">
              <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
              <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-500" />
            </span>
            <span className="font-bold text-slate-700">Live</span>
            <span className="font-jetbrains text-slate-500 min-w-[84px]">{now ? `${nyClock(now)} ET` : "--"}</span>
          </div>
          <Link
            href="/dashboard/employees"
            className="flex items-center gap-2 px-4 py-2 text-xs rounded-xl text-white bg-[#ed0505] hover:bg-red-700 font-bold transition-all shadow-xs"
          >
            <Icon icon="lucide:hard-hat" className="w-4 h-4" />
            <span>Manage Employees</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard title="Crews on site" value={counts.onSite} icon="lucide:sparkles" badgeType="success" description="Cleaning at a client property" />
        <MetricCard title="On the road" value={counts.moving} icon="lucide:truck" badgeType="danger" description="Driving to a site or back to HQ" />
        <MetricCard title="At HQ" value={counts.atHq} icon="lucide:building-2" badgeType="info" description="Loading up for the next job" />
        <MetricCard
          title="Absent today"
          value={counts.absent}
          icon="lucide:user-x"
          badgeType="warning"
          badgeText={`${counts.onShift} on shift`}
          description="From the employee roster"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:h-[620px]">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden relative h-[420px] lg:h-full">
          <TrackingMap crews={filtered} selectedId={selectedId} focus={focus} onSelect={handleSelect} />
          <div className="absolute left-3 bottom-3 bg-white/95 rounded-xl border border-slate-200 shadow-sm px-3 py-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-medium text-slate-600">
            {["en_route", "on_site", "returning", "at_hq", "off_duty"].map((s) => (
              <span key={s} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STATUS_META[s].color }} />
                {STATUS_META[s].label}
              </span>
            ))}
            <span className="flex items-center gap-1.5 text-slate-500">
              <span className="w-4 h-4 rounded-full bg-white border border-slate-300 text-[9px] font-bold flex items-center justify-center">3</span>
              people in crew
            </span>
          </div>
        </div>

        <div className="h-[520px] lg:h-full min-h-0">
          <CrewPanel
            crews={filtered}
            search={search}
            onSearch={setSearch}
            statusFilter={statusFilter}
            onStatusFilter={setStatusFilter}
            borough={borough}
            onBorough={setBorough}
            boroughs={BOROUGHS}
            selectedId={selectedId}
            onSelect={handleSelect}
          />
        </div>
      </div>

      {drawerOpen && <CrewDrawer crew={selectedCrew} onClose={() => setDrawerOpen(false)} />}
    </div>
  );
}
