"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DEPARTMENTS, initials } from "@/lib/constants";
import { SessionUser, Stats } from "@/lib/types";
import { validateEmail, validateName, validatePassword, validatePhone } from "@/lib/validation";
import { FieldError, Header, Label, Sheet, StatusPill, inputClass } from "@/components/ui";

export default function Profile({
  user,
  stats,
  onBack,
  onUserChange,
  onLogout,
}: {
  user: SessionUser;
  stats: Stats;
  onBack: () => void;
  onUserChange: (u: SessionUser) => void;
  onLogout: () => void;
}) {
  const [edit, setEdit] = useState(false);
  const [confirmOut, setConfirmOut] = useState(false);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [department, setDepartment] = useState(user.department ?? DEPARTMENTS[0]);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [t, setT] = useState<Record<string, boolean>>({});
  const [notif, setNotif] = useState(user.notifyEmail);

  const errors = {
    name: validateName(name),
    email: validateEmail(email),
    phone: validatePhone(phone),
    newPassword: newPassword ? validatePassword(newPassword, "register") : null,
  };

  async function save() {
    setT({ name: true, email: true, phone: true, newPassword: true });
    if (Object.values(errors).some(Boolean)) {
      setErr(Object.values(errors).find(Boolean) as string);
      return;
    }
    setSaving(true);
    setErr("");
    const res = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id, name, email, phone, department, currentPassword, newPassword, notifyEmail: notif }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setErr(data.error ?? "Could not save");
      return;
    }
    onUserChange(data.user);
    setEdit(false);
    setCurrentPassword("");
    setNewPassword("");
  }

  return (
    <div className="min-h-full bg-slate-50 pb-28">
      <Header title="Profile" subtitle="Account, activity and preferences" />

      <div className="relative -mt-8 space-y-4 px-4">
        <div className="pointer-events-none absolute inset-x-4 -top-6 h-28 rounded-b-[36px] bg-gradient-to-br from-indigo-700 to-violet-600 blur-2xl" />

        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="relative rounded-3xl bg-white p-4 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-600 text-xl font-extrabold text-white shadow-lg shadow-indigo-200">
              {initials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[17px] font-extrabold tracking-tight text-slate-900">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-indigo-700">
                  {user.role === "admin" ? "Management" : "Student"}
                </span>
                {user.studentId ? (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-600">{user.studentId}</span>
                ) : null}
              </div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Department</p>
              <p className="mt-0.5 truncate text-xs font-bold text-slate-700">{user.department ?? "Not set"}</p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Phone</p>
              <p className="mt-0.5 truncate text-xs font-bold text-slate-700">{user.phone ?? "Not set"}</p>
            </div>
          </div>
          <button
            onClick={() => setEdit(true)}
            className="press mt-3 w-full rounded-2xl border border-indigo-200 bg-indigo-50 py-3 text-xs font-extrabold text-indigo-700 transition active:scale-[0.98]"
          >
            Edit profile & security
          </button>
        </motion.div>

        <div className="rounded-3xl bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Activity summary</p>
            <span className="text-[10px] font-bold text-slate-400">{stats.total} tickets</span>
          </div>
          <div className="space-y-2">
            {(["pending", "in_progress", "resolved", "rejected"] as const).map((s) => {
              const pct = stats.total ? (stats[s] / stats.total) * 100 : 0;
              return (
                <div key={s} className="flex items-center gap-3">
                  <div className="w-24 shrink-0">
                    <StatusPill status={s} small />
                  </div>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} className="h-full rounded-full bg-indigo-500" />
                  </div>
                  <span className="w-5 text-right text-xs font-extrabold text-slate-700">{stats[s]}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl bg-white shadow-sm">
          {[
            ["⭐", "Average rating", stats.avgRating ? `${stats.avgRating} / 5` : "No ratings yet"],
            ["⏱️", "Overdue tickets", String(stats.overdue)],
            ["🛟", "Help & support", "help@campus.edu"],
            ["ℹ️", "About CampusFix", "Version 3.0.0"],
          ].map(([icon, title, sub]) => (
            <div key={title} className="flex items-center gap-3 p-4">
              <span className="text-lg">{icon}</span>
              <div className="flex-1">
                <p className="text-[13px] font-bold text-slate-800">{title}</p>
                <p className="text-[11px] text-slate-400">{sub}</p>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={() => setConfirmOut(true)}
          className="press w-full rounded-2xl border border-rose-200 bg-white py-3.5 text-sm font-bold text-rose-600 transition active:scale-[0.98]"
        >
          Log out
        </button>
      </div>

      <Sheet open={edit} onClose={() => setEdit(false)} title="Edit profile">
        <div className="max-h-[62vh] space-y-3 overflow-y-auto pr-1 hide-scroll">
          <label className="block">
            <Label>Full name</Label>
            <input value={name} onChange={(e) => setName(e.target.value)} onBlur={() => setT((s) => ({ ...s, name: true }))} className={inputClass(t.name ? errors.name ?? undefined : undefined)} />
            <FieldError message={t.name ? errors.name ?? undefined : undefined} />
          </label>
          <label className="block">
            <Label>Campus email</Label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setT((s) => ({ ...s, email: true }))} className={inputClass(t.email ? errors.email ?? undefined : undefined)} />
            <FieldError message={t.email ? errors.email ?? undefined : undefined} />
          </label>
          <label className="block">
            <Label>Department</Label>
            <select value={department} onChange={(e) => setDepartment(e.target.value)} className={inputClass()}>
              {DEPARTMENTS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <Label>Phone</Label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} onBlur={() => setT((s) => ({ ...s, phone: true }))} className={inputClass(t.phone ? errors.phone ?? undefined : undefined)} placeholder="+92 300 0000000" />
            <FieldError message={t.phone ? errors.phone ?? undefined : undefined} />
          </label>

          <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3">
            <div>
              <p className="text-xs font-bold text-slate-700">Email me on status changes</p>
              <p className="text-[10px] text-slate-500">Only for tickets you reported</p>
            </div>
            <button
              onClick={() => setNotif((v) => !v)}
              className={`relative h-6 w-11 rounded-full transition ${notif ? "bg-indigo-600" : "bg-slate-300"}`}
            >
              <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 32 }} className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${notif ? "right-0.5" : "left-0.5"}`} />
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 p-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">Change password</p>
            <input
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              type="password"
              placeholder="Current password"
              className={`${inputClass()} mb-2`}
            />
            <input
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              onBlur={() => setT((s) => ({ ...s, newPassword: true }))}
              type="password"
              placeholder="New password (8+ chars, A-z, 0-9, symbol)"
              className={inputClass(t.newPassword ? errors.newPassword ?? undefined : undefined)}
            />
            <FieldError message={t.newPassword ? errors.newPassword ?? undefined : undefined} />
          </div>

          {err ? <p className="text-[11px] font-bold text-rose-600">{err}</p> : null}

          <button onClick={save} disabled={saving} className="press w-full rounded-2xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 active:scale-[0.98] disabled:opacity-60">
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </Sheet>

      <AnimatePresence>
        {confirmOut ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 p-8 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full rounded-3xl bg-white p-5 text-center shadow-2xl">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-xl">👋</div>
              <p className="text-sm font-extrabold text-slate-900">Log out of CampusFix?</p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">Open tickets keep their history, you can sign back in any time.</p>
              <div className="mt-4 flex gap-2">
                <button onClick={() => setConfirmOut(false)} className="press flex-1 rounded-2xl border border-slate-200 py-3 text-xs font-bold text-slate-600">
                  Stay
                </button>
                <button onClick={onLogout} className="press flex-1 rounded-2xl bg-rose-600 py-3 text-xs font-bold text-white shadow-lg shadow-rose-200">
                  Log out
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
