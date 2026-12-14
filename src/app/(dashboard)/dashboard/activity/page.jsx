"use client";

import React, { useEffect, useState, useTransition } from "react";
import { Icon } from "@iconify/react";
import toast from "react-hot-toast";
import DataTable from "@/components/dashboard/ui/DataTable";
import Pagination from "@/components/dashboard/ui/Pagination";
import StatusBadge from "@/components/dashboard/ui/StatusBadge";
import { formatNewYorkTime } from "@/utility/nyTime";

// Badge colour (StatusBadge key) and label for each logged action.
const ACTION_BADGES = {
  "booking.delete": { status: "pending", label: "Moved to Trash" },
  "quote.delete": { status: "pending", label: "Moved to Trash" },
  "booking.restore": { status: "confirmed", label: "Restored" },
  "quote.restore": { status: "confirmed", label: "Restored" },
  "booking.purge": { status: "cancelled", label: "Deleted forever" },
  "quote.purge": { status: "cancelled", label: "Deleted forever" },
  "user.delete": { status: "cancelled", label: "User deleted" },
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "delete", label: "Deleted" },
  { key: "restore", label: "Restored" },
  { key: "purge", label: "Permanently deleted" },
];

const ENTITY_ICONS = {
  booking: "lucide:calendar-check",
  quote: "lucide:file-text",
  user: "lucide:user",
};

export default function ActivityLogPage() {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [type, setType] = useState("all");
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState(null);
  const [isPending, startTransition] = useTransition();
  const limit = 20;

  useEffect(() => {
    const load = async () => {
      try {
        const typeParam = type === "all" ? "" : `&type=${type}`;
        const res = await fetch(`/api/activity?page=${page}&limit=${limit}${typeParam}`);
        if (!res.ok) throw new Error("Failed to load the activity log");
        const result = await res.json();
        setRows(result.data || []);
        setTotal(result.pagination?.total || 0);
        setTotalPages(result.pagination?.totalPages || 1);
      } catch (err) {
        toast.error(err.message);
      }
    };
    startTransition(() => {
      load();
    });
  }, [page, type]);

  const columns = [
    {
      header: "Time (New York)",
      cell: (row) => (
        <span className="text-xs text-slate-600 font-medium whitespace-nowrap">
          {formatNewYorkTime(row.createdAt)}
        </span>
      ),
    },
    {
      header: "Action",
      cell: (row) => {
        const badge = ACTION_BADGES[row.action] || { status: row.action, label: row.action };
        return <StatusBadge status={badge.status} customLabel={badge.label} />;
      },
    },
    {
      header: "Record",
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Icon
            icon={ENTITY_ICONS[row.entityType] || "lucide:file"}
            className="w-4 h-4 text-slate-400 shrink-0"
          />
          <div>
            <p className="font-semibold text-slate-900 text-xs">
              {row.entityLabel || row.entityId}
            </p>
            <p className="text-[11px] text-slate-500 capitalize">{row.entityType}</p>
          </div>
        </div>
      ),
    },
    {
      header: "Admin",
      cell: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-700">{row.actor?.name || "Unknown"}</p>
          <p className="text-slate-500">{row.actor?.email || ""}</p>
        </div>
      ),
    },
    {
      header: "IP",
      cell: (row) => (
        <span className="font-jetbrains text-xs text-slate-500">{row.ip || "unknown"}</span>
      ),
    },
    {
      header: "",
      cell: (row) =>
        row.snapshot ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelected(row);
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all cursor-pointer whitespace-nowrap"
          >
            <Icon icon="lucide:eye" className="w-3.5 h-3.5" />
            <span>View copy</span>
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-6 font-inter">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 font-jetbrains tracking-tight">
          Activity Log
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Every booking and quote moved to Trash, restored or deleted forever, and every user
          deleted, with the admin, time and IP. Entries can&apos;t be edited or removed.
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200/80">
        {FILTERS.map((f) => {
          const isActive = type === f.key;
          return (
            <button
              key={f.key}
              onClick={() => {
                setType(f.key);
                setPage(1);
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 border ${
                isActive
                  ? "bg-[#1d2f64] text-white border-[#1d2f64] shadow-xs"
                  : "bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <DataTable
        columns={columns}
        data={rows}
        isLoading={isPending}
        emptyMessage="No activity recorded yet"
        onRowClick={(row) => row.snapshot && setSelected(row)}
      />

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        totalResults={total}
        pageSize={limit}
        onPageChange={(p) => setPage(p)}
      />

      {selected && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          <div
            onClick={() => setSelected(null)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
          />
          <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col z-10 border-l border-slate-100">
            <div className="p-6 border-b border-slate-100 flex items-start justify-between bg-slate-50/50">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selected.entityLabel || selected.entityId}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {(ACTION_BADGES[selected.action] || {}).label || selected.action} by{" "}
                  {selected.actor?.name || "Unknown"} on {formatNewYorkTime(selected.createdAt)}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-all cursor-pointer"
                aria-label="Close"
              >
                <Icon icon="lucide:x" className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Copy of the record at the time
              </h4>
              <pre className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-[11px] leading-relaxed text-slate-700 font-jetbrains whitespace-pre-wrap break-words">
                {JSON.stringify(selected.snapshot, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
