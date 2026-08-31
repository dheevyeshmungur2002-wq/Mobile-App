"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { DEMO_ACCOUNTS, DEPARTMENTS } from "@/lib/constants";
import { SessionUser } from "@/lib/types";
import {
  firstError,
  passwordChecklist,
  passwordStrength,
  validateAdminCode,
  validateConfirm,
  validateDepartment,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
  validateResetCode,
  validateStudentId,
} from "@/lib/validation";
import { FieldError, Label, inputClass } from "@/components/ui";

type Mode = "login" | "register" | "forgot";
type Role = "student" | "admin";

const REMEMBER_KEY = "campusfix_remember";

export default function Auth({ onLogin }: { onLogin: (u: SessionUser) => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [role, setRole] = useState<Role>("student");
  const [step, setStep] = useState<1 | 2>(1);
  const [issuedCode, setIssuedCode] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [studentId, setStudentId] = useState("");
  const [phone, setPhone] = useState("");
  const [adminCode, setAdminCode] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [shake, setShake] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) {
      setEmail(saved);
      setMode("login");
    }
  }, []);

  const strength = useMemo(() => passwordStrength(password), [password]);
  const checklist = useMemo(() => passwordChecklist(password), [password]);

  const fieldErrors: Record<string, string | null> = {
    name: mode === "register" ? validateName(name) : null,
    email: validateEmail(email),
    password: mode === "forgot" && step === 2 ? validatePassword(password, "register") : validatePassword(password, mode === "login" ? "login" : "register"),
    confirm: mode === "register" || (mode === "forgot" && step === 2) ? validateConfirm(password, confirm) : null,
    department: mode === "register" ? validateDepartment(department, role) : null,
    studentId: mode === "register" ? validateStudentId(studentId, role) : null,
    phone: mode === "register" ? validatePhone(phone) : null,
    adminCode: mode === "register" ? validateAdminCode(adminCode, role) : null,
    identifier: mode === "forgot" && step === 1 ? (identifier.trim().length < 3 ? "Enter your student ID or access code" : null) : null,
    resetCode: mode === "forgot" && step === 2 ? validateResetCode(resetCode) : null,
  };

  const activeKeys =
    mode === "login"
      ? ["email", "password"]
      : mode === "register"
        ? ["name", "email", "password", "confirm", "studentId", "department", "phone", "adminCode"]
        : step === 1
          ? ["email", "identifier"]
          : ["resetCode", "password", "confirm"];

  const invalidCount = activeKeys.filter((k) => fieldErrors[k]).length;

  function show(key: string) {
    return touched[key] ? fieldErrors[key] ?? undefined : undefined;
  }

  function bump() {
    setShake(true);
    setTimeout(() => setShake(false), 420);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(Object.fromEntries(activeKeys.map((k) => [k, true])));
    const blocking = activeKeys.map((k) => fieldErrors[k]).find(Boolean);
    if (blocking) {
      setFormError(blocking);
      bump();
      return;
    }

    setLoading(true);
    setFormError("");
    try {
      if (mode === "forgot" && step === 1) {
        const res = await fetch("/api/auth/reset", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ step: "request", email, identifier }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Verification failed");
        if (data.code) setIssuedCode(data.code);
        setStep(2);
        return;
      }

      if (mode === "forgot" && step === 2) {
        const res = await fetch("/api/auth/reset", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ step: "confirm", email, code: resetCode, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not reset password");
        setMode("login");
        setStep(1);
        setPassword("");
        setConfirm("");
        setResetCode("");
        setFormError("");
        return;
      }

      const path = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, confirm, role, department, studentId, phone, adminCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Unable to continue");

      if (remember) localStorage.setItem(REMEMBER_KEY, data.user.email);
      else localStorage.removeItem(REMEMBER_KEY);
      onLogin(data.user);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Network error. Please try again.");
      bump();
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(kind: Role) {
    setMode("login");
    setStep(1);
    setRole(kind);
    setEmail(kind === "admin" ? DEMO_ACCOUNTS.admin.email : DEMO_ACCOUNTS.student.email);
    setPassword(kind === "admin" ? DEMO_ACCOUNTS.admin.password : DEMO_ACCOUNTS.student.password);
    setTouched({});
    setFormError("");
  }

  function switchMode(m: Mode) {
    setMode(m);
    setStep(1);
    setFormError("");
    setTouched({});
  }

  return (
    <div className="relative flex h-full flex-col overflow-y-auto hide-scroll">
      <div className="relative h-56 shrink-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/campus-hero.jpg" alt="" className="absolute inset-0 h-full w-full scale-105 object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/50 via-indigo-900/45 to-slate-50" />
        <div className="anim-float pointer-events-none absolute -left-8 top-10 h-28 w-28 rounded-full bg-indigo-300/30 blur-2xl" />
        <div className="anim-float-slow pointer-events-none absolute right-0 top-0 h-24 w-24 rounded-full bg-fuchsia-300/25 blur-2xl" />
        <div className="relative z-10 px-6 pt-14">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 overflow-hidden rounded-2xl shadow-xl ring-2 ring-white/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/app-icon.png" alt="" className="h-full w-full object-cover" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-indigo-100">Smart campus desk</p>
              <h1 className="text-2xl font-extrabold tracking-tight text-white text-shadow-soft">CampusFix</h1>
            </div>
          </div>
          <p className="mt-3 max-w-[24ch] text-xs leading-relaxed text-indigo-50/90">
            One place to report campus issues and follow them through to resolution.
          </p>
        </div>
      </div>

      <motion.form
        onSubmit={submit}
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 150, damping: 18 }}
        className={`relative -mt-9 flex-1 rounded-t-[32px] bg-white px-5 pb-10 pt-5 shadow-[0_-14px_44px_rgba(15,23,42,0.14)] ${
          shake ? "anim-shake" : ""
        }`}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
              {mode === "login" ? "Welcome back" : mode === "register" ? "Create your account" : "Reset password"}
            </h2>
            <p className="text-[11px] text-slate-500">
              {mode === "login"
                ? "Sign in with your campus credentials"
                : mode === "register"
                  ? "Verified access for students and staff"
                  : step === 1
                    ? "Verify your identity to continue"
                    : "Enter the code we issued"}
            </p>
          </div>
          {mode !== "login" ? (
            <button type="button" onClick={() => switchMode("login")} className="text-[11px] font-bold text-indigo-600">
              Cancel
            </button>
          ) : null}
        </div>

        {mode !== "forgot" ? (
          <div className="mb-4 grid grid-cols-2 rounded-2xl bg-slate-100 p-1">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m)}
                className={`rounded-xl py-2.5 text-sm font-bold transition ${
                  mode === m ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500"
                }`}
              >
                {m === "login" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>
        ) : (
          <div className="mb-4 flex items-center gap-2">
            {[1, 2].map((s) => (
              <div key={s} className="flex flex-1 items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                    step === s ? "bg-indigo-600 text-white" : step > s ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"
                  }`}
                >
                  {step > s ? "✓" : s}
                </span>
                <span className="flex-1 text-[11px] font-bold text-slate-500">{s === 1 ? "Verify" : "New password"}</span>
              </div>
            ))}
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={`${mode}-${step}-${role}`}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="space-y-3"
          >
            {mode === "register" ? (
              <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
                {(["student", "admin"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-xl py-2 text-xs font-bold ${role === r ? "bg-indigo-600 text-white shadow" : "text-slate-500"}`}
                  >
                    {r === "admin" ? "Management" : "Student"}
                  </button>
                ))}
              </div>
            ) : null}

            {mode === "register" ? (
              <Field
                label="Full name"
                error={show("name")}
                value={name}
                onChange={setName}
                onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                placeholder="Ayesha Khan"
                autoComplete="name"
              />
            ) : null}

            <Field
              label="Campus email"
              error={show("email")}
              value={email}
              onChange={setEmail}
              onBlur={() => setTouched((t) => ({ ...t, email: true }))}
              placeholder="you@campus.edu"
              type="email"
              autoComplete="email"
            />

            {mode === "register" && role === "student" ? (
              <div className="grid grid-cols-2 gap-2">
                <Field
                  label="Student ID"
                  error={show("studentId")}
                  value={studentId}
                  onChange={setStudentId}
                  onBlur={() => setTouched((t) => ({ ...t, studentId: true }))}
                  placeholder="CS-24018"
                />
                <label className="block">
                  <Label>Department</Label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className={inputClass(show("department"))}
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </label>
              </div>
            ) : null}

            {mode === "register" ? (
              <Field
                label="Phone (optional)"
                error={show("phone")}
                value={phone}
                onChange={setPhone}
                onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                placeholder="+92 300 0000000"
              />
            ) : null}

            {mode === "register" && role === "admin" ? (
              <Field
                label="Management access code"
                error={show("adminCode")}
                value={adminCode}
                onChange={setAdminCode}
                onBlur={() => setTouched((t) => ({ ...t, adminCode: true }))}
                placeholder="CAMPUS-ADMIN"
              />
            ) : null}

            {mode === "forgot" && step === 1 ? (
              <Field
                label={role === "admin" ? "Management access code" : "Student ID on record"}
                error={show("identifier")}
                value={identifier}
                onChange={setIdentifier}
                onBlur={() => setTouched((t) => ({ ...t, identifier: true }))}
                placeholder={role === "admin" ? "CAMPUS-ADMIN" : "CS-24018"}
              />
            ) : null}

            {mode === "forgot" && step === 2 ? (
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3">
                <p className="text-[11px] font-semibold text-indigo-800">One-time code sent to {email}</p>
                {issuedCode ? (
                  <p className="mt-1 text-[11px] text-indigo-600">
                    Demo mode — your code is <b className="tracking-widest">{issuedCode}</b>
                  </p>
                ) : null}
                <div className="mt-2">
                  <Field
                    label="Verification code"
                    error={show("resetCode")}
                    value={resetCode}
                    onChange={(v) => setResetCode(v.toUpperCase())}
                    onBlur={() => setTouched((t) => ({ ...t, resetCode: true }))}
                    placeholder="ABC123"
                  />
                </div>
              </div>
            ) : null}

            {(mode === "login" || mode === "register" || (mode === "forgot" && step === 2)) && (
              <label className="block">
                <Label>{mode === "forgot" ? "New password" : "Password"}</Label>
                <div className="relative">
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                    onKeyUp={(e) => setCapsOn(e.getModifierState?.("CapsLock") ?? false)}
                    type={showPw ? "text" : "password"}
                    className={`${inputClass(show("password"))} pr-16`}
                    placeholder={mode === "register" || mode === "forgot" ? "Min 8 chars, A-z, 0-9, symbol" : "Enter password"}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-indigo-600"
                  >
                    {showPw ? "Hide" : "Show"}
                  </button>
                </div>
                <FieldError message={show("password")} />
                {capsOn ? <p className="mt-1 text-[10px] font-bold text-amber-600">Caps Lock is on</p> : null}

                {(mode === "register" || mode === "forgot") && password ? (
                  <div className="mt-2 rounded-2xl bg-slate-50 p-3">
                    <div className="mb-2 flex items-center justify-between text-[10px] font-bold text-slate-500">
                      <span>Password strength</span>
                      <span
                        className={
                          strength.score >= 4 ? "text-emerald-600" : strength.score >= 3 ? "text-amber-600" : "text-rose-600"
                        }
                      >
                        {strength.label}
                      </span>
                    </div>
                    <div className="mb-2 flex gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <motion.span
                          key={i}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          className={`h-1 flex-1 origin-left rounded-full ${
                            i < strength.score
                              ? strength.score < 3
                                ? "bg-rose-400"
                                : strength.score < 4
                                  ? "bg-amber-400"
                                  : "bg-emerald-500"
                              : "bg-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                    <ul className="grid grid-cols-2 gap-1">
                      {checklist.map((c) => (
                        <li key={c.label} className={`flex items-center gap-1 text-[10px] font-semibold ${c.ok ? "text-emerald-600" : "text-slate-400"}`}>
                          <span>{c.ok ? "✓" : "○"}</span>
                          {c.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </label>
            )}

            {mode === "register" || (mode === "forgot" && step === 2) ? (
              <Field
                label="Confirm password"
                error={show("confirm")}
                value={confirm}
                onChange={setConfirm}
                onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
                placeholder="Re-enter password"
                type={showPw ? "text" : "password"}
              />
            ) : null}
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {formError ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="mt-3 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-600">
                <span>⚠️</span>
                <span>{formError}</span>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {mode === "login" ? (
          <div className="mt-4 flex items-center justify-between">
            <button type="button" onClick={() => setRemember((v) => !v)} className="flex items-center gap-2 text-[11px] font-semibold text-slate-600">
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-[5px] border text-[9px] text-white transition ${
                  remember ? "border-indigo-600 bg-indigo-600" : "border-slate-300 bg-white"
                }`}
              >
                {remember ? "✓" : ""}
              </span>
              Remember me
            </button>
            <button type="button" onClick={() => switchMode("forgot")} className="text-[11px] font-bold text-indigo-600">
              Forgot password?
            </button>
          </div>
        ) : null}

        <button
          disabled={loading}
          className="press mt-4 w-full rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200/70 transition active:scale-[0.98] disabled:opacity-60"
        >
          {loading
            ? "Please wait…"
            : mode === "login"
              ? "Sign in securely"
              : mode === "register"
                ? "Create my account"
                : step === 1
                  ? "Verify identity"
                  : "Update password"}
        </button>

        {mode === "login" && invalidCount > 0 && Object.keys(touched).length ? (
          <p className="mt-2 text-center text-[10px] font-semibold text-rose-500">
            {invalidCount} field{invalidCount > 1 ? "s" : ""} need attention
          </p>
        ) : null}

        <div className="mt-5">
          <div className="mb-3 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-slate-400">Quick demo access</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo("student")}
              className="press rounded-2xl border border-slate-200 bg-slate-50 py-3 text-[11px] font-bold text-slate-600 transition active:scale-95"
            >
              🎓 Student demo
            </button>
            <button
              type="button"
              onClick={() => fillDemo("admin")}
              className="press rounded-2xl border border-slate-200 bg-slate-50 py-3 text-[11px] font-bold text-slate-600 transition active:scale-95"
            >
              🛠️ Admin demo
            </button>
          </div>
          <p className="mt-2 text-center text-[10px] leading-relaxed text-slate-400">
            student@campus.edu · Student@123 &nbsp;|&nbsp; admin@campus.edu · Admin@123
          </p>
        </div>
      </motion.form>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  onBlur,
  error,
  placeholder,
  type = "text",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onBlur: () => void;
  error?: string;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <Label>{label}</Label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={inputClass(error)}
      />
      <FieldError message={error} />
    </label>
  );
}
