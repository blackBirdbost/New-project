export type AppRole = "super_admin" | "teacher" | "student";
export type AccountStatus = "pending" | "approved" | "rejected" | "suspended";

// Where each role lands after login
export function homePathFor(roles: AppRole[]): string {
  return roles.includes("super_admin") || roles.includes("teacher") ? "/admin" : "/student";
}
