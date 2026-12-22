import { supabase } from "@/integrations/supabase/client";

type One<T> = T | T[] | null;
const one = <T,>(v: One<T>): T | null => (Array.isArray(v) ? v[0] ?? null : v);

export interface MyProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  school_name: string | null;
  student_id: string | null;
  photo_path: string | null;
  account_status: string;
  created_at: string;
}

export interface MyPlacement {
  grade: number | null;
  stream: string | null;
}

async function currentUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Please sign in again.");
  return data.user.id;
}

export async function getMyProfile(): Promise<{ profile: MyProfile; placement: MyPlacement }> {
  const uid = await currentUserId();

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, phone, school_name, student_id, photo_path, account_status, created_at")
    .eq("id", uid)
    .single();
  if (error) throw new Error(error.message);

  const { data: enr, error: enrError } = await supabase
    .from("student_enrollments")
    .select("grades(number), streams(name)")
    .eq("student_id", uid)
    .eq("is_current", true)
    .maybeSingle();
  if (enrError) throw new Error(enrError.message);

  const raw = enr as unknown as {
    grades: One<{ number: number }>;
    streams: One<{ name: string }>;
  } | null;

  return {
    profile: data as unknown as MyProfile,
    placement: {
      grade: one(raw?.grades ?? null)?.number ?? null,
      stream: one(raw?.streams ?? null)?.name ?? null,
    },
  };
}

export async function saveContactDetails(patch: { phone: string | null; school_name: string | null }): Promise<void> {
  const uid = await currentUserId();
  const { error } = await supabase.from("profiles").update(patch).eq("id", uid);
  if (error) throw new Error(error.message);
}

// Uploads a new photo, saves its path, and removes the previous photo.
export async function uploadPhoto(file: File, previousPath: string | null): Promise<string> {
  const uid = await currentUserId();
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${uid}/${Date.now()}.${ext}`;

  const { error: upError } = await supabase.storage
    .from("avatars")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (upError) throw new Error(upError.message);

  const { error } = await supabase.from("profiles").update({ photo_path: path }).eq("id", uid);
  if (error) throw new Error(error.message);

  if (previousPath) {
    await supabase.storage.from("avatars").remove([previousPath]);
  }
  return path;
}

export function photoUrl(path: string): string {
  return supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
}
