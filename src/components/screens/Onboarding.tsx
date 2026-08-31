"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { useInstallPrompt } from "@/components/Pwa";

const slides = [
  {
    image: "/images/onboard-1.png",
    title: "Report campus issues in seconds",
    text: "Snap a photo, pin the location and send it to facilities — no queues, no paperwork.",
    stat: "Average report time · 40 seconds",
  },
  {
    image: "/images/onboard-2.png",
    title: "Management tracks every ticket",
    text: "Facilities assign a team, update the status and close it out. You see every step.",
    stat: "SLA: urgent 4h · high 12h · medium 48h",
  },
  {
    image: "/images/empty-state.png",
    title: "Rate the fix, keep the campus sharp",
    text: "Once a ticket is resolved you rate it — feedback flows straight back to the team.",
    stat: "Live activity feed and reminders",
  },
];

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(false);
  const last = i === slides.length - 1;
  const { canInstall, install } = useInstallPrompt();

  useEffect(() => {
    if (paused || last) return;
    const id = setTimeout(() => go(1), 4600);
    return () => clearTimeout(id);
  }, [i, paused, last]);

  function go(delta: number) {
    setDir(delta);
    setI((v) => Math.min(slides.length - 1, Math.max(0, v + delta)));
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.x < -60) go(1);
    else if (info.offset.x > 60) go(-1);
  }

  return (
    <div
      className="flex h-full flex-col bg-slate-50"
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="mesh relative h-[52%] overflow-hidden">
        <div className="anim-float absolute -left-10 top-12 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
        <div className="anim-float-slow absolute -right-6 bottom-6 h-40 w-40 rounded-full bg-fuchsia-300/20 blur-2xl" />

        <div className="relative z-10 flex items-center justify-between px-6 pt-14">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-indigo-100">CampusFix</p>
          <button onClick={onDone} className="press rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-bold text-white">
            Skip
          </button>
        </div>

        <AnimatePresence custom={dir} mode="popLayout">
          <motion.div
            key={i}
            custom={dir}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={onDragEnd}
            initial={{ opacity: 0, x: dir * 60, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: dir * -60, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="absolute inset-x-6 bottom-0 top-20"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slides[i].image} alt="" className="h-full w-full object-contain drop-shadow-2xl" />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex flex-1 flex-col px-6 pb-10 pt-6">
        <div className="mb-5 flex gap-1.5">
          {slides.map((_, idx) => (
            <span key={idx} className="h-1 flex-1 overflow-hidden rounded-full bg-slate-200">
              <motion.span
                className="block h-full bg-indigo-600"
                initial={{ width: idx < i ? "100%" : "0%" }}
                animate={{ width: idx <= i ? "100%" : "0%" }}
                transition={{ duration: idx === i && !paused && !last ? 4.6 : 0.3, ease: "linear" }}
              />
            </span>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
            <h2 className="text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">{slides[i].title}</h2>
            <p className="mt-2.5 text-[13px] leading-relaxed text-slate-500">{slides[i].text}</p>
            <p className="mt-3 inline-block rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-bold text-indigo-700">{slides[i].stat}</p>
          </motion.div>
        </AnimatePresence>

        <div className="mt-auto space-y-2 pt-6">
          {canInstall ? (
            <button
              onClick={install}
              className="press w-full rounded-2xl border border-indigo-200 bg-indigo-50 py-3 text-xs font-bold text-indigo-700 active:scale-[0.98]"
            >
              ⤓ Install CampusFix on this device
            </button>
          ) : null}
          <div className="flex items-center gap-3">
            {i > 0 ? (
              <button onClick={() => go(-1)} className="press rounded-2xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-600 active:scale-95">
                Back
              </button>
            ) : null}
            <button
              onClick={() => (last ? onDone() : go(1))}
              className="press flex-1 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition active:scale-[0.98]"
            >
              {last ? "Get started" : "Next"}
            </button>
          </div>
          <p className="pt-1 text-center text-[10px] text-slate-400">Swipe or drag the card to browse</p>
        </div>
      </div>
    </div>
  );
}
