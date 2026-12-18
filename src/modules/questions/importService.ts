import { supabase } from "@/integrations/supabase/client";
import type { ImportError } from "./csv";

export interface ImportResult {
  import_id?: string;
  status: "preview" | "completed" | "rejected";
  total: number;
  valid: number;
  rejected: number;
  errors: ImportError[];
}

export interface ImportRecord {
  id: string;
  filename: string;
  status: "completed" | "rejected";
  total_rows: number;
  valid_rows: number;
  rejected_rows: number;
  created_at: string;
  chapters: { title: string } | { title: string }[] | null;
}

export async function runImport(
  chapterId: string, filename: string, status: "draft" | "published",
  rows: Record<string, unknown>[], dry: boolean
): Promise<ImportResult> {
  const { data, error } = await supabase.rpc("import_questions", {
    _chapter: chapterId, _filename: filename, _status: status, _rows: rows, _dry: dry,
  });
  if (error) throw new Error(error.message);
  return data as unknown as ImportResult;
}

export async function listImports(): Promise<ImportRecord[]> {
  const { data, error } = await supabase
    .from("question_imports")
    .select("id, filename, status, total_rows, valid_rows, rejected_rows, created_at, chapters(title)")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as ImportRecord[];
}

export async function listImportErrors(importId: string): Promise<ImportError[]> {
  const { data, error } = await supabase
    .from("question_import_errors")
    .select("row_number, message")
    .eq("import_id", importId)
    .order("row_number", { ascending: true });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as { row_number: number; message: string }[]).map((e) => ({ row: e.row_number, message: e.message }));
}
