"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const beats = ["Connecting to campus network", "Loading your tickets", "Syncing status updates"];

export default function Splash() {
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setBeat((v) => (v + 1) % beats.length), 560);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="mesh relative flex h-full flex-col items-center justify-center overflow-hidden text-white">
      <div className="anim-float absolute -left-12 top-16 h-44 w-44 rounded-full bg-white/10 blur-3xl" />
      <div className="anim-float-slow absolute -right-10 bottom-24 h-52 w-52 rounded-full bg-fuchsia-300/20 blur-3xl" />

      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="absolute h-40 w-40 rounded-full border border-white/15"
          initial={{ scale: 0.4, opacity: 0.5 }}
          animate={{ scale: 2.4, opacity: 0 }}
          transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.8, ease: "easeOut" }}
        />
      ))}

      <motion.div
        initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 180, damping: 14 }}
        className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-[28px] bg-white shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/app-icon.png" alt="CampusFix" className="h-full w-full object-cover" />
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="mt-6 text-3xl font-extrabold tracking-tight"
      >
        CampusFix
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-1 text-[13px] text-indigo-100">
        Report. Track. Resolve.
      </motion.p>

      <div className="absolute bottom-16 flex flex-col items-center gap-3">
        <motion.p key={beat} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="text-[10px] font-semibold uppercase tracking-[0.14em] text-indigo-200">
          {beats[beat]}
        </motion.p>
        <div className="h-1 w-32 overflow-hidden rounded-full bg-white/20">
          <motion.div className="h-full rounded-full bg-white" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 1.6, ease: "easeInOut" }} />
        </div>
      </div>
    </div>
  );
}
