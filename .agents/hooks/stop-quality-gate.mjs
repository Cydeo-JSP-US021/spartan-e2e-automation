#!/usr/bin/env node
/**
 * Antigravity Stop Hook
 * Runs a fast `tsc --noEmit` quality gate on normal turn completion so broken TypeScript
 * is caught and self-healed before finishing. Guards against loops via `continuationActive`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function parseInput() {
  try {
    const raw = fs.readFileSync(0, 'utf8').trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const payload = parseInput();

// Never loop if already in a Stop-hook continuation or if stopped abnormally
if (payload.continuationActive === true || payload.terminationReason !== 'NO_TOOL_CALL') {
  process.stdout.write(JSON.stringify({ decision: 'stop' }));
  process.exit(0);
}

const workspaceDir = payload.cwd || path.resolve(process.cwd(), '..');
const tscBin = path.join(workspaceDir, 'node_modules', '.bin', 'tsc');

if (!fs.existsSync(tscBin)) {
  process.stdout.write(JSON.stringify({ decision: 'stop' }));
  process.exit(0);
}

try {
  execFileSync(tscBin, ['--noEmit'], {
    cwd: workspaceDir,
    stdio: 'pipe',
    timeout: 18_000,
    encoding: 'utf8',
  });
  process.stdout.write(JSON.stringify({ decision: 'stop' }));
} catch (err) {
  const stdout = err?.stdout ? String(err.stdout).trim() : '';
  const stderr = err?.stderr ? String(err.stderr).trim() : '';
  const excerpt = (stdout || stderr || 'TypeScript compilation failed.').split('\n').slice(0, 15).join('\n');
  process.stdout.write(
    JSON.stringify({
      decision: 'continue',
      reason: `TypeScript typecheck (tsc --noEmit) failed. Fix these type errors before finishing:\n${excerpt}`,
    }),
  );
}
