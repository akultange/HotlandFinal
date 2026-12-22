// The built site served as the club's hosting serves it: PHP's own server, with the same content policy and the forms at
// work, over a copy of dist/ of its own.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const SECRET = 'a-secret-for-the-tests-0123456789abcdef0';
/** Why these tests can't run here; undefined when they can. */
export const missing =
  spawnSync('php', ['-v']).status !== 0
    ? 'PHP is not installed'
    : !fs.existsSync('dist/api/index.php')
      ? 'the site is not built (npm run build)'
      : undefined;

// what public/.htaccess does on the hosting, as far as the tests need it
const ROUTER = `<?php
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('~^/api/(booking|careers|start|event|outbox|health)/?$~', $path, $m)) { $_GET = ['route' => $m[1]]; require __DIR__ . '/api/index.php'; return true; }
if (preg_match('~^/api/|/\\.|\\.php$~', $path)) { http_response_code(403); return true; }
$file = __DIR__ . (substr($path, -1) === '/' ? $path . 'index.html' : $path);
if (!is_file($file)) { http_response_code(404); $file = __DIR__ . '/404.html'; }
if (substr($file, -5) !== '.html') return false;
preg_match('/Content-Security-Policy "([^"]+)"/', file_get_contents(__DIR__ . '/.htaccess'), $policy);
header('Content-Type: text/html; charset=utf-8');
header('Content-Security-Policy: ' . $policy[1]);
readfile($file);
`;

export async function serve(settings = {}) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'hotland-'));
  fs.cpSync('dist', folder, { recursive: true });
  fs.writeFileSync(path.join(folder, 'router.php'), ROUTER);
  const values = Object.entries(settings)
    .map(([name, value]) => `'${name}' => '${value}'`)
    .join(', ');
  fs.writeFileSync(path.join(folder, 'api/secrets.php'), `<?php return [${values}];`);
  const port = 20000 + Math.floor(Math.random() * 20000);
  const server = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', folder, path.join(folder, 'router.php')], {
    env: { ...process.env, PHP_CLI_SERVER_WORKERS: '6' },
    stdio: 'ignore',
  });
  const address = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i++) {
    if (
      await fetch(`${address}/robots.txt`).then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await new Promise((r) => setTimeout(r, 50));
  }
  const outbox = path.join(folder, 'api/private/outbox');
  return {
    address,
    /** The requests waiting for the relay, as the managers would read them. */
    waiting: () =>
      (fs.existsSync(outbox) ? fs.readdirSync(outbox) : [])
        .filter((f) => f.startsWith('r-'))
        .map((f) => JSON.parse(fs.readFileSync(path.join(outbox, f), 'utf8').split('\n').slice(1).join('\n')).text),
    /** The anonymous counts kept so far. */
    counted: () => {
      const logs = path.join(folder, 'api/private/logs');
      return (fs.existsSync(logs) ? fs.readdirSync(logs) : [])
        .flatMap((f) =>
          fs
            .readFileSync(path.join(logs, f), 'utf8')
            .split('\n')
            .slice(1)
            .filter(Boolean)
            .map((line) => JSON.parse(line)),
        )
        .filter((entry) => entry.t === 'event');
    },
    stop() {
      server.kill();
      fs.rmSync(folder, { recursive: true, force: true });
    },
  };
}
