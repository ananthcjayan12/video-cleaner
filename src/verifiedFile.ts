/**
 * Download a finished file for the phone's share sheet and make sure it arrived whole before it can be saved.
 *
 * Why (owner, 2026-12-06: "Save" sometimes gave a corrupted video, the next try was fine, while the files on the
 * server were always intact): the bytes were damaged or out of date on the way to the phone, not when the reel was made.
 * - The browser kept a cached copy of an export URL for 7 days, while some steps rewrite a file under the same name.
 * - A connection that drops through the tunnel can end a download early without the browser raising an error.
 * - The Save button kept the previous file after the reel changed, and a failed fetch was silent.
 * So: no HTTP cache, the size must match what the server says, an MP4 must hold a complete box structure,
 * and a bad download is fetched again (up to 3 times) instead of being handed to the share sheet.
 */

export type FileKind = 'video/mp4' | 'image/jpeg' | 'application/pdf';

/** Walks an MP4's top-level boxes: they must start with ftyp, include moov and mdat, and fill the file exactly. */
export async function mp4LooksWhole(blob: Blob): Promise<string | null> {
  const total = blob.size; let offset = 0; const seen = new Set<string>(); let first = true;
  while (offset < total) {
    if (total - offset < 8) return `The video ends in the middle of a box at byte ${offset}.`;
    const head = new DataView(await blob.slice(offset, Math.min(total, offset + 16)).arrayBuffer());
    let size = head.getUint32(0);
    const type = String.fromCharCode(head.getUint8(4), head.getUint8(5), head.getUint8(6), head.getUint8(7));
    if (first && type !== 'ftyp') return 'This is not an MP4 file (it does not start with ftyp).';
    first = false;
    if (size === 1) {
      if (head.byteLength < 16) return `The video ends in the middle of a box at byte ${offset}.`;
      size = Number(head.getBigUint64(8));
    } else if (size === 0) size = total - offset; // "to the end of the file": only valid for the last box
    if (size < 8 || !/^[\x20-\x7e]{4}$/.test(type)) return `Damaged box at byte ${offset}.`;
    if (offset + size > total) return `The video is cut short: the ${type} box needs ${offset + size - total} more bytes.`;
    seen.add(type); offset += size;
  }
  for (const needed of ['moov', 'mdat']) if (!seen.has(needed)) return `The video has no ${needed} box.`;
  return null;
}

const looksLike: Record<FileKind, (blob: Blob) => Promise<string | null>> = {
  'video/mp4': mp4LooksWhole,
  'image/jpeg': async (blob) => {
    const bytes = new Uint8Array(await blob.slice(0, 2).arrayBuffer()); const end = new Uint8Array(await blob.slice(-2).arrayBuffer());
    return bytes[0] === 0xff && bytes[1] === 0xd8 && end[0] === 0xff && end[1] === 0xd9 ? null : 'The picture is cut short.';
  },
  'application/pdf': async (blob) => {
    const start = await blob.slice(0, 5).text(); const end = await blob.slice(-1024).text();
    return start === '%PDF-' && end.includes('%%EOF') ? null : 'The PDF is cut short.';
  },
};

/** Size the server says the file has (X-File-Size survives the tunnel; Content-Length may not). */
export function expectedSize(headers: Headers): number | null {
  for (const name of ['x-file-size', 'content-length']) {
    const value = Number(headers.get(name)); if (headers.get(name) && Number.isFinite(value) && value > 0) return value;
  }
  return null;
}

/** How far a download is: bytes in, the full size when the server said it, and which try this is (1 to attempts). */
export type DownloadProgress = { received: number; total: number | null; attempt: number; attempts: number };

/** Reads the body chunk by chunk so progress can be shown (a 40 MB reel takes a while on a phone). */
async function readWithProgress(response: Response, total: number | null, report: (received: number) => void): Promise<Blob> {
  if (!response.body) { const blob = await response.blob(); report(blob.size); return blob; }
  const reader = response.body.getReader(); const chunks: Uint8Array[] = []; let received = 0;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    chunks.push(value); received += value.byteLength; report(received);
  }
  return new Blob(chunks as BlobPart[], { type: response.headers.get('content-type') ?? '' });
}

/** Fetches url (no HTTP cache) and checks it; a bad copy is fetched again. Throws after `attempts` bad copies. */
export async function fetchVerifiedFile(url: string, name: string, type: FileKind, options: { attempts?: number; signal?: AbortSignal; fetcher?: typeof fetch; waitMs?: number; onProgress?: (progress: DownloadProgress) => void } = {}): Promise<File> {
  const attempts = options.attempts ?? 3; const fetcher = options.fetcher ?? fetch; let problem = '';
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (options.signal?.aborted) throw new DOMException('Stopped', 'AbortError');
    options.onProgress?.({ received: 0, total: null, attempt, attempts });
    try {
      const response = await fetcher(url, { credentials: 'same-origin', cache: 'no-store', signal: options.signal });
      if (!response.ok) throw new Error(`Download failed (${response.status})`);
      const size = expectedSize(response.headers);
      const blob = await readWithProgress(response, size, (received) => options.onProgress?.({ received, total: size, attempt, attempts }));
      if (size !== null && blob.size !== size) throw new Error(`Only ${blob.size} of ${size} bytes arrived.`);
      const bad = await looksLike[type](blob); if (bad) throw new Error(bad);
      return new File([blob], name, { type });
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') throw error;
      problem = error instanceof Error ? error.message : String(error);
      if (attempt < attempts) await new Promise((done) => setTimeout(done, (options.waitMs ?? 1500) * attempt));
    }
  }
  throw new Error(`The file did not download properly (${problem}).`);
}
