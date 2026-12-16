import { paidHandler, kurs } from "./_lib.js";
export default paidHandler({ path: "/kurs", name: "Zuhri USD/IDR Kurs", description: "Live USD to Indonesian Rupiah exchange rate for agents pricing in IDR. 0.01 USDC per call on Base.", example: { pair: "USD/IDR", rate: 16650.5, source: "open.er-api.com", ts: "2026-12-16T11:00:00.000Z" } }, async () => kurs());
