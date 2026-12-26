import { supabase } from "@/integrations/supabase/client";

export type FetchProgress = (percent: number | null, loaded: number) => void;

const MAX_ATTEMPTS = 3;
const RETRY_DELAYS_MS = [800, 2500];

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

class FetchFailure extends Error {
  constructor(message: string, public retryable: boolean) {
    super(message);
  }
}

function attemptDownload(
  filePath: string,
  token: string,
  sizeHint: number | null | undefined,
  onProgress?: FetchProgress
): Promise<Blob> {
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
        if (!blob || blob.size === 0) {
          reject(new FetchFailure("The file arrived empty. Please try again.", true));
          return;
        }
        onProgress?.(100, blob.size);
        resolve(blob);
        return;
      }
      // Sign-in and permission errors will not fix themselves, so do not retry them.
      const retryable = xhr.status >= 500 || xhr.status === 408 || xhr.status === 429;
      readErrorText(blob).then((reason) => {
        reject(
          new FetchFailure(
            `${reason || "The file could not be opened."} (code ${xhr.status})`,
            retryable
          )
        );
      });
    };

    xhr.onerror = () =>
      reject(new FetchFailure("Network problem. Check the connection and try again.", true));
    xhr.ontimeout = () =>
      reject(new FetchFailure("The download took too long. Please try again.", true));
    xhr.timeout = 180_000; // 3 minutes, enough for a large book on a slow connection

    xhr.send();
  });
}

export async function fetchMaterialBlob(
  filePath: string,
  sizeHint: number | null | undefined,
  onProgress?: FetchProgress
): Promise<Blob> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please sign in again.");

  let lastError: Error | null = null;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      return await attemptDownload(filePath, token, sizeHint, onProgress);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const retryable = err instanceof FetchFailure && err.retryable;
      if (!retryable || attempt === MAX_ATTEMPTS - 1) break;
      onProgress?.(null, 0); // Show that the download is restarting.
      await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt] ?? 2500));
    }
  }

  throw lastError ?? new Error("The file could not be opened.");
}
