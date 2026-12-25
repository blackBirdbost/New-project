import { supabase } from "@/integrations/supabase/client";

export type FetchProgress = (percent: number | null, loaded: number) => void;

function readErrorText(blob: Blob): Promise<string> {
  return blob.text().then((t) => {
    try {
      const parsed = JSON.parse(t) as { error?: string };
      return parsed.error ?? t.slice(0, 200);
    } catch {
      return t.slice(0, 200);
    }
  }).catch(() => "");
}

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
      const blob = xhr.response as Blob;
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100, blob.size);
        resolve(blob);
        return;
      }
      readErrorText(blob).then((reason) => {
        reject(new Error(`${reason || "The file could not be opened."} (code ${xhr.status})`));
      });
    };

    xhr.onerror = () => reject(new Error("Network problem. Check the connection and try again."));
    xhr.send();
  });
}
