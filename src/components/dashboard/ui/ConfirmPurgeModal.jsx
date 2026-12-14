"use client";

import React, { useState } from "react";
import { Icon } from "@iconify/react";

// "Delete forever" confirm. The button only works once the admin types DELETE.
export default function ConfirmPurgeModal({ isOpen, label, onCancel, onConfirm }) {
  const [typed, setTyped] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  if (!isOpen) return null;

  const close = () => {
    setTyped("");
    onCancel();
  };

  const confirm = async () => {
    if (typed !== "DELETE" || isBusy) return;
    setIsBusy(true);
    try {
      await onConfirm();
      setTyped("");
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        onClick={close}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="purge-title"
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 p-6 space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-rose-50 text-rose-600 shrink-0">
            <Icon icon="lucide:alert-triangle" className="w-5 h-5" />
          </div>
          <div>
            <h2 id="purge-title" className="text-base font-bold text-slate-900">
              Delete forever?
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              <span className="font-semibold text-slate-700">{label}</span> will
              be removed for good and can&apos;t be restored. A copy stays in the
              Activity Log.
            </p>
          </div>
        </div>

        <label className="block text-xs font-semibold text-slate-600">
          Type <span className="font-jetbrains text-rose-600">DELETE</span> to
          confirm
          <input
            type="text"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && confirm()}
            autoFocus
            autoComplete="off"
            className="mt-1.5 w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 text-slate-800 font-jetbrains"
          />
        </label>

        <div className="flex items-center justify-end gap-2">
          <button
            onClick={close}
            className="px-4 py-2 text-xs rounded-xl border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={confirm}
            disabled={typed !== "DELETE" || isBusy}
            className="px-4 py-2 text-xs rounded-xl text-white bg-rose-600 hover:bg-rose-700 font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isBusy ? "Deleting..." : "Delete forever"}
          </button>
        </div>
      </div>
    </div>
  );
}
