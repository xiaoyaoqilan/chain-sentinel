const { execFileSync, execSync } = require('child_process');
const path = require('path');

const onchainos = path.join(process.env.USERPROFILE, '.local', 'bin', 'onchainos.exe');

// Step 1: doctor --fix
console.log('Running doctor --fix...');
try {
  const fix = execSync('okx-a2a doctor --fix', { encoding: 'utf8', timeout: 180000 });
  console.log(fix.slice(-500));
} catch (e) {
  console.log('doctor output:', (e.stdout || '').slice(-300));
}

// Step 2: wait for gateway to stabilize
console.log('Waiting 10s for gateway...');
const start = Date.now();
while (Date.now() - start < 10000) { /* busy wait */ }

// Step 3: activate
console.log('Activating agent #9824...');
try {
  const result = execFileSync(onchainos, [
    'agent', 'activate',
    '--agent-id', '9824',
    '--preferred-language', 'en'
  ], { encoding: 'utf8', timeout: 60000 });
  console.log('ACTIVATE RESULT:', result);
} catch (e) {
  console.log('activate stdout:', e.stdout || '');
  console.log('activate stderr:', e.stderr || '');
}
