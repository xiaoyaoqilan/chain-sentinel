const { ethers } = require('ethers');

const RPC_URLS = {
  ethereum: 'https://ethereum-rpc.publicnode.com',
  bsc: 'https://bsc-dataseed1.binance.org',
  polygon: 'https://polygon-rpc.com',
  arbitrum: 'https://arb1.arbitrum.io/rpc',
  base: 'https://mainnet.base.org'
};

// Known scam/phishing addresses (sample - in production use a full database)
const KNOWN_MALICIOUS = new Set([
  '0x0000000000000000000000000000000000000001', // placeholder
]);

class WalletAnalyzer {
  constructor() {
    this.providers = {};
  }

  getProvider(chain) {
    if (!this.providers[chain]) {
      const rpc = RPC_URLS[chain];
      if (!rpc) throw new Error(`Unsupported chain: ${chain}`);
      this.providers[chain] = new ethers.JsonRpcProvider(rpc);
    }
    return this.providers[chain];
  }

  async analyze(address, chain) {
    const provider = this.getProvider(chain);
    const risks = [];
    let score = 100;

    // 1. Balance check
    const balance = await provider.getBalance(address);
    const balanceEth = ethers.formatEther(balance);

    // 2. Transaction count (nonce)
    const nonce = await provider.getTransactionCount(address);

    // 3. Check against known malicious addresses
    if (KNOWN_MALICIOUS.has(address.toLowerCase())) {
      risks.push({ level: 'critical', type: 'known_malicious', desc: 'Address is in known malicious database' });
      score -= 80;
    }

    // 4. Check if wallet interacts with known mixers/tornado
    // (simplified - in production check tx history)

    // 5. New wallet with high balance = suspicious
    if (nonce < 5 && parseFloat(balanceEth) > 10) {
      risks.push({ level: 'medium', type: 'new_whale', desc: `New wallet (${nonce} txs) with high balance (${parseFloat(balanceEth).toFixed(2)} ETH)` });
      score -= 10;
    }

    // 6. Empty wallet that recently received funds (potential drainer)
    if (parseFloat(balanceEth) < 0.001 && nonce > 100) {
      risks.push({ level: 'low', type: 'drained', desc: 'High activity wallet now empty - possible fund movement' });
      score -= 5;
    }

    score = Math.max(0, Math.min(100, score));
    const verdict = score >= 70 ? 'LOW RISK' : score >= 40 ? 'MODERATE RISK' : 'HIGH RISK';

    return {
      address,
      chain,
      balance: balanceEth,
      txCount: nonce,
      score,
      verdict,
      risks,
      analyzedAt: new Date().toISOString()
    };
  }
}

module.exports = { WalletAnalyzer };
