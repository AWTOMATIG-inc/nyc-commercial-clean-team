"use client";

import { useState } from "react";
import { Icon } from "@iconify/react";
import { CREWS, ROLES, SHIFTS, EMPLOYEE_STATUSES } from "@/constant/tracking/demoData";

const EMPTY = { name: "", role: ROLES[1], crewId: "", phone: "", shift: SHIFTS[0], status: "active" };

const inputCls =
  "w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#ed0505]/20 focus:border-[#ed0505]";

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-slate-600">{label}</span>
      {children}
    </label>
  );
}

export default function EmployeeModal({ employee, onSave, onClose }) {
  const [form, setForm] = useState(employee ? { ...EMPTY, ...employee } : EMPTY);
  const [error, setError] = useState("");
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setError("Enter the employee's full name.");
      return;
    }
    const { id, ...data } = form;
    onSave({ ...data, name: form.name.trim(), phone: form.phone.trim() });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs animate-fade-in" />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden"
      >
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <h2 className="text-lg font-bold font-jetbrains text-slate-900">
            {employee ? "Edit employee" : "Add employee"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-all cursor-pointer"
          >
            <Icon icon="lucide:x" className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <Field label="Full name">
              <input value={form.name} onChange={set("name")} className={inputCls} placeholder="e.g. Maria Lopez" autoFocus />
            </Field>
            {error && <p className="text-xs text-rose-600 mt-1.5">{error}</p>}
          </div>
          <Field label="Role">
            <select value={form.role} onChange={set("role")} className={inputCls}>
              {ROLES.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </Field>
          <Field label="Crew">
            <select value={form.crewId} onChange={set("crewId")} className={inputCls}>
              <option value="">Unassigned</option>
              {CREWS.map((c) => (
                <option key={c.crewId} value={c.crewId}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Phone">
            <input value={form.phone} onChange={set("phone")} className={inputCls} placeholder="(718) 555-0100" />
          </Field>
          <Field label="Shift">
            <select value={form.shift} onChange={set("shift")} className={inputCls}>
              {SHIFTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Today's status">
              <div className="flex gap-2">
                {EMPLOYEE_STATUSES.map((s) => (
                  <button
                    type="button"
                    key={s.value}
                    onClick={() => setForm((f) => ({ ...f, status: s.value }))}
                    className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      form.status === s.value
                        ? "bg-[#1d2f64] text-white border-[#1d2f64]"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </Field>
          </div>
        </div>

        <div className="p-5 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 font-semibold text-xs transition-all cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl text-white bg-[#ed0505] hover:bg-red-700 font-semibold text-xs transition-all shadow-sm cursor-pointer"
          >
            {employee ? "Save changes" : "Add employee"}
          </button>
        </div>
      </form>
    </div>
  );
}
