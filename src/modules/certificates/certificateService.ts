import { supabase } from "@/integrations/supabase/client";

export interface CertificateFull {
  id: string;
  certificate_number: string;
  verification_code: string;
  student_name: string;
  student_code: string | null;
  school_name: string | null;
  cert_type: string;
  title: string;
  grade_number: number;
  subject_name: string | null;
  achievement: string;
  score_percentage: number | null;
  signatory_name: string;
  signatory_title: string;
  issued_at: string;
  status: "valid" | "revoked";
  revoked_reason: string | null;
}

export interface CertListItem {
  id: string;
  certificate_number: string;
  title: string;
  subject_name: string | null;
  issued_at: string;
  status: "valid" | "revoked";
}

export interface ExamClaim {
  attempt_id: string;
  exam_title: string;
  subject: string;
  percentage: number;
}

export interface TrainingProgress {
  offering_id: string;
  subject: string;
  grade: number;
  sessions: number;
  average: number;
  min_sessions: number;
  min_average: number;
  eligible: boolean;
  has_certificate: boolean;
}

export interface MyOptions {
  certificates: CertListItem[];
  exam_claims: ExamClaim[];
  training: TrainingProgress[];
}

export interface VerifyResult {
  found: boolean;
  certificate_number?: string;
  student_name?: string;
  title?: string;
  grade?: number;
  subject?: string | null;
  issued_at?: string;
  status?: "valid" | "revoked";
  school_name?: string | null;
}

export interface AdminCert {
  id: string;
  certificate_number: string;
  title: string;
  student_name: string;
  student_code: string | null;
  grade_number: number;
  subject_name: string | null;
  issued_at: string;
  status: "valid" | "revoked";
  revoked_reason: string | null;
  verifications: number;
}

export async function getMyOptions(): Promise<MyOptions> {
  const { data, error } = await supabase.rpc("my_certificate_options");
  if (error) throw new Error(error.message);
  return data as unknown as MyOptions;
}

export async function claimExam(attemptId: string): Promise<string> {
  const { data, error } = await supabase.rpc("claim_exam_certificate", { _attempt: attemptId });
  if (error) throw new Error(error.message);
  return data as unknown as string;
}

export async function claimTraining(offeringId: string): Promise<string> {
  const { data, error } = await supabase.rpc("claim_training_certificate", { _offering: offeringId });
  if (error) throw new Error(error.message);
  return data as unknown as string;
}

export async function getCertificate(id: string): Promise<CertificateFull> {
  const { data, error } = await supabase.rpc("get_certificate", { _id: id });
  if (error) throw new Error(error.message);
  return data as unknown as CertificateFull;
}

export async function verifyCertificate(code: string): Promise<VerifyResult> {
  const { data, error } = await supabase.rpc("verify_certificate", { _code: code });
  if (error) throw new Error(error.message);
  return data as unknown as VerifyResult;
}

export async function listAllCertificates(): Promise<AdminCert[]> {
  const { data, error } = await supabase.rpc("admin_list_certificates");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as AdminCert[];
}

export async function revokeCertificate(id: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc("revoke_certificate", { _id: id, _reason: reason });
  if (error) throw new Error(error.message);
}

export const verifyUrl = (code: string) => `${window.location.origin}/verify/${code}`;
