// DEMO ONLY. Works out where each fake crew is from the clock alone, so a
// reload shows the same picture and the loop never ends. No randomness.
import { HQ, JOBS, SPEED_FACTOR } from "@/constant/tracking/demoData";

const AT_HQ_MINUTES = 25;
const DRIVE_KMH = 32; // NYC average with traffic

export const STATUS_META = {
  en_route: { label: "En route", color: "#ed0505", text: "text-rose-700", bg: "bg-rose-50", border: "border-rose-200", dot: "bg-rose-500" },
  on_site: { label: "On site", color: "#059669", text: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200", dot: "bg-emerald-500" },
  returning: { label: "Returning", color: "#d97706", text: "text-amber-700", bg: "bg-amber-50", border: "border-amber-200", dot: "bg-amber-500" },
  at_hq: { label: "At HQ", color: "#1d2f64", text: "text-blue-800", bg: "bg-blue-50", border: "border-blue-200", dot: "bg-[#1d2f64]" },
  off_duty: { label: "Off duty", color: "#94a3b8", text: "text-slate-600", bg: "bg-slate-100", border: "border-slate-200", dot: "bg-slate-400" },
};

export const STAGES = [
  { key: "at_hq", label: "Loaded van at HQ" },
  { key: "en_route", label: "Driving to site" },
  { key: "on_site", label: "Cleaning on site" },
  { key: "returning", label: "Returning to HQ" },
];

function km([lng1, lat1], [lng2, lat2]) {
  const x = (lng2 - lng1) * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180));
  const y = lat2 - lat1;
  return Math.sqrt(x * x + y * y) * 111.32;
}

function routeKm(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += km(points[i - 1], points[i]);
  return total;
}

// Point at fraction t (0..1) of the route's length.
export function interpolateAlongRoute(points, t) {
  if (t <= 0) return points[0];
  if (t >= 1) return points[points.length - 1];
  const target = routeKm(points) * t;
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const seg = km(points[i - 1], points[i]);
    if (walked + seg >= target) {
      const f = seg === 0 ? 0 : (target - walked) / seg;
      const [a, b] = [points[i - 1], points[i]];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    }
    walked += seg;
  }
  return points[points.length - 1];
}

// Remaining part of the route from fraction t, for drawing the line ahead.
function routeAhead(points, t) {
  const target = routeKm(points) * t;
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    walked += km(points[i - 1], points[i]);
    if (walked >= target) return [interpolateAlongRoute(points, t), ...points.slice(i)];
  }
  return [points[points.length - 1]];
}

const jobById = Object.fromEntries(JOBS.map((j) => [j.jobId, j]));

export function getCrewState(crew, now, activeMembers = 1) {
  const job = jobById[crew.jobId];
  const driveMinutes = Math.round((routeKm(job.route) / DRIVE_KMH) * 60) + 6;

  if (activeMembers === 0) {
    return { status: "off_duty", coords: HQ.coords, job, driveMinutes, stageIndex: -1, minutesInStage: 0, minutesLeft: 0, line: null };
  }

  const durations = [AT_HQ_MINUTES, driveMinutes, job.onSiteMinutes, driveMinutes];
  const cycle = durations.reduce((a, b) => a + b, 0);
  const simMinutes = (now * SPEED_FACTOR) / 60000;
  let m = (((simMinutes + crew.offset * cycle) % cycle) + cycle) % cycle;

  let stageIndex = 0;
  while (m >= durations[stageIndex]) {
    m -= durations[stageIndex];
    stageIndex++;
  }
  const t = m / durations[stageIndex];
  const status = STAGES[stageIndex].key;
  const back = [...job.route].reverse();

  let coords = HQ.coords;
  let line = null;
  if (status === "en_route") {
    coords = interpolateAlongRoute(job.route, t);
    line = routeAhead(job.route, t);
  } else if (status === "on_site") {
    coords = job.route[job.route.length - 1];
  } else if (status === "returning") {
    coords = interpolateAlongRoute(back, t);
    line = routeAhead(back, t);
  }

  return {
    status,
    coords,
    job,
    driveMinutes,
    stageIndex,
    stageMinutes: durations[stageIndex],
    minutesInStage: Math.floor(m),
    minutesLeft: Math.max(1, Math.ceil(durations[stageIndex] - m)),
    line,
  };
}

export function formatMinutes(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
