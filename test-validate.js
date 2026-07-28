const { spawnSync } = require('child_process');
const path = require('path');

const onchainos = path.join(process.env.USERPROFILE, '.local', 'bin', 'onchainos.exe');

// Minimal test JSON
const service = '[{"name":"Test","servicetype":"A2MCP","servicedescription":"Test service","fee":"0","endpoint":"https://example.com"}]';

console.log('Passing service:', service);
console.log('Length:', service.length);

const result = spawnSync(onchainos, [
  'agent', 'validate-listing',
  '--role', 'asp',
  '--name', 'ChainSentinel',
  '--description', 'AI security scanner',
  '--service', service
], { encoding: 'utf8', timeout: 20000 });

console.log('stdout:', result.stdout);
console.log('stderr:', result.stderr);
console.log('status:', result.status);
