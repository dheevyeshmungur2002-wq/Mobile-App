"use client";

import { useInstallPrompt } from "@/components/Pwa";

export default function InstallButton() {
  const { canInstall, install, installed } = useInstallPrompt();

  if (installed) {
    return (
      <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-[11px] font-semibold text-emerald-700">
        ✓ CampusFix is installed as an app on this device
      </p>
    );
  }

  if (canInstall) {
    return (
      <button
        onClick={install}
        className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-3 text-left text-xs font-bold text-white shadow-lg transition active:scale-[0.98]"
      >
        ⤓ Install CampusFix on this device
      </button>
    );
  }

  return (
    <p className="mt-4 rounded-xl bg-white/80 p-3 text-[11px] leading-relaxed text-slate-500 shadow-sm backdrop-blur">
      <b className="text-slate-700">Install as an app:</b> on Android use the browser menu → “Add to Home screen”.
      On iPhone use Share → “Add to Home Screen”. The app opens full-screen like a native build.
    </p>
  );
}
