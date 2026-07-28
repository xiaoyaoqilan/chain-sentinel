const { spawnSync } = require('child_process');
const path = require('path');

const onchainos = path.join(process.env.USERPROFILE, '.local', 'bin', 'onchainos.exe');

const service = '[{"name":"Test","servicetype":"A2MCP","servicedescription":"Test service","fee":"0","endpoint":"https://example.com"}]';

// Try with windowsVerbatimArguments to prevent Node from mangling quotes
const result = spawnSync(onchainos, [
  'agent', 'validate-listing',
  '--role', 'asp',
  '--name', 'ChainSentinel',
  '--description', 'AI security scanner',
  '--service', service
], { encoding: 'utf8', timeout: 20000, windowsVerbatimArguments: true });

console.log('stdout:', result.stdout);
console.log('stderr:', result.stderr);
