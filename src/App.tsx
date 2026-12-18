import { Route, Routes } from "react-router-dom";
import PublicLayout from "@/layouts/PublicLayout";
import StudentLayout from "@/layouts/StudentLayout";
import AdminLayout from "@/layouts/AdminLayout";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import NotFound from "@/pages/NotFound";
import StudentDashboard from "@/pages/student/StudentDashboard";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import ComingSoon from "@/pages/ComingSoon";
import { studentNav, adminNav } from "@/config/navigation";

// NOTE: Phase 5 will wrap /student/* and /admin/* in role-based route guards.
export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
      </Route>

      <Route path="student" element={<StudentLayout />}>
        <Route index element={<StudentDashboard />} />
        {studentNav.filter((n) => n.to !== "/student").map((n) => (
          <Route key={n.to} path={n.to.replace("/student/", "")} element={<ComingSoon title={n.label} />} />
        ))}
      </Route>

      <Route path="admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        {adminNav.filter((n) => n.to !== "/admin").map((n) => (
          <Route key={n.to} path={n.to.replace("/admin/", "")} element={<ComingSoon title={n.label} />} />
        ))}
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
