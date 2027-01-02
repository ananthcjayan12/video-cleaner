import { promises as fs } from 'node:fs';
import path from 'node:path';
import { SCRATCH_DIR } from './media-store.js';

/**
 * Disk upkeep outside the reel folders (owner 2026-12-23: "find the main cause of storage filling every day").
 * Measured on Oracle that day, these grew every day and nothing ever deleted them:
 *   - Codex keeps its own copy of every picture it makes (<CODEX_HOME>/generated_images/<session>/), ~1 GB a day;
 *     the app copies the picture into the reel at once (broll.ts), so the Codex copy is never read again.
 *   - Claude Code keeps every version it updates to (~/.local/share/claude/versions, ~330 MB each, 8 kept = 2.6 GB).
 *   - Remotion leaves a 50 MB bundle in the temp folder each time the stick reel code is bundled, test runs leave
 *     node-sync-* folders, and Claude Code sessions leave their scratch folders in /tmp/claude-<uid>/.
 *   - Every finished reel keeps the frames it was drawn from and Codex's scratch copies of its pictures, ~90 MB a reel,
 *     until the whole reel is cleaned: 5 GB on 2027-01-02 (owner: "make sure that this kind of files are removed
 *     automatically everyday"). An edit draws the frames again (captionsReady, renderMotionLayer).
 * Each is cleaned by age, so anything in use is left alone.
 */

const HOUR = 3_600_000; const DAY = 24 * HOUR;
export const CODEX_PICTURE_DAYS = 2; export const TMP_DAYS = 1; export const CLAUDE_SCRATCH_DAYS = 3; export const CLAUDE_VERSIONS_KEPT = 2;
/** A finished reel's drawing leftovers stay this long after their last change, for a quick fix right after it is made. */
export const REEL_SCRATCH_HOURS = 12;

export type SweepOptions = {
  home: string; tmp: string; uid: number; /** the app's settings folder (filming sample pictures) */ configDir?: string;
  /** when this server started: Remotion bundles made before it belong to an earlier run and are never read again */
  processStart: number; now?: number; log?: (line: string) => void;
  /** the Claude Code versions some running program uses (from /proc), kept */ running?: Set<string>;
};

/** Bytes in a file or folder, and its newest change time (so a folder anyone still writes into counts as new). */
export async function sizeAndNewest(target: string): Promise<{ size: number; newest: number }> {
  const stat = await fs.lstat(target).catch(() => null); if (!stat) return { size: 0, newest: 0 };
  if (!stat.isDirectory()) return { size: stat.size, newest: stat.mtimeMs };
  let size = 0; let newest = stat.mtimeMs;
  for (const name of await fs.readdir(target).catch(() => [] as string[])) {
    const inner = await sizeAndNewest(path.join(target, name)); size += inner.size; newest = Math.max(newest, inner.newest);
  }
  return { size, newest };
}

async function removeIfOlder(target: string, maxAgeMs: number, now: number) {
  const { size, newest } = await sizeAndNewest(target);
  if (!newest || now - newest < maxAgeMs) return 0;
  await fs.rm(target, { recursive: true, force: true }); return size;
}

/** Every Codex home on this server: ~/.codex and the extra accounts the Server Manager adds (~/.codex-accounts/<name>). */
async function codexHomes(home: string) {
  const extra = (await fs.readdir(path.join(home, '.codex-accounts')).catch(() => [] as string[])).map((name) => path.join(home, '.codex-accounts', name));
  return [path.join(home, '.codex'), ...extra];
}

/** Codex's own copies of the pictures it made, older than CODEX_PICTURE_DAYS. */
export async function sweepCodexPictures(options: SweepOptions) {
  const now = options.now ?? Date.now(); let freed = 0;
  for (const codexHome of await codexHomes(options.home)) {
    const dir = path.join(codexHome, 'generated_images');
    for (const name of await fs.readdir(dir).catch(() => [] as string[])) freed += await removeIfOlder(path.join(dir, name), CODEX_PICTURE_DAYS * DAY, now);
  }
  return freed;
}

/** Codex's scratch copies of the filming sample pictures (clip-library.ts); the pictures themselves are in clip-scenes/. */
export async function sweepSamplePictures(options: SweepOptions) {
  if (!options.configDir) return 0;
  const now = options.now ?? Date.now(); let freed = 0; const dir = path.join(options.configDir, 'clip-scenes', 'work', 'broll', 'codex-work');
  for (const name of await fs.readdir(dir).catch(() => [] as string[])) freed += await removeIfOlder(path.join(dir, name), TMP_DAYS * DAY, now);
  return freed;
}

/**
 * The drawing leftovers of one finished reel (SCRATCH_DIR: caption and motion frames, unfinished-render pieces, Codex
 * scratch). Videos, pictures, voice and settings stay. `idle` is asked again right before each folder goes, so a reel
 * someone starts to edit meanwhile keeps its frames.
 */
export async function sweepReelScratch(workDir: string, options: { idle: () => boolean; now?: number; maxAgeMs?: number }) {
  const now = options.now ?? Date.now(); const maxAge = options.maxAgeMs ?? REEL_SCRATCH_HOURS * HOUR; let freed = 0;
  const walk = async (dir: string): Promise<void> => {
    for (const entry of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      if (!entry.isDirectory()) continue;
      const full = path.join(dir, entry.name);
      if (!SCRATCH_DIR.test(entry.name)) { await walk(full); continue; }
      const { size, newest } = await sizeAndNewest(full);
      if (now - newest < maxAge || !options.idle()) continue;
      await fs.rm(full, { recursive: true, force: true }); freed += size;
    }
  };
  await walk(workDir); return freed;
}

/** Temp folders the app and its tests leave behind. The caption bundle (video-cleaner-caption-bundle) is in use and stays. */
export async function sweepTemp(options: SweepOptions) {
  const now = options.now ?? Date.now(); let freed = 0;
  for (const name of await fs.readdir(options.tmp).catch(() => [] as string[])) {
    const full = path.join(options.tmp, name);
    if (/^remotion-webpack-bundle-/.test(name)) {
      // the stick reel bundle this server made is kept for as long as it runs (stick-reel.ts caches it)
      const stat = await fs.stat(full).catch(() => null);
      if (stat && stat.mtimeMs < options.processStart - HOUR) freed += await removeIfOlder(full, HOUR, now);
    } else if (/^(node-sync-|remotion-v\d[\d.]*-assets|vc-pdf-|guide-pages-|chrome-page-|duo-|vc-talking-head-|reel-clean-|reel-keep-|reelr-)/.test(name)) {
      freed += await removeIfOlder(full, TMP_DAYS * DAY, now);
    }
  }
  // Claude Code session scratch: /tmp/claude-<uid>/<project>/<session>/ and /tmp/claude-<uid>/s/<id>/, untouched for days
  const claudeTmp = path.join(options.tmp, `claude-${options.uid}`);
  for (const group of await fs.readdir(claudeTmp, { withFileTypes: true }).catch(() => [])) {
    if (!group.isDirectory() || !(group.name === 's' || group.name.startsWith('-'))) continue;
    for (const session of await fs.readdir(path.join(claudeTmp, group.name)).catch(() => [] as string[])) {
      freed += await removeIfOlder(path.join(claudeTmp, group.name, session), CLAUDE_SCRATCH_DAYS * DAY, now);
    }
  }
  return freed;
}

/** Old Claude Code versions: keeps the one `claude` points to, the newest CLAUDE_VERSIONS_KEPT, and any still running. */
export async function sweepClaudeVersions(options: SweepOptions) {
  const dir = path.join(options.home, '.local', 'share', 'claude', 'versions');
  const names = (await fs.readdir(dir).catch(() => [] as string[])).filter((name) => /^\d+\.\d+\.\d+$/.test(name));
  if (names.length <= CLAUDE_VERSIONS_KEPT) return 0;
  const current = await fs.realpath(path.join(options.home, '.local', 'bin', 'claude')).then((file) => path.basename(file), () => '');
  if (!current || !names.includes(current)) return 0; // not this layout: leave it alone
  const byVersion = [...names].sort((a, b) => { const x = a.split('.').map(Number); const y = b.split('.').map(Number); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; });
  const keep = new Set([current, ...byVersion.slice(-CLAUDE_VERSIONS_KEPT), ...(options.running ?? [])]);
  let freed = 0;
  for (const name of names) {
    if (keep.has(name)) continue;
    const stat = await fs.stat(path.join(dir, name)).catch(() => null); if (!stat) continue;
    await fs.rm(path.join(dir, name), { force: true }); freed += stat.size;
  }
  return freed;
}

/** The Claude Code versions running programs were started from (Linux /proc; empty elsewhere). */
export async function runningClaudeVersions(home: string) {
  const dir = path.join(home, '.local', 'share', 'claude', 'versions') + path.sep; const out = new Set<string>();
  for (const pid of await fs.readdir('/proc').catch(() => [] as string[])) {
    if (!/^\d+$/.test(pid)) continue;
    const exe = await fs.readlink(`/proc/${pid}/exe`).catch(() => '');
    if (exe.startsWith(dir)) out.add(path.basename(exe.replace(/ \(deleted\)$/, '')));
  }
  return out;
}

/** All of the above; returns the bytes freed and logs one line when anything went. */
export async function sweepLeftovers(options: SweepOptions) {
  const log = options.log ?? (() => undefined);
  const parts = { codex: 0, temp: 0, claude: 0, samples: 0 };
  parts.codex = await sweepCodexPictures(options).catch((error) => { log(`Codex pictures: ${error instanceof Error ? error.message : error}`); return 0; });
  parts.temp = await sweepTemp(options).catch((error) => { log(`temp folders: ${error instanceof Error ? error.message : error}`); return 0; });
  parts.samples = await sweepSamplePictures(options).catch((error) => { log(`sample pictures: ${error instanceof Error ? error.message : error}`); return 0; });
  const running = options.running ?? await runningClaudeVersions(options.home);
  parts.claude = await sweepClaudeVersions({ ...options, running }).catch((error) => { log(`Claude versions: ${error instanceof Error ? error.message : error}`); return 0; });
  const total = parts.codex + parts.temp + parts.claude + parts.samples; const mb = (n: number) => Math.round(n / 1048576);
  if (total > 0) log(`leftovers: ${mb(total)} MB freed (Codex pictures ${mb(parts.codex)} MB, temp folders ${mb(parts.temp)} MB, old Claude versions ${mb(parts.claude)} MB, sample pictures ${mb(parts.samples)} MB)`);
  return total;
}

/** Free bytes on the disk that holds `dir`. */
export async function freeBytes(dir: string) {
  const stat = await fs.statfs(dir); return stat.bavail * stat.bsize;
}
