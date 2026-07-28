const { ethers } = require('ethers');

const RPC_URLS = {
  ethereum: 'https://ethereum-rpc.publicnode.com',
  bsc: 'https://bsc-dataseed1.binance.org',
  polygon: 'https://polygon-rpc.com',
  arbitrum: 'https://arb1.arbitrum.io/rpc',
  base: 'https://mainnet.base.org'
};

const ERC20_ABI = [
  'function allowance(address,address) view returns (uint256)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)'
];

// Common DeFi protocols that legitimately need approvals
const KNOWN_PROTOCOLS = {
  '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D': 'Uniswap V2 Router',
  '0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45': 'Uniswap V3 Router',
  '0xDef1C0ded9bec7F1a1670819833240f027b25EfF': '0x Exchange Proxy',
  '0x1111111254EEB25477B68fb85Ed929f73A960582': '1inch Router',
  '0xd9e1cE17f2641f24aE83637ab66a2cca9C378B9F': 'SushiSwap Router'
};

const MAX_UINT = ethers.MaxUint256;
const UNLIMITED_THRESHOLD = ethers.parseUnits('1000000000', 18);

class ApprovalMonitor {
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

  async checkApprovals(address, chain) {
    const provider = this.getProvider(chain);

    // In production, use event logs to find all Approval events for this wallet
    // For demo, we check common token approvals to known spenders
    const results = [];
    const risks = [];

    // Check Approval events from this address
    try {
      const block = await provider.getBlockNumber();
      const fromBlock = Math.max(0, block - 100000); // Last ~2 weeks

      const approvalTopic = ethers.id('Approval(address,address,uint256)');
      const logs = await provider.getLogs({
        fromBlock,
        toBlock: block,
        topics: [approvalTopic, ethers.zeroPadValue(address, 32)]
      });

      for (const log of logs.slice(0, 50)) { // Limit to 50 most recent
        try {
          const token = log.address;
          const spender = '0x' + log.topics[2].slice(26);
          const amount = BigInt(log.data);

          const contract = new ethers.Contract(token, ERC20_ABI, provider);
          let symbol = 'UNKNOWN';
          try { symbol = await contract.symbol(); } catch (e) {}

          const isUnlimited = amount >= UNLIMITED_THRESHOLD || amount === MAX_UINT;
          const protocol = KNOWN_PROTOCOLS[spender] || null;

          const entry = {
            token: symbol,
            tokenAddress: token,
            spender,
            spenderName: protocol,
            amount: amount.toString(),
            isUnlimited,
            isKnownProtocol: !!protocol
          };

          results.push(entry);

          if (isUnlimited && !protocol) {
            risks.push({
              level: 'high',
              type: 'unlimited_approval_unknown',
              desc: `Unlimited ${symbol} approval to unknown address ${spender.slice(0, 10)}...`
            });
          } else if (isUnlimited && protocol) {
            risks.push({
              level: 'low',
              type: 'unlimited_approval_known',
              desc: `Unlimited ${symbol} approval to ${protocol} (common but consider limiting)`
            });
          }
        } catch (e) {
          // Skip malformed logs
        }
      }
    } catch (e) {
      // RPC may not support full log range
    }

    const riskScore = risks.filter(r => r.level === 'high').length * 20 +
                      risks.filter(r => r.level === 'medium').length * 10;

    return {
      address,
      chain,
      totalApprovals: results.length,
      unlimitedApprovals: results.filter(r => r.isUnlimited).length,
      unknownSpenders: results.filter(r => !r.isKnownProtocol && r.isUnlimited).length,
      approvals: results.slice(0, 20),
      risks,
      riskScore: Math.min(100, riskScore),
      recommendation: riskScore > 40 ? 'REVOKE immediately' : riskScore > 0 ? 'Review and limit' : 'OK',
      analyzedAt: new Date().toISOString()
    };
  }
}

module.exports = { ApprovalMonitor };
