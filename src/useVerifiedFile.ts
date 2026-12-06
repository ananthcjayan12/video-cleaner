import { useEffect, useRef, useState } from 'react';
import { fetchVerifiedFile, type DownloadProgress, type FileKind } from './verifiedFile';

/**
 * The checked file for url (src/verifiedFile.ts). The file of an older url is dropped at once, so Save can never hand
 * over the previous version of a reel (it used to, until the new download finished, and for good if that one failed).
 */
export function useVerifiedFile(url: string | null, name: string, type: FileKind) {
  const [state, setState] = useState<{ url: string; file?: File; failed?: string } | null>(null);
  const [round, setRound] = useState(0);
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const startedAt = useRef(0);
  useEffect(() => {
    if (!url) return; const abort = new AbortController(); setState({ url }); setProgress(null);
    let shown = -1; // re-render at most once per whole percent (or per 256 KB when the size is unknown)
    const onProgress = (next: DownloadProgress) => {
      if (!next.received) startedAt.current = Date.now(); // each try times itself
      const step = next.total ? Math.floor((next.received / next.total) * 100) : Math.floor(next.received / 262144);
      const key = next.attempt * 100000 + step; if (key === shown) return; shown = key; setProgress(next);
    };
    fetchVerifiedFile(url, name, type, { signal: abort.signal, onProgress })
      .then((file) => setState({ url, file }), (error) => { if ((error as Error)?.name !== 'AbortError') setState({ url, failed: (error as Error).message }); });
    return () => abort.abort();
  }, [url, name, type, round]);
  const current = state?.url === url ? state : null;
  const shown = current && !current.file && !current.failed ? progress : null;
  return {
    file: current?.file ?? null, failed: current?.failed ?? '', retry: () => setRound((n) => n + 1),
    /** What the Save button says while the file downloads, and how full its bar is (0 to 100). */
    status: progressLabel(shown, startedAt.current), percent: shown?.total ? Math.min(100, (shown.received / shown.total) * 100) : 0,
  };
}

const mb = (bytes: number) => (bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0);
/** "45% of 40 MB · ~20 s left", with the try number when a bad copy is being fetched again. */
export function progressLabel(progress: DownloadProgress | null, startedAt?: number): string {
  if (!progress) return 'Preparing…';
  const again = progress.attempt > 1 ? ` (try ${progress.attempt} of ${progress.attempts})` : '';
  if (!progress.received) return `Starting download…${again}`;
  if (!progress.total) return `Downloading ${mb(progress.received)} MB…${again}`;
  const share = progress.received / progress.total; const percent = Math.min(100, Math.floor(share * 100));
  const elapsed = startedAt ? (Date.now() - startedAt) / 1000 : 0;
  const left = elapsed > 2 && share > 0.03 && share < 1 ? Math.round(elapsed / share - elapsed) : null;
  const eta = left === null ? '' : left >= 60 ? ` · ~${Math.ceil(left / 60)} min left` : ` · ~${Math.max(1, left)} s left`;
  // Short: it sits in a half-width button on the phone.
  return percent >= 100 ? `Checking the file…${again}` : `${percent}% of ${mb(progress.total)} MB${eta}${again}`;
}
