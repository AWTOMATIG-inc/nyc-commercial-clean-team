"use client";

import toast from "react-hot-toast";

// Success toast with an Undo button, shown after moving a record to Trash.
export function showUndoToast(message, onUndo) {
  toast.success(
    (t) => (
      <span className="flex items-center gap-3 text-xs">
        <span>{message}</span>
        <button
          onClick={() => {
            toast.dismiss(t.id);
            onUndo();
          }}
          className="px-2.5 py-1 rounded-lg bg-[#1d2f64] text-white font-bold cursor-pointer"
        >
          Undo
        </button>
      </span>
    ),
    { duration: 8000 },
  );
}
