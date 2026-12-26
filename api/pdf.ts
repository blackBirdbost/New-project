import { Readable } from "node:stream";

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL ??
  "https://tscsomlpvopgbmflzrzm.supabase.co";

const PUBLISHABLE_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_l4yrdHASiI_31lFR0TexdQ_6fG9zZd4";

const SUPABASE_BUCKET = "learning-resources";

const DBBYTE_CDN_BASE =
  process.env.DBBYTE_CDN_BASE_URL ??
  "https://cdn.dbbyte.com/e2192714/smart-exam-training";

function sendError(res: any, status: number, message: string) {
  res.status(status).json({ error: message });
}

function isSafeStoragePath(path: string): boolean {
  return (
    path.length > 0 &&
    path.length <= 500 &&
    !path.startsWith("/") &&
    !path.includes("..") &&
    /^[A-Za-z0-9._/-]+$/.test(path)
  );
}

function getDbbyteObjectKey(path: string): string | null {
  if (!path.startsWith("dbbyte:")) return null;

  const objectKey = path.slice("dbbyte:".length);

  if (
    !objectKey ||
    objectKey.length > 500 ||
    objectKey.startsWith("/") ||
    objectKey.includes("..") ||
    !/^[A-Za-z0-9._/-]+$/.test(objectKey)
  ) {
    return null;
  }

  return objectKey;
}

/**
 * Confirm that the signed-in student is allowed to access this resource.
 * The student_materials RPC returns resources available to that student.
 */
async function studentCanAccess(
  path: string,
  authorization: string
): Promise<boolean> {
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/rpc/student_materials`,
    {
      method: "POST",
      headers: {
        Authorization: authorization,
        apikey: PUBLISHABLE_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    }
  );

  if (!response.ok) return false;

  const materials = (await response.json()) as Array<{
    file_path?: string;
  }>;

  return (
    Array.isArray(materials) &&
    materials.some((material) => material.file_path === path)
  );
}

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    sendError(res, 405, "Method not allowed.");
    return;
  }

  const authorization = req.headers?.authorization as string | undefined;

  if (!authorization?.startsWith("Bearer ")) {
    sendError(res, 401, "Please sign in again.");
    return;
  }

  const url = new URL(req.url ?? "/", "https://app.local");
  const path = url.searchParams.get("path") ?? "";

  if (!path || path.length > 500) {
    sendError(res, 400, "Invalid or missing file path.");
    return;
  }

  try {
    // Check the student's actual resource access before serving either file type.
    const allowed = await studentCanAccess(path, authorization);

    if (!allowed) {
      sendError(res, 403, "You do not have permission to access this resource.");
      return;
    }

    let upstream: Response;

    if (path.startsWith("dbbyte:")) {
      const objectKey = getDbbyteObjectKey(path);

      if (!objectKey) {
        sendError(res, 400, "Invalid DBByte file path.");
        return;
      }

      const encodedKey = objectKey
        .split("/")
        .map((segment) => encodeURIComponent(segment))
        .join("/");

      upstream = await fetch(`${DBBYTE_CDN_BASE}/${encodedKey}`);
    } else {
      if (!isSafeStoragePath(path)) {
        sendError(res, 400, "Invalid Supabase file path.");
        return;
      }

      upstream = await fetch(
        `${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${path}`,
        {
          headers: {
            Authorization: authorization,
            apikey: PUBLISHABLE_KEY,
          },
        }
      );
    }

    if (!upstream.ok) {
      sendError(
        res,
        upstream.status === 404 ? 404 : 502,
        `The file could not be retrieved from storage (status ${upstream.status}).`
      );
      return;
    }

    // Some CDNs send generic or odd content types for PDFs, so accept any
    // type when the path itself ends in .pdf.
    const contentType = (upstream.headers.get("content-type") ?? "").toLowerCase();
    const looksLikePdfType =
      contentType.includes("pdf") ||
      contentType.includes("octet-stream") ||
      contentType.includes("binary");

    if (!looksLikePdfType && !path.toLowerCase().endsWith(".pdf")) {
      sendError(res, 415, "The requested file is not a supported PDF.");
      return;
    }

    res.setHeader("Content-Type", "application/pdf");
    const length = upstream.headers.get("content-length");
    if (length) res.setHeader("Content-Length", length);
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("Cache-Control", "private, no-store");
    res.status(200);

    // Send the file as it arrives instead of waiting for the whole file.
    if (upstream.body) {
      const stream = Readable.fromWeb(upstream.body as any);
      stream.on("error", (err) => {
        console.error("PDF stream error:", err);
        res.destroy(err);
      });
      stream.pipe(res);
    } else {
      res.end(Buffer.from(await upstream.arrayBuffer()));
    }
  } catch (error) {
    console.error("PDF delivery error:", error);
    if (!res.headersSent) {
      sendError(res, 500, "Unable to open this PDF. Please try again.");
    } else {
      res.destroy();
    }
  }
}
