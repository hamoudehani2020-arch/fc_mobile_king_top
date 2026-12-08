module.exports = async function (req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const ADMIN_PIN = process.env.FC_ADMIN_PIN;

  if (!url || !token) {
    return res.status(500).json({ ok: false, error: "متغيرات Upstash Redis غير مضافة في Vercel" });
  }

  if (req.method === "GET") {
    try {
      const r = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(["GET", "fcmobile_kingtop_data"])
      });
      const data = await r.json();
      if (data.error) return res.status(500).json({ ok: false, error: data.error });
      const parsed = data.result ? JSON.parse(data.result) : null;
      return res.status(200).json({ ok: true, data: parsed });
    } catch (e) {
      return res.status(500).json({ ok: false, error: e.message });
    }
  }

  if (req.method === "POST") {
    if (!ADMIN_PIN) {
      return res.status(500).json({ ok: false, error: "المتغير السري FC_ADMIN_PIN غير مضاف في Vercel" });
    }

    let body = {};
    try {
      body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    } catch (e) {
      body = {};
    }

    if (!body.pin || String(body.pin).trim() !== String(ADMIN_PIN).trim()) {
      return res.status(401).json({ ok: false, error: "رمز دخول الإدارة غير صحيح" });
    }

    if (body.action === "verify") {
      return res.status(200).json({ ok: true });
    }

    try {
      const payload = JSON.stringify({
        products: Array.isArray(body.products) ? body.products : [],
        settings: body.settings || {}
      });

      const r = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(["SET", "fcmobile_kingtop_data", payload])
      });
      const data = await r.json();
      if (data.error) return res.status(500).json({ ok: false, error: data.error });
      return res.status(200).json({ ok: true });
    } catch (e) {
      return res.status(500).json({ ok: false, error: e.message });
    }
  }

  return res.status(405).json({ ok: false, error: "Method Not Allowed" });
};
