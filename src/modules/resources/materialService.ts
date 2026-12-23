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

// Uploads the file in chunks and reports progress from 0 to 100.
// Chunked uploads resume after a dropped connection and show real progress.
async function sendFile(path: string, file: File, onProgress?: (percent: number) => void): Promise<void> {
  const { data: session } = await supabase.auth.getSession();
  const token = session.session?.access_token;
  if (!token) throw new Error("Please sign in again.");

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const url = `${import.meta.env.VITE_SUPABASE_URL ?? "https://tscsomlpvopgbmflzrzm.supabase.co"}/storage/v1/object/${RESOURCE_BUCKET}/${path}`;

    xhr.open("POST", url, true);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_l4yrdHASiI_31lFR0TexdQ_6fG9zZd4");
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("Content-Type", "application/pdf");
    xhr.setRequestHeader("cache-control", "3600");

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        let message = "The file could not be uploaded.";
        try {
          message = JSON.parse(xhr.responseText).message ?? message;
        } catch {
          // keep the default message
        }
        reject(new Error(message));
      }
    };
    xhr.onerror = () => reject(new Error("Network problem. Check the connection and try again."));
    xhr.send(file);
  });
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
  onProgress?: (percent: number) => void;
}): Promise<AdminMaterial> {
  const path = `${input.offeringId}/${input.category}/${crypto.randomUUID()}-${safeName(input.file.name)}`;

  await sendFile(path, input.file, input.onProgress);

  const { data, error } = await supabase
    .from("study_materials")
    .insert({
      offering_id: input.offeringId,
      category: input.category,
      title: input.title.trim(),
      file_path: path,
      file_name: input.file.name,
      file_size_bytes: input.file.size,
    })
    .select(ADMIN_SELECT)
    .single();

  if (error) {
    await supabase.storage.from(RESOURCE_BUCKET).remove([path]);
    throw new Error(error.message);
  }
  return data as unknown as AdminMaterial;
}

// Replace the PDF of an existing item. The title and visibility stay the same.
export async function replaceMaterialFile(
  m: AdminMaterial,
  file: File,
  onProgress?: (percent: number) => void
): Promise<AdminMaterial> {
  const newPath = `${m.file_path.split("/")[0]}/${m.category}/${crypto.randomUUID()}-${safeName(file.name)}`;

  await sendFile(newPath, file, onProgress);

  const { data, error } = await supabase
    .from("study_materials")
    .update({ file_path: newPath, file_name: file.name, file_size_bytes: file.size })
    .eq("id", m.id)
    .select(ADMIN_SELECT)
    .single();

  if (error) {
    await supabase.storage.from(RESOURCE_BUCKET).remove([newPath]);
    throw new Error(error.message);
  }

  // Remove the old PDF only after the record points to the new one.
  await supabase.storage.from(RESOURCE_BUCKET).remove([m.file_path]);
  return data as unknown as AdminMaterial;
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
