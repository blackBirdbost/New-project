const SUPABASE_URL = process.env.VITE_SUPABASE_URL ?? "https://tscsomlpvopgbmflzrzm.supabase.co";
const PUBLISHABLE_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_l4yrdHASiI_31lFR0TexdQ_6fG9zZd4";
const BUCKET = "learning-resources";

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

  const looksSafe =
    path.length > 0 &&
    path.length <= 300 &&
    !path.startsWith("/") &&
    !path.includes("..") &&
    /^[A-Za-z0-9._\-/]+$/.test(path);

  if (!looksSafe) {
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

  res.status(200);
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "inline");
  res.setHeader("Cache-Control", "private, no-store");
  const length = upstream.headers.get("content-length");
  if (length) res.setHeader("Content-Length", length);

  // Stream the bytes as they arrive, so the phone can show real progress.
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
