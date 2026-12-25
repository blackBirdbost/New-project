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

const inFlight = new Map<string, Promise<Blob>>();

// Used only for "Save offline" and the first-page preview.
async function fetchPdf(m: PdfRef, onProgress?: Progress): Promise<Blob> {
  const url = await getMaterialUrl(m.file_path);

  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new Error("Could not load the file into the app. Use Read or Download instead.");
  }
  if (!res.ok) throw new Error(`The file could not be loaded (server error ${res.status}).`);

  const total = Number(res.headers.get("content-length")) || m.file_size_bytes || 0;
  if (!res.body) {
    const buffer = await res.arrayBuffer();
    onProgress?.(100, buffer.byteLength);
    return new Blob([buffer], { type: "application/pdf" });
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      if (total > 0) onProgress?.(Math.min(99, Math.round((loaded / total) * 100)), loaded);
      else onProgress?.(null, loaded);
    }
  }
  onProgress?.(100, loaded);
  return new Blob(chunks as unknown as BlobPart[], { type: "application/pdf" });
}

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
      });
      return blob;
    })
    .finally(() => inFlight.delete(m.file_path));

  inFlight.set(m.file_path, job);
  return job;
}

export async function loadOfflinePdf(m: PdfRef): Promise<Blob> {
  const cached = await getCachedPdf(m.file_path);
  if (!cached) throw new Error("This file is not saved on this phone. Tap Save offline first.");
  return cached.blob;
}

export async function isSavedOffline(m: PdfRef): Promise<boolean> {
  return hasCachedPdf(m.file_path).catch(() => false);
}

export async function prefetchPdf(m: PdfRef): Promise<boolean> {
  try {
    await loadPdf(m);
  } catch {
    // The check below decides the result.
  }
  return isSavedOffline(m);
}

export async function saveOffline(m: PdfRef, onProgress?: Progress): Promise<void> {
  await loadPdf(m, onProgress);
}

export async function removeOfflineCopy(m: PdfRef): Promise<void> {
  await deleteCachedPdf(m.file_path);
}

// Read: the browser opens the secure link itself. The app does not download the file.
export async function openPdf(m: PdfRef): Promise<void> {
  const tab = window.open("", "_blank");
  try {
    const url = await getMaterialUrl(m.file_path);
    if (tab) tab.location.href = url;
    else window.location.href = url;
  } catch (e) {
    tab?.close();
    throw e;
  }
}

// Download: the same secure link, asking the browser to save the file.
export async function downloadPdf(m: PdfRef): Promise<void> {
  const url = await getMaterialUrl(m.file_path, true);
  const a = document.createElement("a");
  a.href = url;
  a.download = m.file_name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// Read offline: opens the copy saved on this phone.
export async function openOfflinePdf(m: PdfRef): Promise<void> {
  const tab = window.open("", "_blank");
  try {
    const blob = await loadOfflinePdf(m);
    const url = URL.createObjectURL(blob);
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}

export async function pruneOffline(validPaths: string[]): Promise<void> {
  try {
    const keep = new Set(validPaths);
    const keys = await listCachedKeys();
    await Promise.all(keys.filter((k) => !keep.has(k)).map((k) => deleteCachedPdf(k)));
  } catch {
    // Not critical.
  }
}
