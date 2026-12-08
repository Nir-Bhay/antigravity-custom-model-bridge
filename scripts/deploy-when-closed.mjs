#!/usr/bin/env node
// Apply the addon as soon as the running Antigravity releases its files.
//
// Antigravity keeps app.asar open for the whole session, so a deployment cannot run while it
// is open. This helper waits for the lock to clear and then runs the normal installer, which
// still performs every preflight check and refuses unsafe states. Nothing is applied early.
import fs from 'node:fs';
import path from 'node:path';
import { execFile, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PROJECT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_TIMEOUT_MINUTES = 120;
const POLL_MS = 3000;

function parseArgs(argv) {
  const options = { resources: null, timeoutMinutes: DEFAULT_TIMEOUT_MINUTES, check: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--resources') options.resources = argv[++index];
    else if (arg === '--timeout') options.timeoutMinutes = Number(argv[++index]);
    else if (arg === '--check') options.check = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (options.timeoutMinutes && !Number.isFinite(options.timeoutMinutes))
    throw new Error('--timeout expects a number of minutes.');
  return options;
}

function resourcesFrom(options) {
  if (options.resources) return path.resolve(options.resources);
  const local = process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || '', 'AppData', 'Local');
  for (const candidate of [
    path.join(local, 'Programs', 'Antigravity', 'resources'),
    path.join(local, 'Programs', 'antigravity', 'resources'),
  ]) {
    if (fs.existsSync(path.join(candidate, 'app.asar'))) return candidate;
  }
  throw new Error('No Antigravity resources directory found. Pass --resources PATH.');
}

/**
 * True while another process holds the archive open.
 *
 * Node opens files with a share-all mode, so fs.openSync succeeds even on a file Windows has
 * locked. The probe asks for exclusive access instead, which is what actually fails while
 * Antigravity is running. It only reads: no bytes are written and no handle is left behind.
 */
function isLocked(filename) {
  if (process.platform !== 'win32') {
    try {
      fs.accessSync(filename, fs.constants.W_OK);
      return false;
    } catch {
      return true;
    }
  }
  const script =
    "$ErrorActionPreference='Stop';" +
    `try { $h=[System.IO.File]::Open('${filename.replace(/'/g, "''")}','Open','ReadWrite','None'); $h.Close(); 'free' }` +
    " catch { 'locked' }";
  const result = spawnSync(
    'powershell',
    ['-NoProfile', '-NonInteractive', '-Command', script],
    { encoding: 'utf8', windowsHide: true },
  );
  if (result.error) throw result.error;
  return result.stdout.trim() !== 'free';
}

function stamp(message) {
  process.stdout.write(`[${new Date().toISOString()}] ${message}\n`);
}

function runInstaller(resources, check) {
  const args = [path.join(PROJECT, 'scripts', 'deploy.mjs'), '--resources', resources];
  if (check) args.push('--check');
  return new Promise((resolve) => {
    const child = execFile(process.execPath, args, { cwd: PROJECT }, (error, stdout, stderr) => {
      if (stdout) process.stdout.write(stdout);
      if (stderr) process.stderr.write(stderr);
      resolve(error ? (error.code ?? 1) : 0);
    });
    child.on('error', (error) => {
      stamp(`Installer could not start: ${error.message}`);
      resolve(1);
    });
  });
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(
      'Usage: node scripts/deploy-when-closed.mjs [--resources PATH] [--timeout MINUTES] [--check]\n' +
        'Waits for Antigravity to close, then runs the normal installer.\n',
    );
    return 0;
  }
  const resources = resourcesFrom(options);
  const archive = path.join(resources, 'app.asar');
  const deadline = Date.now() + options.timeoutMinutes * 60_000;
  stamp(`Watching ${archive}`);
  while (isLocked(archive)) {
    if (Date.now() > deadline) {
      stamp(`Gave up after ${options.timeoutMinutes} minutes; Antigravity is still open.`);
      return 2;
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  // The lock can be released a moment before the process fully exits and rewrites files.
  await new Promise((resolve) => setTimeout(resolve, 1500));
  stamp('Antigravity released its files; running the installer.');
  const code = await runInstaller(resources, options.check);
  stamp(code === 0 ? 'Deployment finished. Reopen Antigravity.' : `Installer exited with code ${code}.`);
  return code;
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  });
