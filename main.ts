// Zuhri Price Check API — x402 v2 paid endpoint (Deno Deploy).
const payTo = "0xe970b0c969093bd4ad1e29437af474539e48da94";
const facilitator = "https://x402.org/facilitator";

function offer(base: string) {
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
      scheme: "exact",
      network: "eip155:8453",
      amount: "10000",
      asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      payTo,
      maxTimeoutSeconds: 120,
      extra: { name: "USD Coin", version: "2" },
    }],
  };
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE",
  "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE",
};
const json = (code: number, obj: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(obj), { status: code, headers: { "content-type": "application/json", ...CORS, ...extra } });

async function prices(symbol: string) {
  const ids: Record<string, string> = { BTC: "bitcoin", ETH: "ethereum", SOL: "solana" };
  const id = ids[symbol] || "bitcoin";
  const out: Record<string, number> = {};
  const jobs: [string, string, (j: any) => number][] = [
    ["coingecko", `https://api.coingecko.com/api/v3/simple/price?ids=${id}&vs_currencies=usd`, (j) => j[id]?.usd],
    ["coinbase", `https://api.coinbase.com/v2/prices/${symbol}-USD/spot`, (j) => Number(j.data?.amount)],
    ["binance", `https://api.binance.com/api/v3/ticker/price?symbol=${symbol}USDT`, (j) => Number(j.price)],
  ];
  await Promise.all(jobs.map(async ([name, url, pick]) => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
      const v = pick(await r.json());
      if (v > 0) out[name] = v;
    } catch { /* source down */ }
  }));
  const vals = Object.values(out);
  return {
    symbol, pair: `${symbol}/USD`, sources: out,
    average: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null,
    spread_pct: vals.length > 1 ? ((Math.max(...vals) - Math.min(...vals)) / Math.min(...vals)) * 100 : null,
    ts: new Date().toISOString(),
  };
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const base = `${url.protocol}//${url.host}`;
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (url.pathname === "/openapi.json") {
    return json(200, {
      openapi: "3.0.3",
      info: { title: "Zuhri Price Check", version: "1.0.0", description: "Live crypto spot price comparison across CoinGecko, Coinbase and Binance. 0.01 USDC per call via x402 on Base." },
      paths: { "/price": { get: {
        summary: "Compare spot price across 3 free sources",
        parameters: [{ name: "symbol", in: "query", schema: { type: "string", enum: ["BTC", "ETH", "SOL"], default: "BTC" } }],
        "x-payment-info": offer(base).accepts[0],
        responses: { "200": { description: "Price comparison" }, "402": { description: "Payment required" } },
      } } },
    });
  }
  if (url.pathname === "/.well-known/x402") {
    return json(200, { x402Version: 2, resources: [{ url: `${base}/price`, method: "GET", ...offer(base).accepts[0] }] });
  }
  if (url.pathname === "/health") return json(200, { ok: true });
  if (url.pathname === "/price") {
    const sig = req.headers.get("payment-signature");
    if (!sig) {
      const o = offer(base);
      return json(402, o, { "PAYMENT-REQUIRED": btoa(JSON.stringify(o)) });
    }
    let payment;
    try { payment = JSON.parse(atob(sig)); } catch { return json(400, { error: "Invalid payment" }); }
    const body = { x402Version: 2, paymentPayload: payment, paymentRequirements: offer(base).accepts[0] };
    const headers = { "content-type": "application/json" };
    try {
      const verify = await (await fetch(`${facilitator}/verify`, { method: "POST", headers, body: JSON.stringify(body) })).json();
      if (!verify.isValid) return json(402, { error: "Payment verification failed" });
      const settle = await (await fetch(`${facilitator}/settle`, { method: "POST", headers, body: JSON.stringify(body) })).json();
      if (!settle.success) return json(502, { error: "Payment settlement failed" });
      const symbol = (url.searchParams.get("symbol") || "BTC").toUpperCase();
      return json(200, await prices(symbol), { "PAYMENT-RESPONSE": btoa(JSON.stringify(settle)) });
    } catch { return json(502, { error: "Facilitator error" }); }
  }
  return json(404, { error: "Not found" });
});
