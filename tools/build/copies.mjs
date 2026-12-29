// Copies of other branches for review (npm run build:github, after github-pages.mjs): each branch is built a second time
// into a folder of this copy, so that it can be seen on a phone before it goes to main. Nothing links to them. A branch
// that is gone leaves its folder out, and one that fails to build never stops main's own publish. Runs on GitHub, or
// anywhere with COPIES=1.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const COPIES = [
  { branch: 'skhila', folder: 'skhila' },
  { branch: 'phase-1', folder: 'phase' },
  // the jobs page, a site of its own: hotlandjob.ru
  { branch: 'job', folder: 'job' },
  // the site redrawn as a noir comic
  { branch: 'comic', folder: 'v2' },
  // the site made minimal: a plain wall that breaks as the page is read
  { branch: 'v3', folder: 'v3' },
  // the site as it is, darker, its first film begun as a drawing, only the headlines in capitals
  { branch: 'darker-cartoon', folder: 'v4' },
];
const github = process.env.GITHUB_ACTIONS === 'true';
// a copy's own build makes no copies
if (process.env.COPY_INNER || (!github && process.env.COPIES !== '1')) process.exit(0);

const run = (command, options = {}) => execSync(command, { stdio: 'inherit', ...options });
const base = (process.env.PAGES_BASE ?? '/HotlandFinal').replace(/\/+$/, '');
const lock = (folder) => fs.readFileSync(path.join(folder, 'package-lock.json'), 'utf8');

/** The branch as GitHub has it: a checkout there holds main alone, one commit deep. */
function fetched(branch) {
  try {
    execSync(`git ls-remote --exit-code --heads origin ${branch}`, { stdio: 'ignore' });
  } catch {
    return null;
  }
  run(`git fetch --no-tags --depth=1 origin +refs/heads/${branch}:refs/remotes/origin/${branch}`);
  return `refs/remotes/origin/${branch}`;
}

for (const { branch, folder } of COPIES) {
  const ref = process.env[`COPY_REF_${folder}`] || fetched(branch);
  if (!ref) {
    console.log(`copies: no branch ${branch}, no folder /${folder}/`);
    continue;
  }
  const source = fs.mkdtempSync(path.join(os.tmpdir(), `${folder}-`));
  const modules = path.join(source, 'node_modules');
  try {
    // its files, outside this checkout; its packages, this checkout's where they are the same
    run(`git archive --format=tar ${ref} | tar -x -C "${source}"`);
    if (lock('.') === lock(source)) fs.symlinkSync(path.resolve('node_modules'), modules, 'dir');
    else run('npm ci --no-audit --no-fund', { cwd: source });
    // SKHILA_INNER: what COPY_INNER is called in the branches made before it
    run('npm run build:github', {
      cwd: source,
      env: { ...process.env, PAGES_BASE: `${base}/${folder}`, COPY_INNER: '1', SKHILA_INNER: '1' },
    });
    const out = path.resolve('dist', folder);
    fs.rmSync(out, { recursive: true, force: true });
    fs.cpSync(path.join(source, 'dist'), out, { recursive: true });
    // the editor an older branch may still have is not for a copy that anyone can open
    fs.rmSync(path.join(out, 'cms'), { recursive: true, force: true });
    console.log(`copies: ${branch} at ${base}/${folder}/`);
  } catch (error) {
    const said = `${branch} didn't build (${error.message.split('\n')[0]}); main is published without it`;
    console.log(github ? `::warning title=/${folder}/::${said}` : `copies: ${said}`);
  } finally {
    // the link itself, not what it leads to
    if (fs.lstatSync(modules, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(modules);
    fs.rmSync(source, { recursive: true, force: true });
  }
}
