import { Route, Routes } from "react-router-dom";
import PublicLayout from "@/layouts/PublicLayout";
import StudentLayout from "@/layouts/StudentLayout";
import AdminLayout from "@/layouts/AdminLayout";
import Home from "@/pages/Home";
import AboutPage from "@/pages/About";
import StreamsPage from "@/pages/Streams";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import PendingApproval from "@/pages/PendingApproval";
import VerifyPage from "@/pages/VerifyPage";
import VerifyResultPage from "@/pages/VerifyResultPage";
import CertificatePage from "@/pages/CertificatePage";
import NotFound from "@/pages/NotFound";
import StudentDashboard from "@/pages/student/StudentDashboard";
import MySubjectsPage from "@/pages/student/MySubjectsPage";
import StudentResourcesPage from "@/pages/student/ResourcesPage";
import TrainingPage from "@/pages/student/TrainingPage";
import ExamPartsPage from "@/pages/student/ExamPartsPage";
import StudentExaminationsPage from "@/pages/student/ExaminationsPage";
import ExamAttemptPage from "@/pages/student/ExamAttemptPage";
import StudentResultsPage from "@/pages/student/ResultsPage";
import ExamReviewPage from "@/pages/student/ExamReviewPage";
import StudentCertificatesPage from "@/pages/student/CertificatesPage";
import ProgressPage from "@/pages/student/ProgressPage";
import ProfilePage from "@/pages/student/ProfilePage";
import StudentAnnouncementsPage from "@/pages/student/AnnouncementsPage";
import MockExamListPage from "@/pages/student/MockExamListPage";
import MockExamPage from "@/pages/student/MockExamPage";
import OfficialResultsPage from "@/pages/student/OfficialResultsPage";
import MyCertificatesPage from "@/pages/student/MyCertificatesPage";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import StudentsPage from "@/pages/admin/StudentsPage";
import TeachersPage from "@/pages/admin/TeachersPage";
import RolesPage from "@/pages/admin/RolesPage";
import GradesPage from "@/pages/admin/GradesPage";
import SubjectsPage from "@/pages/admin/SubjectsPage";
import ChaptersPage from "@/pages/admin/ChaptersPage";
import QuestionsPage from "@/pages/admin/QuestionsPage";
import QuestionFormPage from "@/pages/admin/QuestionFormPage";
import ImportPage from "@/pages/admin/ImportPage";
import ResourcesPage from "@/pages/admin/ResourcesPage";
import ExaminationsPage from "@/pages/admin/ExaminationsPage";
import ExamFormPage from "@/pages/admin/ExamFormPage";
import ResultsPage from "@/pages/admin/ResultsPage";
import GradingPage from "@/pages/admin/GradingPage";
import AdminCertificatesPage from "@/pages/admin/CertificatesPage";
import PartsPage from "@/pages/admin/PartsPage";
import TrainingAdminPage from "@/pages/admin/TrainingAdminPage";
import AnalyticsPage from "@/pages/admin/AnalyticsPage";
import SettingsPage from "@/pages/admin/SettingsPage";
import AuditPage from "@/pages/admin/AuditPage";
import AnnouncementsPage from "@/pages/admin/AnnouncementsPage";
import MockExamAdminPage from "@/pages/admin/MockExamAdminPage";
import ResultsCertificatesPage from "@/pages/admin/ResultsCertificatesPage";
import CumulativeResultsPage from "@/pages/admin/CumulativeResultsPage";
import ComingSoon from "@/pages/ComingSoon";
import { studentNav, adminNav } from "@/config/navigation";
import { AuthProvider } from "@/modules/authentication/AuthContext";
import RequireAuth from "@/modules/authentication/RequireAuth";

// Pages that already have a real component; the rest show "Not built yet".
const builtStudentPaths = [
  "/student", "/student/subjects", "/student/resources", "/student/training",
  "/student/exam-parts", "/student/examinations", "/student/results",
  "/student/certificates", "/student/progress", "/student/profile",
  "/student/announcements", "/student/mock-exams",
  "/student/official-results", "/student/my-certificates",
];
const builtAdminPaths = [
  "/admin", "/admin/students", "/admin/teachers", "/admin/roles", "/admin/grades", "/admin/subjects",
  "/admin/chapters", "/admin/questions", "/admin/import", "/admin/training", "/admin/resources",
  "/admin/examinations", "/admin/results", "/admin/grading", "/admin/certificates", "/admin/parts",
  "/admin/analytics", "/admin/settings", "/admin/audit", "/admin/announcements", "/admin/mock-exams",
  "/admin/results-certificates", "/admin/cumulative-results",
];

// Only menu entries that belong to each area become routes.
const studentPlaceholders = studentNav.filter(
  (n) => n.to.startsWith("/student/") && !builtStudentPaths.includes(n.to)
);
const adminPlaceholders = adminNav.filter(
  (n) => n.to.startsWith("/admin/") && !builtAdminPaths.includes(n.to)
);

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="streams" element={<StreamsPage />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="pending" element={<PendingApproval />} />
          <Route path="verify" element={<VerifyPage />} />
          <Route path="verify/:code" element={<VerifyPage />} />
          <Route path="verify-result/:code" element={<VerifyResultPage />} />
        </Route>

        <Route element={<RequireAuth allow={["student"]} />}>
          <Route path="student" element={<StudentLayout />}>
            <Route index element={<StudentDashboard />} />
            <Route path="subjects" element={<MySubjectsPage />} />
            <Route path="resources" element={<StudentResourcesPage />} />
            <Route path="training" element={<TrainingPage />} />
            <Route path="exam-parts" element={<ExamPartsPage />} />
            <Route path="examinations" element={<StudentExaminationsPage />} />
            <Route path="examinations/attempt/:attemptId" element={<ExamAttemptPage />} />
            <Route path="mock-exams" element={<MockExamListPage />} />
            <Route path="mock-exams/:mockId" element={<MockExamPage />} />
            <Route path="results" element={<StudentResultsPage />} />
            <Route path="results/:attemptId" element={<ExamReviewPage />} />
            <Route path="official-results" element={<OfficialResultsPage />} />
            <Route path="my-certificates" element={<MyCertificatesPage />} />
            <Route path="certificates" element={<StudentCertificatesPage />} />
            <Route path="progress" element={<ProgressPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="announcements" element={<StudentAnnouncementsPage />} />
            <Route path="certificates/:id" element={<CertificatePage />} />
            {studentPlaceholders.map((n) => (
              <Route key={n.to} path={n.to.replace("/student/", "")} element={<ComingSoon title={n.label} />} />
            ))}
          </Route>
        </Route>

        <Route element={<RequireAuth allow={["super_admin", "teacher"]} />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="students" element={<StudentsPage />} />
            <Route path="teachers" element={<TeachersPage />} />
            <Route path="roles" element={<RolesPage />} />
            <Route path="grades" element={<GradesPage />} />
            <Route path="subjects" element={<SubjectsPage />} />
            <Route path="subjects/:offeringId" element={<ChaptersPage />} />
            <Route path="chapters" element={<SubjectsPage />} />
            <Route path="questions" element={<QuestionsPage />} />
            <Route path="questions/new" element={<QuestionFormPage />} />
            <Route path="questions/:questionId" element={<QuestionFormPage />} />
            <Route path="import" element={<ImportPage />} />
            <Route path="training" element={<TrainingAdminPage />} />
            <Route path="resources" element={<ResourcesPage />} />
            <Route path="examinations" element={<ExaminationsPage />} />
            <Route path="examinations/new" element={<ExamFormPage />} />
            <Route path="examinations/:examId" element={<ExamFormPage />} />
            <Route path="mock-exams" element={<MockExamAdminPage />} />
            <Route path="results" element={<ResultsPage />} />
            <Route path="results-certificates" element={<ResultsCertificatesPage />} />
            <Route path="cumulative-results" element={<CumulativeResultsPage />} />
            <Route path="grading" element={<GradingPage />} />
            <Route path="certificates" element={<AdminCertificatesPage />} />
            <Route path="parts" element={<PartsPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="audit" element={<AuditPage />} />
            <Route path="announcements" element={<AnnouncementsPage />} />
            <Route path="certificates/:id" element={<CertificatePage />} />
            {adminPlaceholders.map((n) => (
              <Route key={n.to} path={n.to.replace("/admin/", "")} element={<ComingSoon title={n.label} />} />
            ))}
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </AuthProvider>
  );
}
