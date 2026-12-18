// The hidden copy, /skhila/ (npm run build:github, after github-pages.mjs).
//
// Gio, 2026-12-18: "push this branch to main - but on /skhila - link - so they dont see it". The branch `skhila`
// (Luka's phase-1 with the 18+ entrance's key alone) is built a second time here, under the folder skhila/ of this
// copy, into dist/skhila/: https://akultange.github.io/HotlandFinal/skhila/ru/. The root stays main's own build,
// nothing links to the folder, and like the rest of this copy it is not indexed (PUBLIC_NOINDEX).
//
// It follows each publish of main: a push to main, or after a push to `skhila`, Actions → GitHub Pages → Run workflow
// (on main). Delete the branch `skhila` and the next publish leaves the folder out. It never stops main's own publish:
// if the copy fails to build, the run says so and goes on without it.
//
// Only on GitHub's runner. Here: `SKHILA=1 SKHILA_REF=skhila npm run build:github` builds it from the local branch.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BRANCH = 'skhila';
const github = process.env.GITHUB_ACTIONS === 'true';
if (process.env.SKHILA_INNER) process.exit(0); // the copy's own build, should its scripts ever include this one
if (!github && process.env.SKHILA !== '1') {
  console.log('skhila: only on GitHub (SKHILA=1 to build it here)');
  process.exit(0);
}
const sh = (cmd, opts = {}) => execSync(cmd, { stdio: 'inherit', ...opts });
const warn = (msg) => console.log(github ? `::warning title=skhila::${msg}` : `skhila: ${msg}`);

let ref = process.env.SKHILA_REF;
if (!ref) {
  // the runner's checkout holds main alone, one commit deep
  try {
    execSync(`git ls-remote --exit-code --heads origin ${BRANCH}`, { stdio: 'ignore' });
  } catch {
    console.log(`skhila: no branch ${BRANCH} on GitHub, no folder`);
    process.exit(0);
  }
  sh(`git fetch --no-tags --depth=1 origin +refs/heads/${BRANCH}:refs/remotes/origin/${BRANCH}`);
  ref = `refs/remotes/origin/${BRANCH}`;
}

const base = (process.env.PAGES_BASE ?? '/hotlandbeta').replace(/\/+$/, '') + '/skhila';
const src = fs.mkdtempSync(path.join(os.tmpdir(), 'skhila-'));
const modules = path.join(src, 'node_modules');
try {
  // 1. The branch's files, outside this checkout
  sh(`git archive --format=tar ${ref} | tar -x -C "${src}"`);
  // 2. Its packages: this checkout's when they are the same (and with them the photos' cache), else its own
  const lock = (dir) => fs.readFileSync(path.join(dir, 'package-lock.json'), 'utf8');
  if (fs.existsSync('node_modules') && lock('.') === lock(src)) fs.symlinkSync(path.resolve('node_modules'), modules, 'dir');
  else sh('npm ci --no-audit --no-fund', { cwd: src });
  // 3. Built as this copy is, under the folder (github-pages.mjs moves its addresses there, and stops the build if
  //    one still points at the root)
  sh('npm run build:github', { cwd: src, env: { ...process.env, PAGES_BASE: base, SKHILA_INNER: '1' } });
  // 4. Into this copy
  const out = path.resolve('dist', 'skhila');
  fs.rmSync(out, { recursive: true, force: true });
  fs.cpSync(path.join(src, 'dist'), out, { recursive: true });
  console.log(`skhila: ${ref} built under ${base}/`);
} catch (e) {
  warn(`the hidden copy didn't build (${e.message.split('\n')[0]}); main is published without it`);
} finally {
  if (fs.lstatSync(modules, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(modules);
  fs.rmSync(src, { recursive: true, force: true });
}
