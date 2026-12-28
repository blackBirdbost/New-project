import { supabase } from "@/integrations/supabase/client";

export const RESOURCE_BUCKET = "learning-resources";
export const DBBYTE_API = "https://api.dbbyte.com";
export const DBBYTE_BUCKET = "smart-exam-training";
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
  can_read: boolean;
  external_url: string | null;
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
  can_read: boolean;
  external_url: string | null;
  created_at: string;
  subject: string;
}

const ADMIN_SELECT =
  "id, category, title, file_path, file_name, file_size_bytes, is_published, can_read, external_url, created_at";

// Books stored in DBByte have paths that start with "dbbyte:".
export function isDbbytePath(path: string): boolean {
  return path.startsWith("dbbyte:");
}

function safeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_");
}

// Explains an error reply from DBByte, using its status code and message.
function explainStatus(status: number, serverText?: string): string {
  const detail = serverText ? ` DBByte said: "${serverText}".` : "";
  if (status === 401) return `DBByte rejected the key (401). It is wrong, revoked, or pasted incorrectly.${detail}`;
  if (status === 403) return `DBByte refused the upload (403). The key lacks write permission or is not scoped to smart-exam-training.${detail}`;
  if (status === 404) return `DBByte could not find the bucket (404). Check that it is named smart-exam-training.${detail}`;
  if (status === 409) return `A file with this name already exists in DBByte (409). Rename the PDF and try again.${detail}`;
  if (status === 413) return `The file is too large for DBByte (413). The limit is 100 MB.${detail}`;
  if (status >= 500) return `DBByte had a server problem (${status}). Wait a few minutes and try again.${detail}`;
  return `DBByte refused the upload (status ${status}).${detail}`;
}

// Used when the browser gets no reply. Checks the key on DBByte's health endpoint.
async function diagnoseNoReply(key: string): Promise<string> {
  try {
    const res = await fetch(`${DBBYTE_API}/health`, {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (res.status === 401) {
      return "The key was rejected by DBByte's health check (401). Create a new key and paste it again.";
    }
    if (res.ok) {
      return "DBByte accepts this key on its health check, so the key is valid. The upload itself was blocked. Check that the key has write permission and is scoped to smart-exam-training, and that the bucket's CORS origin is exactly https://new-project-three-tan-94.vercel.app.";
    }
    return `DBByte's health check returned status ${res.status}. The key could not be confirmed.`;
  } catch {
    return "The browser could not reach DBByte. This can be a connection problem, a browser extension or Data Saver blocking api.dbbyte.com, or DBByte not allowing this site. A failed health check does not prove the key is wrong.";
  }
}

// Sends the PDF straight to DBByte with the admin's write-only key. Returns the DBByte file key.
function uploadToDbbyte(file: File, uploadKey: string, onProgress?: (percent: number) => void): Promise<string> {
  const key = uploadKey.trim();
  if (!key.startsWith("dbk_")) {
    return Promise.reject(new Error("Paste the DBByte upload key first. It starts with dbk_."));
  }

  // A safe file name keeps the book reachable later through /api/pdf.
  const safeFile = new File([file], safeName(file.name), { type: "application/pdf" });
  const form = new FormData();
  form.append("file", safeFile, safeFile.name);

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${DBBYTE_API}/storage/${DBBYTE_BUCKET}/upload`, true);
    xhr.setRequestHeader("Authorization", `Bearer ${key}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };

    xhr.onload = () => {
      let body: { key?: string; error?: string } | null = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        body = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && body?.key) {
        onProgress?.(100);
        resolve(body.key);
        return;
      }
      reject(new Error(explainStatus(xhr.status, body?.error)));
    };

    xhr.onerror = () => {
      // The browser got no readable reply. Check the key separately to narrow down the cause.
      diagnoseNoReply(key).then((advice) => reject(new Error(advice)));
    };

    xhr.send(form);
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
  uploadKey: string;
  onProgress?: (percent: number) => void;
}): Promise<AdminMaterial> {
  const key = await uploadToDbbyte(input.file, input.uploadKey, input.onProgress);

  const { data, error } = await supabase
    .from("study_materials")
    .insert({
      offering_id: input.offeringId,
      category: input.category,
      title: input.title.trim(),
      file_path: `dbbyte:${key}`,
      file_name: input.file.name,
      file_size_bytes: input.file.size,
      can_read: true,
      external_url: null,
    })
    .select(ADMIN_SELECT)
    .single();

  if (error) {
    throw new Error(
      "The file reached DBByte, but it could not be saved in the app. Ask the administrator to remove it in DBByte. " +
        error.message
    );
  }
  return data as unknown as AdminMaterial;
}

export async function replaceMaterialFile(
  m: AdminMaterial,
  file: File,
  uploadKey: string,
  onProgress?: (percent: number) => void
): Promise<AdminMaterial> {
  const key = await uploadToDbbyte(file, uploadKey, onProgress);

  const { data, error } = await supabase
    .from("study_materials")
    .update({
      file_path: `dbbyte:${key}`,
      file_name: file.name,
      file_size_bytes: file.size,
      external_url: null,
    })
    .eq("id", m.id)
    .select(ADMIN_SELECT)
    .single();

  if (error) {
    throw new Error(
      "The new file reached DBByte, but the app could not update the book. " + error.message
    );
  }

  // Older books were stored in Supabase. Remove that copy once the new one is saved.
  if (!isDbbytePath(m.file_path) && !m.external_url) {
    await supabase.storage.from(RESOURCE_BUCKET).remove([m.file_path]);
  }

  return data as unknown as AdminMaterial;
}

export async function setMaterialPublished(id: string, published: boolean): Promise<void> {
  const { error } = await supabase.from("study_materials").update({ is_published: published }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function setMaterialReadable(id: string, canRead: boolean): Promise<void> {
  const { error } = await supabase.from("study_materials").update({ can_read: canRead }).eq("id", id);
  if (error) throw new Error(error.message);
}

// Removes the database row. Older Supabase files are also removed from storage.
// DBByte files are not deleted here, because the upload key has no delete permission.
export async function deleteMaterial(m: AdminMaterial): Promise<void> {
  const { error } = await supabase.from("study_materials").delete().eq("id", m.id);
  if (error) throw new Error(error.message);
  if (!isDbbytePath(m.file_path) && !m.external_url) {
    await supabase.storage.from(RESOURCE_BUCKET).remove([m.file_path]);
  }
}

export async function getMaterialUrl(path: string, asDownload = false): Promise<string> {
  const { data, error } = await supabase.storage
    .from(RESOURCE_BUCKET)
    .createSignedUrl(path, 600, asDownload ? { download: true } : undefined);
  if (error || !data) throw new Error(error?.message ?? "This file could not be opened.");
  return data.signedUrl;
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
