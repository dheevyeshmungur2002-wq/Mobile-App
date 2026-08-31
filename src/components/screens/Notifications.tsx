"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { STATUS_META, timeAgo } from "@/lib/constants";
import { BackButton, Empty, Header, Spinner, StatusPill } from "@/components/ui";

type Note = {
  id: number;
  complaintId: number;
  title: string;
  body: string | null;
  status: string;
  createdAt: string;
  read: boolean;
};

export default function Notifications({
  user,
  onBack,
  onOpenTicket,
}: {
  user: { id: number; role: string; name: string };
  onBack: () => void;
  onOpenTicket: (id: number) => void;
}) {
  const [items, setItems] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const load = useCallback(async () => {
    const res = await fetch(`/api/notifications?userId=${user.id}&role=${user.role}`);
    const data = await res.json();
    setItems(data.notifications ?? []);
    setLoading(false);
  }, [user.id, user.role]);

  useEffect(() => {
    load();
  }, [load]);

  function open(n: Note) {
    setItems((prev) => prev.map((p) => (p.id === n.id ? { ...p, read: true } : p)));
    fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [n.id] }),
    });
    onOpenTicket(n.complaintId);
  }

  function markAll() {
    setItems((prev) => prev.map((p) => ({ ...p, read: true })));
    fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: items.map((i) => i.id) }),
    });
  }

  const shown = filter === "unread" ? items.filter((i) => !i.read) : items;

  return (
    <div className="min-h-full bg-slate-50 pb-28">
      <Header
        title="Activity"
        subtitle={items.some((i) => !i.read) ? `${items.filter((i) => !i.read).length} unread updates` : "You are all caught up"}
        left={<BackButton onClick={onBack} />}
        right={
          items.length ? (
            <button onClick={markAll} className="press rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-bold text-white">
              Mark all
            </button>
          ) : null
        }
      >
        <div className="mt-4 flex gap-2">
          {(["all", "unread"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-[10px] font-bold capitalize transition ${
                filter === f ? "bg-white text-indigo-700" : "bg-white/15 text-white/80"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </Header>

      <div className="space-y-3 p-4">
        {loading ? (
          <Spinner />
        ) : shown.length === 0 ? (
          <Empty icon="🔔" title="No updates yet" text="Status changes on your tickets will show up here." />
        ) : (
          shown.map((n, i) => (
            <motion.button
              key={n.id}
              layout="position"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.3) }}
              whileTap={{ scale: 0.985 }}
              onClick={() => open(n)}
              className={`press relative w-full overflow-hidden rounded-2xl border p-3.5 text-left shadow-sm transition ${
                n.read ? "border-slate-100 bg-white" : "border-indigo-100 bg-indigo-50/60"
              }`}
            >
              <div className="flex items-start gap-3">
                <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${STATUS_META[n.status]?.dot ?? "bg-slate-400"} ${n.read ? "" : "anim-glow"}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[12px] font-extrabold text-slate-800">{n.title}</p>
                    <span className="shrink-0 text-[10px] text-slate-400">{timeAgo(n.createdAt)}</span>
                  </div>
                  {n.body ? <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{n.body}</p> : null}
                  <div className="mt-2 flex items-center gap-2">
                    <StatusPill status={n.status} small />
                    <span className="text-[10px] font-bold text-indigo-600">Ticket #{String(n.complaintId).padStart(4, "0")} ›</span>
                  </div>
                </div>
              </div>
            </motion.button>
          ))
        )}
      </div>
    </div>
  );
}
