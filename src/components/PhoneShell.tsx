"use client";

import { ReactNode, useEffect, useState } from "react";
import { motion } from "framer-motion";

export default function PhoneShell({ children }: { children: ReactNode }) {
  const [now, setNow] = useState("9:41");

  useEffect(() => {
    const tick = () => setNow(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="phone-bezel relative mx-auto h-[100dvh] w-full overflow-hidden md:h-[844px] md:w-[390px] md:rounded-[52px] md:p-[11px]">
      {/* side buttons */}
      <span className="absolute -left-[3px] top-[150px] hidden h-12 w-[3px] rounded-l bg-slate-700 md:block" />
      <span className="absolute -left-[3px] top-[210px] hidden h-20 w-[3px] rounded-l bg-slate-700 md:block" />
      <span className="absolute -right-[3px] top-[190px] hidden h-24 w-[3px] rounded-r bg-slate-700 md:block" />

      <div className="relative h-full w-full overflow-hidden bg-slate-50 md:rounded-[42px]">
        <div className="pointer-events-none absolute left-1/2 top-2.5 z-50 h-[26px] w-[112px] -translate-x-1/2 rounded-full bg-black" />
        <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between px-7 pt-3 text-[11px] font-semibold text-white mix-blend-difference">
          <span className="tabular-nums">{now}</span>
          <motion.span
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-1.5"
          >
            <span className="tracking-tighter">●●●●</span>
            <span>5G</span>
            <span className="inline-block h-2.5 w-5 rounded-[2px] border border-current">
              <span className="ml-[1px] mt-[1px] block h-1.5 w-3.5 rounded-[1px] bg-current" />
            </span>
          </motion.span>
        </div>
        <div className="absolute inset-0 overflow-hidden">{children}</div>
        <div className="pointer-events-none absolute bottom-1.5 left-1/2 z-50 h-1.5 w-28 -translate-x-1/2 rounded-full bg-black/70" />
      </div>
    </div>
  );
}
