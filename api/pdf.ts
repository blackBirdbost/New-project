const SUPABASE_URL = process.env.VITE_SUPABASE_URL ?? "https://tscsomlpvopgbmflzrzm.supabase.co";
const PUBLISHABLE_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_l4yrdHASiI_31lFR0TexdQ_6fG9zZd4";
const BUCKET = "learning-resources";

const DBBYTE_API = "https://api.dbbyte.com";
const DBBYTE_BUCKET = process.env.DBBYTE_BUCKET ?? "smart-exam-training";
const DBBYTE_KEY = process.env.DBBYTE_API_KEY;

const isSafeName = (p: string) =>
  p.length > 0 && p.length <= 300 && !p.startsWith("/") && !p.includes("..") && /^[A-Za-z0-9._\-/]+$/.test(p);

// Asks Supabase whether this signed-in user may read this material (row-level security applies).
async function userCanRead(auth: string, filePath: string): Promise<boolean> {
  const url =
    `${SUPABASE_URL}/rest/v1/study_materials?select=id&limit=1` +
    `&file_path=eq.${encodeURIComponent(filePath)}`;
  const res = await fetch(url, { headers: { Authorization: auth, apikey: PUBLISHABLE_KEY } });
  if (!res.ok) return false;
  const rows = (await res.json()) as unknown[];
  return rows.length > 0;
}

// Gets a short-lived signed link from DBByte, then returns the file as a response.
async function dbbyteSignedUrl(name: string): Promise<string> {
  const res = await fetch(
    `${DBBYTE_API}/storage/${DBBYTE_BUCKET}/sign/${encodeURIComponent(name)}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${DBBYTE_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expiresIn: 3600 }),
    }
  );
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`DBByte signing failed (status ${res.status}). ${detail.slice(0, 160)}`);
  }
  const data = (await res.json()) as { url?: string };
  if (!data.url) throw new Error("DBByte returned no signed link.");
  return data.url;
}

async function pipeUpstream(upstream: Response, res: any) {
  res.status(200);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "inline");
  res.setHeader("Cache-Control", "private, no-store");
  const length = upstream.headers.get("content-length");
  if (length) res.setHeader("Content-Length", length);

  if (!upstream.body) {
    res.send(Buffer.from(await upstream.arrayBuffer()));
    return;
  }
  const reader = upstream.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) res.write(Buffer.from(value));
  }
  res.end();
}

export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  const auth = req.headers?.authorization as string | undefined;
  if (!auth || !auth.startsWith("Bearer ")) {
    res.status(401).json({ error: "Please sign in again." });
    return;
  }

  const url = new URL(req.url ?? "/", "https://app.local");
  const path = url.searchParams.get("path") ?? "";

  try {
    // DBByte books: the stored path is "dbbyte:<file name>".
    if (path.startsWith("dbbyte:")) {
      const name = path.slice(7);
      if (!isSafeName(name)) {
        res.status(400).json({ error: `Invalid file path (received: "${path.slice(0, 80)}").` });
        return;
      }
      if (!DBBYTE_KEY) {
        res.status(500).json({ error: "Server is missing DBBYTE_API_KEY." });
        return;
      }
      if (!(await userCanRead(auth, path))) {
        res.status(403).json({ error: "This file is not available to your account." });
        return;
      }
      const signed = await dbbyteSignedUrl(name);
      const upstream = await fetch(signed);
      if (!upstream.ok) {
        res.status(502).json({ error: `DBByte could not send the file (status ${upstream.status}).` });
        return;
      }
      await pipeUpstream(upstream, res);
      return;
    }

    // Supabase books: unchanged.
    if (!isSafeName(path)) {
      res.status(400).json({ error: `Invalid file path (received: "${path.slice(0, 80)}").` });
      return;
    }

    const upstream = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
      headers: { Authorization: auth, apikey: PUBLISHABLE_KEY },
    });
    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => "");
      res.status(upstream.status === 404 ? 404 : 403).json({
        error: `Supabase refused this file (status ${upstream.status}). ${detail.slice(0, 160)}`,
      });
      return;
    }
    await pipeUpstream(upstream, res);
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : "Server error." });
  }
}
