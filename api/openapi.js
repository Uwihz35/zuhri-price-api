import { cors } from "./_lib.js";
const spec = {
  "openapi": "3.0.3",
  "info": {
    "title": "Zuhri Price Check",
    "version": "1.2.0",
    "description": "Three paid data endpoints for agents: crypto spot price comparison (/price), Base mainnet gas (/gas), USD/IDR rate (/kurs). 0.01 USDC per call via x402 on Base.",
    "contact": {
      "name": "santriuwi17103",
      "url": "https://github.com/Uwihz35/zuhri-price-api"
    }
  },
  "servers": [
    {
      "url": "https://zuhri-price-api.vercel.app"
    }
  ],
  "tags": [
    {
      "name": "crypto"
    },
    {
      "name": "price"
    },
    {
      "name": "data"
    }
  ],
  "paths": {
    "/price": {
      "get": {
        "operationId": "priceCheck",
        "tags": [
          "crypto",
          "price",
          "data"
        ],
        "summary": "Compare BTC/ETH/SOL spot price across CoinGecko, Coinbase and Binance",
        "description": "Returns per-source spot prices, their average, and spread percentage. Pay 0.01 USDC via x402 (exact scheme, Base) per call.",
        "parameters": [
          {
            "name": "symbol",
            "in": "query",
            "required": false,
            "description": "Crypto symbol to price-check",
            "schema": {
              "type": "string",
              "enum": [
                "BTC",
                "ETH",
                "SOL"
              ],
              "default": "BTC"
            },
            "example": "BTC"
          }
        ],
        "x-payment-info": {
          "scheme": "exact",
          "network": "eip155:8453",
          "amount": "10000",
          "asset": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
          "payTo": "0xe970b0c969093bd4ad1e29437af474539e48da94",
          "maxTimeoutSeconds": 120,
          "extra": {
            "name": "USD Coin",
            "version": "2"
          }
        },
        "responses": {
          "200": {
            "description": "Price comparison",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "properties": {
                    "symbol": {
                      "type": "string"
                    },
                    "pair": {
                      "type": "string"
                    },
                    "sources": {
                      "type": "object",
                      "additionalProperties": {
                        "type": "number"
                      }
                    },
                    "average": {
                      "type": "number",
                      "nullable": true
                    },
                    "spread_pct": {
                      "type": "number",
                      "nullable": true
                    },
                    "ts": {
                      "type": "string",
                      "format": "date-time"
                    }
                  }
                },
                "example": {
                  "symbol": "BTC",
                  "pair": "BTC/USD",
                  "sources": {
                    "coingecko": 97000.1,
                    "coinbase": 96980.5,
                    "binance": 97010.2
                  },
                  "average": 96996.9,
                  "spread_pct": 0.03,
                  "ts": "2026-12-16T05:00:00.000Z"
                }
              }
            }
          },
          "402": {
            "description": "Payment required \u2014 x402 offer in body and PAYMENT-REQUIRED header"
          }
        }
      }
    },
    "/gas": {
      "get": {
        "operationId": "baseGasCheck",
        "tags": [
          "base",
          "gas",
          "data"
        ],
        "summary": "Live Base mainnet gas price",
        "description": "Returns Base mainnet gas price in gwei, current block and estimated transfer cost. Pay 0.01 USDC via x402 (exact scheme, Base) per call.",
        "x-payment-info": {
          "scheme": "exact",
          "network": "eip155:8453",
          "amount": "10000",
          "asset": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
          "payTo": "0xe970b0c969093bd4ad1e29437af474539e48da94",
          "maxTimeoutSeconds": 120,
          "extra": {
            "name": "USD Coin",
            "version": "2"
          }
        },
        "responses": {
          "200": {
            "description": "OK",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "additionalProperties": true
                }
              }
            }
          },
          "402": {
            "description": "Payment required \u2014 x402 offer in body and PAYMENT-REQUIRED header"
          }
        }
      }
    },
    "/kurs": {
      "get": {
        "operationId": "usdIdrKurs",
        "tags": [
          "fx",
          "idr",
          "data"
        ],
        "summary": "Live USD/IDR exchange rate",
        "description": "Returns live USD to Indonesian Rupiah exchange rate. Pay 0.01 USDC via x402 (exact scheme, Base) per call.",
        "x-payment-info": {
          "scheme": "exact",
          "network": "eip155:8453",
          "amount": "10000",
          "asset": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
          "payTo": "0xe970b0c969093bd4ad1e29437af474539e48da94",
          "maxTimeoutSeconds": 120,
          "extra": {
            "name": "USD Coin",
            "version": "2"
          }
        },
        "responses": {
          "200": {
            "description": "OK",
            "content": {
              "application/json": {
                "schema": {
                  "type": "object",
                  "additionalProperties": true
                }
              }
            }
          },
          "402": {
            "description": "Payment required \u2014 x402 offer in body and PAYMENT-REQUIRED header"
          }
        }
      }
    }
  }
};
export default function handler(req, res) { cors(res); res.status(200).json(spec); }
