import { offer, cors, baseOf } from "./_lib.js";
export default function handler(req, res) {
  cors(res);
  const base = baseOf(req);
  res.status(200).json({
    openapi: "3.0.3",
    info: {
      title: "Zuhri Price Check", version: "1.1.0",
      description: "Live crypto spot price comparison across CoinGecko, Coinbase and Binance, with average and spread. 0.01 USDC per call via x402 on Base. Built for agents that need a sanity-checked price, not a single source.",
      contact: { name: "santriuwi17103", url: "https://github.com/Uwihz35/zuhri-price-api" },
    },
    servers: [{ url: base }],
    tags: [{ name: "crypto" }, { name: "price" }, { name: "data" }],
    paths: { "/price": { get: {
      operationId: "priceCheck",
      tags: ["crypto", "price", "data"],
      summary: "Compare BTC/ETH/SOL spot price across CoinGecko, Coinbase and Binance",
      description: "Returns per-source spot prices, their average, and spread percentage. Pay 0.01 USDC via x402 (exact scheme, Base) per call.",
      parameters: [{ name: "symbol", in: "query", required: false, description: "Crypto symbol to price-check", schema: { type: "string", enum: ["BTC", "ETH", "SOL"], default: "BTC" }, example: "BTC" }],
      "x-payment-info": offer(base).accepts[0],
      responses: {
        "200": { description: "Price comparison", content: { "application/json": { schema: { type: "object", properties: {
          symbol: { type: "string" }, pair: { type: "string" },
          sources: { type: "object", additionalProperties: { type: "number" } },
          average: { type: "number", nullable: true }, spread_pct: { type: "number", nullable: true },
          ts: { type: "string", format: "date-time" },
        } }, example: { symbol: "BTC", pair: "BTC/USD", sources: { coingecko: 97000.1, coinbase: 96980.5, binance: 97010.2 }, average: 96996.9, spread_pct: 0.03, ts: "2026-12-16T05:00:00.000Z" } } } },
        "402": { description: "Payment required — x402 offer in body and PAYMENT-REQUIRED header" },
      },
    } } },
  });
}
