export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email: string): string | null {
  const v = email.trim().toLowerCase();
  if (!v) return "Email is required";
  if (v.length > 80) return "Email is too long";
  if (!EMAIL_RE.test(v)) return "Enter a valid email address";
  return null;
}

export function validatePassword(password: string, mode: "login" | "register" | "reset"): string | null {
  if (!password) return "Password is required";
  if (mode === "login") {
    if (password.length < 6) return "Password must be at least 6 characters";
    return null;
  }
  if (password.length < 8) return "Use at least 8 characters";
  if (!/[A-Z]/.test(password)) return "Include one uppercase letter";
  if (!/[a-z]/.test(password)) return "Include one lowercase letter";
  if (!/[0-9]/.test(password)) return "Include at least one number";
  if (!/[^A-Za-z0-9]/.test(password)) return "Include one special character";
  return null;
}

export function passwordChecklist(password: string) {
  return [
    { label: "8+ characters", ok: password.length >= 8 },
    { label: "Upper & lowercase", ok: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: "One number", ok: /[0-9]/.test(password) },
    { label: "One symbol", ok: /[^A-Za-z0-9]/.test(password) },
  ];
}

export function passwordStrength(password: string): { score: number; label: string } {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  const labels = ["Too weak", "Weak", "Fair", "Good", "Strong", "Excellent"];
  return { score, label: labels[Math.min(score, 5)] };
}

export function validateName(name: string): string | null {
  const v = name.trim();
  if (!v) return "Full name is required";
  if (v.length < 2) return "Name is too short";
  if (v.length > 60) return "Name is too long";
  if (!/^[A-Za-z][A-Za-z .'-]*$/.test(v)) return "Use letters only";
  return null;
}

export function validateStudentId(id: string, role: string): string | null {
  if (role !== "student") return null;
  const v = id.trim().toUpperCase();
  if (!v) return "Student ID is required";
  if (v.length < 4 || v.length > 16) return "Student ID looks invalid";
  if (!/^[A-Z]{2,4}-?\d{3,10}$/.test(v.replace(/\s/g, ""))) return "Use a format like CS-24018";
  return null;
}

export function validateDepartment(dept: string, role: string): string | null {
  if (role === "admin") return null;
  if (!dept.trim()) return "Select your department";
  return null;
}

export function validatePhone(phone: string): string | null {
  const v = phone.trim();
  if (!v) return null;
  if (!/^\+?[0-9][0-9\s-]{8,16}$/.test(v)) return "Enter a valid phone number";
  return null;
}

export function validateAdminCode(code: string, role: string): string | null {
  if (role !== "admin") return null;
  if (code.trim().toUpperCase() !== "CAMPUS-ADMIN") return "Invalid management access code";
  return null;
}

export function validateConfirm(password: string, confirm: string): string | null {
  if (!confirm) return "Confirm your password";
  if (password !== confirm) return "Passwords do not match";
  return null;
}

export function validateResetCode(code: string): string | null {
  const v = code.trim().toUpperCase();
  if (!v) return "Verification code is required";
  if (!/^[A-Z0-9]{6}$/.test(v)) return "Code is 6 characters";
  return null;
}

export type ComplaintInput = {
  title: string;
  description: string;
  category: string;
  location: string;
  priority: string;
};

export function validateComplaint(data: ComplaintInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const title = data.title.trim();
  const description = data.description.trim();
  const location = data.location.trim();

  if (!title) errors.title = "Title is required";
  else if (title.length < 8) errors.title = "Use at least 8 characters";
  else if (title.length > 80) errors.title = "Keep the title under 80 characters";

  if (!description) errors.description = "Description is required";
  else if (description.length < 20) errors.description = "Add more detail (20+ characters)";
  else if (description.length > 600) errors.description = "Keep it under 600 characters";

  if (!data.category) errors.category = "Pick a category";
  if (!location) errors.location = "Location is required";
  else if (location.length < 3) errors.location = "Enter a more specific location";

  if (!["low", "medium", "high", "urgent"].includes(data.priority)) {
    errors.priority = "Select a priority";
  }

  return errors;
}

export function validateRating(rating: number): string | null {
  if (!rating || rating < 1 || rating > 5) return "Pick a rating from 1 to 5";
  return null;
}

export function firstError(errors: Record<string, string | null | undefined>): string | null {
  return Object.values(errors).find((v): v is string => Boolean(v)) ?? null;
}

/** SLA window per priority, in hours – used to flag overdue tickets. */
export const SLA_HOURS: Record<string, number> = { urgent: 4, high: 12, medium: 48, low: 96 };

export function slaState(input: { priority: string; status: string; createdAt: string | Date }) {
  if (input.status === "resolved" || input.status === "rejected") return null;
  const window = SLA_HOURS[input.priority] ?? 48;
  const hours = (Date.now() - new Date(input.createdAt).getTime()) / 3_600_000;
  if (hours > window) return { overdue: true, label: "Overdue" };
  if (hours > window * 0.6) return { overdue: false, label: "Due soon" };
  return { overdue: false, label: "On track" };
}
