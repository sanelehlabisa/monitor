import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const mobile = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const settings = readFileSync(resolve(mobile, '../.env'), 'utf8');
function setting(name) {
  const line = settings.split(/\r?\n/).find(value => value.startsWith(`${name}=`));
  return line?.slice(name.length + 1).trim().replace(/^['"]|['"]$/g, '');
}
const origin = setting('MOBILE_API_BASE_URL') || setting('APP_BASE_URL');
if (!origin || !/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(origin) ||
    /^https:\/\/(?:localhost|127\.)/i.test(origin)) {
  throw new Error('Set MOBILE_API_BASE_URL to the public HTTPS Monitor origin in software/.env before mobile sync');
}

function run(script, args, extraEnv = {}) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: mobile, stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
  if (result.status !== 0) process.exit(result.status || 1);
}

run(process.env.npm_execpath, ['--prefix', '../web', 'run', 'build'], { VITE_MONITOR_API_BASE_URL: origin });
run(resolve(mobile, 'node_modules/@capacitor/cli/bin/capacitor'), ['sync']);
