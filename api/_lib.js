export const payTo = "0xe970b0c969093bd4ad1e29437af474539e48da94";
export const facilitator = "https://x402.org/facilitator";
export function offer(base) {
  return {
    x402Version: 2,
    error: "Payment required",
    resource: {
      url: `${base}/price`,
      description: "Compare live BTC/USD (or ETH/SOL) spot price across CoinGecko, Coinbase and Binance in one call, with spread. 0.01 USDC per call on Base.",
      mimeType: "application/json",
      serviceName: "Zuhri Price Check",
    },
    accepts: [{
      scheme: "exact", network: "eip155:8453", amount: "10000",
      asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      payTo, maxTimeoutSeconds: 120, extra: { name: "USD Coin", version: "2" },
    }],
    extensions: {
      bazaar: {
        info: {
          input: {
            type: "http", method: "GET",
            queryParams: { symbol: { type: "string", enum: ["BTC", "ETH", "SOL"], default: "BTC", description: "Crypto symbol to price-check" } },
          },
          output: {
            type: "json",
            example: { symbol: "BTC", pair: "BTC/USD", sources: { coingecko: 97000.1, coinbase: 96980.5, binance: 97010.2 }, average: 96996.9, spread_pct: 0.03, ts: "2026-12-16T05:00:00.000Z" },
          },
        },
      },
    },
  };
}
export function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, PAYMENT-SIGNATURE");
  res.setHeader("Access-Control-Expose-Headers", "PAYMENT-REQUIRED, PAYMENT-RESPONSE");
}
export function baseOf(req) { return `https://${req.headers.host}`; }
export async function prices(symbol) {
  const ids = { BTC: "bitcoin", ETH: "ethereum", SOL: "solana" };
  const id = ids[symbol] || "bitcoin";
  const out = {};
  const jobs = [
    ["coingecko", `https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd`, j => j[id]?.usd],
    ["coinbase", `https://api.coinbase.com/v2/prices/${symbol}-USD/spot`, j => Number(j.data?.amount)],
    ["binance", `https://api.binance.com/api/v3/ticker/price?symbol=${symbol}USDT`, j => Number(j.price)],
  ];
  await Promise.all(jobs.map(async ([name, url, pick]) => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
      const v = pick(await r.json());
      if (v > 0) out[name] = v;
    } catch {}
  }));
  const vals = Object.values(out);
  return { symbol, pair: `${symbol}/USD`, sources: out,
    average: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null,
    spread_pct: vals.length > 1 ? ((Math.max(...vals) - Math.min(...vals)) / Math.min(...vals)) * 100 : null,
    ts: new Date().toISOString() };
}
