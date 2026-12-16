import { offer, cors, baseOf, prices, facilitator } from "./_lib.js";
export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  const base = baseOf(req);
  const sig = req.headers["payment-signature"];
  if (!sig) {
    const o = offer(base);
    res.setHeader("PAYMENT-REQUIRED", Buffer.from(JSON.stringify(o)).toString("base64"));
    return res.status(402).json(o);
  }
  let payment;
  try { payment = JSON.parse(Buffer.from(sig, "base64").toString()); }
  catch { return res.status(400).json({ error: "Invalid payment" }); }
  const body = { x402Version: 2, paymentPayload: payment, paymentRequirements: offer(base).accepts[0] };
  const headers = { "content-type": "application/json" };
  try {
    const verify = await (await fetch(`${facilitator}/verify`, { method: "POST", headers, body: JSON.stringify(body) })).json();
    if (!verify.isValid) return res.status(402).json({ error: "Payment verification failed" });
    const settle = await (await fetch(`${facilitator}/settle`, { method: "POST", headers, body: JSON.stringify(body) })).json();
    if (!settle.success) return res.status(502).json({ error: "Payment settlement failed" });
    res.setHeader("PAYMENT-RESPONSE", Buffer.from(JSON.stringify(settle)).toString("base64"));
    const symbol = String(req.query.symbol || "BTC").toUpperCase();
    return res.status(200).json(await prices(symbol));
  } catch { return res.status(502).json({ error: "Facilitator error" }); }
}
