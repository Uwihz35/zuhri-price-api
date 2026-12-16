import { cors } from "./_lib.js";
export default function handler(req, res) { cors(res); res.status(200).json({ ok: true }); }
