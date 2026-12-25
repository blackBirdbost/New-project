import { supabase } from "@/integrations/supabase/client";

export interface StudentBlock {
  student_name: string;
  student_code: string | null;
  photo_path: string | null;
  school_name: string | null;
  academic_year: string | null;
}

export interface OfficialCumulative {
  grade: number;
  stream: string;
  marks_obtained: number;
  total_marks: number;
  percentage: number;
  subjects_passed: number;
  subjects_total: number;
  released_at: string | null;
}

export interface OfficialSubject {
  offering_id: string;
  subject: string;
  grade: number;
  stream: string;
  marks_obtained: number;
  total_marks: number;
  percentage: number;
  passed: boolean;
  certificate_status: "pending" | "eligible" | "not_eligible";
  certificate_code: string | null;
  released_at: string | null;
}

export interface OfficialResults {
  student: StudentBlock;
  cumulative: OfficialCumulative[];
  subjects: OfficialSubject[];
}

export interface CertificateData {
  student: StudentBlock;
  subject: string;
  grade: number;
  stream: string;
  marks_obtained: number;
  total_marks: number;
  percentage: number;
  passed: boolean;
  certificate_code: string;
  released_at: string | null;
}

export interface VerifiedResult {
  student_name: string;
  student_code: string | null;
  subject: string;
  grade: number;
  percentage: number;
  passed: boolean;
  certificate_code: string;
  released_at: string | null;
}

const fail = (message: string): never => {
  throw new Error(message);
};

export async function getOfficialResults(): Promise<OfficialResults> {
  const { data, error } = await supabase.rpc("student_official_results");
  if (error) fail(error.message);
  const raw = (data ?? {}) as Partial<OfficialResults>;
  return {
    student: raw.student as StudentBlock,
    cumulative: raw.cumulative ?? [],
    subjects: raw.subjects ?? [],
  };
}

export async function getCertificate(offeringId: string): Promise<CertificateData> {
  const { data, error } = await supabase.rpc("student_certificate", { _offering: offeringId });
  if (error) fail(error.message);
  return data as unknown as CertificateData;
}

export async function verifyResult(code: string): Promise<VerifiedResult | null> {
  const { data, error } = await supabase.rpc("result_verify", { _code: code });
  if (error) fail(error.message);
  return (data ?? null) as unknown as VerifiedResult | null;
}
