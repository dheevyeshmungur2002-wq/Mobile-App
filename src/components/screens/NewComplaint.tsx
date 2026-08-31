"use client";

import { FormEvent, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CATEGORIES } from "@/lib/constants";
import { SessionUser } from "@/lib/types";
import { validateComplaint } from "@/lib/validation";
import { BackButton, Confetti, FieldError, Header, Label, Sheet, inputClass } from "@/components/ui";

const QUICK_PLACES = ["Hostel A", "Hostel B", "Hostel C", "Central Library", "Main Cafeteria", "Lab Block", "Sports Complex", "Admin Block"];

export default function NewComplaint({
  user,
  onBack,
  onCreated,
}: {
  user: SessionUser;
  onBack: () => void;
  onCreated: () => void;
}) {
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("hostel");
  const [location, setLocation] = useState("");
  const [priority, setPriority] = useState("medium");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formError, setFormError] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [shake, setShake] = useState(false);
  const [guide, setGuide] = useState(false);

  const fieldErrors = validateComplaint({ title, description, category, location, priority });
  const completeness = useMemo(() => {
    const marks = [title.trim().length >= 8, Boolean(category), location.trim().length >= 3, description.trim().length >= 20, Boolean(imageUrl)];
    return Math.round((marks.filter(Boolean).length / marks.length) * 100);
  }, [title, category, location, description, imageUrl]);

  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      setFormError("Only image files are allowed");
      return;
    }
    if (f.size > 2_000_000) {
      setFormError("Photo must be under 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageUrl(String(reader.result));
    reader.readAsDataURL(f);
  }

  function next() {
    if (step === 0) {
      setTouched((t) => ({ ...t, title: true }));
      if (fieldErrors.title) {
        setFormError(fieldErrors.title);
        bump();
        return;
      }
    }
    if (step === 1) {
      setTouched((t) => ({ ...t, location: true }));
      if (fieldErrors.location) {
        setFormError(fieldErrors.location);
        bump();
        return;
      }
    }
    setFormError("");
    setStep((s) => Math.min(2, s + 1));
  }

  function bump() {
    setShake(true);
    setTimeout(() => setShake(false), 420);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched({ title: true, description: true, location: true, category: true, priority: true });
    if (Object.keys(fieldErrors).length) {
      setFormError(Object.values(fieldErrors)[0]);
      bump();
      setStep(Object.keys(fieldErrors).includes("title") ? 0 : Object.keys(fieldErrors).includes("location") ? 1 : 2);
      return;
    }
    setLoading(true);
    setFormError("");
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          title,
          description,
          category,
          location,
          priority,
          imageUrl,
          authorName: user.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to submit");
      setSuccess(true);
      setTimeout(onCreated, 1400);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to submit");
      bump();
    } finally {
      setLoading(false);
    }
  }

  const steps = ["Details", "Where", "Evidence"];

  return (
    <div className="relative min-h-full bg-slate-50 pb-28">
      <Header title="Report an issue" subtitle="Facilities picks this up straight away" left={<BackButton onClick={step > 0 ? () => setStep(step - 1) : onBack} />}>
        <div className="mt-4 flex gap-2">
          {steps.map((s, i) => (
            <div key={s} className="flex-1">
              <div className="h-1 overflow-hidden rounded-full bg-white/25">
                <motion.div className="h-full bg-white" initial={{ width: 0 }} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.3 }} />
              </div>
              <p className={`mt-1 text-[9px] font-bold uppercase tracking-wide ${i <= step ? "text-white" : "text-white/50"}`}>{s}</p>
            </div>
          ))}
        </div>
      </Header>

      <div className="px-4 pt-4">
        <div className="mb-3 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
          <div className="relative h-9 w-9 shrink-0">
            <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90">
              <circle cx="18" cy="18" r="15" fill="none" stroke="#e2e8f0" strokeWidth="4" />
              <motion.circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                stroke={completeness === 100 ? "#22c55e" : "#4f46e5"}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 15}
                animate={{ strokeDashoffset: 2 * Math.PI * 15 * (1 - completeness / 100) }}
                transition={{ duration: 0.5 }}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-[8px] font-extrabold text-slate-600">{completeness}</span>
          </div>
          <div className="flex-1">
            <p className="text-[11px] font-bold text-slate-700">{completeness === 100 ? "Ready to submit" : "Report strength"}</p>
            <p className="text-[10px] text-slate-500">Stronger reports get picked up faster</p>
          </div>
          <button onClick={() => setGuide(true)} className="press rounded-full bg-indigo-50 px-2.5 py-1.5 text-[10px] font-bold text-indigo-600">
            Tips
          </button>
        </div>

        <form onSubmit={submit} className={`space-y-4 ${shake ? "anim-shake" : ""}`}>
          <AnimatePresence mode="wait">
            {step === 0 ? (
              <motion.div key="s0" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }} className="space-y-4">
                <div className="rounded-3xl bg-white p-4 shadow-sm">
                  <Label>What is the issue?</Label>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, title: true }))}
                    placeholder="e.g. Fan not working in Room 210"
                    className={inputClass(touched.title ? fieldErrors.title : undefined)}
                  />
                  <FieldError message={touched.title ? fieldErrors.title : undefined} />
                </div>

                <div className="rounded-3xl bg-white p-4 shadow-sm">
                  <Label>Category</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {CATEGORIES.map((c) => (
                      <button
                        type="button"
                        key={c.key}
                        onClick={() => setCategory(c.key)}
                        className={`press flex flex-col items-center gap-1 rounded-2xl border p-2.5 text-[10px] font-bold transition active:scale-95 ${
                          category === c.key ? "border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm" : "border-slate-200 text-slate-600"
                        }`}
                      >
                        <span className="text-lg">{c.icon}</span>
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl bg-white p-4 shadow-sm">
                  <div className="mb-1.5 flex items-center justify-between">
                    <Label>Describe the problem</Label>
                    <span className={`text-[10px] font-bold ${description.length >= 20 ? "text-emerald-600" : "text-slate-400"}`}>{description.length}/600</span>
                  </div>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value.slice(0, 600))}
                    onBlur={() => setTouched((t) => ({ ...t, description: true }))}
                    rows={5}
                    placeholder="When did it start? How many people are affected?"
                    className={`${inputClass(touched.description ? fieldErrors.description : undefined)} resize-none`}
                  />
                  <FieldError message={touched.description ? fieldErrors.description : undefined} />
                </div>
              </motion.div>
            ) : null}

            {step === 1 ? (
              <motion.div key="s1" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }} className="space-y-4">
                <div className="rounded-3xl bg-white p-4 shadow-sm">
                  <Label>Exact location</Label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, location: true }))}
                    placeholder="Block / Floor / Room"
                    className={inputClass(touched.location ? fieldErrors.location : undefined)}
                  />
                  <FieldError message={touched.location ? fieldErrors.location : undefined} />
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {QUICK_PLACES.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setLocation(p)}
                        className="rounded-full border border-slate-200 px-2.5 py-1 text-[10px] font-semibold text-slate-600 transition active:scale-95"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl bg-white p-4 shadow-sm">
                  <Label>Priority</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {["low", "medium", "high", "urgent"].map((p) => (
                      <button
                        type="button"
                        key={p}
                        onClick={() => setPriority(p)}
                        className={`press rounded-xl border py-2.5 text-[10px] font-bold capitalize transition ${
                          priority === p ? "border-indigo-500 bg-indigo-600 text-white shadow-md shadow-indigo-200" : "border-slate-200 text-slate-600"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 rounded-xl bg-amber-50 p-2 text-[10px] font-semibold leading-relaxed text-amber-700">
                    {priority === "urgent"
                      ? "Urgent tickets are answered within 4 hours. Use only for safety or exam-blocking issues."
                      : priority === "high"
                        ? "High priority is reviewed within 12 hours."
                        : "Standard review window applies to this ticket."}
                  </p>
                </div>
              </motion.div>
            ) : null}

            {step === 2 ? (
              <motion.div key="s2" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }} className="space-y-4">
                <div className="rounded-3xl bg-white p-4 shadow-sm">
                  <Label>Photo evidence (optional, max 2MB)</Label>
                  {imageUrl ? (
                    <div className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imageUrl} alt="attachment" className="h-44 w-full rounded-2xl object-cover" />
                      <button
                        type="button"
                        onClick={() => setImageUrl(null)}
                        className="absolute right-2 top-2 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold text-white"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <label className="flex h-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-slate-300 text-slate-400 transition hover:border-indigo-300 hover:bg-indigo-50/40">
                      <span className="text-2xl">📷</span>
                      <span className="text-[11px] font-bold">Tap to attach a photo</span>
                      <span className="text-[9px]">JPG or PNG · helps the team prepare</span>
                      <input type="file" accept="image/*" className="hidden" onChange={pickFile} />
                    </label>
                  )}
                </div>

                <div className="rounded-3xl bg-white p-4 text-xs shadow-sm">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">Review</p>
                  <div className="space-y-1.5 text-slate-600">
                    <p><b className="text-slate-800">Title:</b> {title || "—"}</p>
                    <p><b className="text-slate-800">Category:</b> {CATEGORIES.find((c) => c.key === category)?.icon} {CATEGORIES.find((c) => c.key === category)?.label}</p>
                    <p><b className="text-slate-800">Location:</b> {location || "—"}</p>
                    <p><b className="text-slate-800">Priority:</b> <span className="capitalize">{priority}</span></p>
                  </div>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <AnimatePresence>
            {formError ? (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600">
                {formError}
              </motion.p>
            ) : null}
          </AnimatePresence>

          <div className="flex gap-2">
            {step > 0 ? (
              <button type="button" onClick={() => setStep(step - 1)} className="press rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-600 active:scale-95">
                Back
              </button>
            ) : null}
            {step < 2 ? (
              <button type="button" onClick={next} className="press flex-1 rounded-2xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 active:scale-[0.98]">
                Continue
              </button>
            ) : (
              <button type="submit" disabled={loading} className="press flex-1 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 active:scale-[0.98] disabled:opacity-60">
                {loading ? "Submitting…" : "Submit complaint"}
              </button>
            )}
          </div>
        </form>
      </div>

      <Sheet open={guide} onClose={() => setGuide(false)} title="How to write a great report">
        <ul className="space-y-3 text-xs text-slate-600">
          {[
            ["🎯", "Be specific", "“Water leaking from 2nd floor tap” beats “water problem”."],
            ["📍", "Pin the spot", "Add block, floor and room so the team arrives prepared."],
            ["🖼️", "Attach proof", "One clear photo cuts a full day off resolution time."],
            ["⏱️", "Pick honest priority", "Urgent is for safety, exams and power."],
          ].map(([icon, t, d]) => (
            <li key={t} className="flex gap-3">
              <span className="text-lg">{icon}</span>
              <span>
                <b className="block text-[12px] text-slate-800">{t}</b>
                {d}
              </span>
            </li>
          ))}
        </ul>
      </Sheet>

      <AnimatePresence>
        {success ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center bg-white/90 backdrop-blur">
            <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/success-check.png" alt="" className="anim-pop mx-auto h-24 w-24 object-contain" />
              <p className="mt-3 text-base font-extrabold text-slate-900">Complaint filed</p>
              <p className="text-xs text-slate-500">Ticket number generated · team notified</p>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Confetti show={success} />
    </div>
  );
}
