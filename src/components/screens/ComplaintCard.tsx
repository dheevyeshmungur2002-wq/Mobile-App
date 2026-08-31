"use client";

import { motion } from "framer-motion";
import { ComplaintRow } from "@/lib/types";
import { STATUS_META, catMeta, timeAgo } from "@/lib/constants";
import { slaState } from "@/lib/validation";
import { PriorityPill, RatingRow, SlaChip, StatusPill } from "@/components/ui";

export default function ComplaintCard({
  c,
  onClick,
  showStudent,
  highlight,
}: {
  c: ComplaintRow;
  onClick: () => void;
  showStudent?: boolean;
  highlight?: string;
}) {
  const cat = catMeta(c.category);
  const bar = STATUS_META[c.status]?.bar ?? "bg-slate-300";
  const sla = slaState({ priority: c.priority, status: c.status, createdAt: c.createdAt });

  return (
    <motion.button
      layout="position"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      whileTap={{ scale: 0.983 }}
      transition={{ type: "spring", stiffness: 280, damping: 26 }}
      onClick={onClick}
      className="press relative w-full overflow-hidden rounded-2xl border border-slate-100 bg-white p-3.5 text-left shadow-[0_10px_28px_-22px_rgba(15,23,42,0.55)]"
    >
      <span className={`absolute bottom-0 left-0 top-0 w-[3px] ${bar}`} />
      <div className="flex items-start gap-3">
        <div className="relative h-11 w-11 shrink-0">
          <div className={`flex h-full w-full items-center justify-center rounded-2xl bg-gradient-to-br ${cat.tint} text-lg shadow-sm`}>
            {cat.icon}
          </div>
          {c.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={c.imageUrl}
              alt=""
              className="absolute -bottom-1 -right-1 h-5 w-5 rounded-md border-2 border-white object-cover"
            />
          ) : null}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="line-clamp-1 text-[13px] font-bold text-slate-800">{mark(c.title, highlight)}</p>
            <PriorityPill priority={c.priority} />
          </div>
          <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{mark(c.description, highlight)}</p>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <StatusPill status={c.status} small />
            {sla ? <SlaChip label={sla.label} overdue={sla.overdue} /> : null}
            {c.rating ? <RatingRow value={c.rating} /> : null}
            <span className="ml-auto truncate text-[10px] text-slate-400">
              📍 {c.location} · {timeAgo(c.createdAt)}
            </span>
          </div>

          {showStudent && c.studentName ? (
            <p className="mt-2 border-t border-slate-100 pt-2 text-[10px] font-medium text-slate-500">
              👤 {c.studentName} {c.studentDept ? `· ${c.studentDept}` : ""}
              <span className="float-right font-bold text-slate-400">#{String(c.id).padStart(4, "0")}</span>
            </p>
          ) : null}
        </div>
      </div>
    </motion.button>
  );
}

function mark(text: string, term?: string) {
  if (!term || term.trim().length < 2) return text;
  const parts = text.split(new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"));
  return parts.map((p, i) =>
    p.toLowerCase() === term.toLowerCase() ? (
      <mark key={i} className="rounded bg-amber-200/80 px-0.5 text-slate-900">
        {p}
      </mark>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}
