import { execSync, spawn } from 'node:child_process';
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// ponytail: Linux chdir() resolves directory symlinks back to ".../C#/SkillSwap/frontend",
// and Vite's URL parser truncates paths at '#'. A real directory in tmpdir() with
// entry-level symlinks + preserveSymlinks gives Vite a 100% '#'-free workspace root.
const realCwd = process.cwd();
let workDir = realCwd;
const args = process.argv.slice(2);
const isBuild = args[0] === 'build';

if (
  !existsSync(join(realCwd, 'node_modules', 'vite', 'bin', 'vite.js')) ||
  !existsSync(join(realCwd, 'node_modules', 'three'))
) {
  console.log('Installing missing frontend dependencies...');
  execSync('npm install --no-audit --no-fund', { cwd: realCwd, stdio: 'inherit' });
}

if (realCwd.includes('#')) {
  const safeTmp = realpathSync(tmpdir());
  workDir = join(safeTmp, 'skillswap-frontend-workspace');
  mkdirSync(workDir, { recursive: true });

  const currentEntries = new Set(
    readdirSync(realCwd).filter((entry) => entry !== 'dist' && entry !== '.git')
  );

  for (const existing of readdirSync(workDir)) {
    if (existing === 'dist') continue;
    if (!currentEntries.has(existing)) {
      rmSync(join(workDir, existing), { recursive: true, force: true });
    }
  }

  for (const entry of currentEntries) {
    const target = join(realCwd, entry);
    const linkPath = join(workDir, entry);
    try {
      lstatSync(linkPath);
      unlinkSync(linkPath);
    } catch {
      // entry does not exist yet
    }
    symlinkSync(target, linkPath);
  }
}

const viteBin = join(workDir, 'node_modules', 'vite', 'bin', 'vite.js');
const child = spawn(
  process.execPath,
  ['--preserve-symlinks', '--preserve-symlinks-main', viteBin, ...args],
  {
    cwd: workDir,
    stdio: 'inherit',
  }
);

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => child.kill(sig));
}

child.on('exit', (code) => {
  if (code === 0 && isBuild && workDir !== realCwd && existsSync(join(workDir, 'dist'))) {
    const targetDist = join(realCwd, 'dist');
    rmSync(targetDist, { recursive: true, force: true });
    cpSync(join(workDir, 'dist'), targetDist, { recursive: true });
  }
  process.exit(code ?? 0);
});
