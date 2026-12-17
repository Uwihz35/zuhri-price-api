import { offer, cors, baseOf } from "./_lib.js";
export default function handler(req, res) {
  cors(res);
  const base = baseOf(req);
  const resources = ["/price", "/gas", "/kurs"].map((p) => ({ url: `${base}${p}`, method: "GET", ...offer(base).accepts[0] }));
  res.status(200).json({ x402Version: 2, resources });
}
