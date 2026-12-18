"use client";

// DEMO ONLY: the roster is kept in this browser's localStorage, not the database.
import { useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Icon } from "@iconify/react";
import DataTable from "@/components/dashboard/ui/DataTable";
import Pagination from "@/components/dashboard/ui/Pagination";
import MetricCard from "@/components/dashboard/ui/MetricCard";
import SimulatedPill from "@/components/dashboard/tracking/SimulatedPill";
import EmployeeModal from "@/components/dashboard/employees/EmployeeModal";
import { CREWS, EMPLOYEE_STATUSES } from "@/constant/tracking/demoData";
import { useDemoEmployees } from "@/hook/useDemoEmployees";

const PAGE_SIZE = 10;
const crewName = Object.fromEntries(CREWS.map((c) => [c.crewId, c.name]));

const STATUS_STYLE = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  absent: "bg-rose-50 text-rose-700 border-rose-200",
  off_duty: "bg-slate-100 text-slate-600 border-slate-200",
};
const STATUS_DOT = { active: "bg-emerald-500", absent: "bg-rose-500", off_duty: "bg-slate-400" };
const statusLabel = Object.fromEntries(EMPLOYEE_STATUSES.map((s) => [s.value, s.label]));

export default function EmployeesPage() {
  const { employees, loaded, addEmployee, updateEmployee, removeEmployee, resetEmployees } = useDemoEmployees();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [crewFilter, setCrewFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // null | { employee?: object }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (crewFilter !== "all" && (e.crewId || "none") !== crewFilter) return false;
      if (!q) return true;
      return [e.name, e.id, e.phone, e.role].some((v) => String(v).toLowerCase().includes(q));
    });
  }, [employees, search, statusFilter, crewFilter]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE) || 1;
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const count = (s) => employees.filter((e) => e.status === s).length;

  const handleSave = (data) => {
    if (modal?.employee) {
      updateEmployee(modal.employee.id, data);
      toast.success(`${data.name} updated`);
    } else {
      addEmployee(data);
      toast.success(`${data.name} added`);
    }
    setModal(null);
  };

  const handleDelete = (emp) => {
    removeEmployee(emp.id);
    toast.success(`${emp.name} removed`);
  };

  const handleReset = () => {
    resetEmployees();
    toast.success("Demo roster restored");
  };

  const columns = [
    {
      header: "Employee",
      cell: (row) => (
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-full bg-[#1d2f64] text-white text-xs font-bold flex items-center justify-center shrink-0">
            {row.name
              .split(" ")
              .map((p) => p[0])
              .slice(0, 2)
              .join("")}
          </span>
          <div>
            <p className="font-bold text-slate-900">{row.name}</p>
            <p className="text-xs text-slate-500 font-jetbrains">{row.id}</p>
          </div>
        </div>
      ),
    },
    { header: "Role", cell: (row) => <span className="font-semibold text-slate-700">{row.role}</span> },
    {
      header: "Crew",
      cell: (row) =>
        row.crewId ? (
          <span className="text-slate-700 font-medium">{crewName[row.crewId] || row.crewId}</span>
        ) : (
          <span className="text-slate-400 italic">Unassigned</span>
        ),
    },
    { header: "Phone", cell: (row) => <span className="font-jetbrains text-xs text-slate-600">{row.phone || "–"}</span> },
    { header: "Shift", cell: (row) => <span className="text-slate-600 text-xs">{row.shift}</span> },
    {
      header: "Today",
      cell: (row) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${STATUS_STYLE[row.status] || STATUS_STYLE.off_duty}`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[row.status] || STATUS_DOT.off_duty}`} />
          {statusLabel[row.status] || row.status}
        </span>
      ),
    },
    {
      header: "Actions",
      cell: (row) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setModal({ employee: row })}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-all cursor-pointer"
            title="Edit"
            aria-label={`Edit ${row.name}`}
          >
            <Icon icon="lucide:pencil" className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDelete(row)}
            className="p-2 rounded-xl text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-all cursor-pointer"
            title="Remove"
            aria-label={`Remove ${row.name}`}
          >
            <Icon icon="lucide:trash-2" className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 font-inter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-extrabold text-slate-900 font-jetbrains tracking-tight">Employees</h1>
            <SimulatedPill />
          </div>
          <p className="text-xs text-slate-500 mt-1">Cleaning staff, their crews and who is on shift today.</p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 text-xs border border-slate-200 rounded-xl text-slate-700 bg-white hover:bg-slate-50 font-bold transition-all shadow-xs cursor-pointer"
          >
            <Icon icon="lucide:rotate-ccw" className="w-4 h-4" />
            <span>Reset demo data</span>
          </button>
          <Link
            href="/dashboard/tracking"
            className="flex items-center gap-2 px-4 py-2 text-xs border border-slate-200 rounded-xl text-slate-700 bg-white hover:bg-slate-50 font-bold transition-all shadow-xs"
          >
            <Icon icon="lucide:map-pin" className="w-4 h-4" />
            <span>Live map</span>
          </Link>
          <button
            onClick={() => setModal({})}
            className="flex items-center gap-2 px-4 py-2 text-xs rounded-xl text-white bg-[#ed0505] hover:bg-red-700 font-bold transition-all shadow-xs cursor-pointer"
          >
            <Icon icon="lucide:plus" className="w-4 h-4" />
            <span>Add Employee</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <MetricCard title="Total staff" value={employees.length} icon="lucide:users" badgeType="info" />
        <MetricCard title="On shift" value={count("active")} icon="lucide:user-check" badgeType="success" />
        <MetricCard title="Absent" value={count("absent")} icon="lucide:user-x" badgeType="danger" />
        <MetricCard title="Off duty" value={count("off_duty")} icon="lucide:moon" badgeType="warning" />
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Icon icon="lucide:search" className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, ID, phone or role"
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-[#ed0505]/20 focus:border-[#ed0505]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none"
        >
          <option value="all">All statuses</option>
          {EMPLOYEE_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <select
          value={crewFilter}
          onChange={(e) => {
            setCrewFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none"
        >
          <option value="all">All crews</option>
          {CREWS.map((c) => (
            <option key={c.crewId} value={c.crewId}>
              {c.name}
            </option>
          ))}
          <option value="none">Unassigned</option>
        </select>
      </div>

      <div>
        <DataTable
          columns={columns}
          data={rows}
          isLoading={!loaded}
          emptyMessage="No employees match these filters"
          onRowClick={(row) => setModal({ employee: row })}
        />
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalResults={filtered.length}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      {modal && <EmployeeModal employee={modal.employee} onSave={handleSave} onClose={() => setModal(null)} />}
    </div>
  );
}
