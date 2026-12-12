/**
 * Stopping a reel really stops it (owner, 2026-12-12). Before this, "Yes, stop" only set a flag that was looked at
 * between steps, so a step already running (the PDF guide's Claude CLI, the director, ffmpeg, Chrome…) carried on for
 * minutes and the phone said "Stopping…" with nothing happening.
 *
 * Work run inside stoppable(signal, fn) is tied to that signal: every program it starts (spawn / execFile / exec,
 * however deep in the code) is remembered, and when the signal aborts, each one and everything it started is ended
 * (SIGTERM, then SIGKILL a few seconds later). A program started after the abort is ended at once.
 *
 * This module patches node:child_process when it is loaded, so it must be the first import of the server, before any
 * module that does `promisify(execFile)` at load time.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import childProcess, { type ChildProcess } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { promisify } from 'node:util';

const scope = new AsyncLocalStorage<AbortSignal>();

/** Runs fn (and everything it starts, now or later) so that aborting signal ends its programs. */
export function stoppable<T>(signal: AbortSignal, fn: () => T): T { return scope.run(signal, fn); }

/** Every process under pid (children, grandchildren…), deepest first. Linux only; elsewhere none. */
function descendants(pid: number): number[] {
  if (process.platform !== 'linux') return [];
  const children = new Map<number, number[]>();
  try {
    for (const name of readdirSync('/proc')) {
      if (!/^\d+$/.test(name)) continue;
      try {
        const stat = readFileSync(`/proc/${name}/stat`, 'utf8'); const ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]);
        const list = children.get(ppid) ?? []; list.push(Number(name)); children.set(ppid, list);
      } catch { /* exited */ }
    }
  } catch { return []; }
  const found: number[] = []; const stack = [...(children.get(pid) ?? [])];
  while (stack.length) { const next = stack.pop()!; found.push(next); stack.push(...(children.get(next) ?? [])); }
  return found.reverse();
}

const signalAll = (pids: number[], sig: NodeJS.Signals) => { for (const pid of pids) { try { process.kill(pid, sig); } catch { /* already gone */ } } };

/** Ends a program and everything it started. */
export function endTree(child: ChildProcess) {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return;
  const pids = [...descendants(child.pid), child.pid];
  signalAll(pids, 'SIGTERM');
  setTimeout(() => signalAll([...descendants(child.pid!), ...pids], 'SIGKILL'), 4000).unref();
}

function track(child: ChildProcess) {
  const signal = scope.getStore(); if (!signal) return child;
  if (signal.aborted) { setImmediate(() => endTree(child)); return child; }
  const onAbort = () => endTree(child);
  signal.addEventListener('abort', onAbort, { once: true });
  child.once('exit', () => signal.removeEventListener('abort', onAbort));
  child.once('error', () => signal.removeEventListener('abort', onAbort));
  return child;
}

type Fn = (...args: unknown[]) => ChildProcess;
const cp = childProcess as unknown as Record<string, unknown>;
const original = { spawn: cp.spawn as Fn, execFile: cp.execFile as Fn, exec: cp.exec as Fn };

function wrap(name: 'spawn' | 'execFile' | 'exec') {
  const base = original[name];
  const wrapped = function (this: unknown, ...args: unknown[]) { return track(base.apply(this, args)); };
  if (name !== 'spawn') {
    // promisify(execFile) / promisify(exec): same result as Node's own ({ stdout, stderr }, and .child on the promise).
    Object.defineProperty(wrapped, promisify.custom, {
      value: (...args: unknown[]) => {
        let child: ChildProcess | undefined;
        const promise = new Promise((resolve, reject) => {
          child = wrapped(...args, (error: (Error & { stdout?: unknown; stderr?: unknown }) | null, stdout: unknown, stderr: unknown) => {
            if (error) { error.stdout = stdout; error.stderr = stderr; reject(error); } else resolve({ stdout, stderr });
          });
        });
        return Object.assign(promise, { child });
      },
    });
  }
  cp[name] = wrapped;
}

wrap('spawn'); wrap('execFile'); wrap('exec');
syncBuiltinESMExports(); // `import { spawn } from 'node:child_process'` in the other modules now sees the wrapped ones
