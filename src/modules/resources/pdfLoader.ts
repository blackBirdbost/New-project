import { getMaterialUrl } from "./materialService";
import {
  deleteCachedPdf, getCachedPdf, hasCachedPdf, listCachedKeys, putCachedPdf, requestPersistence,
} from "./offlineStore";

export interface PdfRef {
  file_path: string;
  file_name: string;
  file_size_bytes?: number | null;
}

export type Progress = (percent: number | null, loaded: number) => void;

// Stops two requests for the same file from running at the same time.
const inFlight = new Map<string, Promise<Blob>>();

function fetchPdf(m: PdfRef, onProgress?: Progress): Promise<Blob> {
  return getMaterialUrl(m.file_path).then(
    (url) =>
      new Promise<Blob>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("GET", url, true);
        xhr.responseType = "arraybuffer";

        xhr.onprogress = (e) => {
          const total = e.lengthComputable && e.total > 0 ? e.total : (m.file_size_bytes ?? 0);
          if (total > 0) onProgress?.(Math.min(99, Math.round((e.loaded / total) * 100)), e.loaded);
          else onProgress?.(null, e.loaded);
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            onProgress?.(100, xhr.response.byteLength);
            resolve(new Blob([xhr.response], { type: "application/pdf" }));
          } else {
            reject(new Error("The file could not be loaded."));
          }
        };
        xhr.onerror = () =>
          reject(new Error("No internet connection. Connect once to save this file on your phone."));
        xhr.send();
      })
  );
}

// Returns the file from the phone if it's saved. Otherwise downloads it and saves it.
export async function loadPdf(m: PdfRef, onProgress?: Progress): Promise<Blob> {
  const cached = await getCachedPdf(m.file_path).catch(() => null);
  if (cached) {
    onProgress?.(100, cached.size);
    return cached.blob;
  }

  const running = inFlight.get(m.file_path);
  if (running) return running;

  const job = fetchPdf(m, onProgress)
    .then(async (blob) => {
      await requestPersistence();
      await putCachedPdf({
        key: m.file_path,
        name: m.file_name,
        size: blob.size,
        savedAt: Date.now(),
        blob,
      }).catch(() => {});
      return blob;
    })
    .finally(() => inFlight.delete(m.file_path));

  inFlight.set(m.file_path, job);
  return job;
}

export async function isSavedOffline(m: PdfRef): Promise<boolean> {
  return hasCachedPdf(m.file_path).catch(() => false);
}

// Saves a file for offline use without opening it. Never throws.
export async function prefetchPdf(m: PdfRef): Promise<void> {
  try {
    await loadPdf(m);
  } catch {
    // Ignore: the student can still tap Save offline or Read later.
  }
}

export async function saveOffline(m: PdfRef, onProgress?: Progress): Promise<void> {
  await loadPdf(m, onProgress);
}

export async function removeOfflineCopy(m: PdfRef): Promise<void> {
  await deleteCachedPdf(m.file_path);
}

function triggerSave(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadPdf(m: PdfRef, onProgress?: Progress): Promise<void> {
  const blob = await loadPdf(m, onProgress);
  triggerSave(blob, m.file_name);
}

// Opens the file in a new tab. The tab opens first, so phone browsers don't block it.
export async function openPdf(m: PdfRef, onProgress?: Progress): Promise<void> {
  const tab = window.open("", "_blank");
  try {
    const blob = await loadPdf(m, onProgress);
    const url = URL.createObjectURL(blob);
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}

// Removes saved files that are no longer in the student's list (for example, replaced PDFs).
export async function pruneOffline(validPaths: string[]): Promise<void> {
  try {
    const keep = new Set(validPaths);
    const keys = await listCachedKeys();
    await Promise.all(keys.filter((k) => !keep.has(k)).map((k) => deleteCachedPdf(k)));
  } catch {
    // Not critical. Old copies are cleaned up on a later visit.
  }
}
