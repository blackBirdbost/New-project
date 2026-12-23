import { getMaterialUrl } from "./materialService";

// Downloads a PDF and reports progress as a percentage.
// If the server does not report the file size, percent is null and only the bytes received are shown.
export async function downloadWithProgress(
  m: { file_path: string; file_name: string },
  onProgress: (percent: number | null, loadedBytes: number) => void
): Promise<void> {
  const url = await getMaterialUrl(m.file_path, true);
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error("The file could not be downloaded.");

  const total = Number(res.headers.get("content-length")) || 0;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  onProgress(total ? 0 : null, 0);

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      onProgress(total ? Math.min(100, Math.round((loaded / total) * 100)) : null, loaded);
    }
  }

  const blob = new Blob(chunks as unknown as BlobPart[], { type: "application/pdf" });
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = m.file_name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
