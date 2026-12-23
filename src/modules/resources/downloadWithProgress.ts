import { getMaterialUrl } from "./materialService";

// Downloads a PDF and reports progress.
// percent is null only when neither the server nor the database knows the file size.
export async function downloadWithProgress(
  m: { file_path: string; file_name: string; file_size_bytes?: number | null },
  onProgress: (percent: number | null, loadedBytes: number) => void
): Promise<void> {
  const url = await getMaterialUrl(m.file_path, true);
  const knownSize = m.file_size_bytes ?? 0;

  const blob = await new Promise<Blob>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", url, true);
    xhr.responseType = "blob";

    xhr.onprogress = (e) => {
      const total = e.lengthComputable && e.total > 0 ? e.total : knownSize;
      if (total > 0) {
        // Stop at 99 until the file is fully received and saved.
        onProgress(Math.min(99, Math.round((e.loaded / total) * 100)), e.loaded);
      } else {
        onProgress(null, e.loaded);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(xhr.response as Blob);
      } else {
        reject(new Error("The file could not be downloaded."));
      }
    };
    xhr.onerror = () => reject(new Error("Network problem. Check the connection and try again."));
    xhr.send();
  });

  onProgress(100, blob.size);

  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = m.file_name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
