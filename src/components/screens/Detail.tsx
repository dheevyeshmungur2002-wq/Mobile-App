"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ComplaintRow, SessionUser, TimelineRow } from "@/lib/types";
import { catMeta, RATING_LABELS, STATUS_FLOW, STATUS_META, timeAgo } from "@/lib/constants";
import { slaState } from "@/lib/validation";
import { BackButton, Confetti, Header, Meta, PriorityPill, Sheet, SlaChip, Spinner, StatusPill } from "@/components/ui";

const TEAMS = [
  "Plumbing Unit · T. Raza",
  "Electrical Unit · K. Iqbal",
  "IT Support · Unit 3",
  "Housekeeping · Shift B",
  "Security Desk",
  "Cafeteria Supervisor",
];

export default function Detail({
  id,
  user,
  onBack,
  onChanged,
}: {
  id: number;
  user: SessionUser;
  onBack: () => void;
  onChanged: (change?: string) => void;
}) {
  const [c, setC] = useState<ComplaintRow | null>(null);
  const [timeline, setTimeline] = useState<TimelineRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("pending");
  const [team, setTeam] = useState("");
  const [saving, setSaving] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const [rateOpen, setRateOpen] = useState(false);
  const [stars, setStars] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [rated, setRated] = useState(false);
  const [toast, setToast] = useState("");

  const isAdmin = user.role === "admin";

  const load = useCallback(async () => {
    const res = await fetch(`/api/complaints/${id}`);
    const data = await res.json();
    setC(data.complaint ?? null);
    setTimeline(data.timeline ?? []);
    if (data.complaint) {
      setStatus(data.complaint.status);
      setTeam(data.complaint.assignedTo ?? "");
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    setLoading(true);
    setRated(false);
    load();
  }, [load]);

  async function applyUpdate(next: string) {
    setSaving(true);
    const res = await fetch(`/api/complaints/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "status", status: next, note: note.trim() || null, assignedTo: team || null, authorName: user.name, role: user.role }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setToast(data.error ?? "Update failed");
      setTimeout(() => setToast(""), 2400);
      return;
    }
    setNote("");
    await load();
    onChanged(next);
  }

  async function sendReply() {
    if (note.trim().length < 3) return;
    setSaving(true);
    await fetch(`/api/complaints/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "note", note: note.trim(), userId: user.id, authorName: user.name }),
    });
    setNote("");
    await load();
    setSaving(false);
    setToast("Message added to the ticket");
    setTimeout(() => setToast(""), 2200);
  }

  async function submitRating() {
    if (stars < 1) return;
    setSaving(true);
    const res = await fetch(`/api/complaints/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "rating", rating: stars, note: feedback.trim() || null, userId: user.id }),
    });
    setSaving(false);
    if (res.ok) {
      setRated(true);
      setRateOpen(false);
      await load();
      onChanged("rated");
    }
  }

  async function withdraw() {
    setSaving(true);
    const res = await fetch(`/api/complaints?id=${id}&userId=${user.id}`, { method: "DELETE" });
    setSaving(false);
    if (res.ok) onBack();
    else {
      const data = await res.json();
      setToast(data.error ?? "Cannot withdraw");
      setTimeout(() => setToast(""), 2400);
    }
  }

  if (loading) return <Spinner />;
  if (!c) return <p className="p-6 text-sm text-slate-500">Complaint not found.</p>;

  const cat = catMeta(c.category);
  const step = STATUS_FLOW[c.status] ?? 1;
  const sla = slaState({ priority: c.priority, status: c.status, createdAt: c.createdAt });
  const canReply = c.status !== "resolved" && c.status !== "rejected";

  return (
    <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="min-h-full bg-slate-50 pb-28">
      <Header title={`Ticket #${String(c.id).padStart(4, "0")}`} subtitle={`${cat.icon} ${cat.label}`} left={<BackButton onClick={onBack} />}>
        <div className="relative mt-4 flex items-center gap-1 rounded-2xl bg-white/10 p-2">
          {["Reported", "Assigned", "Resolved"].map((label, i) => (
            <div key={label} className="flex flex-1 items-center gap-1">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold ${
                  step > i ? "bg-white text-indigo-700" : "bg-white/20 text-white/70"
                }`}
              >
                {step > i ? "✓" : i + 1}
              </span>
              <span className={`text-[10px] font-bold ${step > i ? "text-white" : "text-white/60"}`}>{label}</span>
              {i < 2 ? <span className={`h-px flex-1 ${step > i + 1 ? "bg-white" : "bg-white/25"}`} /> : null}
            </div>
          ))}
        </div>
      </Header>

      <div className="space-y-4 p-4">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl bg-white p-4 shadow-sm">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusPill status={c.status} />
            <PriorityPill priority={c.priority} />
            {sla ? <SlaChip label={sla.label} overdue={sla.overdue} /> : null}
          </div>
          <h2 className="text-[17px] font-extrabold leading-snug text-slate-900">{c.title}</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">{c.description}</p>

          {c.imageUrl ? (
            <button onClick={() => setLightbox(true)} className="mt-3 block w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.imageUrl} alt="evidence" className="h-44 w-full rounded-2xl object-cover transition active:scale-[0.99]" />
              <span className="mt-1 block text-right text-[10px] font-bold text-indigo-600">Tap to expand</span>
            </button>
          ) : null}

          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
            <Meta label="Location" value={c.location} />
            <Meta label="Category" value={`${cat.icon} ${cat.label}`} />
            <Meta label="Reported by" value={c.studentName ?? "—"} />
            <Meta label="Submitted" value={new Date(c.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} />
            <Meta label="Assigned to" value={c.assignedTo ?? <span className="text-slate-400">Unassigned</span>} />
            <Meta label="Last update" value={timeAgo(c.updatedAt)} />
          </dl>

          {c.rating ? (
            <div className="mt-3 rounded-2xl bg-emerald-50 p-3">
              <p className="text-[11px] font-bold text-emerald-700">
                Rated {c.rating}/5 · {RATING_LABELS[c.rating]}
              </p>
              {c.ratingNote ? <p className="mt-1 text-[11px] text-emerald-800/80">“{c.ratingNote}”</p> : null}
            </div>
          ) : null}

          {!isAdmin && c.status === "resolved" && !c.rating ? (
            <button
              onClick={() => setRateOpen(true)}
              className="press mt-3 w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-xs font-extrabold text-white shadow-md shadow-amber-200 transition active:scale-[0.98]"
            >
              ⭐ Rate this resolution
            </button>
          ) : null}

          {!isAdmin && c.status === "pending" ? (
            <button
              onClick={withdraw}
              disabled={saving}
              className="mt-2 w-full rounded-2xl border border-rose-200 bg-rose-50/60 py-2.5 text-[11px] font-bold text-rose-600 transition active:scale-[0.98]"
            >
              Withdraw ticket
            </button>
          ) : null}
        </motion.div>

        {isAdmin ? (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl bg-white p-4 shadow-sm">
            <h3 className="text-sm font-extrabold text-slate-900">Management actions</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">Status changes are logged and sent to the student</p>

            <label className="mt-3 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Assign team
              <select value={team} onChange={(e) => setTeam(e.target.value)} className="mt-1 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[13px] font-semibold text-slate-700 outline-none focus:border-indigo-500">
                <option value="">Unassigned</option>
                {TEAMS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>

            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Add a note for the student…"
              className="mt-3 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs outline-none focus:border-indigo-500"
            />

            <div className="mt-3 grid grid-cols-2 gap-2">
              {Object.keys(STATUS_META).map((s) => (
                <button
                  key={s}
                  disabled={saving || s === c.status}
                  onClick={() => applyUpdate(s)}
                  className={`press rounded-2xl py-3 text-[11px] font-extrabold transition active:scale-95 disabled:opacity-40 ${
                    s === c.status ? "bg-slate-100 text-slate-400" : STATUS_META[s].cls
                  }`}
                >
                  {s === c.status ? "Current" : `Mark ${STATUS_META[s].label}`}
                </button>
              ))}
            </div>
            <button
              onClick={() => applyUpdate(status)}
              disabled={saving}
              className="press mt-2 w-full rounded-2xl bg-slate-900 py-3 text-[11px] font-bold text-white transition active:scale-[0.98]"
            >
              {saving ? "Saving…" : "Save note to timeline"}
            </button>
          </motion.div>
        ) : null}

        <div className="rounded-3xl bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">Progress timeline</h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">{timeline.length} events</span>
          </div>
          <ol className="space-y-4">
            {timeline.map((t, i) => (
              <motion.li
                key={t.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="relative flex gap-3 pl-1"
              >
                <div className="flex flex-col items-center">
                  <span className={`mt-1 h-3 w-3 rounded-full ${STATUS_META[t.status]?.dot ?? "bg-slate-400"} ${i === timeline.length - 1 ? "anim-glow" : ""}`} />
                  {i < timeline.length - 1 ? <span className="mt-1 w-px flex-1 bg-slate-200" /> : null}
                </div>
                <div className="pb-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-extrabold text-slate-800">{STATUS_META[t.status]?.label ?? t.status}</p>
                    <span className="text-[10px] text-slate-400">{timeAgo(t.createdAt)}</span>
                  </div>
                  {t.note ? <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{t.note}</p> : null}
                  <p className="mt-0.5 text-[10px] font-semibold text-slate-400">{t.authorName}</p>
                </div>
              </motion.li>
            ))}
          </ol>

          {canReply ? (
            <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a message…"
                className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-indigo-500"
              />
              <button
                onClick={sendReply}
                disabled={saving || note.trim().length < 3}
                className="press flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-sm text-white shadow-md transition active:scale-90 disabled:opacity-40"
              >
                ➤
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <AnimatePresence>
        {lightbox ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(false)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-6 backdrop-blur"
          >
            <motion.img
              src={c.imageUrl ?? ""}
              alt="evidence"
              initial={{ scale: 0.85 }}
              animate={{ scale: 1 }}
              className="max-h-[70%] w-full rounded-2xl object-contain"
            />
            <p className="absolute bottom-8 text-[11px] font-semibold text-white/70">Tap anywhere to close</p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Sheet open={rateOpen} onClose={() => setRateOpen(false)} title="How was the resolution?">
        <div className="flex justify-center gap-2 py-2">
          {[1, 2, 3, 4, 5].map((s) => (
            <motion.button
              key={s}
              whileTap={{ scale: 0.8 }}
              whileHover={{ scale: 1.12 }}
              onClick={() => setStars(s)}
              className={`text-3xl transition ${s <= stars ? "text-amber-400" : "text-slate-200"}`}
            >
              ★
            </motion.button>
          ))}
        </div>
        <p className="mb-3 text-center text-xs font-bold text-slate-500">{stars ? RATING_LABELS[stars] : "Tap a star"}</p>
        <textarea
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          rows={3}
          placeholder="Anything the team should know? (optional)"
          className="mb-3 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs outline-none focus:border-indigo-500"
        />
        <button
          onClick={submitRating}
          disabled={saving || stars < 1}
          className="press w-full rounded-2xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition active:scale-[0.98] disabled:opacity-40"
        >
          Submit rating
        </button>
      </Sheet>

      <Confetti show={rated} />

      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed bottom-24 left-1/2 z-[80] w-[84%] -translate-x-1/2 rounded-2xl bg-rose-600 px-4 py-3 text-center text-xs font-bold text-white shadow-2xl"
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}
