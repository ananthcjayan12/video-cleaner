import { stoppable } from './child-stop.js';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import assert from 'node:assert/strict';
import test from 'node:test';

const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test('stopping ends the programs a run started, and the programs they started', async () => {
  const abort = new AbortController();
  // A shell that starts a grandchild sleep and prints its pid (like the Claude CLI starting its own helpers).
  const child = stoppable(abort.signal, () => spawn('sh', ['-c', 'sleep 60 & echo $!; wait']));
  const grandchild = await new Promise<number>((resolve) => child.stdout!.once('data', (d) => resolve(Number(String(d).trim()))));
  assert.ok(alive(child.pid!) && alive(grandchild));
  const exited = new Promise((resolve) => child.once('exit', resolve));
  abort.abort(); await exited; await wait(200);
  assert.equal(alive(grandchild), false);
});

test('a program started after the stop is ended at once; promisify(execFile) still gives stdout and stderr', async () => {
  const run = promisify(execFile);
  assert.deepEqual(await run('sh', ['-c', 'echo out; echo err >&2']), { stdout: 'out\n', stderr: 'err\n' });
  await assert.rejects(run('sh', ['-c', 'echo x; exit 3']), (error: Error & { code?: number; stdout?: string }) => error.code === 3 && error.stdout === 'x\n');
  const abort = new AbortController(); abort.abort();
  await assert.rejects(stoppable(abort.signal, () => run('sleep', ['30'])));
});

test('outside a stoppable run nothing is touched', async () => {
  const abort = new AbortController();
  const child = spawn('sleep', ['1']); abort.abort();
  const code = await new Promise((resolve) => child.once('exit', resolve)); assert.equal(code, 0);
});
