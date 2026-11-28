import { spawn } from 'node:child_process';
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
// and Vite's URL parser truncates paths at '#'. Making a real dir in tmpdir() with
// entry-level symlinks + preserveSymlinks gives getcwd() & Vite a 100% '#'-free root.
const realCwd = process.cwd();
let workDir = realCwd;
const args = process.argv.slice(2);
const isBuild = args[0] === 'build';

if (realCwd.includes('#')) {
  const safeTmp = realpathSync(tmpdir());
  workDir = join(safeTmp, 'skillswap-frontend-workspace');
  mkdirSync(workDir, { recursive: true });

  for (const entry of readdirSync(realCwd)) {
    if (entry === 'dist' || entry === '.git') continue;
    const target = join(realCwd, entry);
    const linkPath = join(workDir, entry);
    try {
      lstatSync(linkPath);
      unlinkSync(linkPath);
    } catch {
      // doesn't exist yet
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
