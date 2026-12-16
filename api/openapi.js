import { offer, cors, baseOf } from "./_lib.js";
export default function handler(req, res) {
  cors(res);
  res.status(200).json({
    openapi: "3.0.3",
    info: { title: "Zuhri Price Check", version: "1.0.0", description: "Live crypto spot price comparison across CoinGecko, Coinbase and Binance. 0.01 USDC per call via x402 on Base." },
    paths: { "/price": { get: {
      summary: "Compare spot price across 3 free sources",
      parameters: [{ name: "symbol", in: "query", schema: { type: "string", enum: ["BTC", "ETH", "SOL"], default: "BTC" } }],
      "x-payment-info": offer(baseOf(req)).accepts[0],
      responses: { "200": { description: "Price comparison" }, "402": { description: "Payment required" } },
    } } },
  });
}
