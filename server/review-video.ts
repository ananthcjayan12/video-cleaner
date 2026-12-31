/**
 * The finished video Customers plays for its review (owner, 2026-12-31). The person approves one exact export, so the
 * player may only ever get that export: the key they opened must be the key of the file that is on disk now.
 */
import { renderKey, type Audit } from './creative-director.js';

type Finished = { state?: string; finishedAt?: number; outputPath?: string; speeding?: unknown; audit?: Audit };
/**
 * The key of the export on disk, or null while there is none to review (being made, sped up, changed since it was
 * inspected). Size and time are enough to play it; the approval itself reads the whole file again (currentExport).
 */
export function playableKey(projectId: string, job: Finished | null | undefined, stat: { mtimeMs: number; size: number } | null) {
  if (!job || job.state !== 'completed' || !job.finishedAt || !job.outputPath || job.speeding || !stat) return null;
  if (job.audit && (job.audit.mtime !== stat.mtimeMs || job.audit.bytes !== stat.size)) return null;
  return renderKey(projectId, job.finishedAt, job.audit);
}
/** What to answer to a request for one exact export. */
export function reviewAnswer(asked: string, now: string | null): { status: 200 } | { status: 404 | 409; error: string } {
  if (!now) return { status: 404, error: 'This video is not finished, or its file is not here any more.' };
  return asked === now ? { status: 200 } : { status: 409, error: 'The video was made again. Load the review again and watch the new one.' };
}
