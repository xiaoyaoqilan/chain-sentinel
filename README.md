# ChainSentinel 🛡️

**AI-powered on-chain security scanner. Detect rug pulls, honeypots, and risky approvals instantly.**

Built for the [OKX AI Genesis Hackathon](https://hackquest.io/en/hackathons/OKXAI-Genesis-Hackathon) (July 2026).

## What It Does

ChainSentinel analyzes any on-chain address in seconds:

- **Token Analysis** — Scans contract bytecode for hidden mint, blacklist, pause, and proxy patterns. Checks ownership concentration and liquidity risks.
- **Wallet Analysis** — Detects anomalous balance patterns, new whale wallets, and known malicious associations.
- **Approval Monitoring** — Flags unlimited token approvals to unknown contracts before they drain your wallet.
- **Multi-chain** — Ethereum, BSC, Polygon, Arbitrum, Base.

## Quick Start

```bash
# Install dependencies
npm install

# Copy env config
cp .env.example .env

# Start server
npm start

# Open http://localhost:3000
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/scan` | POST | Auto-detect address type and run full scan |
| `/api/analyze/token` | POST | Analyze a token contract |
| `/api/analyze/wallet` | POST | Analyze a wallet address |
| `/api/analyze/approvals` | POST | Check token approvals |

### Example

```bash
curl -X POST http://localhost:3000/api/scan \
  -H "Content-Type: application/json" \
  -d '{"address": "0xdAC17F958D2ee523a2206206994597C13D831ec7", "chain": "ethereum"}'
```

Response:
```json
{
  "address": "0xdAC17F958D2ee523a2206206994597C13D831ec7",
  "chain": "ethereum",
  "info": { "name": "Tether USD", "symbol": "USDT", "decimals": 6 },
  "score": 75,
  "verdict": "LIKELY SAFE",
  "risks": [
    { "level": "medium", "type": "has_owner", "desc": "Contract has owner" },
    { "level": "high", "type": "pause_trading", "desc": "Contains pause function" }
  ],
  "type": "token"
}
```

## How It Works

1. **Bytecode Analysis** — Scans deployed contract code for known malicious function signatures (mint, blacklist, pause, setFee, maxTx).
2. **Ownership Check** — Detects centralized control via `owner()` and upgradeable proxy patterns (EIP-1967).
3. **Concentration Analysis** — Measures deployer/whale token holdings relative to total supply.
4. **Approval Scanning** — Parses `Approval` event logs to find unlimited allowances to unverified spenders.
5. **Risk Scoring** — Weighted scoring algorithm produces a 0-100 safety score with clear verdict.

## Tech Stack

- **Backend**: Node.js + Express
- **Blockchain**: ethers.js v6 (multi-chain RPC)
- **Frontend**: Vanilla HTML/CSS/JS (zero dependencies, instant load)
- **Deployment**: Compatible with any Node.js hosting / Vercel / Railway

## Roadmap

- [ ] Integrate OKX OnchainOS Agentic Wallet for one-click approval revocation
- [ ] Add real-time monitoring (WebSocket alerts for new risky approvals)
- [ ] Expand to Solana (Rust-based contract analysis)
- [ ] AI-powered natural language reports (LLM summary of findings)
- [ ] Browser extension for inline warnings on DEX UIs

## License

MIT
