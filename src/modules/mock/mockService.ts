import { supabase } from "@/integrations/supabase/client";

export interface MockExam {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  is_published: boolean;
  created_at: string;
  offering_id: string;
  grade: number;
  stream: string | null;
  subject: string;
  question_count: number;
}

export interface MockAttempt {
  student_id: string;
  student_name: string;
  attempt_number: number;
  status: "in_progress" | "submitted";
  answered: number;
  total: number;
  percentage: number | null;
  submitted_at: string | null;
  can_reexam: boolean;
}

export interface MockQuestionInput {
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: string;
  explanation: string;
}

export interface MockCreateInput {
  offeringId: string;
  title: string;
  description: string;
  durationMinutes: number;
}

const fail = (message: string): never => {
  throw new Error(message);
};

export async function listMockExams(offeringId: string | null): Promise<MockExam[]> {
  const { data, error } = await supabase.rpc("mock_admin_list", { _offering: offeringId });
  if (error) fail(error.message);
  return (data ?? []) as unknown as MockExam[];
}

export async function createMockExam(input: MockCreateInput): Promise<string> {
  const { data, error } = await supabase.rpc("mock_admin_create", {
    _offering: input.offeringId,
    _title: input.title.trim(),
    _description: input.description.trim(),
    _duration: input.durationMinutes,
  });
  if (error) fail(error.message);
  return String(data);
}

export async function importMockQuestions(mockId: string, rows: MockQuestionInput[]): Promise<number> {
  const { data, error } = await supabase.rpc("mock_admin_import_questions", {
    _mock: mockId,
    _rows: rows,
  });
  if (error) fail(error.message);
  return Number((data as { added?: number } | null)?.added ?? 0);
}

export async function setMockPublished(mockId: string, published: boolean): Promise<void> {
  const { error } = await supabase.rpc("mock_admin_set_published", {
    _mock: mockId,
    _published: published,
  });
  if (error) fail(error.message);
}

export async function deleteMockExam(mockId: string): Promise<void> {
  const { error } = await supabase.rpc("mock_admin_delete", { _mock: mockId });
  if (error) fail(error.message);
}

export async function listMockAttempts(mockId: string): Promise<MockAttempt[]> {
  const { data, error } = await supabase.rpc("mock_admin_attempts", { _mock: mockId });
  if (error) fail(error.message);
  return (data ?? []) as unknown as MockAttempt[];
}

export async function grantMockRetake(mockId: string, studentId: string): Promise<void> {
  const { error } = await supabase.rpc("mock_admin_grant_retake", {
    _mock: mockId,
    _student: studentId,
  });
  if (error) fail(error.message);
}

export async function revokeMockRetake(mockId: string, studentId: string): Promise<void> {
  const { error } = await supabase.rpc("mock_admin_revoke_retake", {
    _mock: mockId,
    _student: studentId,
  });
  if (error) fail(error.message);
}

function splitCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const normalizeHeader = (h: string) =>
  h.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");

const REQUIRED = ["question", "option_a", "option_b", "option_c", "option_d", "correct_answer"];

export function parseMockCsv(text: string): {
  rows: MockQuestionInput[];
  errors: { row: number; message: string }[];
  fatal: string | null;
} {
  const table = splitCsv(text.replace(/^\uFEFF/, ""));
  if (table.length < 2) {
    return { rows: [], errors: [], fatal: "The file needs a header line and at least one question." };
  }

  const index: Record<string, number> = {};
  table[0].forEach((h, i) => {
    index[normalizeHeader(h)] = i;
  });

  const missing = REQUIRED.filter((k) => index[k] === undefined);
  if (missing.length > 0) {
    return { rows: [], errors: [], fatal: `Missing column(s): ${missing.join(", ")}` };
  }

  if (table.length - 1 > 500) {
    return { rows: [], errors: [], fatal: "A mock exam can contain at most 500 questions." };
  }

  const rows: MockQuestionInput[] = [];
  const errors: { row: number; message: string }[] = [];

  table.slice(1).forEach((cells, i) => {
    const lineNo = i + 2;
    const get = (key: string) => (index[key] !== undefined ? (cells[index[key]] ?? "").trim() : "");
    const label = get("correct_answer").toUpperCase();

    if (!get("question")) {
      errors.push({ row: lineNo, message: "The question text is empty." });
      return;
    }
    if (!["A", "B", "C", "D"].includes(label)) {
      errors.push({ row: lineNo, message: "Correct_Answer must be A, B, C or D." });
      return;
    }
    if (!get("option_a") || !get("option_b") || !get("option_c") || !get("option_d")) {
      errors.push({ row: lineNo, message: "All four options must be filled in." });
      return;
    }

    rows.push({
      question: get("question"),
      option_a: get("option_a"),
      option_b: get("option_b"),
      option_c: get("option_c"),
      option_d: get("option_d"),
      correct_answer: label,
      explanation: get("explanation"),
    });
  });
  return { rows, errors, fatal: null };
}

export async function restartMockExam(mockId: string): Promise<number> {
  const { data, error } = await supabase.rpc("mock_admin_restart", { _mock: mockId });
  if (error) fail(error.message);
  return Number(data ?? 0);
}

