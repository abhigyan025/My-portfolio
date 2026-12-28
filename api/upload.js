export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const { image, pass } = req.body || {};
  const { ADMIN_PASS, SANITY_TOKEN } = process.env;
  if (!ADMIN_PASS || !SANITY_TOKEN) return res.status(500).json({ error: "Server not configured" });
  if (pass !== ADMIN_PASS) return res.status(401).json({ error: "Unauthorized" });
  if (typeof image !== "string" || !image || image.length > 4000000) return res.status(400).json({ error: "Missing or oversized image" });
  try {
    const r = await fetch("https://zsm7toak.api.sanity.io/v2024-01-01/assets/images/production", {
      method: "POST",
      headers: { "Content-Type": "image/jpeg", Authorization: `Bearer ${SANITY_TOKEN}` },
      body: Buffer.from(image, "base64")
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data });
    return res.status(200).json({ url: data.document.url });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
