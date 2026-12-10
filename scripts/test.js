// Runs the unit tests once and exits with the result: 0 passed, 1 failed, 2 no result in time.
// Needed because `ng test` (Angular 15 on a newer Node) stays running after the tests finish.
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');

const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
if (!process.env.CHROME_BIN && fs.existsSync(edge)) process.env.CHROME_BIN = edge;

const child = spawn(
  process.execPath,
  ['node_modules/@angular/cli/bin/ng.js', 'test', '--watch=false', '--browsers=ChromeHeadless'],
  { detached: process.platform !== 'win32' }, // own process group, so the browser can be killed too
);

/** Kills ng and the browser it started, then exits with `code`. Example: `finish(1)` after a failure. */
function finish(code) {
  if (process.platform === 'win32') spawnSync('taskkill', ['/T', '/F', '/PID', String(child.pid)]);
  else try { process.kill(-child.pid, 'SIGKILL'); } catch {} // already gone
  process.exit(code);
}

let log = '';
/** Echoes ng's output and finishes once it shows a result. Example: "TOTAL: 20 SUCCESS" -> exit 0. */
function read(chunk) {
  process.stdout.write(chunk);
  log += chunk.toString().replace(/\x1b\[[0-9;]*[A-Za-z]/g, ''); // drop colour codes before matching
  const total = log.match(/TOTAL: .*(SUCCESS|FAILED).*\n/);
  if (total) finish(total[0].includes('FAILED') ? 1 : 0);
  if (/error TS\d+/.test(log)) setTimeout(finish, 1000, 1); // let the rest of the errors print
}

child.stdout.on('data', read);
child.stderr.on('data', read);
child.on('close', () => finish(1)); // ng quit without reporting a total
setTimeout(finish, 180000, 2);
