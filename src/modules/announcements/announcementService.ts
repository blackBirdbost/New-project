import { supabase } from "@/integrations/supabase/client";

export interface AdminAnnouncement {
  id: string;
  title: string;
  body: string;
  grade_id: string;
  grade: number;
  stream_id: string | null;
  stream: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface StudentAnnouncement {
  id: string;
  title: string;
  body: string;
  created_at: string;
}

export interface AnnouncementInput {
  title: string;
  body: string;
  gradeId: string;
  streamId: string | null;
  isPublished: boolean;
}

export async function listAdminAnnouncements(): Promise<AdminAnnouncement[]> {
  const { data, error } = await supabase.rpc("admin_list_announcements");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as AdminAnnouncement[];
}

export async function saveAnnouncement(id: string | null, input: AnnouncementInput): Promise<void> {
  const payload = {
    title: input.title.trim(),
    body: input.body.trim(),
    grade_id: input.gradeId,
    stream_id: input.streamId,
    is_published: input.isPublished,
    updated_at: new Date().toISOString(),
  };
  const { error } = id
    ? await supabase.from("announcements").update(payload).eq("id", id)
    : await supabase.from("announcements").insert(payload);
  if (error) throw new Error(error.message);
}

export async function setAnnouncementPublished(id: string, published: boolean): Promise<void> {
  const { error } = await supabase
    .from("announcements")
    .update({ is_published: published, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const { error } = await supabase.from("announcements").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function listStudentAnnouncements(): Promise<StudentAnnouncement[]> {
  const { data, error } = await supabase.rpc("student_announcements");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as StudentAnnouncement[];
}
