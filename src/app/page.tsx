import App from "@/components/App";
import PhoneShell from "@/components/PhoneShell";
import InstallButton from "@/components/InstallButton";

export default function Page() {
  return (
    <main className="flex min-h-screen items-center justify-center px-0 py-0 md:px-8 md:py-10">
      <div className="hidden w-[330px] shrink-0 pr-12 lg:block">
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-indigo-600">Campus operations · v3</p>
        <h1 className="mt-2 text-[42px] font-extrabold leading-[1.05] tracking-tight text-slate-900">
          CampusFix
          <span className="block bg-gradient-to-r from-indigo-600 to-fuchsia-600 bg-clip-text text-transparent">
            complaint desk
          </span>
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          A production-style mobile app for smart campuses. Students file issues with photo proof, facilities
          management triages them against response targets, and both sides watch the same live timeline.
        </p>

        <ul className="mt-6 space-y-3">
          {[
            ["🔐", "Real auth", "Password login, signup, validation, caps-lock hints and self-service reset"],
            ["🧭", "Guided reporting", "3-step flow with completeness meter and photo evidence"],
            ["🛠️", "Triage queue", "Assign teams, SLA flags, bulk status changes, one-tap updates"],
            ["🔔", "Live activity", "Notification feed, unread badges and pull-to-refresh"],
            ["📱", "Installable", "PWA shell that runs full-screen on Android and iOS"],
          ].map(([icon, title, text]) => (
            <li key={title} className="flex gap-3 rounded-2xl bg-white/70 p-3 shadow-sm backdrop-blur">
              <span className="text-lg">{icon}</span>
              <span>
                <b className="block text-[13px] text-slate-800">{title}</b>
                <span className="text-[11px] leading-relaxed text-slate-500">{text}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-5 rounded-2xl bg-slate-900 p-4 text-xs text-slate-300 shadow-xl">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Demo accounts</p>
          <p className="mt-1.5">
            🎓 student@campus.edu <span className="text-slate-500">·</span> Student@123
          </p>
          <p className="mt-0.5">
            🛠️ admin@campus.edu <span className="text-slate-500">·</span> Admin@123
          </p>
          <p className="mt-2 text-[10px] text-slate-500">Management sign-up code: CAMPUS-ADMIN</p>
        </div>

        <InstallButton />
      </div>

      <PhoneShell>
        <App />
      </PhoneShell>
    </main>
  );
}
