import { supabase } from "@/integrations/supabase/client";

export type FetchProgress = (percent: number | null, loaded: number) => void;

export async function fetchMaterialBlob(
  filePath: string,
  sizeHint: number | null | undefined,
  onProgress?: FetchProgress
): Promise<Blob> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please sign in again.");

  return new Promise<Blob>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", `/api/pdf?path=${encodeURIComponent(filePath)}`, true);
    xhr.responseType = "blob";
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    xhr.onprogress = (e) => {
      const total = e.lengthComputable && e.total > 0 ? e.total : sizeHint ?? 0;
      if (total > 0) onProgress?.(Math.min(99, Math.round((e.loaded / total) * 100)), e.loaded);
      else onProgress?.(null, e.loaded);
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const blob = xhr.response as Blob;
        onProgress?.(100, blob.size);
        resolve(blob);
        return;
      }
      if (xhr.status === 401) reject(new Error("Please sign in again."));
      else if (xhr.status === 403 || xhr.status === 404) {
        reject(new Error("This file is not available to your account."));
      } else {
        reject(new Error(`The file could not be opened (error ${xhr.status}).`));
      }
    };

    xhr.onerror = () => reject(new Error("Network problem. Check the connection and try again."));
    xhr.send();
  });
}
