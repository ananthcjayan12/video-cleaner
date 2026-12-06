import { useEffect, useState } from 'react';
import { fetchVerifiedFile, type FileKind } from './verifiedFile';

/**
 * The checked file for url (src/verifiedFile.ts). The file of an older url is dropped at once, so Save can never hand
 * over the previous version of a reel (it used to, until the new download finished, and for good if that one failed).
 */
export function useVerifiedFile(url: string | null, name: string, type: FileKind) {
  const [state, setState] = useState<{ url: string; file?: File; failed?: string } | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!url) return; const abort = new AbortController(); setState({ url });
    fetchVerifiedFile(url, name, type, { signal: abort.signal })
      .then((file) => setState({ url, file }), (error) => { if ((error as Error)?.name !== 'AbortError') setState({ url, failed: (error as Error).message }); });
    return () => abort.abort();
  }, [url, name, type, round]);
  const current = state?.url === url ? state : null;
  return { file: current?.file ?? null, failed: current?.failed ?? '', retry: () => setRound((n) => n + 1) };
}
