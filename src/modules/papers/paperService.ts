import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { ImportError } from "@/modules/questions/csv";
import type { QStatus } from "@/modules/questions/questionService";

// The generated Supabase types don't know about the papers tables and RPCs,
// so use an untyped client here. This prevents TS build errors on Vercel.
const db = supabase as unknown as SupabaseClient;

type One<T> = T | T[] | null;
const one = <T,>(v: One<T>): T | null => (Array.isArray(v) ? v[0] ?? null : v);

export interface Category {
  number: number;
  name: string;
}

export interface PaperImportResult {
  status: "preview" | "completed" | "rejected";
  paper_id?: string;
  total: number;
  valid: number;
  rejected: number;
  errors: ImportError[];
}

export interface PaperRow {
  id: string;
  title: string;
  description: string | null;
  category_number: number;
  status: QStatus;
  question_count: number;
  created_at: string;
  subject_offerings: One<{
    subjects: One<{ name: string }>;
    grades: One<{ number: number }>;
    streams: One<{ name: string }>;
  }>;
}

export const paperSubject = (p: PaperRow) =>
  one(one(p.subject_offerings)?.subjects ?? null)?.name ?? "Subject";
export const paperGrade = (p: PaperRow) =>
  one(one(p.subject_offerings)?.grades ?? null)?.number ?? 0;
export const paperStream = (p: PaperRow) =>
  one(one(p.subject_offerings)?.streams ?? null)?.name ?? null;

export async function listCategories(): Promise<Category[]> {
  const { data, error } = await db
    .from("exam_categories")
    .select("number, name")
    .order("number");
  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

export async function listPapers(): Promise<PaperRow[]> {
  const { data, error } = await db
    .from("practice_papers")
    .select(
      "id, title, description, category_number, status, question_count, created_at, subject_offerings(subjects(name), grades(number), streams(name))"
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as PaperRow[];
}

export async function importPaper(
  p: {
    category: number;
    offeringId: string;
    title: string;
    description: string;
    status: "draft" | "published";
  },
  rows: Record<string, unknown>[],
  dry: boolean
): Promise<PaperImportResult> {
  const { data, error } = await db.rpc("import_paper", {
    _category: p.category,
    _offering: p.offeringId,
    _title: p.title,
    _description: p.description,
    _status: p.status,
    _rows: rows,
    _dry: dry,
  });
  if (error) throw new Error(error.message);
  return data as PaperImportResult;
}

export async function setPaperStatus(id: string, status: QStatus): Promise<void> {
  const { error } = await db.rpc("set_paper_status", { _paper: id, _status: status });
  if (error) throw new Error(error.message);
}

export async function deletePaper(id: string): Promise<void> {
  const { error } = await db.rpc("delete_paper", { _paper: id });
  if (error) throw new Error(error.message);
}
