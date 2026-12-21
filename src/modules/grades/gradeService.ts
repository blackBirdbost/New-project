import { supabase } from "@/integrations/supabase/client";

export interface GradeRow {
  id: string;
  number: number;
  name: string;
  requires_stream: boolean;
  offerings: number;
}

export interface StreamRow {
  id: string;
  code: string;
  name: string;
  offerings: number;
}

export interface GradesAndStreams {
  grades: GradeRow[];
  streams: StreamRow[];
}

export async function listGradesAndStreams(): Promise<GradesAndStreams> {
  const { data, error } = await supabase.rpc("admin_list_grades_streams");
  if (error) throw new Error(error.message);
  return data as unknown as GradesAndStreams;
}

export async function updateGradeName(id: string, name: string): Promise<void> {
  const { error } = await supabase.rpc("admin_update_grade", { _id: id, _name: name });
  if (error) throw new Error(error.message);
}

export async function saveStream(id: string | null, code: string, name: string): Promise<void> {
  const { error } = await supabase.rpc("admin_save_stream", { _id: id, _code: code, _name: name });
  if (error) throw new Error(error.message);
}

export async function deleteStream(id: string): Promise<void> {
  const { error } = await supabase.rpc("admin_delete_stream", { _id: id });
  if (error) throw new Error(error.message);
}
