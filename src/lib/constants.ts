export const CATEGORIES = [
  { key: "hostel", label: "Hostel", icon: "🛏️", tint: "from-indigo-500 to-blue-500" },
  { key: "electrical", label: "Electrical", icon: "💡", tint: "from-amber-500 to-orange-500" },
  { key: "plumbing", label: "Plumbing", icon: "🚰", tint: "from-cyan-500 to-sky-500" },
  { key: "internet", label: "Internet / IT", icon: "📶", tint: "from-violet-500 to-purple-500" },
  { key: "cleanliness", label: "Cleanliness", icon: "🧹", tint: "from-emerald-500 to-teal-500" },
  { key: "cafeteria", label: "Cafeteria", icon: "🍽️", tint: "from-rose-500 to-pink-500" },
  { key: "classroom", label: "Classroom", icon: "🏫", tint: "from-blue-500 to-indigo-500" },
  { key: "security", label: "Security", icon: "🛡️", tint: "from-slate-600 to-slate-800" },
  { key: "other", label: "Other", icon: "📌", tint: "from-fuchsia-500 to-violet-500" },
] as const;

export const DEPARTMENTS = [
  "Computer Science",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Business Administration",
  "Life Sciences",
  "Arts & Humanities",
  "Facilities Management",
];

export const STATUSES = ["pending", "in_progress", "resolved", "rejected"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_META: Record<string, { label: string; cls: string; dot: string; bar: string }> = {
  pending: { label: "Pending", cls: "bg-amber-100 text-amber-700", dot: "bg-amber-500", bar: "bg-amber-400" },
  in_progress: { label: "In Progress", cls: "bg-sky-100 text-sky-700", dot: "bg-sky-500", bar: "bg-sky-400" },
  resolved: { label: "Resolved", cls: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500", bar: "bg-emerald-400" },
  rejected: { label: "Rejected", cls: "bg-rose-100 text-rose-700", dot: "bg-rose-500", bar: "bg-rose-400" },
};

export const STATUS_FLOW: Record<string, number> = { pending: 1, in_progress: 2, resolved: 3, rejected: 3 };

export const PRIORITY_META: Record<string, { label: string; cls: string; rank: number }> = {
  low: { label: "Low", cls: "bg-slate-100 text-slate-600", rank: 1 },
  medium: { label: "Medium", cls: "bg-indigo-100 text-indigo-700", rank: 2 },
  high: { label: "High", cls: "bg-orange-100 text-orange-700", rank: 3 },
  urgent: { label: "Urgent", cls: "bg-rose-100 text-rose-700", rank: 4 },
};

export const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

export const DEMO_ACCOUNTS = {
  student: { email: "student@campus.edu", password: "Student@123" },
  admin: { email: "admin@campus.edu", password: "Admin@123" },
};

export function catMeta(key: string) {
  return CATEGORIES.find((c) => c.key === key) ?? { key, label: key, icon: "📌", tint: "from-slate-500 to-slate-700" };
}

export function timeAgo(d: string | Date) {
  const t = typeof d === "string" ? new Date(d) : d;
  const s = Math.floor((Date.now() - t.getTime()) / 1000);
  if (Number.isNaN(s)) return "";
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return t.toLocaleDateString();
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}
