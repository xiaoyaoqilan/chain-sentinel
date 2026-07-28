const { execSync } = require('child_process');
const path = require('path');

const onchainos = path.join(process.env.USERPROFILE, '.local', 'bin', 'onchainos.exe');

// On Windows, inside a quoted argument, " must be escaped as \"
const service = '[{"name":"Test","servicetype":"A2MCP","servicedescription":"Test service","fee":"0","endpoint":"https://example.com"}]';
const escapedService = service.replace(/"/g, '\\"');

const cmd = `"${onchainos}" agent validate-listing --role asp --name ChainSentinel --description "AI security scanner" --service "${escapedService}"`;

console.log('Command:', cmd.substring(0, 200) + '...');

try {
  const result = execSync(cmd, { encoding: 'utf8', timeout: 20000 });
  console.log(result);
} catch (e) {
  console.log(e.stdout || '');
  console.log(e.stderr || '');
}
