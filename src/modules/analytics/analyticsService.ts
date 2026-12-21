import { supabase } from "@/integrations/supabase/client";

export interface AnalyticsOverview {
  students: number;
  practice_sessions: number;
  practice_average: number | null;
  exams_taken: number;
  exam_average: number | null;
  exam_pass_rate: number | null;
}

export interface SubjectStat {
  offering_id: string;
  subject: string;
  grade: number;
  stream: string | null;
  practice_sessions: number;
  practice_average: number | null;
  exam_average: number | null;
  exam_pass_rate: number | null;
}

export interface MonthStat {
  month: string;
  sessions: number;
  average: number | null;
}

export interface WeakChapter {
  chapter: string;
  subject: string;
  grade: number;
  answered: number;
  accuracy: number;
}

export interface Analytics {
  overview: AnalyticsOverview;
  subjects: SubjectStat[];
  monthly: MonthStat[];
  weak_chapters: WeakChapter[];
}

export async function getAnalytics(): Promise<Analytics> {
  const { data, error } = await supabase.rpc("admin_analytics");
  if (error) throw new Error(error.message);
  return data as unknown as Analytics;
}
