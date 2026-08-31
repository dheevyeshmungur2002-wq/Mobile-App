"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ComplaintRow, SessionUser, Stats } from "@/lib/types";
import { CATEGORIES, initials, STATUS_META, catMeta } from "@/lib/constants";
import { slaState } from "@/lib/validation";
import { Donut, Empty, Header, IconButton, SkeletonCards, Toast } from "@/components/ui";
import Auth from "@/components/screens/Auth";
import ComplaintCard from "@/components/screens/ComplaintCard";
import NewComplaint from "@/components/screens/NewComplaint";
import Detail from "@/components/screens/Detail";
import Profile from "@/components/screens/Profile";
import Notifications from "@/components/screens/Notifications";
import Splash from "@/components/screens/Splash";
import Onboarding from "@/components/screens/Onboarding";

type Tab = "home" | "list" | "new" | "profile";
type Gate = "splash" | "onboarding" | "auth" | "app";
type Overlay = { kind: "detail" | "notifications"; id?: number } | null;

const EMPTY_STATS: Stats = { total: 0, pending: 0, in_progress: 0, resolved: 0, rejected: 0, overdue: 0, avgRating: 0 };
const USER_KEY = "campusfix_user";
const ONBOARD_KEY = "campusfix_onboarded";

export default function App() {
  const [gate, setGate] = useState<Gate>("splash");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [tab, setTab] = useState<Tab>("home");
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [rows, setRows] = useState<ComplaintRow[]>([]);
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sort, setSort] = useState("recent");
  const [q, setQ] = useState("");
  const [unread, setUnread] = useState(0);
  const [toast, setToast] = useState<{ id: number; msg: string; kind: "info" | "success" | "error" } | null>(null);
  const [pull, setPull] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);

  useEffect(() => {
    const onboarded = typeof window !== "undefined" ? localStorage.getItem(ONBOARD_KEY) : null;
    const raw = typeof window !== "undefined" ? localStorage.getItem(USER_KEY) : null;
    let stored: SessionUser | null = null;
    try {
      stored = raw ? (JSON.parse(raw) as SessionUser) : null;
    } catch {
      stored = null;
    }

    const timer = setTimeout(async () => {
      if (stored) {
        try {
          const res = await fetch(`/api/auth/me?id=${stored.id}`);
          if (res.ok) {
            const data = await res.json();
            setUser(data.user);
            localStorage.setItem(USER_KEY, JSON.stringify(data.user));
            setGate("app");
            return;
          }
        } catch {
          /* offline / server cold start */
        }
      }
      setGate(onboarded ? "auth" : "onboarding");
    }, 1700);

    return () => clearTimeout(timer);
  }, []);

  const isAdmin = user?.role === "admin";

  const load = useCallback(
    async (mode: "initial" | "refresh" = "initial") => {
      if (!user) return;
      if (mode === "refresh") setRefreshing(true);
      else setLoading(true);

      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (categoryFilter !== "all") params.set("category", categoryFilter);
      if (q.trim()) params.set("q", q.trim());
      if (sort !== "recent") params.set("sort", sort);
      if (!isAdmin) params.set("userId", String(user.id));

      const sp = new URLSearchParams();
      if (!isAdmin) sp.set("userId", String(user.id));

      try {
        const [cRes, sRes] = await Promise.all([
          fetch(`/api/complaints?${params.toString()}`),
          fetch(`/api/stats?${sp.toString()}`),
        ]);
        const cData = await cRes.json();
        const sData = await sRes.json();
        setRows(cData.complaints ?? []);
        setStats({ ...EMPTY_STATS, ...(sData.stats ?? {}) });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, statusFilter, categoryFilter, q, sort, isAdmin],
  );

  const loadUnread = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/notifications?userId=${user.id}&role=${user.role}`);
      const data = await res.json();
      setUnread(data.unread ?? 0);
    } catch {
      /* ignore */
    }
  }, [user]);

  useEffect(() => {
    const t = setTimeout(() => load(), q ? 260 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  useEffect(() => {
    loadUnread();
    const id = setInterval(loadUnread, 25000);
    return () => clearInterval(id);
  }, [loadUnread]);

  function flash(msg: string, kind: "info" | "success" | "error" = "success") {
    setToast({ id: Date.now(), msg, kind });
  }

  function login(u: SessionUser) {
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
    setTab("home");
    setGate("app");
    flash(`Welcome, ${u.name.split(" ")[0]} 👋`);
  }

  function logout() {
    localStorage.removeItem(USER_KEY);
    setUser(null);
    setRows([]);
    setOverlay(null);
    setGate("auth");
  }

  const recent = useMemo(() => rows.slice(0, 4), [rows]);
  const urgentQueue = useMemo(
    () => rows.filter((r) => r.status !== "resolved" && r.status !== "rejected").sort((a, b) => (slaState({ priority: b.priority, status: b.status, createdAt: b.createdAt })?.overdue ? 1 : 0) - (slaState({ priority: a.priority, status: a.status, createdAt: a.createdAt })?.overdue ? 1 : 0)),
    [rows],
  );

  function onTouchStart(e: React.TouchEvent) {
    const el = scrollRef.current;
    startY.current = el && el.scrollTop <= 0 ? e.touches[0].clientY : null;
  }

  function onTouchMove(e: React.TouchEvent) {
    if (startY.current === null || refreshing) return;
    const delta = e.touches[0].clientY - startY.current;
    if (delta > 0) setPull(Math.min(delta * 0.55, 96));
  }

  function onTouchEnd() {
    if (pull > 78 && !refreshing) {
      load("refresh");
      if (navigator.vibrate) navigator.vibrate(12);
    }
    setPull(0);
    startY.current = null;
  }

  return (
    <div className="relative h-full overflow-hidden bg-slate-50">
      <AnimatePresence mode="wait">
        {gate === "splash" ? (
          <motion.div key="splash" className="h-full" exit={{ opacity: 0, scale: 1.04 }} transition={{ duration: 0.4 }}>
            <Splash />
          </motion.div>
        ) : null}

        {gate === "onboarding" ? (
          <motion.div key="ob" className="h-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -18 }}>
            <Onboarding
              onDone={() => {
                localStorage.setItem(ONBOARD_KEY, "1");
                setGate("auth");
              }}
            />
          </motion.div>
        ) : null}

        {gate === "auth" ? (
          <motion.div key="auth" className="h-full" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }}>
            <Auth onLogin={login} />
          </motion.div>
        ) : null}

        {gate === "app" && user ? (
          <motion.div key="app" className="flex h-full flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <motion.div
              ref={scrollRef}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
              animate={{ y: pull }}
              transition={{ type: "spring", stiffness: 400, damping: 34 }}
              className="flex-1 overflow-y-auto hide-scroll"
            >
              <div className="pointer-events-none flex justify-center pb-1 pt-1">
                {refreshing ? (
                  <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[10px] font-bold text-indigo-600 shadow-sm">
                    <span className="h-3 w-3 rounded-full border-2 border-indigo-200 border-t-indigo-600" style={{ animation: "loader .7s linear infinite" }} />
                    Refreshing
                  </span>
                ) : (
                  <span
                    className="rounded-full bg-white/80 px-2.5 py-0.5 text-[9px] font-bold text-slate-400 shadow-sm transition"
                    style={{ opacity: pull > 12 ? 1 : 0, transform: `rotate(${Math.min(pull, 80) * 3}deg)` }}
                  >
                    {pull > 78 ? "Release to refresh" : "Pull to refresh"}
                  </span>
                )}
              </div>

              <AnimatePresence mode="wait">
                {overlay?.kind === "detail" ? (
                  <motion.div key="detail" className="h-full">
                    <Detail
                      id={overlay.id!}
                      user={user}
                      onBack={() => setOverlay(null)}
                      onChanged={(change) => {
                        load();
                        loadUnread();
                        flash(
                          change === "rated"
                            ? "Thanks for the feedback!"
                            : change === "pending" && isAdmin
                              ? "Ticket reopened"
                              : "Status updated and student notified",
                        );
                      }}
                    />
                  </motion.div>
                ) : overlay?.kind === "notifications" ? (
                  <motion.div key="notif" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <Notifications
                      user={user}
                      onBack={() => {
                        setOverlay(null);
                        loadUnread();
                      }}
                      onOpenTicket={(id) => setOverlay({ kind: "detail", id })}
                    />
                  </motion.div>
                ) : tab === "home" ? (
                  <motion.div key="home" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <HomeScreen
                      user={user}
                      stats={stats}
                      recent={recent}
                      queue={urgentQueue.slice(0, 4)}
                      loading={loading}
                      unread={unread}
                      onOpen={(id) => setOverlay({ kind: "detail", id })}
                      onBell={() => setOverlay({ kind: "notifications" })}
                      onSeeAll={() => setTab("list")}
                      onCategory={(k) => {
                        setCategoryFilter(k);
                        setStatusFilter("all");
                        setTab("list");
                      }}
                      onNew={() => setTab("new")}
                    />
                  </motion.div>
                ) : tab === "list" ? (
                  <motion.div key="list" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <ListScreen
                      isAdmin={!!isAdmin}
                      rows={rows}
                      loading={loading}
                      q={q}
                      setQ={setQ}
                      statusFilter={statusFilter}
                      setStatusFilter={setStatusFilter}
                      categoryFilter={categoryFilter}
                      setCategoryFilter={setCategoryFilter}
                      sort={sort}
                      setSort={setSort}
                      unread={unread}
                      onBell={() => setOverlay({ kind: "notifications" })}
                      onOpen={(id) => setOverlay({ kind: "detail", id })}
                    />
                  </motion.div>
                ) : tab === "new" ? (
                  <motion.div key="new" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <NewComplaint
                      user={user}
                      onBack={() => setTab("home")}
                      onCreated={() => {
                        setTab("list");
                        setStatusFilter("all");
                        setCategoryFilter("all");
                        load();
                        flash("Complaint submitted — ticket created ✅");
                      }}
                    />
                  </motion.div>
                ) : (
                  <motion.div key="profile" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <Profile
                      user={user}
                      stats={stats}
                      onBack={() => setTab("home")}
                      onUserChange={(u) => {
                        setUser(u);
                        localStorage.setItem(USER_KEY, JSON.stringify(u));
                        flash("Profile updated");
                      }}
                      onLogout={logout}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {overlay === null ? (
              <TabBar
                tab={tab}
                setTab={setTab}
                isAdmin={!!isAdmin}
                unread={unread}
                onActivity={() => setOverlay({ kind: "notifications" })}
              />
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Toast toast={toast} />
    </div>
  );
}

function HomeScreen({
  user,
  stats,
  recent,
  queue,
  loading,
  unread,
  onOpen,
  onBell,
  onSeeAll,
  onCategory,
  onNew,
}: {
  user: SessionUser;
  stats: Stats;
  recent: ComplaintRow[];
  queue: ComplaintRow[];
  loading: boolean;
  unread: number;
  onOpen: (id: number) => void;
  onBell: () => void;
  onSeeAll: () => void;
  onCategory: (k: string) => void;
  onNew: () => void;
}) {
  const isAdmin = user.role === "admin";
  const resolutionRate = stats.total ? Math.round((stats.resolved / stats.total) * 100) : 0;

  return (
    <div className="pb-28">
      <Header
        title={`Hi, ${user.name.split(" ")[0]}`}
        subtitle={isAdmin ? "Facilities command centre" : user.department ?? "Student portal"}
        right={
          <div className="flex items-center gap-2">
            <IconButton label="Activity" onClick={onBell} badge={unread}>
              🔔
            </IconButton>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-xs font-extrabold ring-2 ring-white/25">
              {initials(user.name)}
            </div>
          </div>
        }
      >
        <div className="mt-4 flex items-center gap-3">
          <div className="glass flex flex-1 items-center gap-3 rounded-2xl p-2.5">
            <Donut
              total={stats.total}
              caption="tickets"
              segments={[
                { value: stats.resolved, color: "#10b981" },
                { value: stats.in_progress, color: "#0ea5e9" },
                { value: stats.pending, color: "#f59e0b" },
                { value: stats.rejected, color: "#f43f5e" },
              ]}
            />
            <div className="pr-2 text-[11px]">
              <Row label="Resolved" value={stats.resolved} color="bg-emerald-500" />
              <Row label="In progress" value={stats.in_progress} color="bg-sky-500" />
              <Row label="Pending" value={stats.pending} color="bg-amber-500" />
              <Row label="Rejected" value={stats.rejected} color="bg-rose-500" />
            </div>
          </div>
        </div>
      </Header>

      <div className="-mt-3 space-y-5 px-4 pt-4">
        {stats.overdue > 0 ? (
          <motion.div initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-3">
            <span className="text-lg">⏰</span>
            <p className="flex-1 text-[11px] font-bold leading-snug text-rose-700">
              {stats.overdue} ticket{stats.overdue > 1 ? "s" : ""} past the response window
            </p>
            <button onClick={onSeeAll} className="rounded-full bg-rose-600 px-2.5 py-1 text-[10px] font-bold text-white">
              Review
            </button>
          </motion.div>
        ) : null}

        {!isAdmin ? (
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={onNew}
            className="press relative flex w-full items-center gap-3 overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 to-violet-600 p-4 text-left text-white shadow-xl shadow-indigo-200"
          >
            <span className="anim-float absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-xl" />
            <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-xl">＋</span>
            <span className="relative">
              <span className="block text-sm font-extrabold">Report a new issue</span>
              <span className="block text-[11px] text-indigo-100">Photo, location and priority in one flow</span>
            </span>
            <span className="relative ml-auto text-lg">›</span>
          </motion.button>
        ) : null}

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Categories</p>
          <div className="grid grid-cols-4 gap-2">
            {CATEGORIES.slice(0, 8).map((c, i) => (
              <motion.button
                key={c.key}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.03 * i }}
                whileTap={{ scale: 0.93 }}
                onClick={() => onCategory(c.key)}
                className="press flex flex-col items-center gap-1 rounded-2xl bg-white p-2.5 text-[9px] font-bold text-slate-600 shadow-sm"
              >
                <span className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${c.tint} text-sm`}>{c.icon}</span>
                {c.label}
              </motion.button>
            ))}
          </div>
        </div>

        {isAdmin ? (
          <div className="rounded-3xl bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Priority queue</p>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">{queue.length} open</span>
            </div>
            {loading ? (
              <SkeletonCards n={2} />
            ) : queue.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">Queue is clear 🎉</p>
            ) : (
              <div className="space-y-2">
                {queue.map((c) => {
                  const sla = slaState({ priority: c.priority, status: c.status, createdAt: c.createdAt });
                  return (
                    <button key={c.id} onClick={() => onOpen(c.id)} className="press flex w-full items-center gap-3 rounded-2xl bg-slate-50 p-2.5 text-left">
                      <span className={`h-8 w-1 rounded-full ${STATUS_META[c.status]?.bar}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-bold text-slate-800">{c.title}</span>
                        <span className="block truncate text-[10px] text-slate-500">
                          {catMeta(c.category).label} · {c.location}
                        </span>
                      </span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-extrabold ${sla?.overdue ? "bg-rose-600 text-white" : "bg-white text-slate-500"}`}>
                        {sla?.label ?? "Closed"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{isAdmin ? "Latest complaints" : "My recent complaints"}</p>
            <button onClick={onSeeAll} className="text-[11px] font-bold text-indigo-600">
              See all
            </button>
          </div>
          {loading ? (
            <SkeletonCards />
          ) : recent.length === 0 ? (
            <Empty
              icon="📭"
              title="No complaints yet"
              text="When you report an issue it will appear here with live status."
              action={isAdmin ? undefined : { label: "Report an issue", onClick: onNew }}
            />
          ) : (
            <div className="space-y-3">
              {recent.map((c) => (
                <ComplaintCard key={c.id} c={c} onClick={() => onOpen(c.id)} showStudent={isAdmin} />
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-900 p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-200">Resolution rate</p>
              <p className="mt-1 text-3xl font-extrabold">{resolutionRate}%</p>
            </div>
            <div className="text-right text-[11px] text-indigo-100">
              <p>Avg rating</p>
              <p className="text-xl font-extrabold text-white">{stats.avgRating ? `${stats.avgRating} ★` : "—"}</p>
            </div>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/20">
            <motion.div initial={{ width: 0 }} animate={{ width: `${resolutionRate}%` }} transition={{ duration: 0.9 }} className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <p className="flex items-center gap-1.5 font-semibold text-slate-600">
      <span className={`h-2 w-2 rounded-full ${color}`} />
      {label}
      <b className="ml-auto text-slate-800">{value}</b>
    </p>
  );
}

function ListScreen({
  isAdmin,
  rows,
  loading,
  q,
  setQ,
  statusFilter,
  setStatusFilter,
  categoryFilter,
  setCategoryFilter,
  sort,
  setSort,
  unread,
  onBell,
  onOpen,
}: {
  isAdmin: boolean;
  rows: ComplaintRow[];
  loading: boolean;
  q: string;
  setQ: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  categoryFilter: string;
  setCategoryFilter: (v: string) => void;
  sort: string;
  setSort: (v: string) => void;
  unread: number;
  onBell: () => void;
  onOpen: (id: number) => void;
}) {
  return (
    <div className="pb-28">
      <Header
        title={isAdmin ? "Complaint queue" : "My complaints"}
        subtitle={`${rows.length} record${rows.length === 1 ? "" : "s"} · filtered`}
        right={
          <IconButton label="Activity" onClick={onBell} badge={unread}>
            🔔
          </IconButton>
        }
      />
      <div className="sticky top-0 z-10 space-y-2 bg-slate-50/95 px-4 py-3 backdrop-blur">
        <div className="relative">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search title, place or details"
            className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm outline-none focus:border-indigo-500"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm">🔍</span>
          {q ? (
            <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
              ✕
            </button>
          ) : null}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 hide-scroll">
          {["all", ...Object.keys(STATUS_META)].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`relative shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                statusFilter === s ? "bg-indigo-600 text-white shadow-md shadow-indigo-200" : "bg-white text-slate-600 shadow-sm"
              }`}
            >
              {s === "all" ? "All" : STATUS_META[s].label}
            </button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 hide-scroll">
          {["all", ...CATEGORIES.map((c) => c.key)].map((k) => (
            <button
              key={k}
              onClick={() => setCategoryFilter(k)}
              className={`shrink-0 rounded-full border px-3 py-1 text-[10px] font-semibold transition ${
                categoryFilter === k ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-500"
              }`}
            >
              {k === "all" ? "All categories" : `${catMeta(k).icon} ${catMeta(k).label}`}
            </button>
          ))}
        </div>
        {isAdmin ? (
          <div className="flex items-center gap-2 pt-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Sort</span>
            {[
              ["recent", "Newest"],
              ["priority", "Priority"],
              ["updated", "Last activity"],
            ].map(([k, label]) => (
              <button
                key={k}
                onClick={() => setSort(k)}
                className={`rounded-lg px-2 py-1 text-[10px] font-bold transition ${sort === k ? "bg-slate-900 text-white" : "bg-white text-slate-500 shadow-sm"}`}
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="space-y-3 px-4">
        {loading ? (
          <SkeletonCards n={5} />
        ) : rows.length === 0 ? (
          <Empty icon="🔎" title="No complaints found" text="Try clearing the search or switching filters." action={{ label: "Reset filters", onClick: () => { setQ(""); setStatusFilter("all"); setCategoryFilter("all"); } }} />
        ) : (
          <AnimatePresence initial={false}>
            {rows.map((c) => (
              <ComplaintCard key={c.id} c={c} onClick={() => onOpen(c.id)} showStudent={isAdmin} highlight={q} />
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function TabBar({
  tab,
  setTab,
  isAdmin,
  unread,
  onActivity,
}: {
  tab: Tab;
  setTab: (t: Tab) => void;
  isAdmin: boolean;
  unread: number;
  onActivity: () => void;
}) {
  const items: { key: Tab; icon: string; label: string }[] = [
    { key: "home", icon: "🏠", label: "Home" },
    { key: "list", icon: "📋", label: isAdmin ? "Queue" : "My issues" },
    { key: "new", icon: isAdmin ? "🔔" : "➕", label: isAdmin ? "Activity" : "Report" },
    { key: "profile", icon: "👤", label: "Profile" },
  ];

  return (
    <nav className="glass absolute inset-x-2 bottom-2 z-30 flex items-center justify-around rounded-3xl border border-white/60 px-1 py-1.5 shadow-[0_18px_40px_-20px_rgba(15,23,42,0.45)]">
      {items.map((it) => {
        const active = tab === it.key;
        const isReport = it.key === "new" && !isAdmin;
        return (
          <button
            key={it.key}
            onClick={() => (isAdmin && it.key === "new" ? onActivity() : setTab(it.key))}
            className="relative flex flex-1 flex-col items-center gap-0.5 py-1"
          >
            {isReport ? (
              <span className={`flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-base text-white shadow-lg shadow-indigo-300 ${active ? "scale-110" : ""} transition`}>
                ＋
              </span>
            ) : (
              <span className={`relative text-lg transition ${active ? "-translate-y-0.5 scale-110" : "opacity-55 grayscale"}`}>
                {it.icon}
                {it.key === "list" && isAdmin && unread > 0 ? (
                  <span className="absolute -right-1.5 -top-1 h-1.5 w-1.5 rounded-full bg-rose-500" />
                ) : null}
              </span>
            )}
            <span className={`text-[9px] font-bold transition ${active ? "text-indigo-700" : "text-slate-400"}`}>{it.label}</span>
            {active ? <motion.span layoutId="tab-underline" className="absolute -bottom-0.5 h-0.5 w-6 rounded-full bg-indigo-600" /> : null}
          </button>
        );
      })}
    </nav>
  );
}
