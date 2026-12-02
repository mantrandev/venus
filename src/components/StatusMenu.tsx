import { type ReactNode, useEffect, useRef, useState } from "react";
import { setStatus } from "../store";
import type { Status } from "../types";

export const statuses: Exclude<Status, "none">[] = ["active", "on_hold", "completed", "dropped"];

export const statusLabel: Record<Status, string> = {
  none: "No status",
  active: "Active",
  on_hold: "On Hold",
  completed: "Completed",
  dropped: "Dropped",
};

const glyphs: Record<Exclude<Status, "none">, ReactNode> = {
  active: (
    <>
      <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6.6 5.3v5.4L11 8z" fill="currentColor" />
    </>
  ),
  on_hold: (
    <>
      <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6.5 5.6v4.8M9.5 5.6v4.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  completed: (
    <>
      <circle cx="8" cy="8" r="7" fill="currentColor" />
      <path d="M4.9 8.2l2.1 2.1 4.1-4.4" fill="none" stroke="var(--bg-list)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  dropped: (
    <>
      <circle cx="8" cy="8" r="7" fill="currentColor" />
      <path d="M5.6 5.6l4.8 4.8M10.4 5.6l-4.8 4.8" fill="none" stroke="var(--bg-list)" strokeWidth="1.7" strokeLinecap="round" />
    </>
  ),
};

export function Dot({ status }: { status: Status }) {
  return status === "none" ? null : (
    <svg className={`st st-${status}`} viewBox="0 0 16 16" aria-hidden="true">
      {glyphs[status]}
    </svg>
  );
}

export function StatusMenu({ status, disabled }: { status: Status; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div className="status-menu" ref={ref} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button
        className="pill"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Status: ${statusLabel[status]}`}
        disabled={disabled}
        onClick={() => setOpen(!open)}
      >
        <Dot status={status} />
        {statusLabel[status]}
      </button>
      {open && (
        <div className="menu" role="menu">
          {(["none", ...statuses] as Status[]).map((s) => (
            <button
              key={s}
              role="menuitemradio"
              aria-checked={s === status}
              className={s === status ? "row on" : "row"}
              onClick={() => {
                setOpen(false);
                setStatus(s);
              }}
            >
              <Dot status={s} />
              {statusLabel[s]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
