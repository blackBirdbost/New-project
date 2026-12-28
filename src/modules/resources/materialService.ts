
import { supabase } from "@/integrations/supabase/client";

export const RESOURCE_BUCKET = "learning-resources";
export const MAX_PDF_BYTES = 25 * 1024 * 1024;

export type MaterialCategory = "teacher_guide" | "text_book" | "note_book";

export const CATEGORIES: MaterialCategory[] = [
  "teacher_guide",
  "text_book",
  "note_book",
];

export const categoryInfo: Record<
  MaterialCategory,
  { label: string; short: string }
> = {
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

export function isDbbytePath(path: string): boolean {
  return path.startsWith("dbbyte:");
}

function safeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_");
}

interface UploadLink {
  key: string;
  url: string;
  method: string;
  headers: Record<string, string>;
}

async function requestUploadLink(
  file: File,
  key: string
): Promise<UploadLink> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  if (!token) {
    throw new Error("Please sign in again.");
  }

  const response = await fetch("/api/materials", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "upload-url",
      key,
      size: file.size,
    }),
  });

  const result = (await response.json().catch(() => ({}))) as {
    key?: string;
    url?: string;
    method?: string;
    headers?: Record<string, string>;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(result.error || `Upload authorization failed (${response.status}).`);
  }

  if (!result.url || !result.method || !result.headers) {
    throw new Error("The server did not return a valid DBByte upload link.");
  }

  return {
    key: result.key || key,
    url: result.url,
    method: result.method,
    headers: result.headers,
  };
}

function uploadDirectlyToDbbyte(
  file: File,
  link: UploadLink,
  onProgress?: (percent: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open(link.method, link.url, true);

    Object.entries(link.headers).forEach(([name, value]) => {
      xhr.setRequestHeader(name, value);
    });

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100);
        resolve();
      } else {
        reject(
          new Error(
            `DBByte upload failed (${xhr.status}). Check the bucket's upload permissions and CORS settings.`
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "The browser could not reach DBByte. Check your internet connection and DBByte bucket CORS settings."
        )
      );
    };

    xhr.ontimeout = () => {
      reject(new Error("The DBByte upload timed out. Please try again."));
    };

    xhr.timeout = 180_000;
    xhr.send(file);
  });
}

async function uploadToDbbyte(
  file: File,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    throw new Error("Only PDF files can be uploaded.");
  }

  if (file.size <= 0 || file.size > MAX_PDF_BYTES) {
    throw new Error("The PDF must be smaller than 25 MB.");
  }

  const uniqueName =
    `${crypto.randomUUID()}-${safeName(file.name)}`;

  const link = await requestUploadLink(file, uniqueName);

  // The file goes directly from the browser to DBByte.
  // It does not pass through Supabase Storage or the Vercel request body.
  await uploadDirectlyToDbbyte(file, link, onProgress);

  return link.key;
}

export async function listOfferingMaterials(
  offeringId: string
): Promise<AdminMaterial[]> {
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
  const key = await uploadToDbbyte(input.file, input.onProgress);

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
      "The PDF reached DBByte, but its app record could not be saved. " +
        error.message
    );
  }

  return data as unknown as AdminMaterial;
}

export async function replaceMaterialFile(
  material: AdminMaterial,
  file: File,
  onProgress?: (percent: number) => void
): Promise<AdminMaterial> {
  const key = await uploadToDbbyte(file, onProgress);

  const { data, error } = await supabase
    .from("study_materials")
    .update({
      file_path: `dbbyte:${key}`,
      file_name: file.name,
      file_size_bytes: file.size,
      external_url: null,
    })
    .eq("id", material.id)
    .select(ADMIN_SELECT)
    .single();

  if (error) {
    throw new Error(
      "The new PDF reached DBByte, but the app record could not be updated. " +
        error.message
    );
  }

  // Do not delete the old PDF. This preserves existing Supabase files
  // and older DBByte files if an admin replaces a resource.
  return data as unknown as AdminMaterial;
}

export async function setMaterialPublished(
  id: string,
  published: boolean
): Promise<void> {
  const { error } = await supabase
    .from("study_materials")
    .update({ is_published: published })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function setMaterialReadable(
  id: string,
  canRead: boolean
): Promise<void> {
  const { error } = await supabase
    .from("study_materials")
    .update({ can_read: canRead })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function deleteMaterial(
  material: AdminMaterial
): Promise<void> {
  const { error } = await supabase
    .from("study_materials")
    .delete()
    .eq("id", material.id);

  if (error) throw new Error(error.message);

  // Existing Supabase files are removed only when an admin explicitly
  // deletes their material record. Replacing a file never removes it.
  if (!isDbbytePath(material.file_path) && !material.external_url) {
    await supabase.storage
      .from(RESOURCE_BUCKET)
      .remove([material.file_path]);
  }
}

export async function getMaterialUrl(
  path: string,
  asDownload = false
): Promise<string> {
  if (isDbbytePath(path)) {
    throw new Error(
      "DBByte PDFs must be fetched through the secure PDF endpoint."
    );
  }

  const { data, error } = await supabase.storage
    .from(RESOURCE_BUCKET)
    .createSignedUrl(
      path,
      600,
      asDownload ? { download: true } : undefined
    );

  if (error || !data) {
    throw new Error(error?.message ?? "This file could not be opened.");
  }

  return data.signedUrl;
}

export async function listMyMaterials(): Promise<StudentMaterial[]> {
  const { data, error } = await supabase.rpc("student_materials");

  if (error) throw new Error(error.message);

  return (data ?? []) as unknown as StudentMaterial[];
}

export function formatSize(bytes: number | null): string {
  if (!bytes) return "—";

  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
