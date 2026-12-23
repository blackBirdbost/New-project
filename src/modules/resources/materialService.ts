import { supabase } from "@/integrations/supabase/client";

export const RESOURCE_BUCKET = "learning-resources";
export const MAX_PDF_BYTES = 25 * 1024 * 1024;

export type MaterialCategory = "teacher_guide" | "text_book" | "note_book";
export const CATEGORIES: MaterialCategory[] = ["teacher_guide", "text_book", "note_book"];

export const categoryInfo: Record<MaterialCategory, { label: string; short: string }> = {
  teacher_guide: { label: "Teacher guide", short: "TG" },
  text_book: { label: "Text book", short: "TB" },
  note_book: { label: "Note book", short: "NB" },
};

export interface AdminMaterial {
  id: string;
  category: MaterialCategory;
  title: string;
  file_path: string;
  file_name: string;
  file_size_bytes: number | null;
  is_published: boolean;
  created_at: string;
}

export interface StudentMaterial {
  id: string;
  offering_id: string;
  category: MaterialCategory;
  title: string;
  file_path: string;
  file_name: string;
  file_size_bytes: number | null;
  created_at: string;
  subject: string;
}

const ADMIN_SELECT = "id, category, title, file_path, file_name, file_size_bytes, is_published, created_at";

function safeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_");
}

export async function listOfferingMaterials(offeringId: string): Promise<AdminMaterial[]> {
  const { data, error } = await supabase
    .from("study_materials")
    .select(ADMIN_SELECT)
    .eq("offering_id", offeringId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as AdminMaterial[];
}

export async function uploadMaterial(input: {
  offeringId: string;
  category: MaterialCategory;
  title: string;
  file: File;
}): Promise<void> {
  const path = `${input.offeringId}/${input.category}/${crypto.randomUUID()}-${safeName(input.file.name)}`;

  const { error: upError } = await supabase.storage
    .from(RESOURCE_BUCKET)
    .upload(path, input.file, { contentType: "application/pdf", upsert: false });
  if (upError) throw new Error(upError.message);

  const { error } = await supabase.from("study_materials").insert({
    offering_id: input.offeringId,
    category: input.category,
    title: input.title.trim(),
    file_path: path,
    file_name: input.file.name,
    file_size_bytes: input.file.size,
  });
  if (error) {
    await supabase.storage.from(RESOURCE_BUCKET).remove([path]);
    throw new Error(error.message);
  }
}

// Replace the PDF of an existing item. The title and visibility stay the same.
export async function replaceMaterialFile(m: AdminMaterial, file: File): Promise<void> {
  const newPath = `${m.file_path.split("/")[0]}/${m.category}/${crypto.randomUUID()}-${safeName(file.name)}`;

  const { error: upError } = await supabase.storage
    .from(RESOURCE_BUCKET)
    .upload(newPath, file, { contentType: "application/pdf", upsert: false });
  if (upError) throw new Error(upError.message);

  const { error } = await supabase
    .from("study_materials")
    .update({ file_path: newPath, file_name: file.name, file_size_bytes: file.size })
    .eq("id", m.id);
  if (error) {
    await supabase.storage.from(RESOURCE_BUCKET).remove([newPath]);
    throw new Error(error.message);
  }

  // Remove the old PDF only after the record points to the new one.
  await supabase.storage.from(RESOURCE_BUCKET).remove([m.file_path]);
}

export async function setMaterialPublished(id: string, published: boolean): Promise<void> {
  const { error } = await supabase.from("study_materials").update({ is_published: published }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteMaterial(m: AdminMaterial): Promise<void> {
  const { error } = await supabase.from("study_materials").delete().eq("id", m.id);
  if (error) throw new Error(error.message);
  await supabase.storage.from(RESOURCE_BUCKET).remove([m.file_path]);
}

export async function getMaterialUrl(path: string, asDownload = false): Promise<string> {
  const { data, error } = await supabase.storage
    .from(RESOURCE_BUCKET)
    .createSignedUrl(path, 600, asDownload ? { download: true } : undefined);
  if (error || !data) throw new Error(error?.message ?? "This file could not be opened.");
  return data.signedUrl;
}

// Starts a real file download (saved to Downloads), not a new tab.
export async function downloadMaterial(m: { file_path: string; file_name: string }): Promise<void> {
  const url = await getMaterialUrl(m.file_path, true);
  const res = await fetch(url);
  if (!res.ok) throw new Error("The file could not be downloaded.");
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = m.file_name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export async function listMyMaterials(): Promise<StudentMaterial[]> {
  const { data, error } = await supabase.rpc("student_materials");
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as StudentMaterial[];
}

export function formatSize(bytes: number | null): string {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
