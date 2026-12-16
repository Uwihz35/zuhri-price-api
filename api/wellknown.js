import { offer, cors, baseOf } from "./_lib.js";
export default function handler(req, res) {
  cors(res);
  const base = baseOf(req);
  res.status(200).json({ x402Version: 2, resources: [{ url: `${base}/price`, method: "GET", ...offer(base).accepts[0] }] });
}
