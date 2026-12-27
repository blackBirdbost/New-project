import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "./AuthShell";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Field from "@/components/ui/Field";
import CurvedWelcome from "@/components/public/CurvedWelcome";
import FounderCard from "@/components/public/FounderCard";
import FormFrame from "@/components/public/FormFrame";
import { supabase } from "@/integrations/supabase/client";
import { emptyForm, normalizePhone, validateRegistration, type FormErrors, type RegisterForm } from "@/modules/authentication/validation";

const formInput =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-[#059669] focus:ring-4 focus:ring-emerald-500/20";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState<RegisterForm>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  const set = (key: keyof RegisterForm) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = e.target.value;
    setForm((f) => ({
      ...f,
      [key]: value,
      ...(key === "grade" && (value === "9" || value === "10") ? { stream: "" } : {}),
    }));
  };

  const needsStream = form.grade === "11" || form.grade === "12";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const found = validateRegistration(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim().toLowerCase(),
      password: form.password,
      options: {
        data: {
          full_name: form.fullName.trim(),
          phone: normalizePhone(form.phone.trim()),
          gender: form.gender,
          student_id: form.studentId.trim(),
          school_name: form.schoolName.trim(),
          grade: Number(form.grade),
          stream: needsStream ? form.stream : null,
        },
      },
    });
    setSubmitting(false);

    if (error) {
      setServerError("Registration failed. This email or student ID may already be registered. Check your details and try again.");
      return;
    }
    if (data.session) navigate("/pending", { replace: true });
    else setCheckEmail(true);
  };

  if (checkEmail) {
    return (
      <AuthShell title="Check your email" intro="We sent you a confirmation link.">
        <EmptyState
          title="Confirm your email"
          description="Open the link in the email, then log in. An administrator must approve your account before you can use the platform."
          action={<Button to="/login">Go to log in</Button>}
        />
      </AuthShell>
    );
  }

  return (
    <div className="space-y-2 bg-[#f8fafc] pb-10">
      <CurvedWelcome />

      <FormFrame>
        <AuthShell title="Create your account" intro="An administrator must approve your registration before you can log in.">
          <form className="space-y-4" onSubmit={submit} noValidate>
            <Field label="Full name" error={errors.fullName}>
              <input value={form.fullName} onChange={set("fullName")} autoComplete="name" className={formInput} />
            </Field>
            <Field label="Email" error={errors.email}>
              <input type="email" value={form.email} onChange={set("email")} autoComplete="email" className={formInput} />
            </Field>
            <Field label="Phone number" error={errors.phone}>
              <input type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" className={formInput} />
            </Field>
            <Field label="Gender" error={errors.gender}>
              <select value={form.gender} onChange={set("gender")} className={formInput}>
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </Field>
            <Field label="Student ID" error={errors.studentId}>
              <input value={form.studentId} onChange={set("studentId")} className={formInput} />
            </Field>
            <Field label="School name" error={errors.schoolName}>
              <input value={form.schoolName} onChange={set("schoolName")} className={formInput} />
            </Field>
            <Field label="Current grade" error={errors.grade}>
              <select value={form.grade} onChange={set("grade")} className={formInput}>
                <option value="">Select</option>
                {[9, 10, 11, 12].map((g) => (
                  <option key={g} value={g}>Grade {g}</option>
                ))}
              </select>
            </Field>
            {needsStream && (
              <Field label="Stream" error={errors.stream}>
                <select value={form.stream} onChange={set("stream")} className={formInput}>
                  <option value="">Select</option>
                  <option value="social_science">Social Science</option>
                  <option value="natural_science">Natural Science</option>
                </select>
              </Field>
            )}
            <Field label="Password" error={errors.password}>
              <input type="password" value={form.password} onChange={set("password")} autoComplete="new-password" className={formInput} />
            </Field>
            <Field label="Confirm password" error={errors.confirmPassword}>
              <input type="password" value={form.confirmPassword} onChange={set("confirmPassword")} autoComplete="new-password" className={formInput} />
            </Field>

            {serverError && <p role="alert" className="text-sm text-bad">{serverError}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#064e3b] px-4 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[#059669] disabled:opacity-60"
            >
              {submitting ? "Creating account…" : "Create account"}
            </button>

            <p className="text-center text-sm text-slate-500">
              Already registered?{" "}
              <Link to="/login" className="font-semibold text-[#059669] hover:underline">Log in</Link>
            </p>
          </form>
        </AuthShell>
      </FormFrame>

      <FounderCard />
    </div>
  );
}
