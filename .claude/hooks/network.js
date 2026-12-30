// After every change to the network or its data: run the network test. Silent when all is good.
const { spawnSync } = require('child_process'), path = require('path');
const input = JSON.parse(require('fs').readFileSync(0, 'utf8')).tool_input || {};
const file = String(input.file_path || '').replace(/\\/g, '/');
if (!/(^|\/)(clients\.js|hq-setup\.js|core\/[^/]+\.js|test\/[^/]+\.js)$/.test(file)) process.exit(0);
const run = spawnSync(process.execPath, [path.join(__dirname, '..', '..', 'test', 'day1.test.js')], { encoding: 'utf8', timeout: 30000 });
const lines = ((run.stdout || '') + (run.stderr || '')).trim().split('\n');
if (run.status === 0 && lines[lines.length - 1].trim() === 'all good') process.exit(0);
const bad = lines.filter(l => /FAIL|Error/.test(l)).slice(0, 5);
console.error('The network test fails after this change:\n' + (bad.length ? bad : lines.slice(-3)).join('\n'));
process.exit(2);
