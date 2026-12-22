// The hidden copies (npm run build:github, after github-pages.mjs): branches built a second time into folders of this
// copy, so they can be seen on a phone before they go to main. The root stays main's own build, nothing links to the
// folders, and like the rest of this copy they are not indexed (PUBLIC_NOINDEX).
//
//   skhila  → /skhila/  https://akultange.github.io/HotlandFinal/skhila/ru/
//                       Gio, 2026-12-18: "push this branch to main - but on /skhila - link - so they dont see it"
//   phase-1 → /phase/   https://akultange.github.io/HotlandFinal/phase/ru/
//                       Luka, 2026-12-20: "like gio did ... instead of skhila, write phase, so i wont have to type in
//                       powershell to see every change"
//
// They follow each publish of main: a push to main, Actions → GitHub Pages → Run workflow (on main), or a push to
// phase-1, whose own workflow (.github/workflows/preview.yml, on that branch) asks for one. A branch that's gone
// leaves its folder out. A copy never stops main's own publish: if it fails to build, the run says so and goes on
// without it.
//
// Only on GitHub's runner. Here: `COPIES=1 npm run build:github` builds them from GitHub's branches, and
// `COPY_REF_phase=phase-1` (or `COPY_REF_skhila=...`) from a local one. (Was tools/build/skhila.mjs, skhila alone.)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const COPIES = [
  { branch: 'skhila', folder: 'skhila' },
  { branch: 'phase-1', folder: 'phase' },
];
const github = process.env.GITHUB_ACTIONS === 'true';
// (a copy's own build, should its scripts ever include this one)
if (process.env.COPY_INNER || process.env.SKHILA_INNER) process.exit(0);
if (!github && process.env.COPIES !== '1' && process.env.SKHILA !== '1') {
  console.log('copies: only on GitHub (COPIES=1 to build them here)');
  process.exit(0);
}
const sh = (cmd, opts = {}) => execSync(cmd, { stdio: 'inherit', ...opts });
const warn = (folder, msg) => console.log(github ? `::warning title=${folder}::${msg}` : `${folder}: ${msg}`);
const root = (process.env.PAGES_BASE ?? '/hotlandbeta').replace(/\/+$/, '');
const lock = (dir) => fs.readFileSync(path.join(dir, 'package-lock.json'), 'utf8');

for (const { branch, folder } of COPIES) {
  let ref = process.env[`COPY_REF_${folder}`] || (folder === 'skhila' ? process.env.SKHILA_REF : undefined);
  if (!ref) {
    // the runner's checkout holds main alone, one commit deep
    try {
      execSync(`git ls-remote --exit-code --heads origin ${branch}`, { stdio: 'ignore' });
    } catch {
      console.log(`${folder}: no branch ${branch} on GitHub, no folder`);
      continue;
    }
    sh(`git fetch --no-tags --depth=1 origin +refs/heads/${branch}:refs/remotes/origin/${branch}`);
    ref = `refs/remotes/origin/${branch}`;
  }
  const base = `${root}/${folder}`;
  const src = fs.mkdtempSync(path.join(os.tmpdir(), `${folder}-`));
  const modules = path.join(src, 'node_modules');
  try {
    // 1. The branch's files, outside this checkout
    sh(`git archive --format=tar ${ref} | tar -x -C "${src}"`);
    // 2. Its packages: this checkout's when they are the same (and with them the photos' cache), else its own
    if (fs.existsSync('node_modules') && lock('.') === lock(src)) fs.symlinkSync(path.resolve('node_modules'), modules, 'dir');
    else sh('npm ci --no-audit --no-fund', { cwd: src });
    // 3. Built as this copy is, under the folder (github-pages.mjs moves its addresses there, and stops the build if
    //    one still points at the root)
    sh('npm run build:github', { cwd: src, env: { ...process.env, PAGES_BASE: base, COPY_INNER: '1', SKHILA_INNER: '1' } });
    // 4. Into this copy
    const out = path.resolve('dist', folder);
    fs.rmSync(out, { recursive: true, force: true });
    fs.cpSync(path.join(src, 'dist'), out, { recursive: true });
    console.log(`${folder}: ${ref} built under ${base}/`);
  } catch (e) {
    warn(folder, `the hidden copy didn't build (${e.message.split('\n')[0]}); main is published without it`);
  } finally {
    if (fs.lstatSync(modules, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(modules);
    fs.rmSync(src, { recursive: true, force: true });
  }
}
