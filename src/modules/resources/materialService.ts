import { supabase } from "@/integrations/supabase/client";

export const RESOURCE_BUCKET = "learning-resources";
export const MAX_PDF_BYTES = 25 * 1024 * 1024;

// File paths that start with this prefix are stored in DBBYTE. The rest are in Supabase Storage.
export const DBBYTE_PREFIX = "dbbyte:";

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
  created_at: string;
  subject: string;
}

const ADMIN_SELECT =
  "id, category, title, file_path, file_name, file_size_bytes, is_published, can_read, created_at";

export function isDbbyteKey(path: string): boolean {
  return path.startsWith(DBBYTE_PREFIX);
}

export function isExternalLink(path: string): boolean {
  return /^https?:\/\//i.test(path);
}

function safeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_");
}

function segment(s: string): string {
  return s.trim().replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// DBBYTE buckets are flat, so the folder details go into the file name.
// Example: Learning-Resource_Grade-11_Natural-Science_Physics_TB_1735000000000-chapter1.pdf
function dbbyteKeyFor(input: {
  grade: string;
  stream: string;
  subject: string;
  category: MaterialCategory;
  file: File;
}): string {
  const parts = ["Learning-Resource", `Grade-${segment(input.grade)}`];
  if (input.stream) parts.push(segment(input.stream));
  parts.push(segment(input.subject) || "General");
  parts.push(categoryInfo[input.category].short);
  const name = `${parts.join("_")}_${Date.now()}-${safeName(input.file.name)}`;
  return name.slice(0, 250);
}

async function accessToken(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please sign in again.");
  return token;
}

// Talks to the Vercel server function, which holds the DBBYTE key.
async function callServer(body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const token = await accessToken();
  const res = await fetch("/api/materials", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? "The server could not complete the request.");
  return data as Record<string, unknown>;
}

// Sends the file straight from the browser to DBBYTE, using the link the server created.
function sendToDbbyte(
  link: { url: string; method?: string },
  file: File,
  onProgress?: (percent: number) => void
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open((link.method ?? "PUT").toUpperCase(), link.url, true);
    xhr.setRequestHeader("Content-Type", "application/pdf");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        reject(new Error("The file could not be uploaded to DBBYTE."));
      }
    };
    xhr.onerror = () => {
      let host = "DBBYTE";
      try { host = new URL(link.url).host; } catch { /* keep default */ }
      reject(new Error(`Could not send the file to ${host}. The browser may be blocking the upload.`));
    };
    xhr.send(file);
  });
}

// Uploads a file with progress reporting (0 to 100) to Supabase Storage.
async function sendFile(path: string, file: File, onProgress?: (percent: number) => void): Promise<void> {
  const token = await accessToken();

  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const base = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    xhr.open("POST", `${base}/storage/v1/object/${RESOURCE_BUCKET}/${path}`, true);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", key);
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
  grade: string;
  stream: string;
  subject: string;
  category: MaterialCategory;
  title: string;
  file: File;
  onProgress?: (percent: number) => void;
}): Promise<AdminMaterial> {
  const key = dbbyteKeyFor(input);

  // 1. Server creates a one-time upload link in DBBYTE.
  const link = (await callServer({ action: "upload-url", key, size: input.file.size })) as {
    url?: string;
    method?: string;
  };
  if (!link.url) throw new Error("The server did not return an upload link.");

  // 2. Browser sends the file directly to DBBYTE.
  await sendToDbbyte({ url: link.url, method: link.method }, input.file, input.onProgress);

  // 3. Save the DBBYTE name in the database, so students can read or download it.
  const { data, error } = await supabase
    .from("study_materials")
    .insert({
      offering_id: input.offeringId,
      category: input.category,
      title: input.title.trim(),
      file_path: DBBYTE_PREFIX + key,
      file_name: input.file.name,
      file_size_bytes: input.file.size,
      can_read: true,
    })
    .select(ADMIN_SELECT)
    .single();

  if (error) throw new Error(error.message);
  return data as unknown as AdminMaterial;
}

export async function replaceMaterialFile(
  m: AdminMaterial,
  file: File,
  onProgress?: (percent: number) => void
): Promise<AdminMaterial> {
  if (isDbbyteKey(m.file_path) || isExternalLink(m.file_path)) {
    throw new Error("Replacing a DBBYTE file is not supported yet. Delete it and upload again.");
  }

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

  await supabase.storage.from(RESOURCE_BUCKET).remove([m.file_path]);
  return data as unknown as AdminMaterial;
}

export async function setMaterialPublished(id: string, published: boolean): Promise<void> {
  const { error } = await supabase.from("study_materials").update({ is_published: published }).eq("id", id);
  if (error) throw new Error(error.message);
}

// Admin decides whether students can read this file in the app. Download is not affected.
export async function setMaterialReadable(id: string, canRead: boolean): Promise<void> {
  const { error } = await supabase.from("study_materials").update({ can_read: canRead }).eq("id", id);
  if (error) throw new Error(error.message);
}

// Removes the database row. DBBYTE files are not deleted by this yet.
export async function deleteMaterial(m: AdminMaterial): Promise<void> {
  const { error } = await supabase.from("study_materials").delete().eq("id", m.id);
  if (error) throw new Error(error.message);
  if (!isDbbyteKey(m.file_path) && !isExternalLink(m.file_path)) {
    await supabase.storage.from(RESOURCE_BUCKET).remove([m.file_path]);
  }
}

// Returns a link the browser can open.
// DBBYTE files get a fresh temporary link from the server each time.
export async function getMaterialUrl(path: string, asDownload = false): Promise<string> {
  if (isExternalLink(path)) return path;

  if (isDbbyteKey(path)) {
    const data = await callServer({ action: "sign", key: path.slice(DBBYTE_PREFIX.length) });
    if (typeof data.url !== "string") throw new Error("This file could not be opened.");
    return data.url;
  }

  const { data, error } = await supabase.storage
    .from(RESOURCE_BUCKET)
    .createSignedUrl(path, 600, asDownload ? { download: true } : undefined);
  if (error || !data) throw new Error(error?.message ?? "This file could not be opened.");
  return data.signedUrl;
}

// Saves the file to the phone (Downloads). Works without reading it in the app.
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

// Opens the file in a new tab for reading. Only used when can_read is true.
export async function readMaterial(m: { file_path: string }): Promise<void> {
  const w = window.open("", "_blank");
  try {
    const url = await getMaterialUrl(m.file_path);
    if (w) w.location.href = url;
    else window.location.href = url;
  } catch (e) {
    w?.close();
    throw e;
  }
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
