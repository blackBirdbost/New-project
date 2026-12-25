import {
  LayoutDashboard, BookOpen, Dumbbell, ClipboardCheck, ClipboardList, BarChart3, FileText, TrendingUp, Award, UserRound,
  Users, GraduationCap, ShieldCheck, Layers, Library, ListChecks, Upload, FolderOpen, Timer, Trophy, ScrollText, Settings,
  Megaphone, type LucideIcon,
} from "lucide-react";

export interface NavItem { label: string; to: string; icon: LucideIcon }

export const studentNav: NavItem[] = [
  { label: "Dashboard", to: "/student", icon: LayoutDashboard },
  { label: "My subjects", to: "/student/subjects", icon: BookOpen },
  { label: "Training center", to: "/student/training", icon: Dumbbell },
  { label: "Exam parts", to: "/student/exam-parts", icon: FileText },
  { label: "Examinations", to: "/student/examinations", icon: ClipboardCheck },
  { label: "Mock Exam", to: "/student/mock-exams", icon: ClipboardList },
  { label: "My results", to: "/student/results", icon: BarChart3 },
  { label: "Official results", to: "/student/official-results", icon: ListChecks },
  { label: "My certificates", to: "/student/my-certificates", icon: Award },
  { label: "Learning resources", to: "/student/resources", icon: FileText },
  { label: "Announcements", to: "/student/announcements", icon: Megaphone },
  { label: "Academic progress", to: "/student/progress", icon: TrendingUp },
  { label: "Certificates", to: "/student/certificates", icon: Award },
  { label: "My profile", to: "/student/profile", icon: UserRound },
];

export const adminNav: NavItem[] = [
  { label: "Dashboard", to: "/admin", icon: LayoutDashboard },
  { label: "Students", to: "/admin/students", icon: Users },
  { label: "Teachers", to: "/admin/teachers", icon: GraduationCap },
  { label: "Roles", to: "/admin/roles", icon: ShieldCheck },
  { label: "Grades and streams", to: "/admin/grades", icon: Layers },
  { label: "Subjects", to: "/admin/subjects", icon: Library },
  { label: "Chapters", to: "/admin/chapters", icon: BookOpen },
  { label: "Question bank", to: "/admin/questions", icon: ListChecks },
  { label: "CSV import", to: "/admin/import", icon: Upload },
  { label: "PDF resources", to: "/admin/resources", icon: FolderOpen },
  { label: "Training", to: "/admin/training", icon: Dumbbell },
  { label: "Examinations", to: "/admin/examinations", icon: Timer },
  { label: "Mock Exam", to: "/admin/mock-exams", icon: ClipboardList },
  { label: "Results", to: "/admin/results", icon: BarChart3 },
  { label: "Results & certificates", to: "/admin/results-certificates", icon: Award },
  { label: "Cumulative results", to: "/admin/cumulative-results", icon: Layers },
  { label: "Grading", to: "/admin/grading", icon: ClipboardCheck },
  { label: "Certificates", to: "/admin/certificates", icon: Trophy },
  { label: "Exam parts", to: "/admin/parts", icon: FileText },
  { label: "Announcements", to: "/admin/announcements", icon: Megaphone },
  { label: "Analytics", to: "/admin/analytics", icon: TrendingUp },
  { label: "Audit logs", to: "/admin/audit", icon: ScrollText },
  { label: "Settings", to: "/admin/settings", icon: Settings },
];

// Short list for the student phone bottom bar.
export const studentBottomNav = ["/student", "/student/training", "/student/examinations", "/student/results"];
