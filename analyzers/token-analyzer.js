const { ethers } = require('ethers');

// Chain RPC endpoints
const RPC_URLS = {
  ethereum: 'https://ethereum-rpc.publicnode.com',
  bsc: 'https://bsc-dataseed1.binance.org',
  polygon: 'https://polygon-rpc.com',
  arbitrum: 'https://arb1.arbitrum.io/rpc',
  base: 'https://mainnet.base.org',
  solana: null // handled separately
};

// Minimal ERC20 ABI for analysis
const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function owner() view returns (address)',
  'function balanceOf(address) view returns (uint256)',
  'function allowance(address,address) view returns (uint256)',
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'event Approval(address indexed owner, address indexed spender, uint256 value)'
];

// Common honeypot/scam indicators
const SUSPICIOUS_PATTERNS = [
  { name: 'hidden_mint', sig: '0x40c10f19' }, // mint(address,uint256)
  { name: 'blacklist', sig: '0x44337ea1' }, // blacklist(address)
  { name: 'set_fee', sig: '0x69fe0e2d' }, // setFee(uint256)
  { name: 'pause_trading', sig: '0x8456cb59' }, // pause()
  { name: 'max_tx_limit', sig: '0x2bffc7ed' }, // setMaxTx(uint256)
];

class TokenAnalyzer {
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

  async isContract(address, chain) {
    const provider = this.getProvider(chain);
    const code = await provider.getCode(address);
    return code !== '0x';
  }

  async analyze(address, chain) {
    const provider = this.getProvider(chain);
    const contract = new ethers.Contract(address, ERC20_ABI, provider);

    const risks = [];
    let score = 100; // Start at 100 (safe), deduct for risks

    // 1. Basic token info
    let info = {};
    try {
      info = {
        name: await contract.name(),
        symbol: await contract.symbol(),
        decimals: Number(await contract.decimals()),
        totalSupply: (await contract.totalSupply()).toString()
      };
    } catch (e) {
      risks.push({ level: 'high', type: 'not_erc20', desc: 'Not a standard ERC20 token' });
      score -= 40;
    }

    // 2. Check for owner (centralized control)
    try {
      const owner = await contract.owner();
      if (owner !== ethers.ZeroAddress) {
        risks.push({ level: 'medium', type: 'has_owner', desc: `Contract has owner: ${owner.slice(0, 10)}...` });
        score -= 10;
      }
    } catch (e) {
      // No owner function = good (renounced)
    }

    // 3. Check bytecode for suspicious function signatures
    const code = await provider.getCode(address);
    for (const pattern of SUSPICIOUS_PATTERNS) {
      if (code.includes(pattern.sig.slice(2))) {
        risks.push({ level: 'high', type: pattern.name, desc: `Contains ${pattern.name} function` });
        score -= 15;
      }
    }

    // 4. Check liquidity (top holders concentration)
    try {
      const totalSupply = await contract.totalSupply();
      const deployer = await this.getDeployer(address, provider);
      if (deployer) {
        const deployerBalance = await contract.balanceOf(deployer);
        const concentration = Number(deployerBalance * 100n / totalSupply);
        if (concentration > 50) {
          risks.push({ level: 'critical', type: 'whale_concentration', desc: `Deployer holds ${concentration}% of supply` });
          score -= 30;
        } else if (concentration > 20) {
          risks.push({ level: 'medium', type: 'high_concentration', desc: `Deployer holds ${concentration}% of supply` });
          score -= 10;
        }
      }
    } catch (e) {
      // Skip if can't check
    }

    // 5. Check contract age
    try {
      const block = await provider.getBlockNumber();
      const deployBlock = await this.getDeployBlock(address, provider);
      if (deployBlock) {
        const age = block - deployBlock;
        if (age < 1000) { // Less than ~4 hours old
          risks.push({ level: 'medium', type: 'new_contract', desc: `Very new contract (${age} blocks old)` });
          score -= 10;
        }
      }
    } catch (e) {}

    // 6. Check if proxy contract (upgradeable = risk)
    const proxySlot = '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc';
    try {
      const impl = await provider.getStorage(address, proxySlot);
      if (impl !== '0x0000000000000000000000000000000000000000000000000000000000000000') {
        risks.push({ level: 'high', type: 'proxy_contract', desc: 'Upgradeable proxy contract - logic can be changed' });
        score -= 20;
      }
    } catch (e) {}

    score = Math.max(0, Math.min(100, score));
    const verdict = score >= 70 ? 'LIKELY SAFE' : score >= 40 ? 'CAUTION' : 'HIGH RISK';

    return {
      address,
      chain,
      info,
      score,
      verdict,
      risks,
      analyzedAt: new Date().toISOString()
    };
  }

  async getDeployer(address, provider) {
    // Use binary search to find creation tx (simplified)
    try {
      const block = await provider.getBlockNumber();
      let low = 0, high = block;
      const code = await provider.getCode(address);
      if (code === '0x') return null;

      // Simple heuristic: check recent blocks
      for (let i = Math.max(0, block - 10000); i <= block; i += 1000) {
        const codeAt = await provider.getCode(address, i);
        if (codeAt === '0x') {
          low = i;
        } else {
          high = i;
          break;
        }
      }
      return null; // Simplified - in production use etherscan API
    } catch (e) {
      return null;
    }
  }

  async getDeployBlock(address, provider) {
    return null; // Simplified - in production use etherscan API
  }
}

module.exports = { TokenAnalyzer };
