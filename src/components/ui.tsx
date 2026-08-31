"use client";

import { MouseEvent, ReactNode, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PRIORITY_META, RATING_LABELS, STATUS_META, timeAgo } from "@/lib/constants";

/* ---------- pills ---------- */

export function StatusPill({ status, small }: { status: string; small?: boolean }) {
  const m = STATUS_META[status] ?? STATUS_META.pending;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${m.cls} ${
        small ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot} ${status === "in_progress" ? "animate-pulse" : ""}`} />
      {m.label}
    </span>
  );
}

export function PriorityPill({ priority }: { priority: string }) {
  const m = PRIORITY_META[priority] ?? PRIORITY_META.medium;
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${m.cls}`}>{m.label}</span>;
}

export function SlaChip({ label, overdue }: { label: string; overdue: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
        overdue ? "bg-rose-600 text-white" : label === "Due soon" ? "bg-orange-100 text-orange-700" : "bg-slate-100 text-slate-500"
      }`}
    >
      <span className={`h-1 w-1 rounded-full ${overdue ? "bg-white" : "bg-current"}`} />
      {label}
    </span>
  );
}

/* ---------- layout ---------- */

export function Header({
  title,
  subtitle,
  left,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="relative z-20 overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 px-5 pb-7 pt-12 text-white shadow-[0_18px_40px_-24px_rgba(49,46,129,0.9)]">
      <div className="anim-float pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
      <div className="anim-float-slow pointer-events-none absolute -left-12 bottom-0 h-28 w-28 rounded-full bg-fuchsia-300/25 blur-2xl" />
      <div className="relative flex items-center gap-3">
        {left}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[19px] font-extrabold leading-tight tracking-tight">{title}</h1>
          {subtitle ? <p className="mt-0.5 truncate text-xs text-indigo-100/90">{subtitle}</p> : null}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

export function IconButton({
  label,
  onClick,
  badge,
  children,
}: {
  label: string;
  onClick: () => void;
  badge?: number;
  children: ReactNode;
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className="press relative flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-base transition active:scale-90"
    >
      {children}
      {badge && badge > 0 ? (
        <span
          className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white ring-2 ring-indigo-600"
          style={{ animation: "badge-in .3s cubic-bezier(.22,1.4,.36,1) both" }}
        >
          {badge > 9 ? "9+" : badge}
        </span>
      ) : null}
    </button>
  );
}

export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Back"
      className="press flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-lg transition active:scale-90"
    >
      ‹
    </button>
  );
}

/* ---------- feedback ---------- */

export function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon: string;
  title: string;
  text: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="anim-fade-up flex flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center">
      <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 2.4, repeat: Infinity }} className="text-4xl">
        {icon}
      </motion.div>
      <p className="font-bold text-slate-700">{title}</p>
      <p className="max-w-[26ch] text-xs leading-relaxed text-slate-500">{text}</p>
      {action ? (
        <button
          onClick={action.onClick}
          className="mt-2 rounded-full bg-indigo-600 px-4 py-2 text-[11px] font-bold text-white shadow-md shadow-indigo-200 active:scale-95"
        >
          {action.label}
        </button>
      ) : null}
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center py-10">
      <div className="h-7 w-7 rounded-full border-2 border-indigo-200 border-t-indigo-600" style={{ animation: "loader .8s linear infinite" }} />
    </div>
  );
}

export function SkeletonCards({ n = 3 }: { n?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex gap-3">
            <div className="shimmer h-11 w-11 rounded-2xl" />
            <div className="flex-1 space-y-2">
              <div className="shimmer h-3 w-3/4 rounded-full" />
              <div className="shimmer h-3 w-full rounded-full" />
              <div className="shimmer h-3 w-1/2 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Toast({ toast }: { toast: { id: number; msg: string; kind: "info" | "success" | "error" } | null }) {
  const icon = toast?.kind === "success" ? "✅" : toast?.kind === "error" ? "⚠️" : "🔔";
  return (
    <AnimatePresence>
      {toast ? (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 22, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ type: "spring", stiffness: 320, damping: 26 }}
          className="pointer-events-none absolute bottom-24 left-1/2 z-50 flex w-[86%] -translate-x-1/2 items-center gap-2 rounded-2xl bg-slate-900/92 px-4 py-3 text-center text-xs font-semibold text-white shadow-2xl backdrop-blur"
        >
          <span>{icon}</span>
          <span className="flex-1 text-left">{toast.msg}</span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

/* ---------- data viz ---------- */

export function AnimatedNumber({ value, duration = 0.7 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const start = performance.now();
    const initial = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / (duration * 1000));
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(initial + (value - initial) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{display}</>;
}

export function Donut({ segments, total, caption }: { segments: { value: number; color: string }[]; total: number; caption: string }) {
  const r = 34;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative h-28 w-28">
      <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90">
        <circle cx="44" cy="44" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        {total > 0 &&
          segments.map((s, i) => {
            const len = (s.value / total) * circ;
            const el = (
              <motion.circle
                key={i}
                cx="44"
                cy="44"
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${len} ${circ - len}`}
                initial={{ strokeDashoffset: -circ }}
                animate={{ strokeDashoffset: -offset }}
                transition={{ duration: 0.7, delay: 0.1 + i * 0.08, ease: "easeOut" }}
              />
            );
            offset += len;
            return el;
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold leading-none text-slate-800">
          <AnimatedNumber value={total} />
        </span>
        <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-400">{caption}</span>
      </div>
    </div>
  );
}

export function Stars({ value, size = "text-base" }: { value: number; size?: string }) {
  return (
    <span className={`inline-flex gap-0.5 ${size}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= value ? "text-amber-400" : "text-slate-200"}>
          ★
        </span>
      ))}
    </span>
  );
}

export function RatingRow({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
      <Stars value={value} size="text-[11px]" /> {RATING_LABELS[value] ?? ""}
    </span>
  );
}

/* ---------- overlays ---------- */

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[70] flex items-end">
          <motion.button
            aria-label="Close"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
            className="relative mx-auto w-full rounded-t-[28px] bg-white px-5 pb-8 pt-3 shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200" />
            <h3 className="mb-3 text-base font-extrabold text-slate-800">{title}</h3>
            {children}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

export function Confetti({ show }: { show: boolean }) {
  if (!show) return null;
  const colors = ["#6366f1", "#22c55e", "#f59e0b", "#ec4899", "#38bdf8"];
  return (
    <div className="pointer-events-none fixed inset-x-0 top-24 z-[80] flex justify-center">
      {Array.from({ length: 18 }).map((_, i) => (
        <span
          key={i}
          className="confetti-bit"
          style={{
            left: `${(i * 5) % 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 6) * 0.06}s`,
          }}
        />
      ))}
    </div>
  );
}

/* ---------- forms ---------- */

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-1.5 text-[11px] font-semibold text-rose-600">
      {message}
    </motion.p>
  );
}

export function inputClass(error?: string) {
  return `w-full rounded-2xl border bg-slate-50 px-3.5 py-3 text-sm text-slate-800 outline-none transition focus:bg-white ${
    error
      ? "border-rose-400 bg-rose-50/40 ring-2 ring-rose-100"
      : "border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
  }`;
}

export function Label({ children }: { children: ReactNode }) {
  return <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">{children}</span>;
}

/* ---------- misc ---------- */

export function useRipple() {
  return (e: MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const dot = document.createElement("span");
    dot.className = "ripple";
    dot.style.width = dot.style.height = `${size}px`;
    dot.style.left = `${e.clientX - rect.left}px`;
    dot.style.top = `${e.clientY - rect.top}px`;
    el.appendChild(dot);
    setTimeout(() => dot.remove(), 620);
  };
}

export function Meta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] text-slate-400">{label}</dt>
      <dd className="mt-0.5 text-xs font-semibold text-slate-700">{value}</dd>
    </div>
  );
}

export function TimeLabel({ at }: { at: string | Date }) {
  return <span className="text-[10px] text-slate-400">{timeAgo(at)}</span>;
}
