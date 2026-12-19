import { supabase } from "@/integrations/supabase/client";

export interface TrainingStats {
  sessions: number;
  averagePercentage: number | null;
}

export async function getMyTrainingStats(): Promise<TrainingStats> {
  const { data, error } = await supabase
    .from("training_sessions")
    .select("percentage")
    .eq("status", "completed");
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as { percentage: number }[];
  if (rows.length === 0) return { sessions: 0, averagePercentage: null };
  const sum = rows.reduce((total, r) => total + Number(r.percentage), 0);
  return { sessions: rows.length, averagePercentage: Math.round(sum / rows.length) };
}
