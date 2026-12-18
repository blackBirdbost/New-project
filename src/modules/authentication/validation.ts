export interface RegisterForm {
  fullName: string;
  email: string;
  phone: string;
  gender: string;
  studentId: string;
  schoolName: string;
  grade: string;
  stream: string;
  password: string;
  confirmPassword: string;
}

export type FormErrors = Partial<Record<keyof RegisterForm, string>>;

export const emptyForm: RegisterForm = {
  fullName: "", email: "", phone: "", gender: "", studentId: "", schoolName: "",
  grade: "", stream: "", password: "", confirmPassword: "",
};

export const normalizePhone = (v: string) => v.replace(/[\s-]/g, "");

// These rules match the checks in the database function handle_new_user.
export function validateRegistration(f: RegisterForm): FormErrors {
  const e: FormErrors = {};
  const name = f.fullName.trim();
  if (name.length < 2 || /^[0-9\s]+$/.test(name)) e.fullName = "Enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = "Enter a valid email address.";
  if (!/^\+?[0-9]{9,15}$/.test(normalizePhone(f.phone.trim()))) e.phone = "Enter a phone number with 9 to 15 digits.";
  if (f.gender !== "male" && f.gender !== "female") e.gender = "Select your gender.";
  if (!/^[A-Za-z0-9/-]{4,20}$/.test(f.studentId.trim())) e.studentId = "Use 4 to 20 letters, numbers, / or -.";
  if (f.schoolName.trim().length < 2) e.schoolName = "Enter your school name.";
  if (!["9", "10", "11", "12"].includes(f.grade)) e.grade = "Select your grade.";
  if (["11", "12"].includes(f.grade) && !["social_science", "natural_science"].includes(f.stream)) {
    e.stream = "Select your stream.";
  }
  if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/[0-9]/.test(f.password)) {
    e.password = "Use at least 8 characters with a letter and a number.";
  }
  if (f.confirmPassword !== f.password) e.confirmPassword = "Passwords do not match.";
  return e;
}
