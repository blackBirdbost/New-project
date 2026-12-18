import { Route, Routes } from "react-router-dom";
import PublicLayout from "@/layouts/PublicLayout";
import StudentLayout from "@/layouts/StudentLayout";
import AdminLayout from "@/layouts/AdminLayout";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import PendingApproval from "@/pages/PendingApproval";
import NotFound from "@/pages/NotFound";
import StudentDashboard from "@/pages/student/StudentDashboard";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import StudentsPage from "@/pages/admin/StudentsPage";
import ComingSoon from "@/pages/ComingSoon";
import { studentNav, adminNav } from "@/config/navigation";
import { AuthProvider } from "@/modules/authentication/AuthContext";
import RequireAuth from "@/modules/authentication/RequireAuth";

// Admin pages that already have a real component; the rest show "Not built yet".
const builtAdminPaths = ["/admin", "/admin/students"];

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="pending" element={<PendingApproval />} />
        </Route>

        <Route element={<RequireAuth allow={["student"]} />}>
          <Route path="student" element={<StudentLayout />}>
            <Route index element={<StudentDashboard />} />
            {studentNav.filter((n) => n.to !== "/student").map((n) => (
              <Route key={n.to} path={n.to.replace("/student/", "")} element={<ComingSoon title={n.label} />} />
            ))}
          </Route>
        </Route>

        <Route element={<RequireAuth allow={["super_admin", "teacher"]} />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="students" element={<StudentsPage />} />
            {adminNav.filter((n) => !builtAdminPaths.includes(n.to)).map((n) => (
              <Route key={n.to} path={n.to.replace("/admin/", "")} element={<ComingSoon title={n.label} />} />
            ))}
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  );
}
