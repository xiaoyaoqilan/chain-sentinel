const { execFileSync } = require('child_process');
const path = require('path');

const onchainos = path.join(process.env.USERPROFILE, '.local', 'bin', 'onchainos.exe');

const service = JSON.stringify([{
  serviceName: "On-chain Security Scan",
  serviceDescription: "Real-time smart contract and wallet security analysis across Ethereum, BSC, Polygon, Arbitrum, and Base. Detects rug pulls, honeypots, hidden mint functions, blacklist mechanisms, proxy upgrades, and unlimited approval risks.\nUser provides a token contract address or wallet address and selects the target chain.\nDelivers a structured JSON risk report with a 0-100 safety score, itemized vulnerability findings, and actionable recommendations. No copy-trading involved.",
  serviceType: "A2MCP",
  fee: "0",
  endpoint: "https://chain-sentinel.onrender.com"
}]);

const args = [
  'agent', 'create',
  '--role', 'asp',
  '--name', 'ChainSentinel',
  '--description', 'AI-powered on-chain security scanner that detects rug pulls, honeypots, malicious contract patterns, and risky token approvals across multiple chains.',
  '--picture', 'https://static.okx.com/cdn/web3/wallet/marketplace/headimages/agent/avatar/c4d4075b-b65d-415b-bf80-3f4df71277e7.png',
  '--service', service
];

console.log('Creating ASP...');
console.log('Service JSON:', service);

try {
  const result = execFileSync(onchainos, args, { encoding: 'utf8', timeout: 30000 });
  console.log('Result:', result);
} catch (e) {
  console.log('stdout:', e.stdout || '');
  console.log('stderr:', e.stderr || '');
  console.log('status:', e.status);
}
