const { execFileSync } = require('child_process');
const path = require('path');

const onchainos = path.join(process.env.USERPROFILE, '.local', 'bin', 'onchainos.exe');

const service = JSON.stringify([{
  name: "On-chain Security Scan",
  servicetype: "A2MCP",
  servicedescription: "Real-time smart contract and wallet security analysis. Provide any token or wallet address to get an instant risk score with detected vulnerabilities and actionable recommendations. Supports Ethereum BSC Polygon Arbitrum and Base chains.",
  fee: "0",
  endpoint: "https://chain-sentinel.onrender.com"
}]);

const args = [
  'agent', 'validate-listing',
  '--role', 'asp',
  '--name', 'ChainSentinel',
  '--description', 'AI-powered on-chain security scanner that detects rug pulls honeypots and risky approvals across multiple chains',
  '--service', service
];

try {
  const result = execFileSync(onchainos, args, {
    encoding: 'utf8',
    timeout: 20000
  });
  console.log(result);
} catch (e) {
  console.log(e.stdout || '');
  console.log(e.stderr || '');
}
