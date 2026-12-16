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

export function offerFor(base, cfg) {
  const o = offer(base);
  o.resource = { url: `${base}${cfg.path}`, description: cfg.description, mimeType: "application/json", serviceName: cfg.name };
  o.extensions = { bazaar: { info: { input: { type: "http", method: "GET", queryParams: cfg.queryParams || {} }, output: { type: "json", example: cfg.example } } } };
  return o;
}
export function paidHandler(cfg, fn) {
  return async function handler(req, res) {
    cors(res);
    if (req.method === "OPTIONS") return res.status(204).end();
    const base = baseOf(req);
    const sig = req.headers["payment-signature"];
    if (!sig) {
      const o = offerFor(base, cfg);
      res.setHeader("PAYMENT-REQUIRED", Buffer.from(JSON.stringify(o)).toString("base64"));
      return res.status(402).json(o);
    }
    let payment;
    try { payment = JSON.parse(Buffer.from(sig, "base64").toString()); }
    catch { return res.status(400).json({ error: "Invalid payment" }); }
    const body = { x402Version: 2, paymentPayload: payment, paymentRequirements: offerFor(base, cfg).accepts[0] };
    const headers = { "content-type": "application/json" };
    try {
      const verify = await (await fetch(`${facilitator}/verify`, { method: "POST", headers, body: JSON.stringify(body) })).json();
      if (!verify.isValid) return res.status(402).json({ error: "Payment verification failed" });
      const settle = await (await fetch(`${facilitator}/settle`, { method: "POST", headers, body: JSON.stringify(body) })).json();
      if (!settle.success) return res.status(502).json({ error: "Payment settlement failed" });
      res.setHeader("PAYMENT-RESPONSE", Buffer.from(JSON.stringify(settle)).toString("base64"));
      return res.status(200).json(await fn(req));
    } catch { return res.status(502).json({ error: "Facilitator error" }); }
  };
}
export async function baseGas() {
  const rpc = "https://mainnet.base.org";
  const call = async (method, params = []) => (await (await fetch(rpc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(8000) })).json()).result;
  const [gasPrice, block] = await Promise.all([call("eth_gasPrice"), call("eth_blockNumber")]);
  const gwei = Number(BigInt(gasPrice)) / 1e9;
  return { chain: "Base", chainId: 8453, block: Number(BigInt(block)), gasPrice_gwei: gwei, transfer_cost_usd_at_3000eth: (gwei * 21000 * 3000) / 1e9, ts: new Date().toISOString() };
}
export async function kurs() {
  const r = await fetch("https://open.er-api.com/v6/latest/USD", { signal: AbortSignal.timeout(8000) });
  const j = await r.json();
  return { pair: "USD/IDR", rate: j.rates?.IDR ?? null, source: "open.er-api.com", updated: j.time_last_update_utc ?? null, ts: new Date().toISOString() };
}
